'use strict';
const $=s=>document.querySelector(s),app=$('#app');
const CATS=['Alimentação','Mercado','Combustível','Manutenção do veículo','Seguro/IPVA','Pedágio/Estacionamento','Moradia','Contas','Saúde','Lazer','Compras','Outros'];
const VEIC=CATS.slice(2,6),CRED='Cartão de crédito',FORMAS=['Pix','Dinheiro',CRED,'Cartão de débito','Boleto','Outros'];
const LOJAS=['d','k','c']; // despesas, km manual, cartões
let db,D=[],K=[],C=[],cents=0,editId=null,diaSel=null,mesSel=null,busca='',aberto=null;

// Banco de dados (IndexedDB)
const abrir=()=>new Promise((ok,no)=>{const r=indexedDB.open('wolff',1);r.onupgradeneeded=()=>LOJAS.forEach(s=>r.result.createObjectStore(s,{keyPath:'id'}));r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=(lojas,fn)=>new Promise((ok,no)=>{const t=db.transaction(lojas,'readwrite');t.oncomplete=ok;t.onabort=()=>no(t.error);try{fn(s=>t.objectStore(s))}catch(e){t.abort();no(e)}});
const todos=s=>new Promise((ok,no)=>{const r=db.transaction(s).objectStore(s).getAll();r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function carregar(){[D,K,C]=await Promise.all(LOJAS.map(todos));D.sort((a,b)=>b.data.localeCompare(a.data)||b.criado-a.criado)}
async function gravar(s,o){await tx([s],g=>g(s).put(o));await carregar()}
async function apagar(s,id){await tx([s],g=>g(s).delete(id));await carregar()}

// Utilidades
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const hoje=()=>iso(new Date());
const br=s=>s.split('-').reverse().join('/'),mesBr=m=>br(m);
const R$=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const num=n=>n.toLocaleString('pt-BR');
const soma=a=>a.reduce((t,e)=>t+e.v,0);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const norm=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
const de=p=>D.filter(e=>e.data.startsWith(p));
const fimMes=(a,m)=>new Date(a,m,0).getDate();
function maisMeses(s,k){const[a,m,d]=s.split('-').map(Number);return iso(new Date(a,m-1+k,Math.min(d,fimMes(a,m+k))))}
function aviso(t){const a=$('#aviso');a.textContent=t;a.className='on';clearTimeout(a.t);a.t=setTimeout(()=>a.className='',2800)}

// Parcelas: só controlam o pagamento, nunca somam de novo nos gastos
function parcelas(e){if(e.forma!==CRED&&e.n<2)return[];const b=Math.floor(e.v/e.n);
 return Array.from({length:e.n},(_,i)=>({i,v:i?b:e.v-b*(e.n-1),venc:maisMeses(e.venc,i),paga:e.pagas.includes(i)}))}
function sugerirVenc(data,banco){const c=C.find(c=>norm(c.nome)===norm(banco.trim()));if(!c)return maisMeses(data,1);
 const meses=(+data.slice(8)>=c.fech?1:0)+(c.venc<=c.fech?1:0),[a,m]=maisMeses(data.slice(0,8)+'01',meses).split('-').map(Number);
 return iso(new Date(a,m-1,Math.min(c.venc,fimMes(a,m))))}

// Quilometragem
const kms=()=>[...K.map(k=>({...k,manual:true,org:'Registro manual'})),...D.filter(e=>e.km!=null).map(e=>({id:e.id,data:e.data,km:e.km,criado:e.criado,org:e.nome}))].sort((a,b)=>a.data.localeCompare(b.data)||a.criado-b.criado);
function kmOk(km,data,fora){const u=kms().filter(k=>k.data<=data&&k.id!==fora).pop();
 return!u||km>=u.km||confirm(`Atenção: ${num(km)} km é MENOR que o último registro (${num(u.km)} km em ${br(u.data)}). Salvar mesmo assim?`)}

// Peças de tela
const IC={inicio:'M3 11l9-8 9 8v10H3z',dias:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4',novo:'M12 5v14M5 12h14',km:'M4 17v-5l2-6h12l2 6v5zM4 12h16M7 17v3M17 17v3',cartoes:'M3 6h18v12H3zM3 10h18',rel:'M5 20v-8M12 20V4M19 20v-11',reg:'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5',dados:'M12 3v12M7 10l5 5 5-5M4 21h16'};
const ic=n=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const opts=(a,v)=>a.map(o=>`<option value="${o}"${o===v?' selected':''}>${o||'Escolha…'}</option>`).join('');
const bt=(a,id,t)=>`<button type="button" data-a="${a}" data-id="${esc(id)}">${t}</button>`;
const vazio=t=>`<p class="vazio">${t}</p>`;
const item=e=>`<div class="row"><div><b>${esc(e.nome)}</b><small>${br(e.data)}, ${esc(e.cat)}, ${esc(e.forma)}${e.banco?' '+esc(e.banco):''}${e.n>1?`, ${e.n}x`:''}${e.km!=null?`, ${num(e.km)} km`:''}${e.obs?'<br>'+esc(e.obs):''}</small></div><div class="dir"><b>${R$(e.v)}</b><span>${bt('editar',e.id,'Editar')}${bt('excluir',e.id,'Excluir')}</span></div></div>`;
const lista=a=>a.map(item).join('')||vazio('Nenhuma despesa aqui. Toque em + para cadastrar.');
const bloco=(t,h)=>`<section class="card"><h2>${t}</h2>${h}</section>`;
const grupo=(a,fn)=>Object.entries(a.reduce((g,e)=>(g[fn(e)]=(g[fn(e)]||0)+e.v,g),{}));
const porValor=g=>g.sort((a,b)=>b[1]-a[1]),porChave=g=>g.sort((a,b)=>a[0].localeCompare(b[0]));
function barras(g,rot=x=>x){const max=Math.max(1,...g.map(x=>x[1]));return g.map(([k,v])=>`<div class="bar"><span>${esc(rot(k))}</span><b>${R$(v)}</b><i style="width:${v/max*100}%"></i></div>`).join('')||vazio('Sem dados no período.')}
function resultados(){const q=norm(busca),a=D.filter(e=>norm([e.nome,e.cat,e.forma,e.banco,e.obs,br(e.data),R$(e.v),e.km].join(' ')).includes(q));
 return`<p><b>${a.length} registro(s), total ${R$(soma(a))}</b></p>`+lista(a)}

const doDia=d=>`<div class="visor"><small>Total de ${br(d)}</small>${R$(soma(de(d)))}</div><div>${lista(D.filter(e=>e.data===d))}</div>`;
function relatorio(m){const a=m.slice(0,4),M=de(m),A=de(a),eV=e=>VEIC.includes(e.cat),V=M.filter(eV),meses=porChave(grupo(A,e=>e.data.slice(0,7)));
 const t=soma(M),ant=soma(de(maisMeses(m+'-01',-1).slice(0,7))),p=ant?Math.round((t-ant)/ant*100):null,h=kms(),rod=h.reduce((s,k,i)=>s+(i&&k.data.startsWith(m)?Math.max(0,k.km-h[i-1].km):0),0);let ac=0;
 return`<section class="card"><div class="duo"><div><small>Total do mês</small><b>${R$(t)}</b></div><div><small>Contra o mês anterior</small><b>${p===null?'sem dados':(p>0?'+':'')+p+'%'}</b></div></div></section>`
 +bloco('Gastos diários',barras(porChave(grupo(M,e=>e.data)),br))+bloco('Gastos mensais de '+a,barras(meses,mesBr))
 +bloco('Gastos anuais',barras(porChave(grupo(D,e=>e.data.slice(0,4)))))+bloco('Por categoria no mês',barras(porValor(grupo(M,e=>e.cat))))
 +bloco('Por forma de pagamento no mês',barras(porValor(grupo(M,e=>e.forma))))
 +bloco('Veículo',`<p>Mês: <b>${R$(soma(V))}</b>, ${num(rod)} km rodados<br>Ano: <b>${R$(soma(A.filter(eV)))}</b></p>`+barras(porValor(grupo(V,e=>e.cat))))
 +bloco('Evolução acumulada em '+a,barras(meses.map(([k,v])=>[k,ac+=v]),mesBr))}

const telas={
inicio(){const h=hoje();return`<div class="visor"><small>Gasto hoje, ${br(h)}</small>${R$(soma(de(h)))}</div>
<div class="card duo"><div><small>Gasto no mês</small><b>${R$(soma(de(h.slice(0,7))))}</b></div><div><small>Gasto no ano</small><b>${R$(soma(de(h.slice(0,4))))}</b></div></div>
<a class="btn" href="#novo">Nova despesa</a>
<div class="atalhos">${[['dias','Gastos diários'],['km','Veículo'],['cartoes','Cartões'],['rel','Relatórios'],['reg','Pesquisar'],['dados','Backup e Excel']].map(([r,t])=>`<a href="#${r}">${ic(r)}${t}</a>`).join('')}</div>
${bloco('Últimas compras',lista([...D].sort((a,b)=>b.criado-a.criado).slice(0,5)))}`},
novo(){const e=D.find(x=>x.id===editId)||{data:hoje(),forma:'Pix',cat:'',n:1};cents=e.v||0;
 const bancos=[...new Set([...C.map(c=>c.nome),...D.map(x=>x.banco)].filter(Boolean))];
 const dl=(id,a)=>`<datalist id="${id}">${a.map(n=>`<option value="${esc(n)}">`).join('')}</datalist>`;
 return`<form id="f" class="card"><output class="visor" id="visor">${R$(cents)}</output>
<div class="teclas">${['1','2','3','4','5','6','7','8','9','00','0','⌫'].map(t=>`<button type="button" data-a="tecla" data-t="${t}">${t}</button>`).join('')}</div>
<label>Produto ou despesa<input name="nome" required list="nomes" autocomplete="off" value="${esc(e.nome)}"></label>${dl('nomes',[...new Set(D.map(x=>x.nome))])}
<label>Categoria<select name="cat" required>${opts(['',...CATS],e.cat)}</select></label>
<div class="duo"><label>Forma de pagamento<select name="forma">${opts(FORMAS,e.forma)}</select></label><label>Banco ou cartão<input name="banco" list="bancos" value="${esc(e.banco)}"></label></div>${dl('bancos',bancos)}
<div class="duo"><label>Pagamento<select name="tipo"><option value="v">À vista</option><option value="p"${e.n>1?' selected':''}>Parcelado</option></select></label><label>Parcelas<input name="n" type="number" min="1" max="72" value="${e.n}"></label></div>
<label id="lv">1º vencimento<input name="venc" type="date" value="${e.venc||''}"${e.venc?' data-manual="1"':''}></label>
<div class="duo"><label>Data da compra<input name="data" type="date" required value="${e.data}"></label><label>KM do veículo<input name="km" type="number" min="0" inputmode="numeric" placeholder="opcional" value="${e.km??''}"></label></div>
<label>Observações<textarea name="obs" rows="2">${esc(e.obs)}</textarea></label>
<button class="btn">${editId?'SALVAR ALTERAÇÕES':'REGISTRAR COMPRA'}</button></form>`},
dias(){const d=diaSel||hoje(),g=grupo(D,e=>e.data);
 return`<section class="card"><label>Consultar data<input type="date" id="dia" value="${d}"></label><div id="rd" class="pilha">${doDia(d)}</div></section>
${bloco('Todos os dias',porChave(g).reverse().map(([k,v])=>`<button class="row" data-a="dia" data-id="${k}"><span>${br(k)}</span><b>${R$(v)}</b></button>`).join('')||vazio('Nada registrado ainda.'))}`},
km(){const h=kms(),u=h.at(-1);return`<div class="visor"><small>KM atual</small>${u?num(u.km)+' km':'Sem registro'}</div>
<form id="fk" class="card"><div class="duo"><label>Data<input name="data" type="date" required value="${hoje()}"></label><label>KM atual<input name="km" type="number" min="0" required inputmode="numeric"></label></div><button class="btn">Salvar KM</button></form>
${bloco('Histórico',h.map((k,i)=>{const a=h[i-1],dif=a?k.km-a.km:null;return`<div class="row"><div><b>${br(k.data)}: ${num(k.km)} km</b><small>KM anterior: ${a?num(a.km):'nenhum'}<br>${esc(k.org)}</small></div><div class="dir"><b class="${dif<0?'alerta':''}">${dif===null?'Início':(dif<0?'⚠ ':'+')+num(dif)+' km'}</b>${k.manual?bt('delkm',k.id,'Excluir'):bt('editar',k.id,'Editar')}</div></div>`}).reverse().join('')||vazio('Informe o primeiro KM acima.'))}`},
cartoes(){const comp=D.map(e=>({e,p:parcelas(e)})).filter(x=>x.p.length),pend=comp.flatMap(({e,p})=>p.filter(x=>!x.paga).map(x=>({...x,quem:e.banco||e.forma})));
 return`<div class="visor"><small>Saldo a pagar</small>${R$(soma(pend))}</div>
${bloco('Por cartão ou banco',barras(porValor(grupo(pend,x=>x.quem))))}
${bloco('Por mês de vencimento',barras(porChave(grupo(pend,x=>x.venc.slice(0,7))),mesBr))}
${bloco('Compras no cartão e parceladas','<small>Toque na compra para ver as parcelas. Elas não somam de novo nos seus gastos.</small>'+(comp.map(({e,p})=>{const ab=p.filter(x=>!x.paga);return`<details${e.id===aberto?' open':''}><summary><b>${esc(e.nome)}</b>, total ${R$(e.v)}<small>${p.length-ab.length} de ${p.length} pagas, falta ${R$(soma(ab))}</small></summary>${p.map(x=>`<div class="row"><span>${x.i+1}/${p.length}, vence ${br(x.venc)}, ${R$(x.v)}${!x.paga&&x.venc<hoje()?' <b class="alerta">Vencida</b>':''}</span><button data-a="pagar" data-id="${esc(e.id)}" data-i="${x.i}" class="${x.paga?'on':''}">${x.paga?'Paga ✓':'Marcar paga'}</button></div>`).join('')}</details>`}).join('')||vazio('Nenhuma compra no cartão ou parcelada.')))}
${bloco('Meus cartões',C.map(c=>`<div class="row"><div><b>${esc(c.nome)}</b><small>Fecha dia ${+c.fech}, vence dia ${+c.venc}</small></div>${bt('delcartao',c.id,'Excluir')}</div>`).join('')+`<form id="fc"><label>Nome do cartão<input name="nome" required></label><div class="duo"><label>Dia do fechamento<input name="fech" type="number" min="1" max="31" required></label><label>Dia do vencimento<input name="venc" type="number" min="1" max="31" required></label></div><button class="btn">Salvar cartão</button></form>`)}`},
rel(){const m=mesSel||hoje().slice(0,7);return`<section class="card"><label>Mês analisado<input type="month" id="mes" value="${m}"></label></section><div id="rr" class="pilha">${relatorio(m)}</div>`},
reg(){return`<section class="card"><input id="busca" type="search" placeholder="Buscar nome, categoria, banco, data…" value="${esc(busca)}"><div id="res">${resultados()}</div></section>`},
dados(){let u;try{u=localStorage.getItem('wolffBackup')}catch{}return`<section class="card"><p>Seus dados ficam <b>somente neste aparelho</b>. Faça backup toda semana.</p><small>Último backup: ${u?br(u):'nunca'}</small><button class="btn" data-a="backup">Fazer backup (JSON)</button><button class="btn" data-a="csv">Exportar para Excel (CSV)</button><label>Restaurar backup<input type="file" id="arq" accept=".json,application/json"></label></section>`}
};

const rota=()=>telas[location.hash.slice(1)]?location.hash.slice(1):'inicio';
function render(){const r=rota();app.innerHTML=telas[r]();document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('at',a.hash==='#'+r));ajustar()}
function ajustar(){const f=$('#f');if(!f)return;const p=f.tipo.value==='p';f.n.disabled=!p;
 if(!p)f.n.value=1;else if(+f.n.value<2)f.n.value=2;
 const usa=p||f.forma.value===CRED;$('#lv').hidden=!usa;
 if(usa&&!f.venc.dataset.manual)f.venc.value=sugerirVenc(f.data.value||hoje(),f.banco.value)}

async function registrar(f){
 const nome=f.nome.value.trim(),data=f.data.value,forma=f.forma.value,banco=f.banco.value.trim();
 if(!cents)return aviso('Digite o valor da compra');if(!nome)return aviso('Digite o nome da despesa');
 const ant=D.find(x=>x.id===editId),km=f.km.value===''?null:Math.round(+f.km.value);
 if(km!==null&&(ant?.km!==km||ant.data!==data)&&!kmOk(km,data,editId))return;
 const n=f.tipo.value==='p'?Math.min(72,Math.max(2,Math.round(+f.n.value))):1,usa=n>1||forma===CRED;
 f.querySelector('.btn').disabled=true;
 await gravar('d',{id:editId||uid(),criado:ant?.criado||Date.now(),data,nome,cat:f.cat.value,v:cents,km,forma,banco,n,venc:usa?(f.venc.dataset.manual&&f.venc.value)||sugerirVenc(data,banco):'',pagas:(ant?.pagas||[]).filter(i=>i<n),obs:f.obs.value.trim()});
 aviso(ant?'Alterações salvas':'Compra registrada: '+R$(cents));editId=null;
 if(ant)location.hash='reg';else{render();scrollTo(0,0)}}

// Arquivos: no iPhone abre a folha de compartilhar; no computador, baixa
async function baixar(nome,texto,type){const f=new File([texto],nome,{type});
 if(/iPhone|iPad/.test(navigator.userAgent)&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return true}catch(e){if(e.name==='AbortError')return false}}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=nome;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);return true}
function csv(){const cel=s=>'"'+String(s??'').replace(/^(?=[=+\-@])/,"'").replace(/"/g,'""')+'"',dec=c=>(c/100).toFixed(2).replace('.',',');
 const L=[['Data','Nome','Categoria','Valor','KM','Forma','Banco/Cartão','Parcelas','Parcelas pagas','Saldo a pagar','Observações'],...D.map(e=>[br(e.data),e.nome,e.cat,dec(e.v),e.km,e.forma,e.banco,e.n,e.pagas.length,dec(soma(parcelas(e).filter(x=>!x.paga))),e.obs])];
 baixar(`wolff-${hoje()}.csv`,'\uFEFF'+L.map(l=>l.map(cel).join(';')).join('\r\n'),'text/csv')}
async function restaurar(arq){try{
 const j=JSON.parse(await arq.text()),s=x=>typeof x==='string',i=Number.isInteger,dt=x=>/^\d{4}-\d\d-\d\d$/.test(x);
 const ok=j.app==='wolff'&&LOJAS.every(l=>Array.isArray(j[l])&&j[l].every(o=>s(o.id)))
  &&j.d.every(e=>dt(e.data)&&s(e.nome)&&s(e.cat)&&s(e.forma)&&s(e.banco)&&i(e.v)&&i(e.n)&&e.n>0&&e.n<=72&&Array.isArray(e.pagas)&&(e.km===null||i(e.km))&&(e.n>1||e.forma===CRED?dt(e.venc):true))
  &&j.k.every(k=>dt(k.data)&&i(k.km))&&j.c.every(c=>s(c.nome)&&i(c.fech)&&i(c.venc));
 if(!ok)throw 0;
 if(!confirm(`Substituir TODOS os dados deste aparelho pelo backup (${j.d.length} despesas)?`))return;
 await tx(LOJAS,g=>LOJAS.forEach(l=>{g(l).clear();j[l].forEach(o=>g(l).put(o))}));
 await carregar();render();aviso('Backup restaurado')
}catch{aviso('Arquivo inválido. Escolha um backup .json do WOLFF.')}}

const acoes={
 tecla(b){const t=b.dataset.t;cents=t==='⌫'?Math.floor(cents/10):Math.min(cents*(t==='00'?100:10)+ +t,9999999999);$('#visor').textContent=R$(cents)},
 editar(b){editId=b.dataset.id;if(rota()==='novo')render();else location.hash='novo'},
 async excluir(b){const e=D.find(x=>x.id===b.dataset.id);if(confirm(`Excluir "${e.nome}" (${R$(e.v)})?`)){await apagar('d',e.id);render();aviso('Despesa excluída')}},
 dia(b){diaSel=b.dataset.id;render();scrollTo(0,0)},
 async pagar(b){const e=D.find(x=>x.id===b.dataset.id),i=+b.dataset.i;e.pagas=e.pagas.includes(i)?e.pagas.filter(x=>x!==i):[...e.pagas,i];aberto=e.id;await gravar('d',e);render()},
 async delkm(b){if(confirm('Excluir este registro de KM?')){await apagar('k',b.dataset.id);render()}},
 async delcartao(b){if(confirm('Excluir este cartão? As compras continuam salvas.')){await apagar('c',b.dataset.id);render()}},
 async backup(){if(await baixar(`wolff-backup-${hoje()}.json`,JSON.stringify({app:'wolff',v:1,d:D,k:K,c:C}),'application/json')){try{localStorage.setItem('wolffBackup',hoje())}catch{}render()}},
 csv
};
addEventListener('click',ev=>{const b=ev.target.closest('[data-a]');if(b)return acoes[b.dataset.a](b);
 if(ev.target.closest('a[href="#novo"]')){editId=null;if(rota()==='novo')render()}});
addEventListener('submit',async ev=>{ev.preventDefault();const f=ev.target;try{
 if(f.id==='f')return await registrar(f);
 if(f.id==='fk'){const km=Math.round(+f.km.value);if(!kmOk(km,f.data.value))return;await gravar('k',{id:uid(),data:f.data.value,km,criado:Date.now()});aviso('KM registrado')}
 else{await gravar('c',{id:uid(),nome:f.nome.value.trim(),fech:Math.round(+f.fech.value),venc:Math.round(+f.venc.value)});aviso('Cartão salvo')}
 render()}catch{aviso('Não foi possível salvar. Verifique o espaço do aparelho.')}});
addEventListener('change',ev=>{const t=ev.target;
 if(t.id==='dia'){diaSel=t.value;$('#rd').innerHTML=doDia(diaSel||hoje())}else if(t.id==='mes'){mesSel=t.value;$('#rr').innerHTML=relatorio(mesSel||hoje().slice(0,7))}else if(t.id==='arq'){if(t.files[0])restaurar(t.files[0])}
 else if(t.form?.id==='f'){if(t.name==='venc')t.dataset.manual=1;
  if(t.name==='nome'&&!t.form.cat.value){const a=D.find(e=>e.nome===t.value);if(a)t.form.cat.value=a.cat}ajustar()}});
addEventListener('input',ev=>{if(ev.target.id==='busca'){busca=ev.target.value;$('#res').innerHTML=resultados()}});
addEventListener('keydown',ev=>{if(rota()==='novo'&&!ev.target.closest('input,select,textarea')&&/^(\d|Backspace)$/.test(ev.key)){ev.preventDefault();acoes.tecla({dataset:{t:ev.key==='Backspace'?'⌫':ev.key}})}});
addEventListener('hashchange',()=>{if(rota()!=='novo')editId=null;diaSel=null;aberto=null;render();scrollTo(0,0)});
// Virada do dia com o app aberto
let atual=hoje();
function virada(){if(hoje()===atual)return;const velho=atual;atual=hoje();const f=$('#f');
 if(f){if(!editId&&f.data.value===velho){f.data.value=atual;ajustar()}}else{diaSel=null;render()}}
setInterval(virada,30000);document.addEventListener('visibilitychange',virada);

$('nav').innerHTML=[['inicio','Início'],['dias','Diário'],['novo','Nova'],['km','Veículo'],['cartoes','Cartões']].map(([r,t])=>`<a href="#${r}">${ic(r)}${t}</a>`).join('');
(async()=>{db=await abrir();await carregar();render();navigator.storage?.persist?.();navigator.serviceWorker?.register('sw.js')})()
 .catch(()=>app.innerHTML='<p>Não foi possível abrir o armazenamento. Saia da navegação privada e recarregue.</p>');
