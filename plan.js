/* Organisateur local : aucune IA, aucun réseau. Comprend une phrase, choisit des recettes, propose des étapes. */
const Plan=(()=>{
const NB={un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7};
const INF="(?:me |m['’]|la |le |les |l['’])?[a-zàâéèêëîïôöùûüç-]{2,}(?:er|ir|re|oir)(?![a-zàâéèêëîïôöùûüç])";
const cut=new RegExp("\\s+(?:et puis|et|puis|ensuite|après)\\s+(?=(?:d['’]|de |à |je |il faut )?(?:"+INF+"|une?\\s+séance|deux|trois|quatre|cinq|\\d+\\s|du sport|sport|mes? |les courses|des courses))",'i');
function split(txt){return txt.replace(/\s+/g,m=>m.includes('\n')?'\n':' ').split(/\n|;|[.!?](?=\s|$)|,(?!\d)/).flatMap(s=>s.split(cut)).map(s=>s.trim()).filter(Boolean)}
const strip=s=>{let p;do{p=s;s=s.replace(/^(?:et|puis|ensuite|enfin|alors|aussi|donc|bon|sinon|cette semaine|la semaine|je dois|je devrais|je veux|je voudrais|j['’]aimerais|j['’]ai|il faut que je|il faut|faut|faudrait|que je|penser à|ne pas oublier de|ne pas oublier|n['’]oublie pas de|je vais|à faire|aussi|encore|d['’](?=[aeiouéèh]))[\s:]+/i,'').replace(/^d['’](?=[aeiouéèh])/i,'').trim()}while(s!==p);return s};
function understand(txt,parse){const o={items:[],shop:[],from:null,evening:false};let shop=false;
  if(/\b(ce soir|aujourd['’]hui)/i.test(txt)&&!/cette semaine/i.test(txt))o.evening=true;
  for(const raw of split(txt)){let m=raw.match(/\bje\s+(?:rentre|finis|termine|sors|arrive|suis (?:rentrée?|chez moi|libre|dispo))[^\d]*(\d{1,2})\s?[h:]\s?(\d\d)?/i);
    if(m&&+m[1]<24){o.from=String(m[1]).padStart(2,'0')+':'+(m[2]||'00');o.evening=true;continue}
    let s=strip(raw);if(!s||/^(cette semaine|ce soir|aujourd['’]hui|demain|merci|bonjour|salut)$/i.test(s))continue;
    const b=s.match(/^(?:r?acheter|prendre|reprendre)\s+(du|de la|de l['’]|des|\d+)\s*(.+)/i),c=shop&&s.match(/^(du|de la|de l['’]|des|\d+)\s*(.+)/i);
    if((b||c)&&!/\b(cadeau|billet|meuble)/i.test(s)){shop=true;const k=b||c;for(const w of k[2].split(/\s+et\s+(?:du |de la |de l['’]|des )?/i))o.shop.push({t:w.replace(/\s(?:demain|ce soir|aujourd['’]hui)$/i,''),q:/^\d/.test(k[1])?k[1]:''});continue}
    shop=false;let n=1;
    if(m=s.match(/^(?:faire\s+)?(une?|deux|trois|quatre|cinq|six|sept|\d)\s+(?:séances?|fois)\s*(?:de\s|d['’]|du\s)?(.*)/i)){n=NB[m[1].toLowerCase()]||+m[1];s=m[2]||'sport'}
    else if(m=s.match(/^(.*?)\s+(deux|trois|quatre|cinq|\d)\s+fois(.*)$/i)){n=NB[m[2].toLowerCase()]||+m[2];s=m[1]+m[3]}
    n=Math.min(7,Math.max(1,n));const t=parse(s);if(!t.title)continue;const l=t.title.toLowerCase();
    if(/^(?:faire )?(?:du |de |une séance de |la )?(?:sport)$/.test(l))t.title='Séance de sport';
    else if(/^(?:faire )?(?:mes |les |des )?courses$/.test(l)){t.title='Faire les courses'}
    else if(t.cat==='sport'&&n>1)t.title='Séance de '+l;
    guess(t);for(let i=0;i<n;i++)o.items.push({...t})}
  return o}
const PRO=/comptable|banque|médecin|docteur|dentiste|kiné|assurance|mairie|mutuelle|caf\b|garage|agence|propriétaire|proprio|syndic|impôts|plombier|électricien|notaire|avocat|école|cpam|urssaf|opérateur/i;
function guess(t){const s=t.title.toLowerCase();t.call=/appel|téléphon|rappeler/.test(s);t.pro=t.call&&PRO.test(s);
  t.rank=/machine|lessive/.test(s)?0:t.cat==='sport'?1:/repas|dîner|cuisin/.test(s)?2:3;t.cook=t.rank===2;
  if(t.rank<1)t.cat='maison';if(t.cook||/ranger|nettoy/.test(s))t.cat='maison';
  if(t.cat!=='sport'&&!t.durSet)t.dur=t.call?15:/courses/.test(s)?60:/nettoy.*(appart|maison|tout)|grand ménage/.test(s)?60:t.rank===0?10:/impôt|dossier|déclaration/.test(s)?45:t.cook?30:t.cat==='rdv'?45:30;
  if(t.prio==='utile'&&(t.pro||t.cat==='sport'||t.cat==='rdv'||/impôt|loyer|facture|payer|dossier/.test(s)))t.prio='important';return t}
function steps(t){const s=t.title.toLowerCase();
  if(/appel|téléphon/.test(s))return['Trouver le numéro','Noter en une phrase ce que je veux dire','Appeler','Noter la réponse et la suite'];
  if(t.cat==='sport')return['Mettre ma tenue','Remplir ma gourde',"M'échauffer 5 minutes",'Faire la séance'];
  if(/courses/.test(s))return['Ouvrir ma liste de courses','Prendre les sacs','Faire les courses','Ranger le frais en premier'];
  if(/impôt|dossier|courrier|facture|assurance|déclar|papier|inscri/.test(s)||t.cat==='demarche')return['Ouvrir le dossier ou le site','Rassembler les papiers utiles','Avancer 10 minutes','Relire et envoyer','Ranger une copie'];
  if(/nettoy|ménage|rang|aspirateur|salle de bain|cuisine/.test(s))return['Lancer une musique','Ramasser ce qui traîne pendant 2 minutes','Faire une seule zone','Continuer avec la suivante','Sortir la poubelle'];
  if(/achet|cadeau|command/.test(s))return['Fixer un budget','Noter 3 idées','En choisir une','Acheter ou commander'];
  if(/rdv|rendez|dentiste|médecin/.test(s))return["Vérifier l'adresse et l'heure",'Préparer les papiers à emporter','Partir 10 minutes en avance'];
  if(/écri|rédig|mail|répondre/.test(s))return['Ouvrir une page vide','Écrire une première phrase imparfaite','Continuer 10 minutes','Relire et envoyer'];
  return['Sortir ce dont j\'ai besoin','Commencer pendant 5 minutes','Continuer ou faire une pause','Ranger et cocher']}

/* Recettes pour 2 personnes. ingrédient:quantité:unité:rayon */
const R=RECETTES.split('\n').map(l=>{const[t,m,i,h]=l.split('|');return{t,min:+m,p:2,ing:i.split(',').map(x=>{const[n,q,u,r]=x.split(':');return{n,q:+q,u,r:+r}}),how:h.split(';')}});
const MEAT=/poulet|dinde|steak|jambon|bœuf|boeuf|porc|lardon|saucisse|merguez|chorizo|bacon|canard|veau|agneau|viande|bouillon|raviolis/i,FISH=/saumon|thon|cabillaud|crevette|poisson|sardine|maquereau|colin|moule|surimi|truite/i,DAIRY=/crème|mozzarella|feta|fromage|yaourt|gnocchis|pains?\b|beurre(?! de cacah)|parmesan|emmental|ricotta|mascarpone|chèvre|lait(?! de coco|ue)|raviolis|pesto|pâte |soupe|gruyère|comté/i,GLU=/pâtes?\b|pains?\b|tortilla|gnocchis|semoule|nouilles|sauce soja|lasagne|raviolis|farine|blé|boulgour|saucisse|brioche|galette|bouillon|soupe|pesto|vermicelle|chapelure/i;
const nz=s=>s.toLowerCase().replace(/œ/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const words=s=>nz(String(s||'')).replace(/\b(sans|pas de|pas|allergie|allergique|aux?|a la|a l'|a|reste de|reste|du|de la|de|des|les|le|la)\b/g,' ').split(/[,;\/]|\bet\b|\n/).map(x=>x.trim().replace(/[sx]$/,'')).filter(x=>x.length>2);
function banned(r,av){const w=words(av);const has=re=>r.ing.some(i=>re.test(i.n));for(const x of w){if(/vegeta|vegan|viande/.test(x)&&has(MEAT))return true;if(/vegeta|vegan|poisson/.test(x)&&has(FISH))return true;if(/vegan/.test(x)&&(has(DAIRY)||has(/œuf|oeuf|raviolis|nouilles/i)))return true;if(/lactose|lait|laitier/.test(x)&&has(DAIRY))return true;if(/gluten|ble/.test(x)&&has(GLU))return true;if(/soja/.test(x)&&has(/soja|tofu/))return true;if(/coco/.test(x)&&has(/coco/))return true;if(/arachide|cacah|noix/.test(x)&&has(/cacah|noix|pesto|curry/i))return true;if(/crustace|fruits? de mer/.test(x)&&has(/crevette|moule|crabe|surimi/i))return true;if(/^oeuf/.test(x)&&has(/pâtes?\b|nouilles|lasagne|raviolis|gnocchis|mayonnaise/i))return true;if(/porc/.test(x)&&has(/jambon|lardon|saucisse|chorizo|bacon|raviolis|merguez/i))return true;
    if(r.ing.some(i=>nz(i.n).includes(x))||nz(r.t).includes(x))return true}return false}
const UN='kg|g|cl|ml|l|boîtes?|pots?|briques?|tranches?|pavés?|têtes?|gousses?|rouleaux?|cubes?|sachets?|paquets?|bouteilles?|petites? bouteilles?|baguettes?|bottes?|cuillères?(?: à (?:soupe|café))?';
const AUX=[[/surgelé/i,5],[/tomate(?!.*(sauce|pot))|carotte|oignon|ail\b|échalote|courgette|courge|aubergine|poivron|poireau|avocat|champignon|brocoli|chou|épinard|salade|concombre|citron|pomme|banane|fruit|herbe|persil|basilic|radis|navet|betterave|endive|fenouil|gingembre/i,0],[/poulet|dinde|bœuf|boeuf|porc|lardon|saucisse|steak|veau|agneau|canard|poisson|saumon|cabillaud|crevette|viande|merguez/i,2],[/lait(?! de coco)|œuf|oeuf|beurre(?! de cacah)|crème|yaourt|fromage|mozzarella|feta|parmesan|emmental|ricotta|chèvre|jambon|tofu|houmous|pâte (brisée|feuilletée|à pizza)/i,1],[/pain|baguette|tortilla|brioche/i,4]];
/* « 200 g de riz », « 3 œufs », « riz, 160 g » ou « riz » */
function ing(line){let l=line.replace(/^[-•\s]+/,'').trim(),m;if(m=l.match(/^([^,\d]+),\s*(\d.*)$/))l=m[2]+' '+m[1];
  m=l.match(new RegExp('^(\\d+(?:[.,/]\\d+)?)\\s*(?:('+UN+')(?=\\s)\\s*)?(?:de\\s+|d[\'’])?(.+)$','i'));let q=null,u='',n=l;
  if(m){const f=m[1].split('/');q=f.length>1?f[0]/f[1]:parseFloat(m[1].replace(',','.'));u=(m[2]||'').toLowerCase();n=m[3].trim();if(u==='kg'){q*=1000;u='g'}if(u==='l'){q*=100;u='cl'}if(u==='ml'){q/=10;u='cl'}if(!/^(g|cl)$/.test(u))u=u.replace(/^petites /,'petite ').replace(/aux$/,'au').replace(/s$/,'').replace(/s à/,' à')}
  const sauce=/sauce|concentré|coulis|en boîte|conserve/i.test(n)||/^(boîte|pot)$/.test(u);return{n:n.toLowerCase(),q,u,r:sauce?3:(AUX.find(([re])=>re.test(n))||[0,3])[1]}}
const qt=(q,un)=>q==null?'':un==='g'?Math.ceil(q/10)*10+' g':un==='cl'?Math.ceil(q)+' cl':String(Math.ceil(q))+(un?' '+(Math.ceil(q)>1&&!/s$/.test(un)&&!/ /.test(un)?un.replace(/eau$/,'eaux').replace(/([^x])$/,'$1s'):un):'');
const line=(i,k=1)=>{const a=qt(i.q==null?null:i.q*k,i.u);return a?a+(i.u?(/^[aeiouyéèêœ]/i.test(i.n)?" d'":' de '):' ')+i.n:i.n};
const kn=i=>nz(i.n).replace(/[sx]\b/g,'')+'|'+(i.q==null?'':i.u);
function menu({days,people,max,use,avoid,recent,book=R,lazy}){const out=[],u=words(use),ok=book.filter(r=>!banned(r,avoid));
  for(const d of days){let best=null,bs=-1e9;for(const r of ok){if(out.some(o=>o.r===r)||r.min>(lazy?10:max+(d.we?20:0)))continue;
      let v=Math.random()*2-(recent.includes(r.t)?6:0)+(r.fav?5:0)+(r.own?1.5:0);for(const i of r.ing){const c=out.filter(o=>o.r.ing.some(k=>k.n===i.n)).length;if(c&&i.r<3)v+=1.3;if(/^(riz|pâtes|pain|tortillas|pommes de terre)$/.test(i.n)&&c>1)v-=5;if(u.some(w=>nz(i.n).includes(w)))v+=c?1:9}
      if(out.length){const k=out.at(-1).r;if(r.ing.some(i=>MEAT.test(i.n))&&k.ing.some(i=>MEAT.test(i.n)))v-=1.5;if(/^P[âa]tes/.test(r.t)&&/^P[âa]tes/.test(k.t))v-=4}if(v>bs){bs=v;best=r}}
    if(!best)break;out.push({d:d.d,r:best})}
  const shop=new Map(),keep=/curry|sauce soja|pesto|cacahuète|parmesan|^ail$/;for(const{r}of out)for(const i of r.ing){const k=kn(i),e=shop.get(k)||{...i,q:i.q==null?null:0};if(i.q!=null)e.q=keep.test(i.n)&&!/^(g|cl)$/.test(i.u)?1:e.q+i.q*people/r.p;shop.set(k,e)}
  return{meals:out.map(({d,r})=>({title:r.t,date:d,min:r.min,ingr:r.ing.map(i=>line(i,keep.test(i.n)&&!/^(g|cl)$/.test(i.u)?1:people/r.p)),how:r.how})),shop:[...shop.values()].map(i=>({title:i.n[0].toUpperCase()+i.n.slice(1),qty:qt(i.q,i.u),r:i.r}))}}
/* « J'ai rangé le passeport dans le tiroir » et « où est mon passeport ? » */
function spot(t){const m=t.trim().match(/^(?:j['’]ai\s+)?(?:rangée?s?|mis|posée?s?|laissée?s?|cachée?s?)\s+(.+?)\s+((?:dans|sur|sous|chez|derrière|devant|au|à|aux|en haut|en bas|avec|près)\s.+?)[.!]?$/i);return m&&{title:m[1].replace(/^(?:(?:le|la|les|mon|ma|mes|un|une)\s+|l['’])/i,''),place:m[2]}}
const where=t=>{const m=t.trim().match(/^o[uù]\s+(?:est|sont|se trouvent?|j['’]ai\s+(?:rangé|mis|posé)|ai[- ]je\s+(?:rangé|mis|posé))(?:[- ]ce que)?\s+(.+?)\s*\??$/i);return m&&m[1].replace(/^(?:(?:le|la|les|mon|ma|mes)\s+|l['’])/i,'')};
const near=(q,t)=>{const w=x=>nz(x).split(/[^a-z0-9]+/).filter(y=>y.length>2).map(y=>y.replace(/[sx]$/,'')),b=nz(t),l=w(q);return l.length>0&&l.some(x=>b.includes(x))};
return{understand,guess,steps,menu,split,R,ing,line,banned,spot,where,near,nz}})();
