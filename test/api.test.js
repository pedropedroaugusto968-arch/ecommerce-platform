import test from 'node:test';import assert from 'node:assert/strict';import {createApp} from '../server.js';
test('catálogo, pedido e administração local',async()=>{const s=createApp(':memory:','test-password');await new Promise(r=>s.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+s.address().port;let cookie='';const req=(p,m='GET',d)=>fetch(base+p,{method:m,headers:{'Content-Type':'application/json',Cookie:cookie},...(d?{body:JSON.stringify(d)}:{})});try{
 assert.equal((await req('/')).status,200);assert.equal((await req('/admin')).status,200);const ps=await (await req('/api/products')).json();assert.equal(ps.length,6);
 assert.equal((await req('/api/admin/products')).status,401);
 const p=ps[0];const order=await req('/api/orders','POST',{customer:'Cliente fictício',items:[{id:p.id,quantity:2}]});assert.equal(order.status,201);assert.equal((await order.json()).total,p.price*2);
 assert.equal((await (await req('/api/products')).json())[0].stock,p.stock-2);
 assert.equal((await req('/api/orders','POST',{customer:'Teste',items:[{id:p.id,quantity:100}]})).status,400);
 const login=await req('/api/login','POST',{username:'admin',password:'test-password'});assert.equal(login.status,200);cookie=login.headers.get('set-cookie').split(';')[0];
 const added=await req('/api/admin/products','POST',{name:'Teste',category:'Demo',price:100,stock:3});assert.equal(added.status,201);const {id}=await added.json();assert.equal((await req('/api/admin/products/'+id,'PUT',{active:0})).status,200);assert.equal((await (await req('/api/products')).json()).length,6);assert.equal((await (await req('/api/admin/orders')).json()).length,1);
 await req('/api/logout','POST');assert.equal((await req('/api/admin/products')).status,401);
 }finally{await new Promise(r=>s.close(r));}});
