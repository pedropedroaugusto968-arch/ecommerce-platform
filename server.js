import {createServer} from 'node:http';import {DatabaseSync} from 'node:sqlite';import {randomBytes,scryptSync,timingSafeEqual} from 'node:crypto';import {mkdirSync,readFileSync} from 'node:fs';import {dirname,join} from 'node:path';import {fileURLToPath} from 'node:url';
const base=dirname(fileURLToPath(import.meta.url));
export function createApp(path=join(base,'data/shop.sqlite'),adminPassword=process.env.ADMIN_PASSWORD||'demo-apex-2026'){
 if(path!==':memory:')mkdirSync(dirname(path),{recursive:true});const db=new DatabaseSync(path);
 db.exec(`CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY,name TEXT NOT NULL,category TEXT NOT NULL,description TEXT NOT NULL,price INTEGER NOT NULL CHECK(price>=0),stock INTEGER NOT NULL CHECK(stock>=0),active INTEGER NOT NULL DEFAULT 1);
 CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY,customer TEXT NOT NULL,total INTEGER NOT NULL,items TEXT NOT NULL,created TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE IF NOT EXISTS setup(key TEXT PRIMARY KEY);
 `);
 if(!db.prepare("SELECT key FROM setup WHERE key='seeded'").get()){
  const insert=db.prepare('INSERT INTO products(name,category,description,price,stock) VALUES(?,?,?,?,?)');
  for(const x of [['Orbit 75','Periféricos','Teclado compacto com 75% de layout.',24990,15],['Pulse M1','Periféricos','Mouse leve para produtividade.',12990,25],['Studio 27','Monitores','Monitor de 27 polegadas para trabalho.',99990,7],['Focus H2','Áudio','Headset com microfone integrado.',19990,18],['Dock Mini','Acessórios','Hub USB compacto para sua mesa.',8990,30],['Rise Stand','Acessórios','Suporte ajustável para notebook.',11990,12]])insert.run(...x);
  db.exec("INSERT INTO setup VALUES('seeded')");
 }
 const salt=randomBytes(16),hash=scryptSync(adminPassword,salt,64),sessions=new Map();
 const auth=req=>{const token=req.headers.cookie?.match(/(?:^|;\s*)apex_session=([^;]+)/)?.[1];return token&&sessions.get(token)>Date.now()?token:null;};
 function json(res,status,data,headers={}){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8',...headers});res.end(JSON.stringify(data));}
 async function body(req){let s='';for await(const c of req){s+=c;if(s.length>60000)throw Error('Dados muito grandes');}return JSON.parse(s||'{}');}
 function product(p){const name=String(p.name??'').trim(),category=String(p.category??'').trim(),desc=String(p.description??'').trim(),price=Number(p.price),stock=Number(p.stock);
 if(!name||name.length>100||!category||category.length>60||desc.length>400||!Number.isSafeInteger(price)||price<0||price>100000000||!Number.isSafeInteger(stock)||stock<0||stock>100000)throw Error('Produto inválido');return [name,category,desc,price,stock,p.active===0||p.active===false?0:1];}
 const server=createServer(async(req,res)=>{const url=new URL(req.url,'http://localhost'),p=url.pathname,m=req.method;try{
 if(m==='GET'&&p==='/api/products')return json(res,200,db.prepare('SELECT * FROM products WHERE active=1 ORDER BY id').all());
 if(m==='POST'&&p==='/api/orders'){
  const b=await body(req),customer=String(b.customer??'').trim();
  if(!customer||customer.length>80||!Array.isArray(b.items)||!b.items.length||b.items.length>100)throw Error('Pedido inválido');
  const quantities=new Map();for(const item of b.items){const id=Number(item.id),q=Number(item.quantity);if(!Number.isSafeInteger(id)||!Number.isInteger(q)||q<1||q>100)throw Error('Quantidade inválida');quantities.set(id,(quantities.get(id)||0)+q);}
  const items=[];let total=0;
  db.exec('BEGIN');try{
   for(const [id,q] of quantities){const prod=db.prepare('SELECT * FROM products WHERE id=? AND active=1').get(id);if(!prod||q>prod.stock)throw Error('Estoque insuficiente');items.push({id,name:prod.name,quantity:q,price:prod.price});total+=q*prod.price;db.prepare('UPDATE products SET stock=stock-? WHERE id=?').run(q,id);}
   const result=db.prepare('INSERT INTO orders(customer,total,items) VALUES(?,?,?)').run(customer,total,JSON.stringify(items));db.exec('COMMIT');return json(res,201,{id:Number(result.lastInsertRowid),total});
  }catch(e){db.exec('ROLLBACK');throw e;}
 }
 if(m==='POST'&&p==='/api/login'){const b=await body(req);if(b.username!=='admin'||typeof b.password!=='string'||b.password.length>128||!timingSafeEqual(scryptSync(b.password,salt,64),hash))return json(res,401,{error:'Credenciais inválidas'});
  for(const [key,expiry] of sessions)if(expiry<=Date.now())sessions.delete(key);const token=randomBytes(32).toString('hex');sessions.set(token,Date.now()+8*3600000);
  return json(res,200,{ok:true},{'Set-Cookie':'apex_session='+token+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800'});
 }
 if(p==='/api/logout'&&m==='POST'){sessions.delete(auth(req));return json(res,200,{ok:true},{'Set-Cookie':'apex_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'});}
 if(p.startsWith('/api/admin/')){
  if(!auth(req))return json(res,401,{error:'Entre como administrador'});
  if(p==='/api/admin/products'&&m==='GET')return json(res,200,db.prepare('SELECT * FROM products ORDER BY id').all());
  if(p==='/api/admin/products'&&m==='POST'){const result=db.prepare('INSERT INTO products(name,category,description,price,stock,active) VALUES(?,?,?,?,?,?)').run(...product(await body(req)));return json(res,201,{id:Number(result.lastInsertRowid)});}
  const match=p.match(/^\/api\/admin\/products\/(\d+)$/);
  if(match&&m==='PUT'){const id=Number(match[1]),old=db.prepare('SELECT * FROM products WHERE id=?').get(id);if(!old)return json(res,404,{error:'Produto não encontrado'});db.prepare('UPDATE products SET name=?,category=?,description=?,price=?,stock=?,active=? WHERE id=?').run(...product({...old,...await body(req)}),id);return json(res,200,{ok:true});}
  if(p==='/api/admin/orders'&&m==='GET')return json(res,200,db.prepare('SELECT * FROM orders ORDER BY id DESC').all().map(o=>({...o,items:JSON.parse(o.items)})));
 }
 const files={'/':'index.html','/admin':'admin.html','/app.js':'app.js','/admin.js':'admin.js','/style.css':'style.css'};
 if(m==='GET'&&files[p]){const file=files[p];res.writeHead(200,{'Content-Type':file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':'text/html; charset=utf-8'});return res.end(readFileSync(join(base,'public',file)));}
 return json(res,404,{error:'Rota inexistente'});
 }catch(e){return json(res,400,{error:e.message});}});server.on('close',()=>db.close());return server;
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])createApp().listen(Number(process.env.PORT||3000),'127.0.0.1',()=>console.log('APEX Store: http://localhost:'+(process.env.PORT||3000)));
