/* Verrou : les données sont chiffrées (AES-256-GCM) par une clé aléatoire, elle-même protégée
   par le mot de passe et par un code de secours (PBKDF2-SHA-256). Rien ne quitte l'appareil. */
const Coffre=(()=>{
const S=()=>crypto.subtle,rnd=n=>crypto.getRandomValues(new Uint8Array(n)),IT=600000,AB='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)},un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const enc=async(k,u)=>{const iv=rnd(12);return{iv:b64(iv),ct:b64(new Uint8Array(await S().encrypt({name:'AES-GCM',iv},k,u)))}},dec=async(k,o)=>new Uint8Array(await S().decrypt({name:'AES-GCM',iv:un(o.iv)},k,un(o.ct)));
const kdf=async(t,salt,it)=>S().deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:it},await S().importKey('raw',new TextEncoder().encode(t.normalize('NFC')),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
const norm=t=>t.toUpperCase().replace(/[^A-Z0-9]/g,'');
const wrap=async(key,t)=>{const s=rnd(16);return{s:b64(s),it:IT,...await enc(await kdf(t,s,IT),new Uint8Array(await S().exportKey('raw',key)))}};
return{norm,wrap,
code:()=>[...rnd(16)].map(x=>AB[x%32]).join('').match(/.{4}/g).join('-'),
create:async(pw,rec)=>{const key=await S().generateKey({name:'AES-GCM',length:256},true,['encrypt','decrypt']);return{key,lock:{v:1,delay:5,p:await wrap(key,pw),r:await wrap(key,norm(rec))}}},
/* renvoie la clé, ou null si le secret est faux */
open:async(o,t)=>{try{return await S().importKey('raw',await dec(await kdf(t,un(o.s),o.it),o),'AES-GCM',true,['encrypt','decrypt'])}catch{return null}},
seal:(k,t)=>enc(k,new TextEncoder().encode(t)),unseal:async(k,o)=>new TextDecoder().decode(await dec(k,o))}})();
