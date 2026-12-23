export const key=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const today=()=>{let d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate())};
export const add=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
export const parseDate=s=>{let [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
export const diff=(a,b)=>Math.round((Date.UTC(a.getFullYear(),a.getMonth(),a.getDate())-Date.UTC(b.getFullYear(),b.getMonth(),b.getDate()))/86400000);
export const weekStart=d=>add(d,-((d.getDay()+6)%7));
export const fmt=(d,opts)=>new Intl.DateTimeFormat('pt-BR',opts).format(d);
const anchor=new Date(2026,11,21);
export function role(d,checks={}){const normal=Math.abs(diff(d,anchor))%2===0;return normal!==Boolean(checks.__swap)?{A:'Alefy',B:'Medley'}:{A:'Medley',B:'Alefy'}}
export const categories={
 casa:{name:'Casa',icon:'home',color:'casa',description:'Limpeza, organização, lixo e roupa'},
 maite:{name:'Maitê',icon:'baby',color:'maite',description:'Cuidados, banho, mamadeira e sono'},
 comida:{name:'Comida',icon:'utensils',color:'comida',description:'Preparo, refeições, café e lanches'},
 espiritual:{name:'Espiritual',icon:'book',color:'espiritual',description:'Devocional e culto'},
 trabalho:{name:'Trabalho',icon:'briefcase',color:'trabalho',description:'Demandas profissionais e pessoais'},
 descanso:{name:'Tempo livre',icon:'coffee',color:'descanso',description:'Descanso, casal e momentos individuais'}
};
export const periods=[
 {id:'madrugada',name:'Madrugada',icon:'moon',range:'00h–07h'},
 {id:'manhã',name:'Manhã',icon:'sunrise',range:'07h–12h'},
 {id:'tarde',name:'Tarde',icon:'sun',range:'12h–18h'},
 {id:'noite',name:'Noite',icon:'stars',range:'18h–00h'}
];
export const nowPeriod=()=>{let h=new Date().getHours();return h<7?'madrugada':h<12?'manhã':h<18?'tarde':'noite'};
const meta=Object.fromEntries(Object.entries({
 'mama-manha':['maite',360], 'devocional-alefy':['espiritual',465], 'cafe-adultos':['comida',510],
 'carne':['comida',540], 'devocional-medley':['espiritual',540], 'trabalho-inicial':['trabalho',540],
 'roupa':['casa',540], 'lixo':['casa',560], 'cafe-maite':['maite',600], 'quarto':['casa',630],
 'limpeza':['casa',630], 'almoco':['comida',660], 'acompanhar-almoco':['maite',660],
 'almocar':['comida',720], 'banho':['maite',840], 'pia-almoco':['casa',840], 
 'alefy-pessoal':['descanso',870], 'medley-cuida':['maite',870], 'medley-pessoal':['descanso',915], 'alefy-cuida':['maite',915],
 'soneca':['maite',960], 'brinquedos':['casa',970], 'banheiro':['casa',975], 'lanche':['comida',1020],
 'culto-preparo':['espiritual',1050], 'janta':['comida',1140], 'acompanhar-janta':['maite',1140], 'jantar':['comida',1200],
 'pia-janta':['casa',1230], 'desacelerar':['maite',1260], 'sono':['maite',1290], 'casal':['descanso',1320],
 'despertar':['maite',1430]
}).map(([id,[category,minute]])=>[id,{category,minute}]));
export function visibleTasks(d,checks={},person='Ambos'){return tasks(d,checks).filter(t=>person==='Ambos'||t.owner===person||t.owner==='Ambos')}
export function resolved(value){return value===true||value==='skipped'}
export function stats(list,checks={}){return {total:list.length,done:list.filter(t=>checks[t.id]===true).length,skipped:list.filter(t=>checks[t.id]==='skipped').length,resolved:list.filter(t=>resolved(checks[t.id])).length,pending:list.filter(t=>!resolved(checks[t.id])).length}}
export function specials(d){let result=[];if([1,3,5].includes(d.getDay()))result.push({id:'lixo',name:'Lixo',icon:'trash'});if([3,6].includes(d.getDay()))result.push({id:'roupa',name:'Roupa',icon:'washer'});if(d.getDay()===6){result.push({id:'banheiro',name:'Banheiro',icon:'brush'});if(d.getDate()<=28)result.push({id:'faxina',name:'Faxina',icon:'sparkle'})}if([0,3].includes(d.getDay()))result.push({id:'culto',name:'Culto',icon:'church'});return result}
const task=(id,time,title,owner,detail="",period="manhã",days=null,optional=false)=>({id,time,title,owner,detail,period,days,optional,...(meta[id]||{category:id.startsWith("faxina-cuidado")?"maite":"casa",minute:970})});
export function tasks(d,checks={}){let {A,B}=role(d,checks),dow=d.getDay();let all=[
 task('mama-manha','06h–07h','Mamadeira da madrugada',A,'Se Maitê acordar · trocar se a noite tiver sido difícil','madrugada',null,true),
 task('devocional-alefy','07h45–08h15','Devocional','Alefy','Oração, leitura ou louvor; Medley assume se Maitê acordar','manhã'),
 task('devocional-medley','09h–09h30','Devocional','Medley','Alefy assume se Maitê acordar','manhã'),
 task('cafe-adultos','08h30','Café da manhã do casal','Ambos','Alefy pode aproveitar seu café preparado com calma','manhã'),
 task('trabalho-inicial','09h–10h','Trabalho e demandas','Alefy','Bloco de foco antes de Maitê acordar, respeitando o devocional da Medley','manhã'),
 task('carne','Após o café','Tirar carne do congelador',A,'Conferir com antecedência; descongelar com segurança na geladeira','manhã'),
 task('cafe-maite','10h–10h30','Café da Maitê','Ambos','Preparar fruta ou pão; higiene, fralda e roupa conforme necessário','manhã'),
 task('quarto','10h30','Arrumar a cama e o quarto',A,'Recolher o que estiver espalhado no quarto','manhã'),
 task('limpeza','10h30','Varrer e passar pano',B,'Onde precisar; revezar a atenção à Maitê','manhã'),
 task('lixo','Manhã','Colocar lixo para coleta',B,'Trocar sacos e reunir no saco grande; observar o horário do coletor','manhã',[1,3,5]),
 task('roupa','Após o café','Lavar roupas, se necessário','Alefy','Se precisar lavar: Medley acompanha Maitê ou cobre outra tarefa; ambos dividem estender, recolher e guardar','manhã',[3,6],true),
 task('almoco','11h–13h','Preparar almoço',A,`${B} acompanha Maitê enquanto a comida é preparada`,'manhã'),
 task('acompanhar-almoco','11h–13h','Cuidar da Maitê',B,`${A} prepara o almoço; ofereça a comida dela se necessário`,'manhã'),
 task('almocar','12h–14h','Almoçar em família','Ambos',`${A} come primeiro se precisarem revezar; depois ${B} come`,'tarde'),
 task('banho','14h','Banho da Maitê',A,'Pode ser antes do almoço se estiver muito calor','tarde'),
 task('pia-almoco','14h','Louça e cozinha do almoço',B,'Guardar alimentos e cuidar da mesa, pia e louça','tarde'),
 task('alefy-pessoal','14h30–15h15','Tempo livre do Alefy','Alefy','Medley acompanha Maitê; trabalho, igreja ou outra prioridade','tarde'),
 task('medley-cuida','14h30–15h15','Cuidar da Maitê','Medley','Enquanto Alefy tem seu tempo pessoal','tarde'),
 task('medley-pessoal','15h15–16h','Tempo livre da Medley','Medley','Alefy acompanha Maitê; descanso ou atividade pessoal','tarde'),
 task('alefy-cuida','15h15–16h','Cuidar da Maitê','Alefy','Enquanto Medley tem seu tempo pessoal','tarde'),
 task('soneca','Por volta de 16h','Mamadeira e soneca',A,'Preparar e oferecer mamadeira; acompanhar até dormir','tarde'),
 task('brinquedos','Durante a soneca','Guardar brinquedos e objetos',B,'Depois, descansar ou adiantar algo conforme a necessidade','tarde'),
 task('banheiro','Durante a soneca','Lavar banheiro, se necessário','Alefy','Quando limpar, Medley fica com Maitê afastada; combinar compensação','tarde',[6],true),
 task('lanche','17h–18h','Lanche e café da tarde','Ambos','Fruta ou outro lanche, no ritmo da soneca','tarde'),
 task('culto-preparo','Antes da saída','Preparação para o culto','Ambos',dow===3?'Culto às 19h30 · planejar jantar':'Culto às 18h30 · antecipar lanche e planejar jantar','tarde',[0,3]),
 task('janta',[0,3].includes(dow)?'Antes da saída ou ao voltar':'19h–20h','Preparar jantar',B,`${A} acompanha Maitê; ajustar o horário em dias de culto`,'noite'),
 task('acompanhar-janta',[0,3].includes(dow)?'Durante o preparo':'19h–20h','Cuidar da Maitê',A,`${B} prepara a refeição`,'noite'),
 task('jantar',[0,3].includes(dow)?'Conforme horário do culto':'20h','Jantar em família','Ambos',`${B} come primeiro se precisarem revezar; depois ${A} come`,'noite'),
 task('pia-janta',[0,3].includes(dow)?'Após o jantar':'20h30','Louça e cozinha do jantar',A,'Guardar alimentos e cuidar da mesa, pia e louça','noite'),
 task('desacelerar','Até 21h','Desligar telas e desacelerar',B,'Desligar TV, vídeos e música para ela','noite'),
 task('sono','21h30–22h','Mamadeira e hora de dormir',A,`${B} prepara o ambiente e apoia ou substitui se precisar`,'noite'),
 task('casal','Depois que ela dormir','Tempo do casal','Ambos','Série, conversa, finanças, trabalho ou reunião da igreja','noite'),
 task('despertar','Se acontecer','Acolher se acordar à noite',A,`${B} apoia e reveza quando necessário`,'noite',null,true)];
 if(dow===6){const slot=Math.floor((d.getDate()-1)/7);const monthly=['Geladeira','Fogão e cozinha','Quartos e sala','Teto e pontos restantes'];if(slot<4){const cleaner=slot%2?'Medley':'Alefy',care=cleaner==='Alefy'?'Medley':'Alefy';all.push(task('faxina-'+slot,'Durante a soneca','Faxina mensal · '+monthly[slot],cleaner,care+' assume Maitê; ajustar conforme a necessidade','tarde',null,true));all.push(task('faxina-cuidado-'+slot,'Durante a faxina','Cuidar da Maitê durante a faxina',care,'Manter Maitê afastada dos produtos de limpeza','tarde',null,true))}}
 return all.filter(t=>!t.days||t.days.includes(dow)).sort((a,b)=>a.minute-b.minute)}
