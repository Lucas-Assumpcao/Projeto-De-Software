/* StockLab v1.5 - cenário fictício para continuidade de projeto. */
(() => {
  'use strict';
  const KEY = 'stocklab.demo.v14'; // chave mantida da v1.4 para não perder os dados já salvos
  const SESSION_KEY = 'stocklab.sessao.demo'; // guarda só o nome do usuário (nunca a senha)
  const DEMO_USER = 'demo', DEMO_PASS = 'stocklab'; // acesso demonstrativo, sem autenticação real
  const CATEGORIES = ['Informática','Escritório','Acessórios']; // lista única usada no filtro e no formulário
  const initialData = () => ({
    products: [
      {id:1,name:'Notebook Slim 14',sku:'INF-101',category:'Informática',price:2899.90,stock:7},
      {id:2,name:'Mouse sem fio Pro',sku:'ACE-202',category:'Acessórios',price:89.90,stock:3},
      {id:3,name:'Teclado compacto',sku:'ACE-203',category:'Acessórios',price:159.90,stock:12},
      {id:4,name:'Caderno executivo A5',sku:'ESC-104',category:'Escritório',price:27.50,stock:4},
      {id:5,name:'Monitor LED 24',sku:'INF-105',category:'Informática',price:829.00,stock:2},
      {id:6,name:'Caneta gel azul',sku:'ESC-106',category:'Escritório',price:7.90,stock:28},
      {id:7,name:'Hub USB-C',sku:'ACE-207',category:'Acessórios',price:119.00,stock:5},
      {id:8,name:'Webcam Full HD',sku:'INF-108',category:'Informática',price:249.00,stock:0}
    ],
    movements:[
      {id:1,productId:2,product:'Mouse sem fio Pro',type:'saida',quantity:2,note:'Venda balcão',date:'2026-11-18T10:05:00'},
      {id:2,productId:6,product:'Caneta gel azul',type:'entrada',quantity:12,note:'Reposição',date:'2026-11-18T11:20:00'},
      {id:3,productId:5,product:'Monitor LED 24',type:'saida',quantity:1,note:'Pedido 387',date:'2026-11-19T14:40:00'}
    ],
    nextProductId:9
  });
  const $ = id => document.getElementById(id);
  const money = n => Number(n).toLocaleString('pt-BR',{style:'currency',currency:'BRL',minimumFractionDigits:2,maximumFractionDigits:2});
  const number = n => Number(n).toLocaleString('pt-BR',{maximumFractionDigits:0});
  const cents = n => Math.round((Number(n)+Number.EPSILON)*100)/100;
  const escape = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  let data;
  try { const saved = JSON.parse(localStorage.getItem(KEY)); data = migrate(saved?.products && saved?.movements ? saved : initialData()); }
  catch { data = initialData(); }
  // Dados salvos pela v1.4 não têm productId nem nextProductId: liga o histórico ao produto pelo nome.
  function migrate(d){const byName=new Map();d.products.forEach(p=>{if(!byName.has(p.name))byName.set(p.name,p.id);});d.movements.forEach(m=>{if(m.productId===undefined&&byName.has(m.product))m.productId=byName.get(m.product);});if(!Number.isInteger(d.nextProductId))d.nextProductId=Math.max(0,...d.products.map(p=>p.id))+1;return d;}
  const persist = () => {try {localStorage.setItem(KEY,JSON.stringify(data));}catch {notify('O navegador não conseguiu salvar os dados localmente.');}};
  let currentTab='inicio';
  let notificationTimer;
  function notify(message) { const el=$('toast'); el.textContent=message; el.classList.add('visible'); clearTimeout(notificationTimer); notificationTimer=setTimeout(()=>el.classList.remove('visible'),3500); }
  function tab(name){ currentTab=name; for(const b of document.querySelectorAll('.nav-link')){b.classList.toggle('active',b.dataset.tab===name);if(b.dataset.tab===name)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');} for(const s of document.querySelectorAll('.tab-content')) s.classList.toggle('hidden',s.id!==`tab-${name}`); const titles={inicio:['Visão geral','Visão geral do estoque','Acompanhe os produtos, o saldo disponível e as últimas movimentações.'],produtos:['Produtos','Catálogo de produtos','Cadastre e mantenha as informações dos itens comercializados.'],movimentacoes:['Movimentações','Entradas e saídas','Consulte o histórico de movimentações e registre novas operações.'],sobre:['Sobre o sistema','Conheça o StockLab','Informações para a equipe responsável pela evolução desta solução.']}; const [crumb,title,desc]=titles[name]; $('crumb').textContent=crumb;$('page-title').textContent=title;$('page-description').textContent=desc;render(); }
  const isActive = p => p.active !== false;
  const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const movLabel = m => {const p=data.products.find(x=>x.id===m.productId);return p?escape(p.name):escape(m.product)+(m.productId!==undefined?' <small>(produto excluído)</small>':'');};
  const status = p => !isActive(p) ? ['Inativo','off'] : p.stock===0 ? ['Sem estoque','zero'] : p.stock<5 ? ['Estoque baixo','low'] : ['Disponível','good'];
  const allCategories = () => [...new Set([...CATEGORIES,...data.products.map(p=>p.category).filter(Boolean)])];
  function fillCategories(){const options=allCategories().map(c=>`<option value="${escape(c)}">${escape(c)}</option>`).join('');const filter=$('category-filter'),form=$('input-category');const fv=filter.value,gv=form.value;filter.innerHTML='<option value="">Todas as categorias</option>'+options;form.innerHTML=options;filter.value=fv;if(gv)form.value=gv;}
  let memorySession=null;
  const getSession=()=>{try{return sessionStorage.getItem(SESSION_KEY)||memorySession;}catch{return memorySession;}};
  const setSession=user=>{memorySession=user;try{if(user)sessionStorage.setItem(SESSION_KEY,user);else sessionStorage.removeItem(SESSION_KEY);}catch{}};
  function showApp(user){$('login-screen').classList.add('hidden');$('app-layout').classList.remove('hidden');$('user-avatar').textContent=user.slice(0,2).toUpperCase();$('user-avatar').title='Usuário: '+user;tab('inicio');}
  function showLogin(){$('app-layout').classList.add('hidden');$('login-screen').classList.remove('hidden');$('login-form').reset();$('login-error').textContent='';$('login-user').focus();}
  function login(event){event.preventDefault();const user=$('login-user').value.trim(),pass=$('login-pass').value;if(!user||!pass){$('login-error').textContent='Informe o usuário e a senha.';return;}if(user.toLowerCase()!==DEMO_USER||pass!==DEMO_PASS){$('login-error').textContent='Usuário ou senha inválidos.';$('login-pass').value='';$('login-pass').focus();return;}$('login-pass').value='';$('login-error').textContent='';setSession(DEMO_USER);showApp(DEMO_USER);}
  function logout(){setSession(null);showLogin();}
  function render(){
    const active=data.products.filter(isActive);$('metric-products').textContent=number(active.length);
    $('metric-units').textContent=number(active.reduce((sum,p)=>sum+p.stock,0));
    $('metric-value').textContent=money(cents(active.reduce((sum,p)=>sum+p.price*p.stock,0)));
    $('metric-alerts').textContent=number(active.filter(p=>p.stock<5).length);
    const low=active.filter(p=>p.stock<5).sort((a,b)=>a.stock-b.stock);
    $('low-stock-list').innerHTML=low.length?low.map(p=>`<div class="item-row"><div><div class="item-name">${escape(p.name)}</div><div class="item-sub">${escape(p.sku)} · ${escape(p.category)}</div></div><span class="qty-tag">${number(p.stock)} unidade(s)</span></div>`).join(''):'<div class="empty">Nenhum produto em atenção neste momento.</div>';
    const latest=[...data.movements].reverse().slice(0,4);
    $('recent-movements').innerHTML=latest.length?latest.map(m=>`<div class="item-row"><div class="movement-meta"><span class="movement-type ${m.type==='saida'?'saida':''}">${m.type==='saida'?'↗':'↙'}</span><div><div class="item-name">${movLabel(m)}</div><div class="item-sub">${m.type==='saida'?'Saída':'Entrada'} · ${new Date(m.date).toLocaleDateString('pt-BR')}</div></div></div><strong>${m.type==='saida'?'-':'+'}${number(m.quantity)}</strong></div>`).join(''):'<div class="empty">Ainda não há movimentações registradas.</div>';
    renderProducts();renderMovements();
  }
  function filtered(){ const query=norm($('search-input').value.trim()); const cat=$('category-filter').value; return data.products.filter(p=>(!cat||p.category===cat)&&(!query||norm(p.name).includes(query)||norm(p.sku).includes(query))); }
  function renderProducts(){let products=filtered(); $('table-summary').textContent=`Exibindo ${products.length} de ${data.products.length} produto(s)`;$('product-table').innerHTML=products.length?products.map(p=>{const[s,c]=status(p);return `<tr class="${isActive(p)?'':'is-inactive'}"><td><strong>${escape(p.name)}</strong><small>${escape(p.sku)}</small></td><td>${escape(p.category)}</td><td>${money(p.price)}</td><td>${number(p.stock)}</td><td><span class="state-badge ${c}">${s}</span></td><td><div class="table-actions"><button type="button" data-edit="${p.id}">Editar</button><button type="button" data-toggle="${p.id}">${isActive(p)?'Inativar':'Reativar'}</button><button type="button" class="danger" data-remove="${p.id}">Excluir</button></div></td></tr>`}).join(''):'<tr><td colspan="6" style="text-align:center;padding:35px">Nenhum produto encontrado.</td></tr>'; }
  function renderMovements(){ $('movement-table').innerHTML=data.movements.length?[...data.movements].reverse().map(m=>`<tr><td>${new Date(m.date).toLocaleString('pt-BR')}</td><td><strong>${movLabel(m)}</strong></td><td><span class="state-badge ${m.type==='entrada'?'good':'low'}">${m.type==='entrada'?'Entrada':'Saída'}</span></td><td>${number(m.quantity)}</td><td>${escape(m.note||'—')}</td></tr>`).join(''):'<tr><td colspan="5">Nenhuma movimentação registrada.</td></tr>'; }
  function openProduct(id){$('product-form').reset(); const p=data.products.find(x=>x.id===id);$('product-dialog-title').textContent=p?'Editar produto':'Novo produto';$('product-id').value=p?.id??'';$('input-name').value=p?.name??'';$('input-sku').value=p?.sku??'';fillCategories();$('input-category').value=p?.category??CATEGORIES[0];$('input-price').value=p?.price??'';$('input-stock').value=p?.stock??'';$('input-stock').readOnly=!!p;$('stock-hint').classList.toggle('hidden',!p);$('product-dialog').showModal();}
  function saveProduct(event){event.preventDefault();const id=Number($('product-id').value); const name=$('input-name').value.trim(),sku=$('input-sku').value.trim(),category=$('input-category').value,price=cents($('input-price').value),stock=Number($('input-stock').value);if(!name||!sku||!Number.isFinite(price)||price<0||!Number.isInteger(stock)||stock<0){notify('Revise os campos do produto.');return;}if(data.products.some(x=>x.id!==id&&x.sku.toLowerCase()===sku.toLowerCase())){notify('Já existe um produto com este código (SKU).');return;}if(id){const p=data.products.find(x=>x.id===id);if(p){p.name=name;p.sku=sku;p.category=category;p.price=price;}}else{data.products.push({id:data.nextProductId++,name,sku,category,price,stock,active:true});}persist();fillCategories();render();$('product-dialog').close();notify(id?'Produto atualizado.':'Produto cadastrado.');}
  function removeProduct(id){const p=data.products.find(x=>x.id===id);if(!p)return;if(!confirm(`Excluir definitivamente "${p.name}"?\n\nO histórico de movimentações continua mostrando o nome do produto. Para apenas tirar o produto de uso, cancele e escolha Inativar.`))return;data.products=data.products.filter(x=>x.id!==id);persist();fillCategories();render();notify('Produto excluído.');}
  function toggleActive(id){const p=data.products.find(x=>x.id===id);if(!p)return;p.active=!isActive(p);persist();render();notify(p.active?'Produto reativado.':'Produto inativado: some dos indicadores e das movimentações.');}
  function openMovement(){const active=data.products.filter(isActive);if(!active.length){notify('Não há produto ativo para movimentar.');return;}$('movement-form').reset();$('move-product').innerHTML=active.map(p=>`<option value="${p.id}">${escape(p.name)} · ${escape(p.sku)}</option>`).join('');$('movement-dialog').showModal();}
  function saveMovement(event){event.preventDefault();const id=Number($('move-product').value),type=$('move-type').value,quantity=Number($('move-quantity').value),note=$('move-note').value.trim(),p=data.products.find(x=>x.id===id);if(!p||!Number.isInteger(quantity)||quantity<1){notify('Verifique os dados da movimentação.');return;}if(!isActive(p)){notify('Produto inativo não pode ser movimentado.');return;}if(type==='saida'&&quantity>p.stock){notify('A quantidade solicitada supera o estoque disponível.');return;}if(type==='entrada')p.stock+=quantity;else p.stock-=quantity;data.movements.push({id:Math.max(0,...data.movements.map(m=>m.id))+1,productId:p.id,product:p.name,type,quantity,note,date:new Date().toISOString()});persist();render();$('movement-dialog').close();notify('Movimentação registrada com sucesso.');}
  const csvText = v => { const s=String(v); return /^[=+\-@\t\r]/.test(s) ? "'"+s : s; };
  const csvPrice = n => Number(n).toFixed(2).replace('.',',');
  function exportCsv(){const header=['Código','Nome','Categoria','Preço','Estoque','Situação'];const lines=filtered().map(p=>[csvText(p.sku),csvText(p.name),csvText(p.category),csvPrice(p.price),p.stock,isActive(p)?'Ativo':'Inativo']); const csv=[header,...lines].map(a=>a.map(value=>'"'+String(value).replace(/"/g,'""')+'"').join(';')).join('\r\n');const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='stocklab-produtos.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),500);notify('Exportação concluída.');}
  document.querySelectorAll('.nav-link').forEach(b=>b.addEventListener('click',()=>tab(b.dataset.tab)));
  document.querySelectorAll('[data-open-tab]').forEach(b=>b.addEventListener('click',()=>tab(b.dataset.openTab)));
  document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>$(b.dataset.close).close()));
  $('add-btn').addEventListener('click',()=>openProduct());$('product-form').addEventListener('submit',saveProduct);
  $('product-table').addEventListener('click',e=>{const edit=e.target.closest('[data-edit]'),toggle=e.target.closest('[data-toggle]'),remove=e.target.closest('[data-remove]');if(edit)openProduct(Number(edit.dataset.edit));if(toggle)toggleActive(Number(toggle.dataset.toggle));if(remove)removeProduct(Number(remove.dataset.remove));});
  $('search-input').addEventListener('input',renderProducts);$('category-filter').addEventListener('change',renderProducts);
  $('move-btn').addEventListener('click',openMovement);$('movement-form').addEventListener('submit',saveMovement);
  $('export-btn').addEventListener('click',exportCsv);
  $('reset-btn').addEventListener('click',()=>{if(confirm('Restaurar os dados iniciais da demonstração? As alterações feitas neste navegador serão perdidas.')){data=initialData();persist();$('search-input').value='';fillCategories();$('category-filter').value='';render();notify('Dados da demonstração restaurados.');}});
  $('login-form').addEventListener('submit',login);$('logout-btn').addEventListener('click',logout);
  fillCategories();render();
  const savedUser=getSession();if(savedUser)showApp(savedUser);else showLogin();
})();
