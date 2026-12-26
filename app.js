{
/* ---------- outils ---------- */
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const P={x:'M6 6l12 12M18 6L6 18',ok:'M5 13l4 4L19 7',plus:'M12 5v14M5 12h14',up:'M12 19V5M6 11l6-6 6 6',stop:'M7 7h10v10H7z',l:'M15 5l-7 7 7 7',r:'M9 5l7 7-7 7',
 sun:'M12 7a5 5 0 100 10 5 5 0 000-10zM12 2v1M12 21v1M2 12h1M21 12h1M5 5l.7.7M18.300 18.300l.7.7M5 19l.7-.7M18.300 5.700l.7-.7',cal:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',list:'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',home:'M4 11l8-7 8 7v9h-5v-6H9v6H4z',chat:'M4 5h16v11H11l-5 4v-4H4z',set:'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4'};
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const p2=n=>String(n).padStart(2,'0');
const ds=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
const pd=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ds(d)};
const addM=(s,n)=>{const d=pd(s),j=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);d.setDate(Math.min(j,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return ds(d)};
const diff=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
const today=()=>ds(new Date()),nowM=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
const mn=t=>{const[a,b]=String(t).split(':').map(Number);return a*60+(b||0)},hm=m=>p2(Math.floor(m/60)%24)+':'+p2(m%60);
const dur=m=>{m=Math.max(0,Math.round(m));return m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+p2(m%60):'')};
const JO=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'],MO=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const cap=s=>s[0].toUpperCase()+s.slice(1);
const long=s=>{const d=pd(s);return `${JO[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()]}`};
const rel=s=>{const n=diff(today(),s);return n===0?"aujourd'hui":n===1?'demain':n===-1?'hier':n>1&&n<7?JO[pd(s).getDay()]:n<0&&n>-7?JO[pd(s).getDay()]+' dernier':`${pd(s).getDate()} ${MO[pd(s).getMonth()]}`};
const monday=s=>addD(s,-((pd(s).getDay()+6)%7));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const isD=s=>/^\d{4}-\d\d-\d\d$/.test(s||'')&&ds(pd(s))===s,isT=s=>/^([01]\d|2[0-3]):[0-5]\d$/.test(s||'');
const PR={urgent:'Urgent',important:'Important',utile:'Utile'},PO={urgent:0,important:1,utile:2};
const CA={tache:'Tâche',rdv:'Rendez-vous',sport:'Sport',maison:'Maison',demarche:'Démarche'};
const RAY=['Fruits et légumes','Frais','Viande et poisson','Épicerie','Boulangerie','Surgelés','Boissons','Maison et hygiène','Autre'];
const DEF={work:{1:['09:00','18:30'],2:['09:00','18:30'],3:['09:00','18:30'],4:['09:00','18:30'],5:['09:00','18:30']},trajet:20,wake:'07:30',sleep:'23:00',dinner:'20:00',people:2,maxmin:20,avoid:'',sport:2,sportdur:60,off:[]};

/* ---------- données ---------- */
let items=new Map(),ready=false;
const S={tab:'today',sub:'courses',seg:'todo',day:today(),chat:[],q:'',skip:[],draft:'',sheet:null};
try{S.focus=JSON.parse(localStorage.getItem('cop-focus'))}catch{}
const all=k=>[...items.values()].filter(x=>x.kind===k);
const tasks=()=>all('task'),open=()=>tasks().filter(t=>!t.done);
const cfg=()=>({...DEF,...(items.get('settings')||{})});
function commit(ch,label){
  if(!ready){toast('Encore une seconde, tes données arrivent.');return false}
  const back=ch.map(([id])=>[id,items.get(id)||null]);
  for(const[id,v]of ch){v?items.set(id,{...v,id}):items.delete(id)}
  store();
  if(label)toast(label,()=>commit(back));
  render();return true}
function store(){try{localStorage.setItem('cop-data',JSON.stringify([...items.values()]));net('')}catch{net("Enregistrement impossible : l'espace de l'iPhone est peut-être plein. Fais une sauvegarde dans les réglages.")}}
const net=t=>{$('net').hidden=!t;$('net').textContent=t};
let tt;function toast(t,undo){const e=$('toast');e.hidden=false;e.innerHTML=`<span>${esc(t)}</span>${undo?'<button>Annuler</button>':''}`;if(undo)e.lastChild.onclick=()=>{e.hidden=true;undo()};clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,undo?7000:3500)}

/* ---------- agenda intelligent ---------- */
const works=(d,c=cfg())=>!(c.off||[]).includes(d)&&c.work?.[pd(d).getDay()]||null;
const win=(c=cfg())=>{const a=mn(c.wake);let b=mn(c.sleep);if(b<=a)b+=1440;return[a,b]};
function blocks(d,skip){const c=cfg(),o=[],w=works(d,c);
  if(w)o.push({s:mn(w[0])-c.trajet,e:mn(w[1])+c.trajet,work:w,title:'Travail'});
  for(const t of tasks())if(t.date===d&&t.time&&t.id!==skip)o.push({s:mn(t.time),e:mn(t.time)+(t.dur||30),t,title:t.title});
  for(const m of all('meal'))if(m.date===d)o.push({s:mn(c.dinner)-(m.min||20),e:mn(c.dinner)+30,meal:m,title:m.title});
  return o.sort((a,b)=>a.s-b.s)}
function slots(d,cut=true,skip){let[a,b]=win();const td=d===today();if(cut&&d<today())return[];if(cut&&td)a=Math.max(a,Math.ceil(nowM()/5)*5);
  const o=[],c=cfg(),l=blocks(d,skip);if(!l.some(k=>k.meal)){l.push({s:mn(c.dinner),e:mn(c.dinner)+45});l.sort((x,y)=>x.s-y.s)}for(const k of l){if(k.t?.done)continue;if(k.s-a>=15&&k.s<=b)o.push([a,k.s]);a=Math.max(a,k.e)}
  if(b-a>=15)o.push([a,b]);return o}
const sum=l=>l.reduce((n,x)=>n+x,0);
const loose=d=>sum(open().filter(t=>t.date===d&&!t.time).map(t=>t.dur||20));
const left=d=>sum(slots(d).map(([a,b])=>b-a))-loose(d);
function load(d){const c=cfg(),[a,b]=win(c),w=works(d,c),ca=Math.max(60,b-a-(w?mn(w[1])-mn(w[0])+2*c.trajet:0));
  const u=sum(tasks().filter(t=>t.date===d).map(t=>t.dur||20))+sum(all('meal').filter(m=>m.date===d).map(m=>(m.min||20)+30));return Math.min(1,u/ca)}
function fit(d,n,sport,skip){const we=[0,6].includes(pd(d).getDay()),lo=sport?mn(we?'09:30':'07:00'):mn('09:00'),hi=mn(sport?'21:00':'21:30');
  for(const[a,b]of slots(d,true,skip)){let s=Math.max(a,lo);if(works(d)&&sport&&s<mn(works(d)[0]))continue;s=Math.ceil(s/5)*5;if(s+n<=Math.min(b,hi))return hm(s)}return null}
const clash=(d,t,n,id)=>{const s=mn(t),e=s+(n||30);return blocks(d,id).find(b=>!b.t?.done&&b.s<e&&b.e>s)};

/* ---------- compréhension locale d'une note rapide ---------- */
function parse(txt){let s=' '+txt.trim()+' ',o={kind:'task',cat:'tache',prio:null,dur:null,date:null,time:null},m;const t0=today();
  const eat=re=>{const r=s.match(re);if(r)s=s.replace(re,' ');return r};
  if(m=eat(/\s(?:pendant|durant)\s(\d)\s?h(?:eures?)?\s?([0-5]\d)?(?=[\s,.])/i))o.dur=m[1]*60+(+m[2]||0);const bef=eat(/\s(?:avant|d['’]ici)(?=\s(?:(?:le|ce)\s)?(?:\d{1,2}[\/\s]|demain|après|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche))/i);
  if(m=eat(/\s(?:à|vers|a)?\s*([01]?\d|2[0-3])\s?(?:h|:)\s?([0-5]\d)?(?=[\s,.])/i))o.time=p2(m[1])+':'+(m[2]||'00');
  if(m=eat(/\s(?:pendant\s)?(\d{1,3})\s?min(?:utes)?(?=[\s,.])/i))o.dur=+m[1];
  if(eat(/\saprès[- ]demain(?=[\s,.])/i))o.date=addD(t0,2);else if(eat(/\sdemain(?=[\s,.])/i))o.date=addD(t0,1);else if(m=eat(/\sdans (\d{1,2}) jours?(?=[\s,.])/i))o.date=addD(t0,+m[1]);else if(eat(/\s(?:la )?semaine prochaine(?=[\s,.])/i))o.date=addD(monday(t0),7);else if(eat(/\s(?:ce |le )?week[- ]?end(?=[\s,.])/i))o.date=pd(t0).getDay()===0?t0:addD(t0,6-pd(t0).getDay());
  else if(eat(/\s(?:aujourd['’]hui|ce soir|ce matin|cet après-midi)(?=[\s,.])/i))o.date=t0;
  else if(m=eat(/\s(?:le\s)?(\d{1,2})\/(\d{1,2})(?=[\s,.])/)){const y=pd(t0).getFullYear();let d=`${y}-${p2(m[2])}-${p2(m[1])}`;if(d<t0)d=(y+1)+d.slice(4);if(isD(d))o.date=d}
  else if(m=eat(new RegExp('\\s(?:le\\s)?(\\d{1,2})(?:er)?\\s('+MO.join('|')+')(?=[\\s,.])','i'))){const y=pd(t0).getFullYear();let d=`${y}-${p2(MO.indexOf(m[2].toLowerCase())+1)}-${p2(m[1])}`;if(d<t0)d=(y+1)+d.slice(4);if(isD(d))o.date=d}
  else if(m=eat(/\s(?:ce\s)?(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)(?:\sprochain)?(?=[\s,.])/i)){const n=(JO.indexOf(m[1].toLowerCase())-pd(t0).getDay()+7)%7||7;o.date=addD(t0,n)}
  if(bef&&o.date){o.due=o.date;o.date=null;o.prio='important'}
  if(eat(/\s(?:urgent|urgence)(?=[\s,.!])!?/i))o.prio='urgent';else if(eat(/\simportant(?=[\s,.!])!?/i))o.prio='important';
  if(o.time&&!o.date)o.date=mn(o.time)>nowM()?t0:addD(t0,1);
  if(/sport|muscu|gym|courir|footing|yoga|natation|piscine/i.test(s))o.cat='sport';else if(/rdv|rendez-vous|médecin|dentiste|kiné/i.test(s))o.cat='rdv';else if(/aspirateur|ménage|lessive|linge|vaisselle|nettoyer|machine/i.test(s))o.cat='maison';else if(/impôt|banque|comptable|assurance|caf(?![a-zé])|mutuelle|courrier|dossier/i.test(s))o.cat='demarche';
  s=s.replace(/\s+/g,' ').replace(/^[\s,.\-•]+|[\s,]+$/g,'');o.title=cap(s||txt.trim());o.inbox=!o.date&&!o.prio;o.prio=o.prio||'utile';o.durSet=!!o.dur;o.dur=o.dur||(o.cat==='sport'?cfg().sportdur:30);o.at=Date.now();return o}

/* ---------- actions sur les tâches ---------- */
function finish(t){const ch=[[t.id,{...t,done:today(),inbox:false}]];
  if(t.chore&&items.get(t.chore))ch.push([t.chore,{...items.get(t.chore),last:today()}]);
  if(t.repeat&&t.date){let n=t.date;do n=t.repeat==='day'?addD(n,1):t.repeat==='week'?addD(n,7):addM(n,1);while(n<=today());const id=uid();ch.push([id,{...t,id,date:n,due:null,done:null,steps:(t.steps||[]).map(s=>({t:s.t}))}])}
  if(S.focus?.id===t.id)setFocus(null);
  commit(ch,['Fait. Bien joué.','Et une de moins.','Terminé.'][Math.floor(Math.random()*3)])}
const reopen=t=>commit([[t.id,{...t,done:null}]]);
function setFocus(f){S.focus=f;try{f?localStorage.setItem('cop-focus',JSON.stringify(f)):localStorage.removeItem('cop-focus')}catch{}}
const byPrio=(a,b)=>(PO[a.prio]??2)-(PO[b.prio]??2)||(a.due||'9').localeCompare(b.due||'9')||(a.at||0)-(b.at||0);
function next(){const t0=today(),n=nowM(),o=open();
  if(S.focus){const f=items.get(S.focus.id);if(f&&!f.done)return f}
  const timed=o.filter(t=>t.date===t0&&t.time).sort((a,b)=>a.time.localeCompare(b.time));
  const soon=timed.filter(t=>mn(t.time)<=n+20);
  const l=[...soon,...o.filter(t=>t.date===t0&&!t.time).sort(byPrio),...o.filter(t=>t.date&&t.date<t0).sort(byPrio),...o.filter(t=>!t.date&&t.due&&t.due<=addD(t0,2)),...timed.filter(t=>!soon.includes(t)),...o.filter(t=>!t.date&&!t.inbox).sort(byPrio)];
  const u=[...new Set(l)];return u.find(t=>!S.skip.includes(t.id))||(S.skip=[],u[0])}
const choreDue=c=>c.last?addD(c.last,c.every):today();
const choreTask=c=>open().find(t=>t.chore===c.id);
function spread(){const add={},ch=[],t0=today();
  for(const c of all('chore').sort((a,b)=>choreDue(a).localeCompare(choreDue(b)))){if(choreTask(c))continue;const due=choreDue(c);if(due>addD(t0,6))continue;
    let best=null,bs=-1e9;for(let i=0;i<7;i++){const d=addD(t0,i);const v=left(d)-(add[d]||0)*3-(add[d]?120:0)-(due>d?diff(d,due)*30:0);if(v>bs){bs=v;best=d}}
    add[best]=(add[best]||0)+c.dur;const id=uid();ch.push([id,{kind:'task',title:c.title,cat:'maison',prio:'utile',dur:c.dur,date:best,time:null,chore:c.id,at:Date.now()}])}
  ch.length?commit(ch,`${ch.length} tâche${ch.length>1?'s':''} de ménage réparties sur la semaine`):toast('Tout le ménage des 7 prochains jours est déjà placé.')}
function sport(){const c=cfg(),t0=today(),end=addD(t0,6),has=tasks().filter(t=>t.cat==='sport'&&t.date>=t0&&t.date<=end).map(t=>t.date),ch=[];let need=c.sport-has.length;
  while(need-->0){let best=null,bs=-1;for(let i=0;i<7;i++){const d=addD(t0,i);if(has.includes(d))continue;const t=fit(d,c.sportdur,true);if(!t)continue;const gap=has.length?Math.min(...has.map(x=>Math.abs(diff(x,d)))):3;const v=Math.min(gap,3)*1000+left(d);if(v>bs){bs=v;best=[d,t]}}
    if(!best)break;has.push(best[0]);ch.push([uid(),{kind:'task',title:'Séance de sport',cat:'sport',prio:'important',dur:c.sportdur,date:best[0],time:best[1],at:Date.now()}])}
  ch.length?commit(ch,ch.map(([,t])=>`${cap(rel(t.date))} ${t.time}`).join(', ')):toast(has.length>=c.sport?`Tes ${c.sport} séances sont déjà placées.`:'Aucun créneau assez long cette semaine.')}

/* ---------- rendu ---------- */
const TABS=[['today',"Aujourd'hui",'sun'],['agenda','Agenda','cal'],['tasks','Tâches','list'],['home','Maison','home'],['ai','Assistant','chat']];
const ck=(on,a,id,l,p='')=>`<button class="ck ${p} ${on?'on':''}" data-a="${a}" data-id="${esc(id)}" aria-label="${on?'Rouvrir':'Cocher'} ${esc(l)}"><i>${on?ic('ok'):''}</i></button>`;
function row(t,o={}){const st=t.steps||[],b=[];const lt=!t.done&&t.date&&t.date<today();
  if(!o.day&&t.date)b.push(`<span class="${lt?'late':''}">${lt?'prévu ':''}${rel(t.date)}</span>`);if(t.time&&!o.tm)b.push(t.time);if(t.dur)b.push(dur(t.dur));if(t.due&&!t.done)b.push(`<span class="${t.due<=addD(today(),1)?'late':''}">à finir ${t.due<today()?'depuis ':'pour '}${rel(t.due)}</span>`);
  if(t.cat&&t.cat!=='tache'&&CA[t.cat])b.push(CA[t.cat]);if(t.repeat)b.push('se répète');if(st.length)b.push(`${st.filter(s=>s.d).length}/${st.length} étapes`);
  return `<div class="r ${t.done?'done':''}">${o.tm?`<span class="tm">${t.time}</span>`:''}${ck(t.done,t.done?'reopen':'done',t.id,t.title,t.prio)}<button class="t" data-a="edit" data-id="${esc(t.id)}">${esc(t.title)}<small>${b.join(', ')}</small></button></div>`}
function arc(){const c=cfg(),[a,b]=win(c),t0=today(),n=nowM(),cx=170,cy=138,rx=148,ry=116;
  const pt=m=>{const k=Math.PI*(1-Math.min(1,Math.max(0,(m-a)/(b-a))));return[(cx+rx*Math.cos(k)).toFixed(1),(cy-ry*Math.sin(k)).toFixed(1)]};
  const seg=(s,e)=>`M${pt(s)}`+Array.from({length:24},(_,i)=>'L'+pt(s+(e-s)*(i+1)/24)).join('');
  const w=works(t0,c),tm=blocks(t0).filter(x=>x.t||x.meal),[sx,sy]=pt(n),fr=Math.max(0,left(t0)),rest=open().filter(t=>t.date===t0).length;
  let out=n>=b||n<a;
  return `<svg class="arc" viewBox="0 0 340 166" role="img" aria-label="Ta journée de ${c.wake} à ${c.sleep}. Il reste ${dur(fr)} libres.">
  <path d="${seg(a,b)}" fill="none" stroke="currentColor" stroke-opacity=".22" stroke-width="10" stroke-linecap="round"/>
  ${w?`<path d="${seg(mn(w[0]),mn(w[1]))}" fill="none" stroke="currentColor" stroke-opacity=".55" stroke-width="10"/>`:''}
  ${tm.map(x=>{const[X,Y]=pt((x.s+x.e)/2);return`<circle cx="${X}" cy="${Y}" r="7" fill="${x.t?.done?'currentColor':'var(--field)'}" stroke="currentColor" stroke-width="3"/>`}).join('')}
  ${out?'':`<circle cx="${sx}" cy="${sy}" r="15" fill="var(--sun)" stroke="currentColor" stroke-width="3"/>`}
  <text x="170" y="92" text-anchor="middle" style="font-size:34px;font-weight:700;letter-spacing:-1px">${out?'Repos':dur(fr)}</text>
  <text x="170" y="114" text-anchor="middle" style="font-size:14px">${out?'la journée est finie':`encore libres${rest?`, ${rest} chose${rest>1?'s':''} à faire`:''}`}</text>
  <text x="22" y="160" text-anchor="middle">${c.wake}</text><text x="318" y="160" text-anchor="middle">${c.sleep}</text>${w?`<text x="170" y="160" text-anchor="middle" style="fill:var(--onf2)">travail ${w[0]} à ${w[1]}</text>`:''}</svg>`}
function clock(){const f=S.focus;if(!f)return'';const r=f.dur*60-(Date.now()-f.start)/1000,k=Math.max(0,r/(f.dur*60)),C=2*Math.PI*30;
  return `<svg width="76" height="76" viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="30" fill="none" stroke="var(--soft)" stroke-width="14"/><circle cx="38" cy="38" r="30" fill="none" stroke="var(--ring)" stroke-width="14" stroke-dasharray="${C*k} ${C}" transform="rotate(-90 38 38)"/></svg><div><b>${r>0?p2(Math.floor(r/60))+':'+p2(Math.floor(r%60)):'Temps écoulé'}</b><br><span class="m">${r>0?`sur ${dur(f.dur)}`:'Fini, ou encore 10 minutes ?'}</span></div>`}
function nowCard(){const t=next();
  if(!t)return `<section class="now"><h2>${tasks().length?'Rien à faire maintenant':'Vide ta tête ici'}</h2><p class="m">${tasks().length?'Profite, ou note ce qui te trotte dans la tête.':'Écris tout ce que tu dois faire, une chose par ligne. Pas besoin de trier.'}</p><div class="bs"><button class="b p g" data-a="capture">${ic('plus')}Noter quelque chose</button>${tasks().length?'':`<button class="b g" data-a="settings">Régler mes horaires</button>`}</div></section>`;
  const f=S.focus?.id===t.id,s=(t.steps||[]).findIndex(x=>!x.d),t0=today(),lt=t.date&&t.date<t0;
  const why=f?'En cours':t.date===t0&&t.time?(mn(t.time)>nowM()?`À ${t.time}, dans ${dur(mn(t.time)-nowM())}`:`Prévu à ${t.time}`):lt?`Prévu ${rel(t.date)}, toujours utile ?`:t.date===t0?`${PR[t.prio]||''}, environ ${dur(t.dur||20)}`:'Pas de date, un bon moment pour avancer';
  return `<section class="now" aria-label="À faire maintenant"><div class="m">${why}</div><h2>${esc(t.title)}</h2>${f?`<div class="timer" id="timer">${clock()}</div>`:''}
  ${s>=0?`<button class="step" data-a="step" data-id="${esc(t.id)}" data-n="${s}"><span class="ck" style="margin:0"><i></i></span><span>${esc(t.steps[s].t)}<span class="m">, étape ${s+1} sur ${t.steps.length}</span></span></button>`:''}
  <div class="bs">${f?`<button class="b p g" data-a="done" data-id="${esc(t.id)}">C'est fait</button><button class="b" data-a="more">+10 min</button><button class="b" data-a="stopf">Pause</button>`:`<button class="b p g" data-a="go" data-id="${esc(t.id)}">Je commence</button><button class="b" data-a="done" data-id="${esc(t.id)}">Fait</button><button class="b" data-a="skip" data-id="${esc(t.id)}">Autre chose</button><button class="b" data-a="tomorrow" data-id="${esc(t.id)}">Demain</button>`}${!(t.steps||[]).length?`<button class="b" data-a="split" data-id="${esc(t.id)}">Découper en petites étapes</button>`:''}</div></section>`}
function dayList(d,free){const c=cfg(),o=[];
  for(const b of blocks(d)){if(b.t)o.push([b.s,row(b.t,{day:1,tm:1})]);else if(b.work)o.push([b.s,`<div class="r work"><span class="tm">${b.work[0]}</span><span class="t">Travail jusqu'à ${b.work[1]}</span></div>`]);
    else o.push([b.s,`<div class="r"><span class="tm">${hm(b.s)}</span><button class="t" data-a="meal" data-id="${esc(b.meal.id)}">${esc(b.meal.title)}<small>à cuisiner, ${dur(b.meal.min)}, dîner à ${c.dinner}</small></button></div>`])}
  if(free)for(const[a,b]of slots(d))if(b-a>=30)o.push([a+.5,`<button class="free" data-a="slot" data-d="${d}" data-t="${hm(a)}" data-n="${b-a}"><span class="tm">${hm(a)}</span>${ic('plus')}<span>Libre pendant ${dur(b-a)}</span></button>`]);
  return o.sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join('')+tasks().filter(t=>t.date===d&&!t.time).sort((a,b)=>!!a.done-!!b.done||byPrio(a,b)).map(t=>row(t,{day:1})).join('')}
const hint=()=>{const app=navigator.standalone||matchMedia('(display-mode: standalone)').matches,ios=/iPhone|iPad/.test(navigator.userAgent);if(ios&&!app)return`<section class="note y"><h2>Installe-moi d'abord</h2><p>Dans Safari : Partager, puis « Sur l'écran d'accueil ». Ouvre ensuite l'application depuis son icône, car elle ne partage pas ses données avec Safari.</p></section>`;
  const s=localStorage.getItem('cop-save'),f=Math.min(...tasks().map(t=>t.at||Date.now()));if(tasks().length>9&&(s?diff(s,today())>=14:Date.now()-f>7*864e5))return`<section class="note"><h2>Petite sauvegarde ?</h2><p class="m">Tes données sont seulement sur cet iPhone.</p><button class="b p" data-a="backup">Créer une sauvegarde</button></section>`;return''};
const V={
today(){const t0=today(),o=open(),lt=o.filter(t=>t.date&&t.date<t0),inb=o.filter(t=>t.inbox),d=pd(t0),h=new Date().getHours(),wd=d.getDay();
  const al=[...o.filter(t=>t.due&&t.due<=addD(t0,3)&&t.date!==t0).map(t=>row(t)),...all('buy').filter(b=>!b.done&&b.date&&b.date<=addD(t0,3)).map(buyRow),...all('buy').filter(b=>b.done&&b.war&&b.war>=t0&&b.war<=addD(t0,30)).map(b=>`<div class="r"><button class="t" data-a="buy" data-id="${esc(b.id)}">${esc(b.title)}<small>garantie jusqu'au ${rel(b.war)}</small></button></div>`)];
  const sh=all('shop').filter(x=>!x.done).length,l=dayList(t0);
  return `<header class="hero"><div><div class="top"><h1>${cap(long(t0))}</h1><button class="ib" data-a="settings" aria-label="Réglages">${ic('set')}</button></div>${arc()}</div></header><div class="w">${nowCard()}
  ${(wd===0&&h>=16)||(wd===1&&h<12)?`<section class="note y"><h2>Ton bilan est prêt</h2><p class="m">Deux minutes pour démarrer la semaine l'esprit léger.</p><button class="b p" data-a="bilan">Voir le bilan</button></section>`:''}
  ${lt.length?`<section class="note"><h2>${lt.length} chose${lt.length>1?'s':''} en attente</h2><p class="m">Ça arrive. On les replace sans rien perdre.</p><div class="bs"><button class="b p" data-a="relate">Replacer dans la semaine</button><button class="b" data-a="tab" data-v="tasks">Voir</button></div></section>`:''}
  ${hint()}<h2>Ma journée</h2>${l||'<p class="m">Rien de prévu pour l\'instant.</p>'}
  ${al.length?`<h2>À ne pas oublier</h2>${al.join('')}`:''}
  ${inb.length||sh?`<h2>En réserve</h2>`:''}${inb.length?`<div class="r"><button class="t" data-a="seg" data-v="todo">${inb.length} note${inb.length>1?'s':''} à trier<small>dans ta boîte de réception</small></button>${ic('r')}</div>`:''}${sh?`<div class="r"><button class="t" data-a="sub" data-v="courses">${sh} article${sh>1?'s':''} sur la liste de courses</button>${ic('r')}</div>`:''}
  <div class="bs"><button class="b g" data-a="bilan">Bilan de la semaine</button></div></div>`},
agenda(){const d=S.day,m=monday(d),t0=today(),c=cfg(),w=works(d,c),off=(c.off||[]).includes(d),L=Array.from({length:7},(_,i)=>addD(m,i)),lv=load(d);
  return `<div class="w"><div class="ti"><h1>${cap(MO[pd(m).getMonth()])}</h1><div style="display:flex"><button class="ib" data-a="week" data-n="-7" aria-label="Semaine précédente">${ic('l')}</button><button class="b" data-a="day" data-v="${t0}">Auj.</button><button class="ib" data-a="week" data-n="7" aria-label="Semaine suivante">${ic('r')}</button></div></div>
  <div class="wk">${L.map(x=>{const k=load(x);return`<button data-a="day" data-v="${x}" class="${x===t0?'td':''}" aria-pressed="${x===d}" aria-label="${long(x)}, occupé à ${Math.round(k*100)} %"><span>${JO[pd(x).getDay()].slice(0,3)}</span><span class="bar"><i class="${k>.7?'h':''}" style="height:${Math.round(k*100)}%"></i></span><b>${pd(x).getDate()}</b><span>${k>.7?'plein':k>.35?'moyen':'léger'}</span></button>`}).join('')}</div>
  <h2>${cap(long(d))}<small>${d>=t0?`${dur(Math.max(0,left(d)))} libres`:''}</small></h2>${dayList(d,d>=t0)||'<p class="m">Rien ce jour-là.</p>'}
  ${w||off?`<div class="bs"><button class="b" data-a="off" data-v="${d}">${off?'Je travaille finalement ce jour':'Je ne travaille pas ce jour'}</button></div>`:''}
  <h2>Remplir la semaine</h2><div class="bs"><button class="b g" data-a="sport">Caser mes ${c.sport} séances de sport</button><button class="b g" data-a="spread">Répartir le ménage</button><button class="b g" data-a="ics">Envoyer vers Calendrier</button></div></div>`},
tasks(){const q=S.q.toLowerCase(),f=t=>!q||t.title.toLowerCase().includes(q)||(t.note||'').toLowerCase().includes(q),o=open().filter(f),inb=o.filter(t=>t.inbox).sort((a,b)=>b.at-a.at),r=o.filter(t=>!t.inbox),dn=tasks().filter(t=>t.done&&f(t)).sort((a,b)=>b.done.localeCompare(a.done)).slice(0,60);
  const so=(a,b)=>(a.date||'9').localeCompare(b.date||'9')||(a.time||'99').localeCompare(b.time||'99');
  return `<div class="w"><div class="ti"><h1>Tâches</h1></div><div class="seg"><button data-a="seg" data-v="todo" aria-pressed="${S.seg==='todo'}">À faire (${open().length})</button><button data-a="seg" data-v="done" aria-pressed="${S.seg==='done'}">Faites</button></div>
  <input id="q" type="search" placeholder="Chercher" aria-label="Chercher une tâche" value="${esc(S.q)}">
  ${S.seg==='done'?(dn.map(t=>row(t)).join('')||'<p class="m" style="margin-top:16px">Tes tâches terminées apparaîtront ici.</p>'):`
  ${inb.length?`<h2>À trier<small>${inb.length}</small></h2>${true?`<div class="bs"><button class="b p g" data-a="sort">Trier et placer pour moi</button></div>`:''}${inb.map(t=>`<div class="r" style="border:0;min-height:48px">${ck(0,'done',t.id,t.title)}<button class="t" data-a="edit" data-id="${esc(t.id)}">${esc(t.title)}</button></div><div class="ch" style="padding:0 0 10px 40px;border-bottom:1px solid var(--line)">${Object.entries(PR).map(([k,v])=>`<button class="b" data-a="prio" data-id="${esc(t.id)}" data-v="${k}">${v}</button>`).join('')}</div>`).join('')}`:''}
  ${Object.entries(PR).map(([k,v])=>{const l=r.filter(t=>(t.prio||'utile')===k).sort(so);return l.length?`<h2>${v}<small>${{urgent:'à faire vite',important:'compte vraiment',utile:'quand tu peux'}[k]}</small></h2>${l.map(t=>row(t)).join('')}`:''}).join('')}
  ${o.length?'':`<p class="m" style="margin-top:16px">${q?'Aucun résultat.':'Rien à faire. Note une idée avec le bouton en bas.'}</p>`}`}</div>`},
home(){const b={courses:'Courses',repas:'Repas',menage:'Ménage',achats:'Achats'};return `<div class="w"><div class="ti"><h1>Maison</h1></div><div class="seg">${Object.entries(b).map(([k,v])=>`<button data-a="sub" data-v="${k}" aria-pressed="${S.sub===k}">${v}</button>`).join('')}</div>${H[S.sub]()}</div>`},
ai(){return `<div class="w" style="padding-bottom:20px"><div class="ti"><h1>Assistant</h1>${S.chat.length?'<button class="b" data-a="clear">Effacer</button>':''}</div>
  ${S.chat.length?S.chat.map(msg).join(''):`<p style="margin-top:12px">Écris comme tu parles. Je découpe, je cherche les créneaux libres, tu valides. Sépare les choses par des virgules ou des retours à la ligne.</p><div class="bs"><button class="b p g" data-a="prep">Préparer ma semaine</button><button class="b g" data-a="top">Mes 3 priorités</button><button class="b g" data-a="light">Alléger ma journée</button></div><h2>Exemples</h2>${EX.map((e,i)=>`<div class="r"><button class="t" data-a="ex" data-n="${i}">${esc(e)}</button>${ic('up')}</div>`).join('')}<p class="m" style="margin-top:16px">Pour dicter, touche le micro du clavier de ton iPhone.</p>`}</div>`}};
const EX=["Cette semaine je dois faire mes courses, deux séances de sport, appeler mon comptable et nettoyer l'appartement",'Je rentre à 19h, je dois faire du sport, préparer le repas, lancer une machine et acheter un cadeau demain',"Dentiste jeudi à 9h, payer le loyer avant le 5 janvier, acheter du lait et des œufs"];
const buyRow=b=>`<div class="r ${b.done?'done':''}">${ck(b.done,'bought',b.id,b.title,b.prio)}<button class="t" data-a="buy" data-id="${esc(b.id)}">${esc(b.title)}<small>${[b.budget?esc(b.budget)+' €':'',b.done?`acheté ${rel(b.done)}`:b.date?`<span class="${b.date<today()?'late':''}">à acheter ${b.date<today()?'depuis ':'pour '}${rel(b.date)}</span>`:'',b.war?`garantie jusqu'au ${pd(b.war).toLocaleDateString('fr-FR')}`:'',b.every?`tous les ${b.every} mois`:''].filter(Boolean).join(', ')}</small></button></div>`;
const H={
courses(){const l=all('shop'),n=l.filter(x=>x.done).length;return `<form class="add" data-f="shop"><input id="shopin" placeholder="Lait, œufs, café…" aria-label="Ajouter aux courses" enterkeyhint="done" autocomplete="off"><button class="b p">Ajouter</button></form>
  ${l.length?RAY.map(r=>{const k=l.filter(x=>(RAY.includes(x.rayon)?x.rayon:'Autre')===r).sort((a,b)=>!!a.done-!!b.done||a.title.localeCompare(b.title));return k.length?`<h2>${r}</h2>${k.map(x=>`<div class="r ${x.done?'done':''}">${ck(x.done,'shop',x.id,x.title)}<button class="t" data-a="shop" data-id="${esc(x.id)}">${esc(x.title)}${x.qty?`<small>${esc(x.qty)}</small>`:''}</button></div>`).join('')}`:''}).join('')+(n?`<div class="bs"><button class="b" data-a="clearshop">${n>1?`Retirer les ${n} cochés`:"Retirer l'article coché"}</button></div>`:''):'<p class="m">Ta liste est vide. Sépare plusieurs articles par des virgules, ou crée un menu : les ingrédients arrivent ici.</p>'}`},
repas(){const l=all('meal').filter(m=>!m.date||m.date>=today()).sort((a,b)=>(a.date||'9').localeCompare(b.date||'9')),c=cfg();return `<div class="note y"><h2>Créer mon menu</h2><form data-f="menu"><div class="two"><label class="f"><span>Repas</span><input id="mn" type="number" inputmode="numeric" min="1" max="14" value="5"></label><label class="f"><span>Personnes</span><input id="mp" type="number" inputmode="numeric" min="1" max="12" value="${esc(c.people)}"></label><label class="f"><span>Minutes max en semaine</span><input id="mm" type="number" inputmode="numeric" min="5" max="120" value="${esc(c.maxmin)}"></label><label class="f"><span>À utiliser</span><input id="mx" placeholder="Riz, tomates" value=""></label></div>${inp("À éviter toujours","av",c.avoid,'placeholder="Poisson, lactose, viande"')}<div class="bs"><button class="b p g">Proposer un menu et les courses</button></div><p class="m">24 recettes simples. En cas d'allergie, vérifie toujours les ingrédients.</p></form></div>
  <h2>Prévus</h2>${l.map(m=>`<div class="r"><button class="t" data-a="meal" data-id="${esc(m.id)}">${esc(m.title)}<small>${m.date?cap(rel(m.date))+', ':''}${dur(m.min||20)}</small></button>${ic('r')}</div>`).join('')||'<p class="m">Aucun repas prévu.</p>'}<div class="bs"><button class="b" data-a="meal">Ajouter un repas à la main</button></div>`},
menage(){const l=all('chore').sort((a,b)=>choreDue(a).localeCompare(choreDue(b))),is=all('issue').sort((a,b)=>(a.st==='ok')-(b.st==='ok'));return `${l.length?`<div class="bs"><button class="b p g" data-a="spread">Répartir sur la semaine</button><button class="b" data-a="chore">Ajouter</button></div>`+l.map(c=>{const d=choreDue(c),t=choreTask(c);return`<div class="r">${ck(c.last===today(),'chored',c.id,c.title)}<button class="t" data-a="chore" data-id="${esc(c.id)}">${esc(c.title)}<small>${c.last?`fait ${rel(c.last)}, `:''}${t?`placé ${t.date?rel(t.date):'sans date'}`:d<=today()?'<span class="late">à refaire</span>':`à refaire ${rel(d)}`}, ${dur(c.dur)}</small></button></div>`}).join(''):`<div class="note y"><h2>Une routine, sans y penser</h2><p>Aspirateur, salle de bain et linge chaque semaine, draps toutes les deux semaines. Tu pourras tout modifier.</p><div class="bs"><button class="b p" data-a="seedchores">Ajouter cette routine</button><button class="b" data-a="chore">Créer la mienne</button></div></div>`}
  <h2>Problèmes du logement</h2>${is.map(x=>`<div class="r ${x.st==='ok'?'done':''}">${ck(x.st==='ok','issued',x.id,x.title)}<button class="t" data-a="issue" data-id="${esc(x.id)}">${esc(x.title)}<small>${{open:'à signaler',wait:'en attente',ok:'réglé'}[x.st]||''}, noté ${rel(x.date)}</small></button></div>`).join('')||'<p class="m">Une fuite, une ampoule, un volet bloqué ? Garde la trace ici.</p>'}<div class="bs"><button class="b" data-a="issue">Noter un problème</button></div>`},
achats(){const l=all('buy'),o=l.filter(b=>!b.done).sort((a,b)=>byPrio(a,b)||(a.date||'9').localeCompare(b.date||'9')),d=l.filter(b=>b.done).sort((a,b)=>b.done.localeCompare(a.done)),t=sum(o.map(b=>+b.budget||0));return `<div class="bs"><button class="b p g" data-a="buy">Ajouter un achat</button></div>${o.length?`<h2>À acheter<small>${t?`${t} € prévus`:''}</small></h2>${o.map(buyRow).join('')}`:'<p class="m">Un filtre à changer, un cadeau, un meuble : note-le une fois, il réapparaît dans ta journée au bon moment.</p>'}${d.length?`<h2>Achetés et garanties</h2>${d.map(buyRow).join('')}`:''}`}};
function descr(a){const x=a.v||{},b=[];const d=x.date?`${cap(rel(x.date))}${x.time?' à '+x.time:''}`:'';
  if(a.op==='delete')return['Supprimer : '+a.old.title,''];if(a.op==='done')return['Marquer fait : '+a.old.title,''];
  if(d)b.push(d);if(x.kind==='task'){b.push(PR[x.prio],dur(x.dur));if(x.due)b.push('à finir pour '+rel(x.due));if(x.steps?.length)b.push(x.steps.length+' étapes')}
  if(x.kind==='shop')b.push('Courses'+(x.qty?', '+x.qty:''));if(x.kind==='meal')b.push('Repas',dur(x.min));if(x.kind==='buy')b.push('Achat',x.budget?x.budget+' €':'');if(x.kind==='chore')b.push(`Ménage tous les ${x.every} jours`);if(x.kind==='issue')b.push('Logement');
  return[(a.op==='update'?'Modifier : ':'')+x.title,b.filter(Boolean).join(', ')]}
function msg(m,i){if(m.r==='u')return`<div class="msg u">${esc(m.t)}</div>`;let h=`<div class="msg">${esc(m.t)}</div>`;
  if(m.acts?.length){h+=`<div class="prop">${m.acts.map((a,j)=>{const[t,s]=descr(a);let w='';if(!m.ok&&a.v?.kind==='task'&&a.v.date&&a.v.time){const c=clash(a.v.date,a.v.time,a.v.dur,a.id);if(c&&!(c.work&&a.quiet))w=`<small class="late">Chevauche : ${esc(c.title)}</small>`}
    return`<div class="pr"><input type="checkbox" id="ac${i}-${j}" aria-label="Garder ${esc(t)}" data-a="act" data-n="${i}" data-j="${j}" ${a.on?'checked':''} ${m.ok?'disabled':''}>${!m.ok&&a.v?.kind==='task'?`<button data-a="editact" data-n="${i}" data-j="${j}">${esc(t)}<small>${esc(s)}</small>${w}</button><span class="m">Changer</span>`:`<span>${esc(t)}<small>${esc(s)}</small></span>`}</div>`}).join('')}
    <div class="bs">${m.ok?'<span class="m">Ajouté à ton planning.</span>':`<button class="b p g" data-a="apply" data-n="${i}">Valider ${m.acts.filter(a=>a.on).length} élément${m.acts.filter(a=>a.on).length>1?'s':''}</button>${m.menu?`<button class="b" data-a="remenu" data-n="${i}">Autre menu</button>`:''}`}</div></div>`};return h}
let lastTab;
function render(){if(!ready)return;const m=$('main'),keep={},a=document.activeElement,af=m.contains(a)&&a.id?{id:a.id,s:null}:null;
  if(af)try{af.s=[a.selectionStart,a.selectionEnd]}catch{}
  if(lastTab===S.tab)m.querySelectorAll('input[id]:not([type=checkbox])').forEach(e=>keep[e.id]=e.value);
  m.innerHTML=V[S.tab]();for(const k in keep)if($(k)&&k!=='q')$(k).value=keep[k];
  if(af&&$(af.id)){$(af.id).focus({preventScroll:true});if(af.s?.[0]!=null)try{$(af.id).setSelectionRange(...af.s)}catch{}}
  $('nav').innerHTML=TABS.map(([k,l,i])=>`<button data-a="tab" data-v="${k}" ${S.tab===k?'aria-current="page"':''}>${ic(i)}${l}</button>`).join('');
  $('dock').hidden=S.tab!=='ai';$('fab').hidden=S.tab==='ai';$('fab').style.display=S.tab==='ai'?'none':'';$('send').innerHTML=ic('up');
  if(lastTab!==S.tab)m.scrollTop=0;lastTab=S.tab}
const go=t=>{S.tab=t;render()};

/* ---------- fiches ---------- */
const F=(l,n,h)=>`<label class="f"><span>${l}</span>${h.replace('%',`id="f-${n}" name="${n}"`)}</label>`;
const inp=(l,n,v='',x='')=>F(l,n,`<input % value="${esc(v)}" ${x}>`);
const chips=(l,n,o,v)=>`<fieldset><legend>${l}</legend><div class="ch">${Object.entries(o).map(([k,t])=>`<label><input type="radio" id="f-${n}-${k||0}" name="${n}" value="${k}" ${String(v??'')===k?'checked':''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
const txt=(l,n,v='',r=2,p='')=>F(l,n,`<textarea % rows="${r}" placeholder="${p}">${esc(v)}</textarea>`);
const end=(id,l='Enregistrer')=>`<div class="bs"><button class="b p g">${l}</button>${id?`<button type="button" class="b x" data-a="del">Supprimer</button>`:''}</div>`;
const T={
capture:()=>['Vide ta tête',`<textarea id="f-txt" name="txt" rows="5" placeholder="Appeler le comptable mardi&#10;Sport jeudi à 19h&#10;Racheter du café" aria-label="Tes notes">${esc(S.draft)}</textarea><p class="m" style="margin-top:8px">Une chose par ligne. « Demain », « jeudi à 19h » ou « urgent » sont compris tout seuls.</p><div class="bs"><button class="b p g">Noter</button><button type="button" class="b g" data-a="organise">Organise tout pour moi</button></div>`],
task:t=>[t.id?'Modifier':'Nouvelle tâche',`${inp('Quoi ?','title',t.title,'required autocomplete="off"')}${chips('Priorité','prio',PR,t.prio||'utile')}
 <fieldset><legend>Quand ?</legend><div class="ch" style="margin-bottom:8px">${[[today(),"Aujourd'hui"],[addD(today(),1),'Demain'],[addD(today(),(6-pd(today()).getDay()+7)%7||7),'Samedi'],['','Sans date']].map(([v,l])=>`<button type="button" class="b" data-a="setd" data-v="${v}">${l}</button>`).join('')}</div></fieldset><div class="two">${inp('Jour','date',t.date,'type="date"')}${inp('Heure','time',t.time,'type="time"')}${inp('Durée (min)','dur',t.dur||30,'type="number" inputmode="numeric" min="5" max="600"')}${inp('À finir avant le','due',t.due,'type="date"')}</div>
 <div class="bs"><button type="button" class="b g" data-a="findslot">Trouver un créneau libre</button></div>
 ${chips('Type','cat',CA,t.cat||'tache')}${chips('Se répète','repeat',{'':'Non',day:'Chaque jour',week:'Chaque semaine',month:'Chaque mois'},t.repeat||'')}
 ${txt('Petites étapes, une par ligne','steps',(t.steps||[]).map(s=>s.t).join('\n'),3)}${t.id?'<div class="bs"><button type="button" class="b" data-a="split" data-id="'+esc(t.id)+'">Proposer des étapes</button></div>':''}${txt('Note','note',t.note)}${end(t.id)}`],
shop:t=>['Article',`${inp('Article','title',t.title,'required')}${inp('Quantité','qty',t.qty)}${F('Rayon','rayon',`<select %>${RAY.map(r=>`<option ${r===(t.rayon||'Autre')?'selected':''}>${r}</option>`).join('')}</select>`)}${end(t.id)}`],
meal:t=>[t.id?'Repas':'Nouveau repas',`${inp('Plat','title',t.title,'required')}<div class="two">${inp('Jour','date',t.date||today(),'type="date"')}${inp('Préparation (min)','min',t.min||20,'type="number" inputmode="numeric" min="0" max="300"')}</div>${txt('Ingrédients, un par ligne','ingr',(t.ingr||[]).join('\n'),4)}<div class="bs"><button type="button" class="b" data-a="ingr">Mettre les ingrédients dans les courses</button></div>${txt('Recette','how',(t.how||[]).join('\n'),5)}${end(t.id)}`],
chore:t=>[t.id?'Entretien':'Nouvel entretien',`${inp('Quoi ?','title',t.title,'required')}${chips('Fréquence','every',{3:'3 jours',7:'1 semaine',14:'2 semaines',30:'1 mois',90:'3 mois',180:'6 mois',365:'1 an'},t.every||7)}<div class="two">${inp('Durée (min)','dur',t.dur||20,'type="number" inputmode="numeric" min="5" max="300"')}${inp('Dernière fois','last',t.last,'type="date"')}</div>${end(t.id)}`],
buy:t=>[t.id?'Achat':'Nouvel achat',`${inp('Quoi ?','title',t.title,'required')}${chips('Priorité','prio',PR,t.prio||'utile')}<div class="two">${inp('Budget (€)','budget',t.budget,'type="number" inputmode="decimal" min="0" step="any"')}${inp('Date souhaitée','date',t.date,'type="date"')}</div>${chips('À racheter','every',{'':'Non',1:'1 mois',3:'3 mois',6:'6 mois',12:'1 an'},t.every||'')}${inp("Garantie jusqu'au",'war',t.war,'type="date"')}${inp('Où est la facture ?','inv',t.inv,'placeholder="Mail du magasin, tiroir du bureau"')}${txt('Note','note',t.note)}${end(t.id)}`],
issue:t=>[t.id?'Problème':'Nouveau problème',`${inp('Quoi ?','title',t.title,'required')}${chips('Où ça en est','st',{open:'À signaler',wait:'En attente',ok:'Réglé'},t.st||'open')}${txt('Suivi','note',t.note,3,'Appelé le propriétaire, passage prévu jeudi')}${end(t.id)}`],
settings:()=>{const c=cfg();return['Mes horaires et habitudes',`<p class="m">L'agenda et l'assistant s'appuient là-dessus. Les valeurs de départ sont des suppositions, corrige-les une fois.</p><h2>Travail</h2>${[1,2,3,4,5,6,0].map(d=>{const w=c.work?.[d];return`<div class="dayrow"><label><input type="checkbox" id="f-w${d}" name="w${d}" ${w?'checked':''}>${cap(JO[d])}</label><input type="time" id="f-s${d}" name="s${d}" value="${w?.[0]||'09:00'}" aria-label="Début ${JO[d]}"><input type="time" id="f-e${d}" name="e${d}" value="${w?.[1]||'18:30'}" aria-label="Fin ${JO[d]}"></div>`}).join('')}<div class="two">${inp('Trajet (min)','trajet',c.trajet,'type="number" inputmode="numeric" min="0" max="180"')}${inp('Dîner','dinner',c.dinner,'type="time" required')}${inp('Lever','wake',c.wake,'type="time" required')}${inp('Coucher','sleep',c.sleep,'type="time" required')}</div><h2>Sport</h2><div class="two">${inp('Séances par semaine','sport',c.sport,'type="number" inputmode="numeric" min="0" max="7"')}${inp('Durée (min)','sportdur',c.sportdur,'type="number" inputmode="numeric" min="10" max="240"')}</div><h2>Repas</h2><div class="two">${inp('Personnes','people',c.people,'type="number" inputmode="numeric" min="1" max="12"')}${inp('Minutes max en semaine','maxmin',c.maxmin,'type="number" inputmode="numeric" min="5" max="120"')}</div>${inp('À éviter toujours','avoid',c.avoid,'placeholder="Poisson, lactose, viande"')}${end()}<h2>Sauvegarde</h2><p class="m">Tes données restent uniquement sur cet iPhone. Enregistre une copie de temps en temps dans Fichiers ou iCloud Drive.${localStorage.getItem('cop-save')?' Dernière copie : '+rel(localStorage.getItem('cop-save'))+'.':''}</p><div class="bs"><button type="button" class="b g" data-a="backup">Créer une sauvegarde</button><label class="b g" for="imp">Restaurer</label></div><input type="file" id="imp" accept=".json,application/json" style="position:absolute;opacity:0;width:1px;height:1px;min-height:0;padding:0">`]},
bilan:()=>{const t0=today(),L=Array.from({length:7},(_,i)=>addD(t0,i+1)),o=open(),li=(h,l,e)=>`<h2>${h}</h2>${l.length?l.join(''):`<p class="m">${e}</p>`}`,c=cfg(),wk=addD(t0,-6),dn=tasks().filter(t=>t.done>=wk).length,sp=tasks().filter(t=>t.cat==='sport'&&t.date>t0&&t.date<=L[6]).length,ml=all('meal').filter(m=>m.date>t0&&m.date<=L[6]).length,sh=all('shop').filter(s=>!s.done).length;
  const R=(a,b)=>`<div class="r"><span class="t">${a}${b?`<small>${b}</small>`:''}</span></div>`;
  return['Bilan de la semaine',`<div class="note y"><h2>${dn} chose${dn>1?'s':''} faite${dn>1?'s':''} en 7 jours</h2><p class="m">${dn?'Ça compte, même les petites.':'Nouvelle semaine, on repart de zéro.'}</p></div><button type="button" class="b p" style="width:100%" data-a="prep">Prépare ma semaine</button>
  ${li('Oublié ou en retard',o.filter(t=>t.date&&t.date<t0).map(t=>row(t)),'Rien en retard.')}${li('Encore à faire',o.filter(t=>!t.date||t.date===t0).sort(byPrio).slice(0,15).map(t=>row(t)),'Tout est placé.')}
  ${li('Échéances',[...o.filter(t=>t.due&&t.due>=t0&&t.due<=addD(t0,14)).map(t=>row(t)),...all('buy').filter(b=>!b.done&&b.date&&b.date<=addD(t0,14)).map(buyRow)],'Aucune dans les 14 jours.')}
  ${li('Créneaux libres',L.map(d=>{const s=slots(d).filter(([a,b])=>b-a>=45&&b>mn('10:00'));return R(cap(long(d)),s.map(([a,b])=>`${hm(a)} à ${hm(b)}`).join(', ')||'journée pleine')}),'')}
  <h2>Sport, repas, courses</h2>${R(`${sp} séance${sp>1?'s':''} placée${sp>1?'s':''} sur ${c.sport}`)}${R(`${ml} repas prévu${ml>1?'s':''}`)}${R(`${sh} article${sh>1?'s':''} à acheter`)}<div class="bs"><button type="button" class="b g" data-a="sport">Caser le sport</button><button type="button" class="b g" data-a="spread">Répartir le ménage</button></div>`]}};
let back;
function sheet(type,init={}){if(!ready)return;back=back||document.activeElement;S.sheet={type,id:init.id||null,init};const[h,b]=T[type](init);$('sheet').innerHTML=`<form data-f="sheet"><div class="sh"><h2>${h}</h2><button type="button" class="ib" data-a="close" aria-label="Fermer">${ic('x')}</button></div>${b}</form>`;$('sheet').setAttribute('aria-label',h);$('shade').hidden=false;$('sheet').scrollTop=0;
  type==='capture'?$('f-txt').focus():$('sheet').focus()}
function close(){if(S.sheet?.type==='capture')S.draft=$('f-txt').value;S.sheet=null;$('shade').hidden=true;$('sheet').innerHTML='';back?.isConnected&&back.focus?.();back=null}
const vals=()=>Object.fromEntries(new FormData($('sheet').querySelector('form')));
const lines=s=>String(s||'').split('\n').map(x=>x.trim()).filter(Boolean);
const num=(v,d,a,b)=>{v=parseFloat(v);return isFinite(v)?Math.min(b,Math.max(a,v)):d};
function save(){const{type,id,init}=S.sheet,v=vals(),old=id?items.get(id)||init:init;let n;
  if(type==='capture'){const l=lines(v.txt);if(!l.length)return;if(commit(l.map(x=>[uid(),parse(x)]),l.length>1?`${l.length} notes gardées`:'Noté, tu peux oublier')){S.draft='';$('f-txt').value='';close()}return}
  if(type==='settings'){const work={};for(let d=0;d<7;d++)if(v['w'+d]&&v['s'+d]<v['e'+d])work[d]=[v['s'+d],v['e'+d]];n={kind:'settings',work,off:(cfg().off||[]).filter(d=>d>=today()),trajet:num(v.trajet,20,0,180),wake:v.wake||DEF.wake,sleep:v.sleep||DEF.sleep,dinner:v.dinner||DEF.dinner,sport:num(v.sport,2,0,7),sportdur:num(v.sportdur,60,10,240),people:num(v.people,2,1,12),maxmin:num(v.maxmin,20,5,120),avoid:v.avoid};commit([['settings',n]]);toast('Habitudes enregistrées');return close()}
  if(type==='bilan')return;
  const title=v.title.trim();if(!title)return;const d=k=>v[k]||null;
  if(type==='task'){const ps=old.steps||[];n={...old,kind:'task',title,prio:v.prio,cat:v.cat,date:d('date')||(v.time?today():null),time:d('time'),dur:num(v.dur,30,5,600),due:d('due'),repeat:d('repeat'),note:v.note,steps:lines(v.steps).map(t=>ps.find(s=>s.t===t)||{t}),inbox:false,at:old.at||Date.now()}}
  if(type==='shop')n={...old,kind:'shop',title,qty:v.qty,rayon:v.rayon};
  if(type==='meal')n={...old,kind:'meal',title,date:d('date'),min:num(v.min,20,0,300),ingr:lines(v.ingr),how:lines(v.how)};
  if(type==='chore')n={...old,kind:'chore',title,every:+v.every||7,dur:num(v.dur,20,5,300),last:d('last')};
  if(type==='buy')n={...old,kind:'buy',title,prio:v.prio,budget:v.budget,date:d('date'),every:+v.every||null,war:d('war'),inv:v.inv,note:v.note};
  if(type==='issue')n={...old,kind:'issue',title,st:v.st,note:v.note,date:old.date||today()};
  if(init.act){const a=S.chat[init.act[0]].acts[init.act[1]];delete n.act;a.v=n;a.on=true;close();return render()}
  const c=type==='task'&&n.date&&n.time&&clash(n.date,n.time,n.dur,id);
  if(commit([[id||uid(),n]])){close();toast(c?`Enregistré, mais ça chevauche : ${c.title}`:'Enregistré')}}

/* ---------- organisateur ---------- */
const sh2act=l=>{const h=new Set(all('shop').filter(x=>!x.done).map(x=>x.title.toLowerCase()));return l.filter(x=>!h.has(x.title.toLowerCase())&&h.add(x.title.toLowerCase())).map(x=>({op:'add',id:uid(),on:true,v:{kind:'shop',title:x.title,qty:x.qty||'',rayon:x.r!=null?RAY[x.r]:ray(x.title)}}))};
const TK=['kind','title','cat','prio','dur','date','time','due','steps','repeat','note','chore','at','id'];
const tidy=t=>Object.fromEntries(TK.filter(k=>t[k]!==undefined).map(k=>[k,t[k]]).concat([['kind','task'],['inbox',false]]));
/* place une liste de tâches dans les créneaux libres ; les poses provisoires sont retirées à la fin */
function place(list,{from=null,evening=false}={}){const saved=items;items=new Map(saved);const t0=today(),n=nowM(),acts=[],c=cfg();
  const put=(t,date,time,o={})=>{const v={...tidy(t),date,time:time||null},id=t.id||uid();if(!t.id)delete v.id;items.set(id,{...v,id});acts.push({op:t.id?'update':'add',id,v,on:true,...o})};
  try{
  const fixed=list.filter(t=>t.date||t.due&&t.due<t0),chain=evening?list.filter(t=>!t.date).sort((a,b)=>a.rank-b.rank):[],free=evening?[]:list.filter(t=>!t.date);
  for(const t of fixed){const d=t.date||t0;put(t,d,t.time||(t.cat==='sport'||t.cat==='rdv'?fit(d,t.dur,true):t.pro&&d>=t0&&![0,6].includes(pd(d).getDay())?(works(d)?'12:30':fit(d,t.dur)):null),{quiet:t.pro})}
  if(chain.length){let m=from?mn(from):Math.ceil((n+5)/5)*5;const w=works(t0);if(!from&&w&&n<mn(w[1])+c.trajet)m=mn(w[1])+c.trajet;if(m<n)m=Math.ceil((n+5)/5)*5;
    const lim=win(c)[1]-30,over=[],step=(t,q)=>{let g=0,k;while(g++<20&&(k=blocks(t0).find(b=>b.t&&!b.t.done&&b.s<m+t.dur&&b.e>m)))m=k.e;if(m+t.dur>lim||m>=1440)return false;put(t,t0,hm(m),{quiet:true,...q});m+=t.dur;return true};
    for(const t of chain){if(t.pro&&m>=1080){over.push(t);continue}if(!step(t)){over.push(t);continue}
      if(t.cat==='sport')step({title:'Douche',cat:'tache',prio:'utile',dur:15,at:Date.now()});if(t.cook)step({title:'Dîner',cat:'tache',prio:'utile',dur:30,at:Date.now()})}
    const tm=fixed.filter(t=>t.date===addD(t0,1));if(tm.length)step({title:'Préparer demain : '+tm[0].title.toLowerCase(),cat:'tache',prio:'utile',dur:10,at:Date.now()});
    free.push(...over)}
  const sp=tasks().filter(t=>t.cat==='sport'&&t.date>=t0).map(t=>t.date),cnt={};
  free.sort((a,b)=>(a.due||'9').localeCompare(b.due||'9')||(b.cat==='sport')-(a.cat==='sport')||byPrio(a,b)||b.dur-a.dur);
  for(const t of free){let best=null,bs=-1e9;for(let i=evening?1:0;i<7;i++){const d=addD(t0,i),we=[0,6].includes(pd(d).getDay());if(t.due&&d>t.due)break;let h=null,v=Math.min(left(d),300)-(cnt[d]||0)*90;
      if(t.pro){if(we)continue;h=works(d)?'12:30':fit(d,t.dur);if(h&&mn(h)>1050)h=null;if(!h||i===0&&mn(h)<=n)continue;v=1000-i*50-(cnt[d]||0)*20;while(clash(d,h,t.dur)?.t)h=hm(mn(h)+15)}
      else if(t.cat==='sport'){if(sp.includes(d))continue;h=fit(d,t.dur,true);if(!h)continue;v+=Math.min(sp.length?Math.min(...sp.map(x=>Math.abs(diff(x,d)))):2,3)*400}
      else{if(left(d)<t.dur)continue;if(t.cat==='rdv'||/courses/i.test(t.title)){h=fit(d,t.dur);if(!h||/courses/i.test(t.title)&&(mn(h)>1140||pd(d).getDay()===0))continue}if(PO[t.prio]===0)v-=i*200;else if(t.prio==='important'||t.due)v-=i*40}
      if(v>bs){bs=v;best=[d,h]}}
    if(!best)best=[t.due&&t.due>=t0?t.due:null,null];if(best[0]){cnt[best[0]]=(cnt[best[0]]||0)+1;if(t.cat==='sport')sp.push(best[0])}put(t,best[0],best[1],{quiet:t.pro})}
  }finally{items=saved}
  return acts.sort((a,b)=>(a.v.date||'9').localeCompare(b.v.date||'9')||(a.v.time||'99').localeCompare(b.v.time||'99'))}
function say(label,t,acts=[],x={}){S.chat.push({r:'u',t:label},{r:'a',t,acts,...x});S.tab='ai';render();const l=$('main').querySelectorAll('.msg.u');l[l.length-1]?.scrollIntoView({block:'start'})}
function ask(txt){const u=Plan.understand(txt,parse);
  if(!u.items.length&&!u.shop.length)return say(txt,"Je n'ai pas trouvé de chose à faire là-dedans. Écris par exemple « appeler Paul, courses samedi, sport jeudi à 19h ».");
  const a=[...place(u.items,u),...sh2act(u.shop.map(x=>({title:cap(x.t),qty:x.q})))],nd=a.filter(x=>x.v.kind==='task'&&!x.v.date).length;
  say(txt,`${a.length>1?`J'ai rangé ${a.length} choses.`:a.length?"C'est rangé.":'Tout est déjà sur ta liste de courses.'}${a.length?' Touche une ligne pour la changer, puis valide.':''}${a.some(x=>x.quiet&&x.v.time==='12:30')?' Les appels sont à la pause de midi.':''}${nd?` ${nd} chose${nd>1?'s':''} ne rentre${nd>1?'nt':''} pas cette semaine, je la${nd>1?'es':''} garde sans date.`.replace('laes','les'):''}`,a)}
function sortInbox(){const l=open().filter(t=>t.inbox),task=[],a=[];for(const t of l){const u=Plan.understand(t.title,parse);if(u.shop.length&&!u.items.length){a.push(...sh2act(u.shop.map(x=>({title:cap(x.t),qty:x.q}))),{op:'delete',id:t.id,old:{title:t.title},on:true})}else task.push(Plan.guess({...t,durSet:t.dur!==30}))}
  say('Trie et place mes notes',l.length?'Voilà où je les mettrais. Touche une ligne pour la changer.':'Ta boîte est vide, rien à trier.',[...place(task),...a])}
function prep(){const t0=today(),c=cfg(),l=open().filter(t=>!t.date||t.date<t0).map(t=>Plan.guess({...t,date:null,time:null,durSet:true})),end=addD(t0,6);
  const has=tasks().filter(t=>t.cat==='sport'&&(t.date>=t0&&t.date<=end)).length+l.filter(t=>t.cat==='sport').length;for(let i=has;i<c.sport;i++)l.push({title:'Séance de sport',cat:'sport',prio:'important',dur:c.sportdur,at:Date.now()});
  for(const h of all('chore'))if(!choreTask(h)&&choreDue(h)<=end)l.push({title:h.title,cat:'maison',prio:'utile',dur:h.dur,chore:h.id,at:Date.now()});
  if(all('shop').some(x=>!x.done)&&!open().some(t=>/courses/i.test(t.title)))l.push({title:'Faire les courses',cat:'maison',prio:'utile',dur:60,at:Date.now()});
  const no=!all('meal').some(m=>m.date>=t0);say('Prépare ma semaine',(l.length?'Voilà une semaine réaliste. Décoche ce qui ne compte pas vraiment.':'Tout est déjà placé, ta semaine est prête.')+(no?" Aucun repas n'est prévu : tu peux créer un menu dans Maison.":''),place(l))}
function top3(){const t0=today(),sc=t=>(3-(PO[t.prio]??2))*10+(t.due?Math.max(0,25-diff(t0,t.due)*5):0)+(t.date&&t.date<=t0?8:0),l=open().sort((a,b)=>sc(b)-sc(a)).slice(0,3);say('Mes 3 priorités',l.length?l.map((t,i)=>`${i+1}. ${t.title}${t.due?`, pour ${rel(t.due)}`:''}`).join('\n')+'\n\nLe reste peut attendre. Commence par la première.':'Rien à faire pour le moment.')}
function lighten(){const t0=today(),l=open().filter(t=>t.date===t0&&t.prio==='utile'&&t.cat!=='rdv'&&!(t.due&&t.due<=t0)&&t.id!==S.focus?.id);const ex={},a=l.map(t=>{let b=addD(t0,1),bs=-1e9;for(let i=1;i<7;i++){const d=addD(t0,i),v=left(d)-(ex[d]||0)*60-i*15;if(v>bs){bs=v;b=d}}ex[b]=(ex[b]||0)+1;return{op:'update',id:t.id,on:true,v:{...t,date:b,time:null}}});
  say('Allège ma journée',a.length?"On garde l'essentiel aujourd'hui. Le reste peut glisser :":"Il ne reste que l'essentiel aujourd'hui. Pour alléger encore, reporte une tâche avec « Demain ».",a)}
function menuPlan(q){const t0=today(),busy=all('meal').map(m=>m.date),days=[];for(let i=nowM()>1200?1:0;days.length<q.n&&i<30;i++){const d=addD(t0,i);if(!busy.includes(d))days.push({d,we:[0,6].includes(pd(d).getDay())})}
  const r=Plan.menu({days,people:q.p,max:q.m,use:q.x,avoid:cfg().avoid,recent:all('meal').filter(m=>m.date>addD(t0,-14)).map(m=>m.title)}),a=[...r.meals.map(m=>({op:'add',id:uid(),on:true,v:{kind:'meal',...m}})),...sh2act(r.shop)];
  return{t:r.meals.length?`${r.meals.length<q.n?`Je n'ai que ${r.meals.length} recettes qui respectent tes critères.`:`Voilà ${r.meals.length} repas pour ${q.p}.`} Décoche dans les courses ce que tu as déjà.`:'Aucune recette ne respecte ces critères. Augmente le temps ou allège la liste à éviter.',acts:a}}
async function saveFile(name,type,data){const f=new File([data],name,{type});if(navigator.canShare?.({files:[f]})){await navigator.share({files:[f]});return}
  const u=URL.createObjectURL(f),l=document.createElement('a');l.href=u;l.download=name;l.click();setTimeout(()=>URL.revokeObjectURL(u),6e4)}
const backup=()=>saveFile(`copilote-${today()}.json`,'application/json',JSON.stringify({app:'mon-copilote',v:1,items:[...items.values()]})).then(()=>{localStorage.setItem('cop-save',today());toast('Sauvegarde créée');render()}).catch(e=>e?.name!=='AbortError'&&toast("La sauvegarde n'a pas abouti."));
async function restore(f){try{const d=JSON.parse(await f.text()),k=['task','meal','shop','buy','chore','issue','settings'];if(d.app!=='mon-copilote'||!Array.isArray(d.items))throw 0;const l=d.items.filter(x=>x&&typeof x.id==='string'&&k.includes(x.kind)),old=items;items=new Map(l.map(x=>[x.id,x]));store();close();render();toast(`${l.length} éléments restaurés`,()=>{items=old;store();render()})}catch{toast("Ce fichier n'est pas une sauvegarde du copilote.")}}
function apply(i){const m=S.chat[i],ch=[];for(const a of m.acts){if(!a.on)continue;const old=items.get(a.id);if(a.op==='add')ch.push([a.id,a.v]);else if(!old)continue;else if(a.op==='update')ch.push([a.id,a.v]);else if(a.op==='delete')ch.push([a.id,null]);
    else ch.push([a.id,old.kind==='issue'?{...old,st:'ok'}:old.kind==='chore'?{...old,last:today()}:{...old,done:today(),inbox:false}])}
  if(!ch.length)return toast('Coche au moins un élément.');const bk=ch.map(([id])=>[id,items.get(id)||null]);m.ok=1;if(commit(ch))toast('Tout est rangé',()=>{m.ok=0;commit(bk)});else m.ok=0}
function split(t){const st=Plan.steps(t);if(S.sheet?.type==='task'&&$('f-steps')){$('f-steps').value=st.join('\n');return}commit([[t.id,{...t,steps:st.map(t=>({t}))}]],'Commence juste par la première')}
function ics(){const L=Array.from({length:14},(_,i)=>addD(today(),i)),z=s=>String(s).replace(/([\\;,])/g,'\\$1').replace(/\n/g,'\\n'),f=(d,m)=>{while(m>=1440){m-=1440;d=addD(d,1)}return d.replace(/-/g,'')+'T'+hm(m).replace(':','')+'00'},e=open().filter(t=>t.time&&L.includes(t.date));
  if(!e.length)return toast('Donne une heure à une tâche pour pouvoir l\'envoyer.');const st=new Date().toISOString().replace(/[-:]|\.\d+/g,'');
  const o=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Mon copilote//FR',...e.flatMap(t=>['BEGIN:VEVENT',`UID:${t.id}@copilote`,`DTSTAMP:${st}`,`DTSTART:${f(t.date,mn(t.time))}`,`DTEND:${f(t.date,mn(t.time)+(t.dur||30))}`,`SUMMARY:${z(t.title)}`,'BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${z(t.title)}`,'TRIGGER:-PT15M','END:VALARM','END:VEVENT']),'END:VCALENDAR',''].join('\r\n');
  saveFile('copilote.ics','text/calendar',o).then(()=>toast('Ouvre le fichier pour ajouter les rappels à ton calendrier.')).catch(e=>e?.name!=='AbortError'&&toast("L'envoi n'a pas abouti."))}

/* ---------- événements ---------- */
const A={
tab:d=>go(d.v),seg:d=>{S.seg=d.v;go('tasks')},sub:d=>{S.sub=d.v;go('home')},day:d=>{S.day=d.v;render()},week:d=>{S.day=addD(S.day,+d.n);render()},
capture:()=>sheet('capture'),settings:()=>sheet('settings'),bilan:()=>sheet('bilan'),close,
edit:d=>sheet('task',items.get(d.id)),shopedit:d=>sheet('shop',items.get(d.id)),meal:d=>sheet('meal',items.get(d.id)),chore:d=>sheet('chore',items.get(d.id)),buy:d=>sheet('buy',items.get(d.id)),issue:d=>sheet('issue',items.get(d.id)),
slot:d=>sheet('task',{date:d.d,time:d.t,dur:Math.min(30,+d.n)}),
done:d=>{finish(items.get(d.id));reb()},reopen:d=>{reopen(items.get(d.id));reb()},
prio:d=>commit([[d.id,{...items.get(d.id),prio:d.v,inbox:false}]],PR[d.v]),
go:d=>{const t=items.get(d.id);setFocus({id:t.id,start:Date.now(),dur:t.dur||25});render()},stopf:()=>{setFocus(null);render()},
more:()=>{const f=S.focus,p=(Date.now()-f.start)/6e4;setFocus({...f,dur:Math.round(Math.max(p,f.dur)+10)});render()},
skip:d=>{S.skip.push(d.id);render()},tomorrow:d=>commit([[d.id,{...items.get(d.id),date:addD(today(),1),time:null}]],'Reporté à demain'),
step:d=>{const t=items.get(d.id);commit([[t.id,{...t,steps:t.steps.map((s,i)=>i===+d.n?{...s,d:1}:s)}]],'Étape faite')},
relate:()=>{const l=open().filter(t=>t.date&&t.date<today()).sort(byPrio),ex={};commit(l.map(t=>{let d=today();for(let i=0;i<7;i++){const x=addD(today(),i);if(left(x)-(ex[x]||0)>(t.dur||30)+60){d=x;break}}ex[d]=(ex[d]||0)+(t.dur||30)*2;return[t.id,{...t,date:d,time:null}]}),'Replacé sur les prochains jours')},
sport:()=>{sport();reb()},spread:()=>{spread();reb()},ics,
off:d=>{const c=cfg(),o=c.off||[];commit([['settings',{...c,kind:'settings',off:o.includes(d.v)?o.filter(x=>x!==d.v):[...o,d.v]}]])},
clearshop:()=>commit(all('shop').filter(x=>x.done).map(x=>[x.id,null]),'Liste nettoyée'),
chored:d=>{const c=items.get(d.id),t=choreTask(c);if(c.last===today())return commit([[c.id,{...c,last:null}]]);commit([[c.id,{...c,last:today()}],...(t?[[t.id,{...t,done:today()}]]:[])],'Fait')},
seedchores:()=>commit([["Passer l'aspirateur",7,25],['Nettoyer la salle de bain',7,25],['Lancer et étendre le linge',7,20],['Changer les draps',14,15]].map(([title,every,dur])=>[uid(),{kind:'chore',title,every,dur,last:null}]),'Routine ajoutée'),
issued:d=>{const x=items.get(d.id);commit([[x.id,{...x,st:x.st==='ok'?'open':'ok'}]],x.st==='ok'?'':'Réglé')},
bought:d=>{const b=items.get(d.id);if(b.done)return commit([[b.id,{...b,done:null}]]);commit([[b.id,{...b,done:today()}],...(b.every?[[uid(),{...b,done:null,war:null,date:addM(today(),b.every)}]]:[])],b.every?`Acheté. Je te le rappelle dans ${b.every} mois`:'Acheté')},
setd:d=>{$('f-date').value=d.v;if(!d.v)$('f-time').value=''},
findslot:()=>{const n=num($('f-dur').value,30,5,600),sp=vals().cat==='sport',due=$('f-due').value,id=S.sheet.id;for(let i=0;i<14;i++){const x=addD(today(),i);if(due&&x>due)break;if(left(x)<n)continue;const t=fit(x,n,sp,id);if(t){$('f-date').value=x;$('f-time').value=t;return toast(`${cap(rel(x))} à ${t}, c'est libre`)}}toast('Pas de créneau assez long'+(due?' avant la date limite.':'. Réduis la durée ?'))},
del:()=>{const{id,init}=S.sheet;close();if(init.act){S.chat[init.act[0]].acts[init.act[1]].on=false;return render()}commit([[id,null]],'Supprimé')},
ingr:()=>{const h=new Set(all('shop').filter(x=>!x.done).map(x=>x.title.toLowerCase())),l=lines($('f-ingr').value).filter(x=>!h.has(x.toLowerCase()));l.length?commit(l.map(t=>[uid(),{kind:'shop',title:t,rayon:'Autre'}]),`${l.length} ajouté${l.length>1?'s':''} aux courses`):toast('Déjà sur la liste.')},
split:d=>split(items.get(d.id)),
organise:()=>{const t=$('f-txt').value.trim();if(!t)return;$('f-txt').value='';close();S.draft='';ask(t)},
sort:sortInbox,prep:()=>{if(S.sheet)close();prep()},top:top3,light:lighten,backup,
editact:d=>{const a=S.chat[d.n].acts[d.j];sheet('task',{...a.v,id:a.op==='update'?a.id:null,act:[+d.n,+d.j]})},
remenu:d=>{Object.assign(S.chat[d.n],menuPlan(S.chat[d.n].menu));render()},
ex:d=>ask(EX[d.n]),clear:()=>{S.chat=[];render()},apply:d=>apply(+d.n),
act:(d,e)=>{S.chat[d.n].acts[d.j].on=e.checked;render()}};
const reb=()=>{if(S.sheet?.type==='bilan'){const y=$('sheet').scrollTop;sheet('bilan');$('sheet').scrollTop=y}};
A.shop=(d,b)=>{const x=items.get(d.id);if(b.classList.contains('ck'))commit([[x.id,{...x,done:x.done?null:today()}]]);else sheet('shop',x)};
document.addEventListener('click',e=>{if(e.target===$('shade'))return close();const b=e.target.closest('[data-a]');if(!b||b.disabled)return;A[b.dataset.a]?.(b.dataset,b)});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target.dataset.f;
  if(f==='sheet')save();
  else if(f==='shop'){const l=$('shopin').value.split(/[,\n]/).map(s=>s.trim()).filter(Boolean);$('shopin').value='';if(l.length)commit(l.map(t=>[uid(),{kind:'shop',title:cap(t),rayon:ray(t)}]))}
  else if(f==='menu'){const n=num($('mn').value,5,1,14),p=num($('mp').value,2,1,12),m=num($('mm').value,20,5,120),x=$('mx').value.trim();const v=$('f-av').value.trim();if(v!==(cfg().avoid||''))commit([['settings',{...cfg(),kind:'settings',avoid:v}]]);const q={n,p,m,x},o=menuPlan(q);say(`Un menu de ${n} repas pour ${p}, ${m} min max en semaine${x?`, avec ${x}`:''}`,o.t,o.acts,{menu:q})}
  else if(e.target.id==='chatf'){const t=$('chat').value.trim();if(!t)return;$('chat').value='';size();ask(t)}});
const RK=[[/pomme|banane|salade|tomate|carotte|oignon|ail\b|citron|courgette|poireau|avocat|fruit|légume|champignon|épinard|brocoli|orange/i,0],[/lait|œuf|oeuf|beurre|yaourt|fromage|crème|jambon/i,1],[/poulet|bœuf|boeuf|poisson|saumon|viande|steak|dinde|thon frais/i,2],[/pain|baguette|brioche/i,4],[/surgel|glace/i,5],[/eau\b|jus|vin|bière|soda/i,6],[/papier|savon|lessive|éponge|shampo|dentifrice|liquide|poubelle/i,7],[/riz|pâte|café|thé|farine|sucre|huile|conserve|céréale|chocolat|lentille/i,3]];
const ray=t=>RAY[(RK.find(([r])=>r.test(t))||[0,8])[1]];
const size=()=>{const c=$('chat');c.style.height='auto';c.style.height=Math.min(140,c.scrollHeight+3)+'px'};
document.addEventListener('input',e=>{if(e.target.id==='chat')size();if(e.target.id==='q'){S.q=e.target.value;render()}if(e.target.id==='f-txt')S.draft=e.target.value});
document.addEventListener('change',e=>{if(e.target.id==='imp'&&e.target.files[0])restore(e.target.files[0])});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.sheet)close();
  if(e.key==='Tab'&&S.sheet){const l=[...$('sheet').querySelectorAll('button,input,textarea,select')],a=document.activeElement;if(e.shiftKey&&(a===l[0]||a===$('sheet'))){e.preventDefault();l.at(-1).focus()}else if(!e.shiftKey&&a===l.at(-1)){e.preventDefault();l[0].focus()}}
  if(e.target.id==='chat'&&e.key==='Enter'&&!e.shiftKey&&matchMedia('(hover:hover)').matches){e.preventDefault();$('chatf').requestSubmit()}});
let day0=today(),min0=nowM();
setInterval(()=>{if(S.focus&&$('timer'))$('timer').innerHTML=clock();if(nowM()!==min0){min0=nowM();if(today()!==day0){if(S.day===day0)S.day=today();day0=today()}if(S.tab==='today')render()}},1000);

/* ---------- démarrage ---------- */
try{for(const x of JSON.parse(localStorage.getItem('cop-data')||'[]'))items.set(x.id,x);ready=true;$('fab').innerHTML=ic('plus')+'Noter';render()}
catch{$('main').innerHTML='<div class="w"><h1 style="padding-top:40px">Données illisibles</h1><p style="margin-top:12px">Ferme puis rouvre l\'application. Rien n\'a été effacé.</p></div>'}
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
