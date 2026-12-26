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
const R=`Riz sauté aux œufs et légumes|20|riz:160:g:3,œufs:3::1,carottes:2::0,petits pois surgelés:150:g:5,sauce soja:1:petite bouteille:3|Cuire le riz.;Faire revenir les carottes en petits dés avec les petits pois.;Pousser sur le côté, brouiller les œufs.;Ajouter le riz et un peu de sauce soja.
Pâtes au thon et à la tomate|15|pâtes:200:g:3,thon en boîte:1:boîte:3,sauce tomate:1:pot:3,oignons:1::0|Cuire les pâtes.;Faire dorer l'oignon.;Ajouter la sauce et le thon, chauffer 5 minutes.;Mélanger.
Omelette aux champignons et salade|15|œufs:5::1,champignons:200:g:0,salade:1::0,pain:1:baguette:4|Dorer les champignons.;Battre les œufs et verser dessus.;Cuire 4 minutes à feu moyen.;Servir avec la salade et le pain.
Poulet au curry et riz|25|poulet:300:g:2,riz:160:g:3,lait de coco:1:boîte:3,oignons:1::0,curry:1:pot:3|Cuire le riz.;Dorer l'oignon et le poulet en morceaux.;Ajouter le curry et le lait de coco.;Mijoter 12 minutes, vérifier que le poulet est cuit à cœur.
Wraps au poulet et crudités|20|poulet:250:g:2,tortillas:4::4,salade:1::0,tomates:2::0,yaourt nature:1::1|Cuire le poulet en lanières jusqu'à cœur.;Couper les tomates.;Mélanger le yaourt avec sel et poivre.;Garnir et rouler.
Saumon et brocoli à la poêle|20|saumon:2:pavés:2,brocoli:1::0,riz:160:g:3,citrons:1::0|Cuire le riz.;Cuire le brocoli 8 minutes à la vapeur.;Cuire le saumon côté peau, puis retourner.;Servir avec le citron.
Chili rapide aux haricots rouges|25|haricots rouges:1:boîte:3,sauce tomate:1:pot:3,oignons:1::0,poivrons:1::0,riz:160:g:3|Cuire le riz.;Faire revenir oignon et poivron.;Ajouter haricots et sauce tomate.;Mijoter 15 minutes.
Curry de pois chiches|20|pois chiches:1:boîte:3,lait de coco:1:boîte:3,oignons:1::0,curry:1:pot:3,riz:160:g:3,épinards surgelés:200:g:5|Cuire le riz.;Dorer l'oignon avec le curry.;Ajouter pois chiches, épinards et lait de coco.;Mijoter 10 minutes.
Gnocchis poêlés tomates et mozzarella|15|gnocchis:400:g:1,tomates:3::0,mozzarella:1::1|Dorer les gnocchis à la poêle.;Ajouter les tomates en dés 5 minutes.;Ajouter la mozzarella, couvrir 2 minutes.
Soupe de lentilles corail et carottes|25|lentilles corail:150:g:3,carottes:3::0,oignons:1::0,pain:1:baguette:4|Faire revenir oignon et carottes.;Ajouter les lentilles et 70 cl d'eau.;Cuire 18 minutes.;Mixer et servir avec le pain.
Quesadillas aux haricots et fromage|15|tortillas:4::4,haricots rouges:1:boîte:3,fromage râpé:100:g:1,poivrons:1::0|Écraser les haricots.;Garnir les tortillas avec poivron et fromage.;Dorer 3 minutes de chaque côté.
Pâtes crème et champignons|15|pâtes:200:g:3,champignons:250:g:0,crème:20:cl:1,fromage râpé:50:g:1|Cuire les pâtes.;Dorer les champignons.;Ajouter la crème 3 minutes.;Mélanger avec le fromage.
Salade de pois chiches, tomates et feta|10|pois chiches:1:boîte:3,tomates:3::0,feta:100:g:1,concombre:1::0,citrons:1::0|Rincer les pois chiches.;Couper les légumes et la feta.;Assaisonner avec citron et huile.
Steak haché, haricots verts et pommes de terre|25|steaks hachés:2::2,haricots verts surgelés:300:g:5,pommes de terre:400:g:0|Cuire les pommes de terre en petits dés 20 minutes.;Cuire les haricots verts.;Cuire les steaks à cœur.
Shakshuka|20|œufs:4::1,sauce tomate:1:pot:3,poivrons:1::0,oignons:1::0,pain:1:baguette:4|Faire revenir oignon et poivron.;Ajouter la sauce tomate 5 minutes.;Casser les œufs dedans, couvrir 6 minutes.;Servir avec le pain.
Nouilles sautées au tofu|20|nouilles:200:g:3,tofu:200:g:1,carottes:2::0,brocoli:1::0,sauce soja:1:petite bouteille:3|Cuire les nouilles.;Dorer le tofu en dés.;Ajouter les légumes en petits morceaux 8 minutes.;Mélanger avec la sauce soja.
Tartines gratinées tomate mozzarella|15|pain:1:baguette:4,tomates:3::0,mozzarella:1::1,salade:1::0|Garnir le pain de tomate et mozzarella.;Passer 8 minutes au four à 200 °C.;Servir avec la salade.
Dahl de lentilles corail|25|lentilles corail:160:g:3,lait de coco:1:boîte:3,curry:1:pot:3,oignons:1::0,riz:160:g:3|Cuire le riz.;Dorer l'oignon avec le curry.;Ajouter lentilles, lait de coco et un verre d'eau.;Cuire 18 minutes.
Dinde, courgettes et semoule|20|escalopes de dinde:2::2,courgettes:2::0,semoule:150:g:3,citrons:1::0|Dorer les courgettes.;Cuire la dinde en lanières à cœur.;Faire gonfler la semoule.;Servir avec le citron.
Poêlée de courgettes, riz et feta|20|courgettes:2::0,riz:160:g:3,feta:100:g:1,oignons:1::0|Cuire le riz.;Faire revenir oignon et courgettes 10 minutes.;Mélanger et émietter la feta.
Pommes de terre au four et thon|40|pommes de terre:600:g:0,thon en boîte:1:boîte:3,yaourt nature:1::1,salade:1::0|Couper les pommes de terre en deux.;Cuire 35 minutes à 200 °C.;Mélanger thon et yaourt.;Garnir et servir avec la salade.
Poulet rôti aux légumes sur une plaque|40|cuisses de poulet:2::2,carottes:3::0,pommes de terre:400:g:0,oignons:1::0|Couper les légumes.;Tout mettre sur une plaque avec huile et sel.;Cuire 35 à 40 minutes à 200 °C, jusqu'à ce que le poulet soit cuit à cœur.
Bowl riz, avocat et œuf|15|riz:160:g:3,avocats:1::0,œufs:2::1,concombre:1::0,sauce soja:1:petite bouteille:3|Cuire le riz.;Cuire les œufs 7 minutes.;Couper avocat et concombre.;Assembler avec la sauce soja.
Croque au four et salade|15|pain de mie:4:tranches:4,jambon:2:tranches:1,fromage râpé:80:g:1,crème:10:cl:1,salade:1::0|Garnir de jambon, crème et fromage.;Passer 10 minutes au four à 200 °C.;Servir avec la salade.`.split('\n').map(l=>{const[t,m,i,h]=l.split('|');return{t,min:+m,ing:i.split(',').map(x=>{const[n,q,u,r]=x.split(':');return{n,q:+q,u,r:+r}}),how:h.split(';')}});
const MEAT=/poulet|dinde|steak|jambon/,FISH=/saumon|thon/,DAIRY=/crème|mozzarella|feta|fromage|yaourt|gnocchis|pain de mie/,GLU=/pâtes|pain|tortillas|gnocchis|semoule|nouilles|sauce soja/;
const nz=s=>s.toLowerCase().replace(/œ/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const words=s=>nz(String(s||'')).replace(/\b(sans|pas de|pas|allergie|allergique|aux?|a la|a l'|a|reste de|reste|du|de la|de|des|les|le|la)\b/g,' ').split(/[,;\/]|\bet\b|\n/).map(x=>x.trim().replace(/[sx]$/,'')).filter(x=>x.length>2);
function banned(r,av){const w=words(av);const has=re=>r.ing.some(i=>re.test(i.n));for(const x of w){if(/vegeta|vegan|viande/.test(x)&&has(MEAT))return true;if(/vegeta|vegan|poisson/.test(x)&&has(FISH))return true;if(/vegan/.test(x)&&(has(DAIRY)||has(/œufs/)))return true;if(/lactose|lait|laitier/.test(x)&&has(DAIRY))return true;if(/gluten|ble/.test(x)&&has(GLU))return true;if(/soja/.test(x)&&has(/soja|tofu/))return true;if(/coco/.test(x)&&has(/coco/))return true;if(/porc/.test(x)&&has(/jambon/))return true;
    if(r.ing.some(i=>nz(i.n).includes(x))||nz(r.t).includes(x))return true}return false}
function menu({days,people,max,use,avoid,recent}){const out=[],u=words(use),ok=R.filter(r=>!banned(r,avoid));
  for(const d of days){let best=null,bs=-1e9;for(const r of ok){if(out.some(o=>o.r===r)||r.min>max+(d.we?20:0))continue;
      let v=Math.random()*2-(recent.includes(r.t)?6:0);for(const i of r.ing){const c=out.filter(o=>o.r.ing.some(k=>k.n===i.n)).length;if(c&&i.r<3)v+=1.3;if(/^(riz|pâtes|pain|tortillas|pommes de terre)$/.test(i.n)&&c>1)v-=5;if(u.some(w=>nz(i.n).includes(w)))v+=c?1:9}
      if(out.length){const k=out.at(-1).r;if(MEAT.test(r.ing.map(i=>i.n))&&MEAT.test(k.ing.map(i=>i.n)))v-=1.5;if(/^P[âa]tes/.test(r.t)&&/^P[âa]tes/.test(k.t))v-=4}if(v>bs){bs=v;best=r}}
    if(!best)break;out.push({d:d.d,r:best})}
  const shop=new Map(),keep=/curry|sauce soja/;for(const{r}of out)for(const i of r.ing){const k=i.n,e=shop.get(k)||{...i,q:0};e.q=keep.test(k)?1:e.q+i.q*people/2;shop.set(k,e)}
  const f=(q,un)=>un==='g'?Math.ceil(q/10)*10+' g':un==='cl'?Math.ceil(q)+' cl':String(Math.ceil(q))+(un?' '+un+(Math.ceil(q)>1&&!/s$/.test(un)?'s':''):'');
  return{meals:out.map(({d,r})=>({title:r.t,date:d,min:r.min,ingr:r.ing.map(i=>`${i.n}, ${f(keep.test(i.n)?1:i.q*people/2,i.u)}`),how:r.how})),shop:[...shop.values()].map(i=>({title:i.n[0].toUpperCase()+i.n.slice(1),qty:f(i.q,i.u),r:i.r}))}}
return{understand,guess,steps,menu,split}})();
