/* Questionnaire de fin d'exercice : questions partagées entre le logiciel (parcours.js) et la page du client (questionnaire.html).
   Aucun serveur : les questions voyagent dans la partie du lien après le #, que le navigateur n'envoie pas au site ;
   les réponses reviennent par le mail du client, dans un code que le logiciel relit. */
(function(){
'use strict';
/* k : clé, t : titre court, q : question ({d} et {f} : dates de l'exercice), f : champs [clé, libellé, type], n : plusieurs lignes possibles, a : aide */
const Q=[
{k:'st',t:'Stock',q:'Aviez-vous du stock le {f} (marchandises, matières, produits) ?',f:[['m','Valeur totale hors taxes, au prix d’achat (€)','m']],a:'Joignez votre liste d’inventaire au mail.'},
{k:'ca',t:'Caisse',q:'Aviez-vous des espèces en caisse le {f} ?',f:[['m','Montant compté (€)','m']]},
{k:'fn',t:'Factures à recevoir',q:'Avez-vous reçu un bien ou un service avant le {f} sans avoir encore la facture ?',f:[['l','Fournisseur et objet','t'],['m','Montant hors taxes, même estimé (€)','m']],n:1,a:'Par exemple : électricité de décembre, travaux, honoraires.'},
{k:'fa',t:'Ventes à facturer',q:'Aviez-vous terminé, avant le {f}, des ventes ou travaux pas encore facturés ?',f:[['l','Client et objet','t'],['m','Montant hors taxes (€)','m']],n:1},
{k:'av',t:'Ventes facturées d’avance',q:'Aviez-vous facturé, avant le {f}, des ventes ou travaux à réaliser après cette date ?',f:[['l','Client et objet','t'],['m','Part non réalisée, hors taxes (€)','m']],n:1},
{k:'im',t:'Clients douteux',q:'Des clients risquent-ils de ne jamais vous payer ?',f:[['l','Client','t'],['m','Somme due, TVA comprise (€)','m']],n:1,a:'Indiquez aussi dans la remarque s’il est en liquidation judiciaire.'},
{k:'sa',t:'Salariés',q:'Deviez-vous encore des congés payés ou des primes à vos salariés le {f} ?',f:[['l','Nature (congés, prime…)','t'],['m','Montant brut, même estimé (€)','m']],n:1,a:'Si un cabinet fait vos paies, demandez-lui l’état des congés payés.'},
{k:'ma',t:'Matériel et véhicules',q:'Avez-vous acheté, vendu, donné ou jeté du matériel ou un véhicule entre le {d} et le {f} ?',f:[['l','Bien, et ce qu’il est devenu','t'],['d','Date','d'],['m','Prix (€)','m']],n:1},
{k:'em',t:'Emprunts et crédit-bail',q:'Avez-vous signé un nouvel emprunt, un crédit-bail ou une location longue durée ?',f:[['l','Organisme et objet','t'],['d','Date de signature','d']],n:1,a:'Joignez le contrat et le tableau d’amortissement au mail.'},
{k:'ve',t:'Voitures',q:'L’entreprise possède-t-elle ou loue-t-elle une voiture de tourisme ?',f:[['l','Modèle et immatriculation','t'],['c','CO2 en g/km (case V.7 de la carte grise)','e'],['m','Prix neuf, TVA comprise (€)','m']],n:1,a:'Ne comptez pas les utilitaires à deux places.'},
{k:'pe',t:'Dépenses payées avec votre argent',q:'Avez-vous payé des dépenses de l’entreprise avec votre argent personnel ?',f:[['l','Dépense','t'],['m','Montant, TVA comprise (€)','m']],n:1,a:'Joignez les justificatifs au mail.'},
{k:'am',t:'Amendes',q:'L’entreprise a-t-elle payé des amendes ou des pénalités ?',f:[['m','Montant total (€)','m']]},
{k:'do',t:'Cadeaux et dons',q:'L’entreprise a-t-elle fait des dons à des associations ou des cadeaux à ses clients ?',f:[['l','Bénéficiaire','t'],['m','Montant (€)','m']],n:1,a:'Joignez les reçus fiscaux pour les dons.'},
{k:'di',t:'Dividendes',q:'Les associés ont-ils décidé de se verser des dividendes entre le {d} et le {f} ?',f:[['d','Date de la décision','d'],['m','Montant brut (€)','m']],n:1},
{k:'li',t:'Litiges',q:'Un litige, un procès ou un contrôle est-il en cours ?',f:[['l','De quoi s’agit-il ?','t']]},
{k:'as',t:'Changements',q:'L’adresse, l’activité, le dirigeant ou les associés ont-ils changé ?',f:[['l','Ce qui a changé, et quand','t']]},
{k:'au',t:'Autre information',q:'Y a-t-il autre chose que votre comptable doit savoir ?',f:[['l','Votre message','t']]}];
const par=new Map(Q.map(q=>[q.k,q]));
const enc=o=>{const b=new TextEncoder().encode(JSON.stringify(o));let s='';for(const x of b)s+=String.fromCharCode(x);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const dec=t=>{try{const s=atob(t.replace(/-/g,'+').replace(/_/g,'/')),o=JSON.parse(new TextDecoder().decode(Uint8Array.from(s,c=>c.charCodeAt(0))));return o&&typeof o==='object'?o:null}catch(e){return null}};
const txt=(v,n=200)=>String(v==null?'':v).replace(/[\u0000-\u001f\u007f]+/g,' ').trim().slice(0,n),okD=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&!isNaN(Date.parse(d)),okM=v=>/^\d{1,9}([.,]\d{1,2})?$/.test(v),mt=v=>txt(v,40).replace(/[\s\u202f\u00a0€]/g,''),fd=d=>d.split('-').reverse().join('/');
const dire=(q,o)=>q.q.replace('{d}',fd(o.d)).replace('{f}',fd(o.f));
/* Ne garde que ce qui a la forme attendue : tout vient d'un mail, donc de l'extérieur */
function propre(a){const R={};for(const q of Q){const x=a&&a[q.k];if(!x||!/^[on?]$/.test(x.r))continue;const l=x.r==='o'&&Array.isArray(x.l)?x.l.slice(0,q.n?40:1).map(r=>{const z={};for(const [k,,t] of q.f){let v=txt(r&&r[k]);if(t==='m')v=okM(mt(v))?mt(v).replace('.',','):'';if(t==='d'&&!okD(v))v='';if(t==='e')v=v.replace(/\D/g,'').slice(0,4);if(v)z[k]=v}return z}).filter(z=>Object.keys(z).length):[];R[q.k]={r:x.r,l,c:txt(x.c,400)}}return R}
const code=o=>'CQ1.'+enc(o)+'.FIN';
/* Le code peut avoir été coupé en lignes ou cité avec des « > » par la messagerie */
function lire(t){const m=/CQ1\.([\s\S]*?)\.FIN/.exec(String(t).slice(0,2e5).replace(/=\r?\n/g,''));if(!m)return null;const o=dec(m[1].replace(/[\s>\u200b]/g,''));return o&&typeof o.t==='string'?{t:txt(o.t,20),s:txt(o.s,80),f:txt(o.f,10),a:propre(o.a)}:null}
const REP={o:'Oui',n:'Non','?':'Je ne sais pas'};
function clair(o,A){const L=[];for(const k of o.q){const q=par.get(k),a=A[k];if(!q||!a||!a.r)continue;L.push(q.t+' : '+REP[a.r]);for(const r of a.l||[])L.push('   - '+q.f.map(([c,,t])=>r[c]&&(t==='m'?r[c]+' €':t==='d'?fd(r[c]):t==='e'?r[c]+' g/km':r[c])).filter(Boolean).join(', '));if(a.c)L.push('   Remarque : '+a.c)}return L.join('\n')}
function lien(h){const o=dec(String(h).replace(/^#/,''));if(!o||o.v!==1||!okD(o.d)||!okD(o.f)||!Array.isArray(o.q))return null;const q=o.q.filter(k=>par.has(k));return q.length?{t:txt(o.t,20),s:txt(o.s,80),d:o.d,f:o.f,l:okD(o.l)?o.l:'',m:/^[^\s@<>"?&]+@[^\s@<>"?&]+\.[^\s@<>"?&]+$/.test(o.m||'')?o.m:'',q}:null}
window.Questionnaire={Q,par,enc,dec,code,lire,lien,clair,propre,dire,fd,okM,mt,REP};

/* ---------- Page du client ---------- */
if(!document.body||!document.body.hasAttribute('data-client'))return;
const R=document.getElementById('q'),O=lien(location.hash),el=(n,p={},...k)=>{const e=document.createElement(n);for(const [a,v] of Object.entries(p))a==='on'?e.addEventListener(v[0],v[1]):a in e&&a!=='list'?e[a]=v:e.setAttribute(a,v);for(const x of k)if(x!=null)e.append(x);return e};
addEventListener('hashchange',()=>location.reload());
if(!O){R.append(el('h1',{textContent:'Lien incomplet'}),el('p',{textContent:'Ce lien a été coupé. Demandez à votre comptable de vous le renvoyer, ou répondez-lui directement par mail.'}));return}
const KEY='compta-qc-'+O.t;let A={};try{A=propre(JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
const garder=()=>{try{localStorage.setItem(KEY,JSON.stringify(A))}catch(e){}},cpt=el('p',{className:'av',role:'status'});
const rep=()=>O.q.filter(k=>A[k]&&A[k].r).length,maj=()=>{const n=rep();cpt.textContent=n===O.q.length?'Toutes les questions ont une réponse.':n+' réponse'+(n>1?'s':'')+' sur '+O.q.length};
function champs(q,box){box.replaceChildren();const a=A[q.k];if(!a||!a.r)return;
  if(a.r==='o'){if(!a.l.length)a.l.push({});a.l.forEach((r,i)=>{const g=el('div',{className:'lg'});for(const [k,l,t] of q.f){const id=q.k+'-'+k+'-'+i,er=el('span',{className:'er',id:id+'-e'}),inp=el('input',{id,value:r[k]||'',type:t==='d'?'date':'text',maxLength:200,autocomplete:'off','aria-describedby':id+'-e',on:['input',()=>{r[k]=inp.value;const bad=t==='m'&&inp.value.trim()&&!okM(mt(inp.value));er.textContent=bad?'Écrivez seulement un nombre, par exemple 1250,50':'';inp.setAttribute('aria-invalid',!!bad);garder()}]});if(t==='m')inp.inputMode='decimal';if(t==='e')inp.inputMode='numeric';g.append(el('div',{className:t==='t'?'ch grand':'ch'},el('label',{htmlFor:id,textContent:l}),inp,er))}
      if(a.l.length>1)g.append(el('button',{type:'button',className:'lien',textContent:'Retirer','aria-label':'Retirer la ligne '+(i+1),on:['click',()=>{a.l.splice(i,1);garder();champs(q,box)}]}));box.append(g)});
    if(q.n&&a.l.length<40)box.append(el('button',{type:'button',className:'lien',textContent:'+ Ajouter une ligne',on:['click',()=>{a.l.push({});garder();champs(q,box);const z=box.querySelectorAll('.lg');z[z.length-1].querySelector('input').focus()}]}));if(q.a)box.append(el('p',{className:'aide',textContent:q.a}))}
  const id=q.k+'-c',c=el('input',{id,value:a.c||'',maxLength:400,autocomplete:'off',on:['input',()=>{a.c=c.value;garder()}]});box.append(el('div',{className:'ch grand'},el('label',{htmlFor:id,textContent:'Remarque (facultatif)'}),c))}
const form=el('form',{on:['submit',e=>{e.preventDefault();finir()}]});
O.q.forEach((k,i)=>{const q=par.get(k),box=el('div',{className:'det'}),ch=el('div',{className:'choix'});for(const [v,l] of Object.entries(REP)){const r=el('input',{type:'radio',name:'r-'+k,id:'r-'+k+'-'+v,value:v,checked:!!(A[k]&&A[k].r===v),on:['change',()=>{A[k]={l:[],c:'',...A[k],r:v};garder();champs(q,box);maj()}]});ch.append(el('label',{htmlFor:r.id},r,el('span',{textContent:l})))}
  form.append(el('fieldset',{},el('legend',{},el('small',{textContent:(i+1)+'. '+q.t}),dire(q,O)),ch,box));champs(q,box)});
const fin=el('section',{id:'fin',hidden:true,tabIndex:-1});form.append(el('button',{type:'submit',className:'pri',textContent:'Préparer ma réponse'}));
function finir(){
  const bad=form.querySelector('[aria-invalid=true]');if(bad)return bad.focus();
  const P=propre(A),man=O.q.filter(k=>!P[k]),lis=clair(O,P),obj='Réponses au questionnaire'+(O.s?' : '+O.s:''),tete='Bonjour,\n\nVoici mes réponses pour l’exercice clos le '+fd(O.f)+'.\n\n',cod='\n\nCode à laisser dans le mail, lu par le logiciel de comptabilité :\n'+code({t:O.t,s:O.s,f:O.f,a:P}),T=tete+lis+cod;
  const msg=el('p',{role:'status',className:'ok'}),cop=()=>{const v=()=>{const x=el('textarea',{value:T});x.style.cssText='position:fixed;opacity:0';document.body.append(x);x.select();let r=false;try{r=document.execCommand('copy')}catch(e){}x.remove();return r};return navigator.clipboard&&isSecureContext?navigator.clipboard.writeText(T).then(()=>true,v):Promise.resolve(v())};
  const url=(b)=>'mailto:'+encodeURIComponent(O.m).replace('%40','@')+'?subject='+encodeURIComponent(obj)+'&body='+encodeURIComponent(b.replace(/\n/g,'\r\n')),court=url(T).length<1900;
  const B=[el('button',{type:'button',className:'pri',textContent:'Ouvrir mon mail',on:['click',()=>{if(court){location.href=url(T);msg.textContent='Votre messagerie s’ouvre. Ajoutez vos documents, puis envoyez.'}else cop().then(ok=>{location.href=url('Collez ici vos réponses (déjà copiées).');msg.textContent=ok?'Vos réponses sont copiées : collez-les dans le mail qui s’ouvre, puis envoyez.':'Copiez le texte ci-dessous dans le mail qui s’ouvre.'})}]}),el('button',{type:'button',textContent:'Copier mes réponses',on:['click',()=>cop().then(ok=>{msg.textContent=ok?'Réponses copiées : collez-les dans un mail à votre comptable.':'La copie a échoué : sélectionnez le texte ci-dessous.'})]})];
  if(navigator.share)B.push(el('button',{type:'button',textContent:'Partager',on:['click',()=>navigator.share({title:obj,text:T}).catch(()=>{})]}));
  fin.replaceChildren(el('h2',{textContent:'Dernière étape : envoyez votre réponse'}),man.length?el('p',{className:'att',textContent:'Sans réponse : '+man.map(k=>par.get(k).t).join(', ')+'. Vous pouvez compléter plus haut, ou envoyer ainsi.'}):'',el('p',{textContent:'Rien n’est encore parti. Le mail '+(O.m?'est adressé à '+O.m:'est à adresser à votre comptable')+'. Pensez à joindre les documents demandés.'}),el('div',{className:'bts'},...B),msg,el('details',{},el('summary',{textContent:'Voir le texte envoyé'}),el('pre',{textContent:T})));fin.hidden=false;fin.focus();fin.scrollIntoView({block:'start'})}
R.append(el('h1',{textContent:'Questions de fin d’exercice'}),el('p',{className:'so',textContent:(O.s?O.s+', e':'E')+'xercice du '+fd(O.d)+' au '+fd(O.f)}),el('p',{textContent:'Comptez une dizaine de minutes. Un montant approximatif suffit si vous n’avez pas le chiffre exact. Vos réponses restent sur cet appareil jusqu’à ce que vous les envoyiez par mail'+(O.l?', si possible avant le '+fd(O.l):'')+'.'}),cpt,form,fin);maj();
})();
