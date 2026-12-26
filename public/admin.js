const $=s=>document.querySelector(s),money=c=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(c/100);
let products=[],orders=[],editing=null;
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
async function api(path,method='GET',data){const r=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json'},...(data?{body:JSON.stringify(data)}:{})});const j=await r.json();if(!r.ok)throw Error(j.error);return j;}
function toggle(logged){$('#login').hidden=logged;$('#dashboard').hidden=!logged;$('#logout').hidden=!logged;}
async function refresh(){products=await api('admin/products');orders=await api('admin/orders');toggle(true);render();}
function render(){$('#metrics').replaceChildren();for(const [name,val] of [['Produtos',products.length],['Pedidos simulados',orders.length],['Total simulado',money(orders.reduce((s,o)=>s+o.total,0))]]){const card=el('div',undefined,'metric');card.append(el('span',name),el('b',val));$('#metrics').append(card);}
 $('#product-rows').replaceChildren();for(const p of products){const tr=el('tr');for(const val of [p.name,p.category,money(p.price),p.stock,p.active?'Sim':'NÃ£o'])tr.append(el('td',val));const td=el('td'),btn=el('button','Editar','secondary');btn.onclick=()=>open(p);td.append(btn);tr.append(td);$('#product-rows').append(tr);}
 $('#orders').replaceChildren();for(const o of orders){const tr=el('tr');for(const val of ['#'+o.id,o.customer,o.items.map(i=>i.quantity+'Ã '+i.name).join(', '),money(o.total),o.created])tr.append(el('td',val));$('#orders').append(tr);}if(!orders.length){const row=el('tr'),td=el('td','Nenhum pedido ainda.');td.colSpan=5;row.append(td);$('#orders').append(row);}}
function open(p){editing=p?.id??null;const f=$('#product-form');f.reset();$('#editor-title').textContent=p?'Editar produto':'Novo produto';$('#editor-message').textContent='';if(p){for(const k of ['name','category','description','stock','active'])f.elements[k].value=p[k];f.elements.price.value=(p.price/100).toFixed(2);}$('#editor').showModal();}
$('#login-form').onsubmit=async e=>{e.preventDefault();try{await api('login','POST',Object.fromEntries(new FormData(e.target)));$('#message').textContent='';await refresh();}catch(e){$('#message').textContent=e.message;}};
$('#logout').onclick=async()=>{await api('logout','POST');toggle(false);$('#login-form').reset();};
$('#new-product').onclick=()=>open();$('#close').onclick=()=>$('#editor').close();
$('#product-form').onsubmit=async e=>{e.preventDefault();try{const data=Object.fromEntries(new FormData(e.target));data.price=Math.round(Number(data.price)*100);data.stock=Number(data.stock);data.active=Number(data.active);await api('admin/products'+(editing?'/'+editing:''),editing?'PUT':'POST',data);$('#editor').close();await refresh();}catch(e){$('#editor-message').textContent=e.message;}};
refresh().catch(()=>toggle(false));
