import {icon} from './icons.js?v=8';
import {firebaseConfig} from './config.js';
import {today,key,add,parseDate,diff,weekStart,fmt,role,tasks,visibleTasks,resolved,categories,periods,nowPeriod,specials,planned,adults,other,clock,range,absences,validateChange,changeLabel} from './routine.js?v=8';
const $=s=>document.querySelector(s), app=$('#app'), modal=$('#modal');
const safe=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const personClass=n=>n==='Alefy'?'alefy':n==='Medley'?'medley':'both';
let filtersOpen=false;
let rolesExpanded=localStorage.getItem('nr-roles-expanded')==='true';
let selected=today(), view='hoje', who=['Alefy','Medley','Ambos'].includes(localStorage.getItem('nr-profile'))?localStorage.getItem('nr-profile'):'Ambos',
 period=nowPeriod(), category='all', display='pending', checks={}, daysCache={}, authorized=false, authReady=false, user=null, firebase=null,
 status='Conectando…', unsub=null, rangeId='', listenGeneration=0, authGeneration=0, loginError='', activeTask=null, writeVersion=0;
const isToday=d=>key(d)===key(today());
const cache=d=>daysCache[key(d)]||{};
const listFor=d=>visibleTasks(d,cache(d),who);
const labelDate=d=>fmt(d,{weekday:'long',day:'numeric',month:'long'});
function avatar(n){return `<span class="person-dot ${personClass(n)}">${icon(n==='Ambos'?'users':'user')}</span>`}
function tag(n,small=false){return `<span class="person ${personClass(n)} ${small?'mini-person':''}"${small?` title="${safe(n)}" aria-label="${safe(n)}"`:''}>${avatar(n)}${small?'':safe(n)}</span>`}
function catIcon(c){return `<span class="category-icon ${c}" aria-hidden="true">${icon(categories[c].icon)}</span>`}
function controls(kind='day'){return `<div class="date-controls"><button class="icon-button" data-${kind==='month'?'month':'shift'}="${kind==='week'?-7:-1}" aria-label="${kind==='day'?'Dia':kind==='week'?'Semana':'Mês'} anterior">${icon("left")}</button>${view==='hoje'&&isToday(selected)?`<button class="today-button" data-act="agenda">Ver agenda ${icon('chevronDown')}</button>`:'<button class="today-button" data-today>Hoje</button>'}<button class="icon-button" data-${kind==='month'?'month':'shift'}="${kind==='week'?7:1}" aria-label="Próximo ${kind==='day'?'dia':kind==='week'?'semana':'mês'}">${icon("right")}</button></div>`}
function profileBar(){return `<div class="filter-person" aria-label="Filtrar por pessoa">${['Ambos','Alefy','Medley'].map(p=>`<button class="${who===p?'selected':''}" data-profile="${p}" aria-pressed="${who===p}">${avatar(p)}${p==='Ambos'?'Nós dois':p}</button>`).join('')}</div>`}
function weekStrip(){
 const start=weekStart(selected);
 return `<div class="week-strip" aria-label="Dias da semana">${Array.from({length:7},(_,i)=>{
  const date=add(start,i),active=key(date)===key(selected);
  return `<button data-date="${key(date)}" aria-label="${labelDate(date)}" aria-pressed="${active}" class="${active?'selected':''} ${isToday(date)?'today':''}"><span>${cap(fmt(date,{weekday:'short'}).replace('.',''))}</span><b>${date.getDate()}</b></button>`
 }).join('')}</div>`
}
function heading(title,desc,kind){
 const daily=view==='hoje';
 return `<div class="page-heading ${daily?'daily':''}"><div class="heading-copy"><h1>${title}</h1><p>${desc}</p></div>${controls(kind)}${daily?'<div class="house" aria-hidden="true"></div>':''}</div>
 <div class="toolbar">${daily?weekStrip():''}${profileBar()}</div>`
}
function taskCard(t,highlight=false){
 const state=checks[t.id],c=categories[t.category],done=state===true,skip=state==='skipped';
 return `<article class="task-card ${t.category} ${highlight?'highlight':''} ${done?'complete':''} ${skip?'skipped':''}">
 <button class="task-content" data-detail="${t.id}" aria-label="${safe(t.title)}, ${safe(t.time)}, ${c.name}, ${t.owner}. Abrir detalhes">
 ${catIcon(t.category)}
 <span class="task-copy"><span class="task-meta">${c.name}${t.medicine?' · Maitê':''}${highlight?'<span class="now-label">Agora</span>':''}</span>
 <strong class="task-name">${safe(t.title)}</strong>
 <span class="task-bottom"><span class="task-time">${safe(t.time)}</span>${tag(t.owner)}${t.optional||skip?`<span class="optional">${skip?'Dispensada':'Se necessário'}</span>`:''}</span>${renderChanges(t)}${givenNote(t)}</span></button>
 <button class="task-check" data-task="${t.id}" aria-label="${done?'Desmarcar':'Concluir'} ${safe(t.title)}" aria-pressed="${done}">${done?icon('check'):skip?icon('minus'):''}</button></article>`
}
function roleCard(){
 const list=tasks(selected,checks);
 return `<section class="surface roles-card"><div class="section-title"><h2><button class="role-toggle" data-act="toggle-roles" aria-expanded="${rolesExpanded}">Divisão do dia ${icon('chevronDown')}</button></h2><button class="swap-button" data-act="roles">${icon('swap')} Trocar</button></div>
 <div class="role-mini-grid">${adults.map(name=>`<button class="${personClass(name)}" data-act="toggle-roles" aria-expanded="${rolesExpanded}">${tag(name)}<span>${activitySummary(selected,name)}</span></button>`).join('')}</div>
 ${rolesExpanded?`<div class="role-breakdown">${list.map(t=>`<button data-detail="${t.id}"><small>${clock(t.minute)}</small><span>${safe(t.title)}${renderChanges(t)}${givenNote(t)}</span>${tag(t.owner)}</button>`).join('')}</div>`:''}
 ${dayActions()}</section>`
}
function selectField(label,id,value,options,ico){return `<label class="filter-field"><span>${label}</span><span class="select-shell">${icon(ico)}<select data-filter="${id}" aria-label="${label}">${options.map(([id,n])=>`<option value="${id}" ${value===id?'selected':''}>${safe(n)}</option>`).join('')}</select>${icon('chevronDown')}</span></label>`}
function focusTask(list){if(!isToday(selected)||period!==nowPeriod()||display!=='pending'||category!=='all')return null;const m=new Date().getHours()*60+new Date().getMinutes();return list.filter(t=>!t.optional&&t.minute<=m&&m-t.minute<30).at(-1)||null}
function dayView(){
 const list=listFor(selected),p=periods.find(x=>x.id===period)||{name:'Dia inteiro',range:'00h–24h'};
 const current=list.filter(t=>(period==='all'||t.period===period||t.changes.some(c=>c.from<({madrugada:420,'manhã':720,tarde:1080,noite:1440})[period]&&c.until>({madrugada:0,'manhã':420,tarde:720,noite:1080})[period]))&&(category==='all'||t.category===category));
 const shown=current.filter(t=>display==='all'||(display==='pending'?!resolved(checks[t.id]):resolved(checks[t.id]))),focus=focusTask(shown);
 const title=isToday(selected)?'Hoje':cap(fmt(selected,{weekday:'long'}));
 const desc=cap(isToday(selected)?labelDate(selected):fmt(selected,{day:'numeric',month:'long'}));
 return `${heading(title,desc,'day')}<div class="dashboard">
 ${roleCard()}
 <section class="agenda">
 <div class="agenda-head"><h2>Agenda</h2>
  <div class="quick-periods"><button data-act="now" class="quick-period ${isToday(selected)&&period===nowPeriod()?'active':''}">${icon('clock')} Agora</button><button data-period="all" class="quick-period ${period==='all'?'active':''}" aria-pressed="${period==='all'}">${icon('calendarDay')} Dia inteiro</button></div>
 </div>
 <div class="period-grid">${periods.map(x=>`<button data-period="${x.id}" class="period-button ${period===x.id?'active':''}" aria-pressed="${period===x.id}"><span class="period-icon">${icon(x.icon)}</span><strong>${x.name}</strong><small>${x.range}</small>${isToday(selected)&&nowPeriod()===x.id?'<span class="live-dot" aria-label="Período atual"></span>':''}</button>`).join('')}</div>
 <div class="task-section-head"><h3>${category==='all'?p.name:categories[category].name} <span>· ${shown.length} ${shown.length===1?'tarefa':'tarefas'}</span></h3><button class="filters-toggle" data-act="filters" aria-expanded="${filtersOpen}" aria-controls="filters">${icon('filter')} ${display==='done'?'Resolvidas':display==='all'?'Todas':'Filtros'}${category!=='all'||display!=='pending'?'<i></i>':''}</button></div>
 <div class="task-filters" id="filters" ${filtersOpen?'':'hidden'}>
 ${selectField('Categoria','category',category,[['all','Todas as áreas'],...Object.entries(categories).map(([id,c])=>[id,c.name])],category==='all'?'grid':categories[category].icon)}
 ${selectField('Exibir','display',display,[['pending','Pendentes'],['all','Todas'],['done','Resolvidas']],'filter')}
 </div>
 <div class="tasks">${shown.length?shown.map((t,i)=>(period==='all'&&(i===0||shown[i-1].period!==t.period)?'<h3 class="task-group">'+cap(t.period)+'</h3>':'')+taskCard(t,t.id===focus?.id)).join(''):`<div class="empty"><div>${display==='pending'?icon('check'):icon('circle')}</div><h3>${display==='pending'?'Nada pendente aqui':'Nenhuma tarefa nesta seleção'}</h3><p>${display==='pending'?'Aproveitem esse momento ou avancem para outro período.':'Altere o filtro para ver outras tarefas.'}</p><button class="secondary-button" data-display="all">Ver todas deste período</button></div>`}</div>
 </section>
 <aside class="side"><section class="surface"><div class="section-title"><h2>Áreas do dia</h2><button class="text-button" data-view="areas">Ver áreas</button></div>${Object.entries(categories).map(([id,c])=>`<button class="area-row" data-area="${id}">${catIcon(id)}<span><b>${c.name}</b></span>${icon('right')}</button>`).join('')}</section><section class="surface"><h2>Principais horários</h2>${tasks(selected,checks).filter(t=>['alefy-pessoal','medley-pessoal','desacelerar'].includes(t.id)&&checks[t.id]!=='skipped').map(t=>`<div class="time-item"><span>${icon(t.id==='desacelerar'?'moon':'coffee')}</span><div><b>${safe(t.time)}</b><small>${safe(t.title)}</small></div></div>`).join('')}</section></aside></div>`
}
function specialChips(d){return absences(cache(d)).map(a=>`<span class="special absence">${icon('away')}${a.cover} cobre ${a.owner} · ${range(a.minute,a.end)}</span>`).join('')+planIcons(d).filter(s=>s.id!=='absence').map(s=>`<span class="special ${s.id}">${icon(s.icon)} ${s.name}</span>`).join('')}
function weekView(){const start=weekStart(selected), dates=Array.from({length:7},(_,i)=>add(start,i));return `${heading('Semana',(start.getMonth()===add(start,6).getMonth()?start.getDate():fmt(start,{day:'numeric',month:'short'}))+' a '+fmt(add(start,6),{day:'numeric',month:'short',year:'numeric'}),'week')}<div class="week-list">${dates.map(d=>{const r=role(d,cache(d));return `<button class="week-card ${isToday(d)?'is-today':''}" data-date="${key(d)}"><div class="weekday"><span>${fmt(d,{weekday:'short'}).replace('.','')}</span><strong>${d.getDate()}</strong>${isToday(d)?'<i>Hoje</i>':''}</div><div class="week-content"><div class="week-roles">${who==='Ambos'?`<div>${tag(r.A)}<span>${activitySummary(d,r.A)}</span></div><div>${tag(r.B)}<span>${activitySummary(d,r.B)}</span></div>`:`<div>${tag(who)}<span>${activitySummary(d,who)}</span></div>`}</div><div class="specials">${specialChips(d)||'<span class="special neutral">Rotina habitual</span>'}</div></div><span class="chevron">${icon("right")}</span></button>`}).join('')}</div>`}
function monthView(){const first=new Date(selected.getFullYear(),selected.getMonth(),1),end=new Date(first.getFullYear(),first.getMonth()+1,0),offset=(first.getDay()+6)%7,dates=Array.from({length:end.getDate()},(_,i)=>add(first,i));return `${heading('Mês',cap(fmt(first,{month:'long',year:'numeric'})),'month')}<section class="surface month-card"><div class="month-legend">${who==='Ambos'?`<span>${avatar("Alefy")}Alefy · almoço</span><span>${avatar("Medley")}Medley · almoço</span><span>${avatar("Ambos")}Ambos · almoço</span>`:`<span>${avatar(who)}Refeição que ${who} prepara</span>`}</div><div class="month-grid">${['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map(x=>`<div class="weekday-label">${x}</div>`).join('')}${'<div></div>'.repeat(offset)}${dates.map(d=>{const day=tasks(d,cache(d)),r={A:day.find(t=>t.id==='almoco').owner,B:day.find(t=>t.id==='janta').owner};return `<button class="calendar-day ${isToday(d)?'current':''}" data-date="${key(d)}" aria-label="${safe(labelDate(d))}, ${r.A} prepara o almoço, ${r.B} prepara o jantar${planIcons(d).length ? ", "+planIcons(d).map(x=>x.name).join(", ") : ""}"><span class="cal-number">${d.getDate()}</span><span class="cal-role ${personClass(who==='Ambos'?r.A:who)} ${who==='Ambos'?'':'single'}">${avatar(who==='Ambos'?r.A:who)}<span>${who==='Ambos'?r.A:[r.A===who||r.A==='Ambos'?'Almoço':'',r.B===who||r.B==='Ambos'?'Jantar':''].filter(Boolean).join(' + ')||'—'}</span></span><span class="cal-icons">${planIcons(d).map(x=>icon(x.icon)).join('')}</span></button>`}).join('')}</div></section><section class="surface monthly-special"><h2>Agenda especial do mês</h2><div class="month-rule"><span>${icon("trash")}</span><div><b>Coleta de lixo</b><small>Segunda, quarta e sexta</small></div></div><div class="month-rule"><span>${icon("washer")}</span><div><b>Lavanderia</b><small>Quarta e sábado, se necessário e com sol</small></div></div><div class="month-rule"><span>${icon("church")}</span><div><b>Cultos</b><small>Quarta 19h30 · domingo 18h30</small></div></div><div class="month-rule"><span>${icon("brush")}</span><div><b>Banheiro e faxina</b><small>Sábados · geladeira, fogão, quartos/sala, teto e detalhes</small></div></div></section>`}
function areasView(){return `${heading('Áreas',cap(labelDate(selected)),'day')}<div class="areas-grid">${Object.entries(categories).map(([id,c])=>{return `<button class="category-card ${id}" data-area="${id}"><div class="category-card-head">${catIcon(id)}<span class="chevron">${icon("right")}</span></div><h2>${c.name}</h2><p>${c.description}</p></button>`}).join('')}</div><section class="surface agreements"><div class="section-title"><h2>Combinados da família</h2></div><details><summary>Divisão equilibrada</summary><p>O café da Maitê fica com quem prepara o jantar, salvo ajustes do dia. As funções se alternam diariamente. Cuidar da Maitê é uma responsabilidade. Quando houver imprevistos, podem trocar os papéis de um dia na tela Hoje, sem alterar os dias seguintes.</p></details><details><summary>Roupa, banheiro e faxina</summary><p>Alefy inicia a máquina quando precisar lavar. Os dois dividem estender, recolher e guardar. Ao lavar o banheiro, Alefy limpa e Medley mantém Maitê longe dos produtos. A faxina mensal é dividida entre os sábados.</p></details><details><summary>Trabalho, descanso e devocional</summary><p>Respeitem os devocionais individuais, os blocos pessoais e o tempo do casal. Ajustem a rotina quando o horário de trabalho mudar. Em dias de culto, antecipem ou reorganizem o jantar.</p></details></section>`}
const navItems=[['hoje','calendarDay','Hoje'],['semana','calendarWeek','Semana'],['mes','calendarMonth','Mês'],['areas','grid','Áreas']];
function nav(){return `<nav class="navigation" aria-label="Navegação principal">${navItems.map(([id,i,n])=>`<button data-view="${id}" class="${view===id?'active':''}" aria-current="${view===id?'page':'false'}"><span>${icon(i)}</span><b>${n}</b></button>`).join('')}</nav>`}

// Day-specific edits, stored under the authenticated day's checks.__plan map.
function renderChanges(t){
 return t.changes.map(c=>`<span class="change-note ${c.adjust?'warn':''}">${icon(c.adjust?'clock':'swap')}${t.medicine?c.cover+' cobre '+c.owner+' às '+t.time:changeLabel(c)}</span>`).join('');
}
function dayActions(){
 return `<div class="edit-day"><button data-act="new-task">${icon('plus')} Nova tarefa</button><button data-act="absence">${icon('away')} Ausência</button><button data-act="medicine">${icon('pill')} Medicamento</button></div>`+
 absences(checks).map(a=>`<button class="away-banner" data-absence="${a.id}">
 ${avatar(a.cover)}<span><b>${a.cover} cobre ${a.owner}</b><small>${range(a.minute,a.end)} · Cuidados da Maitê e rotina</small></span>${icon('edit')}</button>`).join('')+
 tasks(selected,checks).filter(t=>t.medicine&&(who==='Ambos'||t.people.includes(who))).map(t=>`<button class="med-shortcut ${t.given?'given':''}" data-detail="${t.id}">
 ${catIcon('medicamento')}<span><b>${t.time} · ${safe(t.title)}</b><small>${t.given?'Administrado por '+safe(t.given.by)+' às '+safe(t.given.time):'Maitê · '+t.owner+(t.changes.length?' cobre '+t.plannedOwner:'')+' · Pendente'}</small></span>${icon(t.given?'check':'right')}</button>`).join('');
}
function planIcons(d){
 const ck=cache(d);
 const items=specials(d);
 if(absences(ck).length)items.unshift({id:'absence',name:'Saída',icon:'away'});
 if(Object.values(ck.__plan||{}).some(v=>v?.category==='medicamento'))items.unshift({id:'medicamento',name:'Medicamento',icon:'pill'});
 if(Object.entries(ck.__plan||{}).some(([id,v])=>id.startsWith('new_')&&v?.category!=='medicamento'))items.push({id:'new',name:'Tarefa extra',icon:'plus'});
 return items;
}
function activitySummary(d,name,ck=cache(d)){
 const ts=tasks(d,ck).filter(t=>t.people.includes(name));
 const labels=[['cafe-maite','Café da Maitê'],['almoco','Almoço'],['limpeza','Limpeza'],['janta','Jantar'],['sono','Sono']];
 return labels.flatMap(([id,label])=>{
  const task=ts.find(t=>t.id===id);
  if(!task||ck[id]==='skipped')return [];
  const windows=task.changes.filter(c=>!c.adjust);
  if(!windows.length||task.people.length===1)return [label];
  const times=[];
  let cursor=task.minute;
  for(const c of windows){
   if(cursor<c.from&&(task.plannedOwner===name||task.plannedOwner==='Ambos'))times.push(range(cursor,c.from));
   if(c.cover===name)times.push(range(c.from,c.until));
   cursor=c.until;
  }
  if(cursor<task.end&&(task.plannedOwner===name||task.plannedOwner==='Ambos'))times.push(range(cursor,task.end));
  return times.length?[label+' '+times.join(', ')]:[];
 }).join(' · ')||'Ver tarefas';
}
function planOptions(options,value){
 return options.map(([k,v])=>`<option value="${safe(k)}" ${k===value?'selected':''}>${safe(v)}</option>`).join('');
}
function times(start,end){
 return `<div class="time-pair"><label>Início<input name="start" type="time" required value="${clock(start)}"></label><label>Fim<input name="end" type="time" required value="${clock(end===1440?0:end)}"></label></div>`;
}
function interval(form){
 const minutes=str=>{const [h,m]=str.split(':').map(Number);return 60*h+m};
 const minute=minutes(form.elements.start.value);
 if(editing.kind==='med'){
  if(!Number.isInteger(minute))throw Error('Informe o horário.');
  return {minute,end:minute+1};
 }
 const last=minutes(form.elements.end.value);
 const end=last===0?1440:last;
 if(!Number.isInteger(minute)||!Number.isInteger(end)||end<=minute)throw Error('O fim precisa ser depois do início. Para atravessar a meia-noite, registre uma saída em cada dia.');
 return {minute,end};
}
const startForPeriod=()=>({madrugada:360,'manhã':540,tarde:840,noite:1140,all:540})[period];
let editing=null;
function openEditor(kind,id){
 const away=kind==='out';
 const existing=id&&(away?absences(checks):planned(selected,checks)).find(t=>t.id===id);
 if(id&&!existing){openModal('<h2>Esse item já foi removido.</h2>');return}
 const data=existing||{minute:startForPeriod(),end:startForPeriod()+(away?60:30),owner:who==='Ambos'?(away?'Medley':'Ambos'):who,category:category==='all'?'casa':category};
 const med=kind==='med'||existing?.medicine;
 if(med)kind='med';
 const fixedBreakfast=id==='cafe-maite';
 const names=away||fixedBreakfast||med?adults:[...adults,'Ambos'];
 const title=med?(id?'Editar medicamento':'Medicamento da Maitê'):away?(id?'Editar ausência':'Registrar ausência'):(id?'Editar tarefa':'Nova tarefa');
 const recordId=id||(away?'out':'new')+'_'+crypto.randomUUID();
 editing={id:recordId,date:key(selected),kind,existing,prior:checks.__plan?.[recordId],swap:!!checks.__swap};
 const mayDelete=existing&&(away||existing.custom||editing.prior);
 openModal(`<form class="planner" id="day-editor">
 <h2>${title}</h2><div class="edit-date">${icon('calendarDay')} Apenas ${labelDate(selected)}</div>
 ${med?`<input type="hidden" name="category" value="medicamento">
 <label>Nome do medicamento<input name="title" required maxlength="100" value="${safe(data.title)}"></label>
 <label>Horário previsto<input type="time" required name="start" value="${existing?clock(data.minute):''}"><small>Cadastre um horário por vez.</small></label>`:away?'':`<label>Tarefa<input name="title" required maxlength="100" placeholder="Ex. Comprar fraldas" value="${safe(data.title)}"></label>
 <label>Categoria<select name="category">${planOptions(Object.entries(categories).filter(([id])=>id!=='medicamento').map(([k,v])=>[k,v.name]),data.category)}</select></label>`}
 <label>${away?'Quem vai sair?':existing&&absences(checks).length?'Responsável antes da cobertura':'Responsável'}<select name="owner" required>${med&&!existing&&who==='Ambos'?'<option value="">Selecione</option>':''}${planOptions(names.map(n=>[n,n]),data.owner)}</select></label>
 ${med?'':times(data.minute,data.end)}
 ${away?'':`<label>${med?'Dose e orientação recebida':'Observações'}<textarea name="detail" maxlength="500" rows="2" placeholder="Opcional">${safe(data.detail)}</textarea></label>`}
 <div class="plan-preview" aria-live="polite"></div>
 <div class="plan-error" role="alert"></div>
 <button class="primary-button" type="submit">${med?'Salvar medicamento':away?'Salvar ausência':'Salvar tarefa'}</button>
 ${mayDelete?`<button type="button" class="${away||existing.custom?'danger':'secondary'}-button" data-remove-plan>${med?'Excluir medicamento':away?'Cancelar ausência':existing.custom?'Excluir tarefa':'Restaurar tarefa original'}</button>`:''}
 </form>`);
 previewEditor();modal.scrollTop=0;
}
function readChange(form){
 const span=interval(form),owner=form.elements.owner.value;
 if(editing.kind==='out')return {...span,owner};
 const previous=editing.existing;
 const title=form.elements.title.value.trim(),category=form.elements.category.value,detail=form.elements.detail.value.trim();
 if(!title)throw Error(editing.kind==='med'?'Informe o nome do medicamento.':'Informe um nome para a tarefa.');
 if(!previous||previous.custom)return {...span,title,category,owner,detail};
 const patch={...editing.prior};
 for(const [k,v] of Object.entries({title,category,owner,detail}))if(v!==previous[k])patch[k]=v;
 if(span.minute!==previous.minute||span.end!==previous.end)Object.assign(patch,span);
 return patch;
}
function previewEditor(){
 const form=$('#day-editor');if(!form||!editing)return;
 const preview=form.querySelector('.plan-preview'),err=form.querySelector('.plan-error');
 err.textContent='';preview.innerHTML='';
 try{
  const {id,kind}=editing;
  if(kind!=='out'&&!form.elements.title.value.trim())return;
  if(kind==='med'&&(!form.elements.start.value||!form.elements.owner.value))return;
  const delta=readChange(form);validateChange(checks,id,delta);
  const simulated={...checks,__plan:{...checks.__plan,[id]:delta}};
  const ts=tasks(selected,simulated);
  if(kind==='out'){
   const transfers=[],review=[];
   for(const t of ts){
    const c=t.changes.find(c=>c.id===id);
    if(c)(c.adjust?review:transfers).push(`<li>${t.medicine?t.time:range(c.from,c.until)} · ${safe(t.title)}</li>`);
   }
   const cover=other(delta.owner);
   preview.innerHTML=`<b>${cover} cobre ${delta.owner} · ${range(delta.minute,delta.end)}</b><span>${cover} fica com a Maitê nesse período.</span>
   ${transfers.length?`<strong>Tarefas cobertas</strong><ul>${transfers.join('')}</ul>`:''}
   ${review.length?`<strong>Combinar outro horário</strong><ul>${review.join('')}</ul>`:''}
   <small>Horários flexíveis usam estimativas. As tarefas já resolvidas ficam como estão.</small>`;
  }else{
   const t=ts.find(t=>t.id===id);
   if(t)preview.innerHTML=renderChanges(t);
  }
 }catch(e){err.textContent=e.message}
}
function revision(value){return JSON.stringify(Object.entries(value||{}).sort(([a],[b])=>a.localeCompare(b)))}
async function savePlan(form,remove=false){
 const draft=editing;
 if(!authorized||!draft||draft.date!==key(selected)||form.dataset.busy)return;
 const {id,date,kind,existing,prior}=draft;
 const err=form.querySelector('.plan-error');
 try{
  const change=remove?null:readChange(form);
  validateChange(checks,id,change);
  form.dataset.busy='1';
  modal.querySelectorAll('button,select,input,textarea').forEach(el=>el.disabled=true);
  err.textContent='';form.querySelector('[type=submit]').textContent='Salvando…';
  const ref=firebase.doc(firebase.db,'dias',date);
  const updated=await firebase.runTransaction(firebase.db,async tx=>{
   const snap=await tx.get(ref),live=snap.exists()?snap.data().checks||{}:{};
   if(revision(live.__plan?.[id])!==revision(prior)||draft.swap!==!!live.__swap)
    throw Error('A rotina mudou em outro aparelho. Feche e abra esta edição novamente.');
   if(kind==='med'&&(live[id]===true||live.__given?.[id]))throw Error('Já existe uma administração registrada. Confira a agenda.');
   validateChange(live,id,change);
   const next={...live,__plan:{...live.__plan}};
   if(remove){
    delete next.__plan[id];
    if(existing?.custom)delete next[id];
   }else next.__plan[id]=change;
   tx.set(ref,{checks:next});
   return next;
  });
  if(!authorized||editing!==draft)return;
  daysCache[date]=updated;syncSelected();
  modal.close();editing=null;
  if(kind!=='out'&&!remove){
   const task=tasks(selected,checks).find(t=>t.id===id);
   if(task){
    period=task.period;display=resolved(checks[id])?'done':'pending';category='all';filtersOpen=false;
    if(who!=='Ambos'&&!task.people.includes(who))who='Ambos';
   }
  }
  render();
  const item=kind==='out'?app.querySelector('[data-absence="'+id+'"]'):app.querySelector('.agenda [data-detail="'+id+'"]');
  (item||app.querySelector('.roles-card'))?.scrollIntoView({block:'center'});
 }catch(e){
  delete form.dataset.busy;
  modal.querySelectorAll('button,select,input,textarea').forEach(el=>el.disabled=false);
  form.querySelector('[type=submit]').textContent=kind==='med'?'Salvar medicamento':kind==='out'?'Salvar ausência':'Salvar tarefa';
  err.textContent=e.code?'Não foi possível salvar. Confira a conexão e tente de novo.':e.message;
  err.scrollIntoView({block:'nearest'});
 }
}
modal.addEventListener('cancel',e=>{if(modal.querySelector('[data-busy]'))e.preventDefault()});
modal.addEventListener('input',previewEditor);
modal.addEventListener('submit',e=>{
 if(e.target.id==='given-form'){e.preventDefault();saveGiven(e.target);return}
 if(e.target.id!=='day-editor')return;
 e.preventDefault();savePlan(e.target);
});
modal.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.editTask)openEditor('new',b.dataset.editTask);
 if(b.hasAttribute('data-remove-plan')){
  if(!b.dataset.confirm){
   b.dataset.confirm='yes';b.textContent=editing.kind==='out'?'Confirmar cancelamento':editing.existing.custom?'Confirmar exclusão':'Confirmar restauração';
  }else savePlan(b.form,true);
 }
});



// A shared account cannot identify who gave a medicine. Always ask explicitly.
const isMedicine=id=>checks.__plan?.[id]?.category==='medicamento';
function givenNote(t){
 if(!t.given)return '';
 return `<span class="change-note">${icon('check')}Administrado por ${safe(t.given.by)} às ${safe(t.given.time)}</span>`;
}
let doseSession;
function giveDialog(id){
 const t=tasks(selected,checks).find(t=>t.id===id&&t.medicine);
 if(!t)return;
 const done=checks[id]===true;
 doseSession={id,done,prior:checks.__plan[id],record:checks.__given?.[id],date:key(selected)};
 const now=new Date();
 const maxTime=isToday(selected)?clock(now.getHours()*60+now.getMinutes()):'23:59';
 const future=key(selected)>key(today());
 openModal(`<form class="planner" id="given-form">
 <h2>${done?'Corrigir registro':'Registrar administração'}</h2>
 <div class="edit-date">${icon('pill')} Maitê · ${labelDate(selected)}</div>
 <h3>${safe(t.title)} · ${t.time}</h3>
 <p class="task-description">${safe(t.detail)}</p>
 ${done?`${givenNote(t)}<p>Reabrir somente se a marcação estiver errada. O registro de administração será removido.</p>`:future?'<p>O registro só fica disponível na data da tarefa.</p>':`
 <label>Quem deu o medicamento?<select required name="by"><option value="">Selecione</option>${planOptions(adults.map(n=>[n,n]),'')}</select></label>
 <label>Horário em que foi dado<input type="time" name="givenTime" required value="${isToday(selected)?maxTime:''}"></label>`}
 <div class="plan-error" role="alert"></div>
 ${future&&!done?'':`<button class="${done?'danger':'primary'}-button" type="submit">${done?'Remover marcação e reabrir':'Confirmar que já foi dado'}</button>`}
 <button type="button" class="secondary-button" data-close>Voltar</button></form>`)
}
async function saveGiven(form){
 const session=doseSession;
 if(!authorized||!session||session.date!==key(selected)||form.dataset.busy)return;
 const {id,date,done,prior,record}=session;
 const by=form.elements.by?.value,time=form.elements.givenTime?.value;
 const err=form.querySelector('.plan-error');
 if(!done&&(!adults.includes(by)||!time||new Date(date+'T'+time)>new Date())){
  err.textContent='Informe quem deu o medicamento e o horário real, sem antecipar o registro.';return
 }
 form.dataset.busy='1';
 modal.querySelectorAll('button,select,input').forEach(b=>b.disabled=true);
 try{
  const ref=firebase.doc(firebase.db,'dias',date);
  const updated=await firebase.runTransaction(firebase.db,async tx=>{
   const snap=await tx.get(ref),live=snap.exists()?snap.data().checks||{}:{};
   if(revision(live.__plan?.[id])!==revision(prior)||revision(live.__given?.[id])!==revision(record)||done!==(live[id]===true))
    throw Error('Este registro já mudou. Feche e confira a agenda antes de continuar.');
   const next={...live,[id]:!done,__given:{...live.__given}};
   if(done)delete next.__given[id];
   else next.__given[id]={by,time,at:Date.now()};
   tx.set(ref,{checks:next});return next;
  });
  if(authorized&&doseSession===session){
   daysCache[date]=updated;syncSelected();modal.close();render();
  }
 }catch(e){
  err.textContent=e.code?'Registro não confirmado. Verifique a conexão e consulte a agenda.':e.message;
  delete form.dataset.busy;modal.querySelectorAll('button,select,input').forEach(b=>b.disabled=false)
 }
}


const wordmark = '<img class="wordmark" src="/marca/requilibry.png" width="710" height="191" alt="Requilibry" fetchpriority="high">';
function render(){if(!authorized){if(modal.open)modal.close();app.innerHTML=`<main class="loginpage"><section class="login-card"><div class="login-art"><div class="house" aria-hidden="true"></div></div><h1 class="login-brand">${wordmark}</h1><p class="login-status ${loginError?'error':''}">${safe(loginError||(!authReady?'Conectando com segurança…':user?'Use a conta autorizada da família.':'Entre com a conta compartilhada.'))}</p>${authReady?(user?'<button class="secondary-button" data-act="logout">Usar outra conta</button>':`<form id="loginform"><label>E-mail<input name="email" type="email" required autocomplete="username"></label><label>Senha<input name="password" type="password" required autocomplete="current-password"></label><button class="primary-button" type="submit">Entrar</button><button class="text-button reset-button" type="button" data-act="reset">Definir ou recuperar senha</button><p class="muted" id="logininfo"></p></form>`):''}</section></main>`;return}
 app.innerHTML=`<div class="layout"><header class="topbar"><div class="brand">${wordmark}</div><div class="desktop-nav">${nav()}</div><div class="top-actions"><span class="sync ${status==='Sincronizado'?'online':''}" title="${safe(status)}"><i></i><span>${safe(status)}</span></span><button class="account-button" data-act="account" aria-label="Conta e configurações">${icon("settings")}</button></div></header><div class="main-layout"><main class="page">${view==='hoje'?dayView():view==='semana'?weekView():view==='mes'?monthView():areasView()}</main></div><div class="mobile-nav">${nav()}</div></div>`;}
function syncSelected(){checks=cache(selected)}
function subscribe(force=false){syncSelected();if(!authorized){render();return}const first=weekStart(new Date(selected.getFullYear(),selected.getMonth(),1)),last=add(weekStart(new Date(selected.getFullYear(),selected.getMonth()+1,0)),6),range=key(first)+'/'+key(last);if(!force&&range===rangeId&&unsub){render();return}rangeId=range;const gen=++listenGeneration;if(unsub)unsub();status='Sincronizando…';render();const {db,collection,query,where,documentId,onSnapshot}=firebase;unsub=onSnapshot(query(collection(db,'dias'),where(documentId(),'>=',key(first)),where(documentId(),'<=',key(last))),{includeMetadataChanges:true},snap=>{if(gen!==listenGeneration)return;for(let d=first;d<=last;d=add(d,1))delete daysCache[key(d)];snap.forEach(doc=>daysCache[doc.id]=doc.data().checks||{});syncSelected();status=snap.metadata.hasPendingWrites?'Salvando…':snap.metadata.fromCache?'Sem conexão':'Sincronizado';render()},err=>{if(gen!==listenGeneration)return;status='Erro de sincronização';rangeId='';console.error(err);render()})}
async function write(id,value){if(!authorized)return;const date=key(selected),prior=cache(selected)[id],version=++writeVersion;daysCache[date]={...cache(selected),[id]:value};syncSelected();status='Salvando…';render();try{await firebase.setDoc(firebase.doc(firebase.db,'dias',date),{checks:{[id]:value}},{merge:true})}catch(e){console.error(e);if(version===writeVersion){daysCache[date]={...daysCache[date],[id]:prior??false};syncSelected()}status='Falha ao salvar';render();subscribe(true)}}
function navigate(d,v='hoje'){selected=d;view=v;if(v==='hoje'){period=isToday(d)?nowPeriod():'manhã';category='all';display='pending'}subscribe();window.scrollTo({top:0,behavior:'instant'})}
function setProfile(p){who=p;localStorage.setItem('nr-profile',p);render()}
function openModal(content){modal.innerHTML=`<div class="modal-content"><button class="close-button" data-close aria-label="Fechar">${icon("close")}</button>${content}</div>`;if(!modal.open)modal.showModal();modal.scrollTop=0}
function openTask(id){
 const t=tasks(selected,checks).find(x=>x.id===id);if(!t)return;
 const s=checks[id],done=s===true;
 const detail=t.medicine?t.detail:(t.changes.length&&!t.custom&&!checks.__plan?.[id]?.detail?'Confira a divisão ajustada para este horário.':t.detail);
 openModal(`<div class="modal-category">${catIcon(t.category)}<span>${categories[t.category].name}${t.medicine?' · Maitê':''}</span></div>
 <h2>${safe(t.title)}</h2><div class="modal-meta">${tag(t.owner)}<span>${safe(t.time)}</span></div>
 ${renderChanges(t)}${givenNote(t)}<p class="task-description">${safe(detail)}</p>
 <button class="primary-button" data-modal-check="${id}">${t.medicine?(done?'Corrigir registro':'Registrar administração'):(done?'Reabrir tarefa':'Concluir tarefa')}</button>
 ${t.medicine&&done?'':`<button class="secondary-button" data-edit-task="${id}">${icon('edit')} Editar ${t.medicine?'medicamento':'tarefa'}</button>`}
 ${!t.medicine&&!done?`<button class="secondary-button" data-modal-skip="${id}">${s==='skipped'?'Reabrir tarefa':'Não precisa hoje'}</button>`:''}`);
 modal.scrollTop=0
}
function openAccount(){openModal(`<h2>Conta familiar</h2><p>Uma conta compartilhada, com visões individuais para o dia a dia.</p><div class="modal-meta"><span class="sync ${status==='Sincronizado'?'online':''}"><i></i>${safe(status)}</span></div><button class="secondary-button" data-modal-act="refresh">Atualizar sincronização</button><button class="danger-button" data-modal-act="logout">Sair da conta</button>`)}
function openRoles(){const r=role(selected,checks),after={...checks,__swap:!checks.__swap};openModal(`<h2>Trocar papéis deste dia?</h2><p>${cap(labelDate(selected))}. Apenas os papéis alternados serão invertidos. O café da Maitê acompanha o jantar. Ajustes individuais, saídas, roupa, banheiro e horários pessoais são mantidos.</p><div class="swap-preview-label">Depois da troca</div><div class="swap-preview"><div>${tag(r.B)}<span>${activitySummary(selected,r.B,after)}</span></div><strong>${icon("swap")}</strong><div>${tag(r.A)}<span>${activitySummary(selected,r.A,after)}</span></div></div><button class="primary-button" data-modal-act="swap">Confirmar troca</button><button class="secondary-button" data-close>Cancelar</button>`)}
function profileModal(){openModal(`<h2>Qual visão deseja abrir?</h2><p>O filtro não altera a conta nem as tarefas registradas.</p>${['Alefy','Medley','Ambos'].map(p=>`<button class="profile-option" data-modal-profile="${p}">${tag(p)}<span>${p==='Ambos'?'Rotina da família':'Minhas tarefas'}</span><b>${icon("right")}</b></button>`).join('')}`)}
function selectArea(id){category=id;view='hoje';display='pending';period='all';filtersOpen=true;render();app.querySelector('.agenda').scrollIntoView({block:'start'})}
async function login(form){if(!firebase)return;const f=new FormData(form),b=form.querySelector('button[type=submit]');b.disabled=true;b.textContent='Entrando…';try{await firebase.signInWithEmailAndPassword(firebase.auth,String(f.get('email')).trim(),String(f.get('password')))}catch(e){loginError='Não foi possível entrar. Confira o e-mail e a senha.';render()}}
async function resetPassword(){const field=app.querySelector('input[name=email]');if(!field?.value||!field.checkValidity()){field?.reportValidity();return}try{await firebase.sendPasswordResetEmail(firebase.auth,field.value.trim());$('#logininfo').textContent='Se o e-mail estiver cadastrado, você receberá um link.'}catch(e){$('#logininfo').textContent='Não foi possível enviar o link. Tente mais tarde.'}}
app.addEventListener('submit',e=>{if(e.target.id==='loginform'){e.preventDefault();login(e.target)}});
app.addEventListener('change',e=>{const field=e.target.closest('select[data-filter]');if(!field)return;if(field.dataset.filter==='category')category=field.value;if(field.dataset.filter==='display')display=field.value;render()});
app.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.view){if(d.view==='hoje')navigate(today(),'hoje');else{view=d.view;subscribe();window.scrollTo({top:0,behavior:'instant'})}return}
 if(d.profile){setProfile(d.profile);return}if(d.date){navigate(parseDate(d.date));return}if('today'in d){navigate(today(),view);return}
 if(d.shift){navigate(add(selected,+d.shift),view);return}if(d.month){navigate(new Date(selected.getFullYear(),selected.getMonth()+Number(d.month),1),view);return}
 if(d.period){period=d.period;render();return}if(d.category){category=d.category;render();return}if(d.display){display=d.display;render();return}if(d.area){selectArea(d.area);return}
 if(d.act==='new-task'||d.act==='absence'||d.act==='medicine'||d.absence){openEditor(d.absence||d.act==='absence'?'out':d.act==='medicine'?'med':'new',d.absence);return}
 if(d.task){if(isMedicine(d.task)){giveDialog(d.task);return}write(d.task,checks[d.task]!==true);return}if(d.detail){openTask(d.detail);return}
 if(d.act==='agenda'){app.querySelector('.agenda')?.scrollIntoView({block:'start'});return}if(d.act==='filters'){filtersOpen=!filtersOpen;render();app.querySelector('.filters-toggle').focus({preventScroll:true});if(filtersOpen)app.querySelector('#filters').scrollIntoView({block:'nearest'});return}if(d.act==='toggle-roles'){rolesExpanded=!rolesExpanded;localStorage.setItem('nr-roles-expanded',String(rolesExpanded));render();return}if(d.act==='account')openAccount();if(d.act==='roles')openRoles();if(d.act==='now'){selected=today();period=nowPeriod();category='all';display='pending';subscribe();app.querySelector('.agenda')?.scrollIntoView({block:'start'})}
 if(d.act==='reset')resetPassword();if(d.act==='logout')firebase.signOut(firebase.auth)
});
modal.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if('close'in d){modal.close();return}if(d.modalProfile){setProfile(d.modalProfile);modal.close();return}if(d.modalCheck){if(isMedicine(d.modalCheck)){giveDialog(d.modalCheck);return}write(d.modalCheck,checks[d.modalCheck]!==true);modal.close();return}if(d.modalSkip){write(d.modalSkip,checks[d.modalSkip]==='skipped'?false:'skipped');modal.close();return}if(d.modalAct==='swap'){write('__swap',!checks.__swap);modal.close()}if(d.modalAct==='logout'){modal.close();firebase.signOut(firebase.auth)}if(d.modalAct==='refresh'){modal.close();subscribe(true)}});
render();
try{const [core,authMod,dbMod]=await Promise.all([import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js')]);const instance=core.initializeApp(firebaseConfig),auth=authMod.getAuth(instance),db=dbMod.getFirestore(instance);firebase={auth,db,...authMod,...dbMod};authMod.onAuthStateChanged(auth,async u=>{const generation=++authGeneration;++listenGeneration;if(unsub)unsub();unsub=null;rangeId='';user=u;authorized=false;daysCache={};checks={};authReady=true;loginError='';render();if(!u)return;try{const snap=await dbMod.getDoc(dbMod.doc(db,'familia','config'));if(generation!==authGeneration)return;if(!snap.exists()||snap.data().uid!==u.uid)throw Error('Não autorizado');authorized=true;subscribe();if(!localStorage.getItem('nr-profile'))profileModal()}catch(e){if(generation!==authGeneration)return;console.error(e);loginError='Conta sem acesso ou conexão indisponível. Use a conta da família.';render()}})}catch(e){console.error(e);authReady=true;loginError='Falha ao iniciar o Firebase. Recarregue e confira sua conexão.';render()}
