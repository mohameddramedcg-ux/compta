/* Contrôles et calculs : charges répétitives, TVA, réviseur, pièces manquantes, impôt sur les sociétés, trésorerie prévue.
   Fonctions pures : écritures en paramètre, montants en centimes. */
(function(){
'use strict';
const {norm,mots,jours,addJ}=window.Tiers,pad=n=>String(n).padStart(2,'0');
const EUR=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}),eur=c=>EUR.format((c||0)/100+0),fd=d=>d?d.split('-').reverse().join('/'):'';
const MO=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'],moL=k=>MO[+k.slice(5,7)-1]+' '+k.slice(0,4);
const fin=k=>{const y=+k.slice(0,4),m=+k.slice(5,7);return k.slice(0,7)+'-'+pad(new Date(Date.UTC(y,m,0)).getUTCDate())};
const mPlus=(k,n)=>{const t=+k.slice(0,4)*12+ +k.slice(5,7)-1+n;return Math.floor(t/12)+'-'+pad(t%12+1)},mDiff=(a,b)=>(+b.slice(0,4)-+a.slice(0,4))*12+ +b.slice(5,7)-+a.slice(5,7);
const jourM=(k,j)=>{const f=fin(k);return k.slice(0,7)+'-'+pad(Math.min(j,+f.slice(8)))};
const med=L=>{const a=L.slice().sort((x,y)=>x-y);return a[Math.floor((a.length-1)/2)]};
const net=(e,re)=>e.lines.reduce((s,l)=>s+(re.test(l[0])?l[1]-l[2]:0),0),tot=e=>e.lines.reduce((s,l)=>s+l[1],0),a1=(e,re)=>e.lines.some(l=>re.test(l[0]));
const AUTO=/^(dot|an\d|bal|ces|cut|ext|emp|tva|is|acq|stk)/;

/* ---------- Charges répétitives ---------- */
function series(E,D,cfg){
  const G=new Map();cfg=cfg||{};
  for(const e of E){if(e.date>D||/^(AN|RB)$/.test(e.j)||AUTO.test(e.src||'')||e.ech)continue;const L=e.lines.filter(l=>l[1]&&/^(6|421|43|16|455)/.test(l[0])&&!/^68/.test(l[0])).sort((a,b)=>b[1]-a[1])[0];if(!L)continue;
    const m=[...new Set(mots(e.lib))];if(!m.length)continue;const k=L[0]+'|'+m.slice(0,4).join(' ');G.set(k,[...(G.get(k)||[]),{e,a:L[0],v:tot(e),h:L[1]}])}
  const O=[];for(const [k,X] of G){X.sort((x,y)=>x.e.date<y.e.date?-1:1);const M=[...new Set(X.map(x=>x.e.date.slice(0,7)))];if(M.length<2||X.length>M.length*1.4)continue;
    const g=M.slice(1).map((m,i)=>mDiff(M[i],m)),p=[1,2,3,6,12].find(p=>g.filter(x=>x===p).length>=Math.max(1,g.length*.65));if(!p||(M.length<3&&!(p===12&&Math.abs(X[1].v-X[0].v)<=X[0].v*.2)))continue;
    const z=X[X.length-1],lm=M[M.length-1],j=med(X.map(x=>+x.e.date.slice(8))),V=X.map(x=>x.v),md=med(V),trou=[],du=[];
    M.slice(1).forEach((m,i)=>{for(let q=mPlus(M[i],p);q<m;q=mPlus(q,p))trou.push(jourM(q,j))});
    let q=mPlus(lm,p);while(jourM(q,j)<=D&&du.length<24){du.push(jourM(q,j));q=mPlus(q,p)}
    const fini=du.length>(p===12?1:3)||!!(cfg[k]&&cfg[k].stop);
    O.push({k,a:z.a,lib:(cfg[k]&&cfg[k].lib)||nom(z.e.lib),p,j,n:X.length,v:z.v,md,fixe:V.slice(-3).every(v=>v===z.v),X,trou:cfg[k]&&cfg[k].stop?[]:trou,du:fini?[]:du.filter(d=>jours(d,D)>=5),next:jourM(fini?mPlus(lm,p):q,j),fini,e:z.e})}
  return O.sort((a,b)=>(a.fini-b.fini)||(b.du.length-a.du.length)||b.v*12/b.p-a.v*12/a.p)}
const nom=l=>String(l).replace(/\b(janv(ier)?|f[ée]vr?(ier)?|mars|avr(il)?|mai|juin|juil(let)?|ao[uû]t|sept(embre)?|oct(obre)?|nov(embre)?|d[ée]c(embre)?)\b\.?/gi,'').replace(/\b20\d\d\b/g,'').replace(/\s{2,}/g,' ').replace(/[\s\-–:,]+$/,'').trim()||l;

/* ---------- TVA ---------- */
const TX=[[2000,'08','Taux normal 20 %'],[1000,'9B','Taux réduit 10 %'],[550,'09','Taux réduit 5,5 %'],[850,'10','Outre-mer 8,5 %'],[210,'2,1 %','Taux particulier 2,1 %']];
/* Répartit la base d'une écriture entre les taux : chaque ligne de TVA cherche les lignes HT dont elle est le taux exact */
function ventiler(B,V){
  let R=B.slice();const O=[];
  for(const t of V.slice().sort((a,b)=>Math.abs(b)-Math.abs(a))){let best=null;const n=Math.min(R.length,9);
    for(let m=1;m<1<<n;m++){let b=0,c=0;for(let i=0;i<n;i++)if(m>>i&1){b+=R[i];c++}const r=TX.find(x=>Math.abs(b*x[0]/1e4-t)<=1+c);if(r&&(!best||c>best.c))best={m,c,b,r:r[0]}}
    if(best){O.push({r:best.r,b:best.b,t});R=R.filter((_,i)=>i>=n||!(best.m>>i&1))}
    else{const b=R.reduce((s,x)=>s+x,0),q=b?t/b*1e4:2000,r=TX.map(x=>x[0]).sort((x,y)=>Math.abs(x-q)-Math.abs(y-q))[0];const bt=Math.round(t*1e4/r);O.push({r,b:Math.abs(bt)>Math.abs(b)&&b?b:bt,t,q:1});R=[]}}
  return {O,reste:R.reduce((s,x)=>s+x,0)}}
const liquid=e=>!a1(e,/^(6(?!58)|7(?!58)|40|41)/)&&((net(e,/^4457/)>0&&!a1(e,/^2/))||a1(e,/^(44551|44567)/));
function tva(E,a,b,o){/* o : {enc, T (lettrage clients), lab} */
  const K={},P=[],AL=[],L=(c,l,x)=>{const k=K[c]||(K[c]={c,l,b:0,t:0,L:[]});if(x){k.b+=x.b||0;k.t+=x.t||0;if(x.b||x.t)k.L.push(x)}return k};
  const al=new Map();if(o.enc&&o.T)for(const i of o.T.I)if(i.v>0||i.avoir)al.set(i.id,i);
  const service=e=>e.lines.filter(l=>/^7/.test(l[0])).every(l=>/^(704|705|706|708)/.test(l[0]))&&a1(e,/^41/);
  let ca=0;
  for(const e of E){if(/^(AN|RB)$/.test(e.j)||e.date>b||liquid(e)||/^(cut|ext)/.test(e.src||''))continue;const dans=e.date>=a;
    const V=e.lines.filter(l=>/^(4457|4452)/.test(l[0])&&l[1]!==l[2]),H=e.lines.filter(l=>/^(7(?!8|9|1|2)|4191)/.test(l[0])&&l[1]!==l[2]),ded=net(e,/^4456[26]/);
    if(dans)for(const [c,re,l] of [['19',/^44562/,'TVA sur immobilisations'],['20',/^44566/,'TVA sur autres biens et services']]){const t=net(e,re);if(t)L(c,l,{id:e.id,d:e.date,lib:e.lib,t})}
    if(dans)ca-=net(e,/^70/);
    if(V.length&&!H.length){if(!dans)continue;const t=-V.reduce((s,l)=>s+l[1]-l[2],0),B=net(e,/^(6|2)/);
      if(ded&&B){const q=ventiler([B],[t]);for(const x of q.O){const r=TX.find(z=>z[0]===x.r);L(r[1],r[2],{id:e.id,d:e.date,lib:e.lib,b:x.b,t:x.t});const g=a1(e,/^4452/)?(/^(60[1-7]|2)/.test(e.lines.filter(l=>/^[26]/.test(l[0])).sort((p,q)=>q[1]-p[1])[0][0])?['B2','Acquisitions intracommunautaires (biens)']:['A3','Services achetés à un prestataire de l’Union européenne']):['A2','Autres opérations imposables (autoliquidation)'];L(g[0],g[1],{id:e.id,d:e.date,lib:e.lib,b:x.b});if(g[0]==='B2')L('17','dont TVA sur acquisitions intracommunautaires',{id:e.id,d:e.date,lib:e.lib,t:x.t})}}
      else P.push({id:e.id,t:'TVA collectée sans vente associée : '+e.lib+', '+eur(t)});continue}
    if(!H.length)continue;
    const {O,reste}=ventiler(H.map(l=>l[2]-l[1]),V.map(l=>l[2]-l[1])),it=al.get(e.id),sv=o.enc&&V.length&&service(e)&&it;
    let parts=dans?[[1,0,e.date]]:[];
    if(sv){parts=[];if(it.v<0){if(dans)parts=[[1,0,e.date]]}else{let c=0;for(const x of it.al){const p0=c;c+=x.v;if(x.d>=a&&x.d<=b)parts.push([c/it.v,p0/it.v,x.d])}}}
    for(const [p1,p0,d] of parts){const f=v=>Math.round(v*p1)-Math.round(v*p0),lib=e.lib+(sv&&(p1-p0)<.9999?' (part encaissée)':'');
      for(const x of O){const r=TX.find(z=>z[0]===x.r);L(r[1],r[2],{id:e.id,d,lib,b:f(x.b),t:f(x.t)});if(x.q&&d===e.date)P.push({id:e.id,t:'Taux de TVA à vérifier : '+e.lib+', '+eur(x.t)+' de TVA sur '+eur(H.reduce((s,l)=>s+l[2]-l[1],0))});
        const cession=H.every(l=>/^(757|775)/.test(l[0]));L(cession?'A2':'A1',cession?'Autres opérations imposables':'Ventes et prestations de services',{id:e.id,d,lib,b:f(x.b)})}}
    if(dans&&reste){const l=H.filter(l=>/^70/.test(l[0]));if(l.length||V.length){const x=norm(e.lib+' '+l.map(z=>o.lab(z[0])).join(' ')),g=/export/.test(x)?['E1','Exportations hors Union européenne']:/intracom|livraison.*(ue|cee)\b/.test(x)?['F2','Livraisons intracommunautaires']:['E2','Autres opérations non imposables'];L(g[0],g[1],{id:e.id,d:e.date,lib:e.lib,b:reste})}}}
  const s=(L2,f)=>L2.reduce((x,c)=>x+(K[c]?Math.round(K[c][f]/100)*100:0),0),brut=s(TX.map(x=>x[1]),'t');
  return {K,P,brut,d19:s(['19'],'t'),d20:s(['20'],'t'),ca}}

/* ---------- Pièces à demander ---------- */
const SANS=/^(627|64|63|66|67|68|69|42|43|44|16|58|1|45|41)/;
function pieces(E,T,D,a){
  const O=[],lib=(e,p)=>({id:e.id,d:e.date,l:e.lib,...p});const seul=new Map();for(const p of T.F.seuls)if(!p.avoir&&!p.rep)seul.set(p.id,p);
  for(const e of E){if(e.date>D||e.date<a||(e.pj||[]).length||/^(AN|RB)$/.test(e.j))continue;const t=-net(e,/^5[13]/);
    if(seul.has(e.id)&&t>0){O.push(lib(e,{v:-seul.get(e.id).v,n:seul.get(e.id).n,ty:'Facture du fournisseur'}));continue}
    if(!t)continue;const x=e.lines.filter(l=>!/^(5|445)/.test(l[0])).sort((p,q)=>(q[1]+q[2])-(p[1]+p[2]))[0];if(!x)continue;
    if(/^47/.test(x[0]))O.push(lib(e,{v:Math.abs(t),ty:t>0?'Nature de la dépense et facture':'Origine de l’encaissement',s:t>0?-1:1}));
    else if(t>0&&/^[26]/.test(x[0])&&!SANS.test(x[0]))O.push(lib(e,{v:t,ty:'Facture ou ticket'}))}
  return O.sort((x,y)=>x.d<y.d?-1:1)}
/* Mois sans mouvement importé pour une banque habituellement alimentée */
function moisBanque(E,acc,a,D){const M=new Set(E.filter(e=>e.lines.some(l=>l[0]===acc)&&!/^(AN|RB)$/.test(e.j)).map(e=>e.date.slice(0,7))),O=[];if(!M.size)return O;const p=[...M].sort()[0];for(let k=p>a.slice(0,7)?p:a.slice(0,7);fin(k)<=D;k=mPlus(k,1))if(!M.has(k))O.push(k);return O}

/* ---------- Réviseur : contrôles du dossier ---------- */
/* c : {E (exercice), all, a, b, D, lab, bal (Map), T:{C,F}, ser, rap, franchise, sample} → [{g:3|2|1, r, t, d, id?, a?, ids?, act?}] */
function reviser(c){
  const O=[],push=(g,r,t,d,x)=>O.push({g,r,t,d,k:r+'|'+t.replace(/\s+/g,' ').slice(0,90),...x}),E=c.E.filter(e=>!/^(AN|RB)$/.test(e.j)),B=c.bal,s=re=>{let v=0;for(const [a,x] of B)if(re.test(a))v+=x;return v};
  for(const e of c.E){const q=net(e,/./);if(q)push(3,'Écritures','Écriture déséquilibrée : '+e.lib,'Écart de '+eur(Math.abs(q))+' le '+fd(e.date)+'. Corrigez un des montants.',{id:e.id})}
  /* doublons */
  const vu=new Map();for(const e of E){if(AUTO.test(e.src||'')||e.src==='ech')continue;const t=e.lines.find(l=>/^4[01]/.test(l[0])),L=e.lines.map(l=>l.join(':')).sort().join(),R=norm(e.ref).replace(/[^a-z0-9]/g,'');
    const ks=[];if(R.length>=3&&t&&/^(AC|VT)$/.test(e.j))ks.push('r'+e.j+R+'|'+(t[1]+t[2]));ks.push('d'+e.date+'|'+L+'|'+norm(e.lib));let o=null;for(const k of ks){if(vu.has(k))o=vu.get(k);else vu.set(k,e)}
    if(o)push(3,'Doublons','Saisie en double ? '+e.lib,(e.ref&&o.ref===e.ref?'Même numéro '+e.ref+' et même':'Même date, même libellé et même')+' montant ('+eur(tot(e))+') que l’écriture du '+fd(o.date)+'. Supprimez l’une des deux si c’est la même pièce.',{id:e.id,ids:[o.id,e.id],dup:!e.num})}
  /* soldes anormaux */
  const an=[[/^51[2-7]/,-1,2,'Banque à découvert dans les comptes','Vérifiez qu’il ne manque pas un relevé ou un encaissement.'],[/^53/,-1,3,'Caisse négative','Une caisse ne peut pas être négative : il manque un retrait ou une recette.'],[/^421/,1,2,'Salaires à payer débiteurs','Le salaire net versé dépasse la paie comptabilisée : il manque sans doute un bulletin.'],[/^43/,1,2,'Organismes sociaux débiteurs','Des cotisations sont payées sans la charge correspondante (645).'],[/^28/,1,3,'Amortissement débiteur','Un compte 28 doit être créditeur.'],[/^2[0-3]/,-1,3,'Immobilisation créditrice','Sortie comptabilisée sans l’entrée, ou mauvais compte.'],[/^455/,1,3,'Compte courant d’associé débiteur','Interdit pour un dirigeant ou un associé personne physique en SARL, SAS ou SA : à rembourser.'],[/^164/,1,2,'Emprunt débiteur','Le capital remboursé dépasse l’emprunt : une partie est sans doute de l’intérêt (661).'],[/^4457/,1,2,'TVA collectée débitrice','La TVA déclarée dépasse la TVA des ventes comptabilisées.'],[/^4456[26]/,-1,2,'TVA déductible créditrice','La TVA déduite dépasse celle des achats comptabilisés.']];
  for(const [a,v] of B)for(const [re,sg,g,t,d] of an)if(re.test(a)&&v*sg>100)push(g,'Soldes',t+' : '+a,c.lab(a)+', solde de '+eur(Math.abs(v))+(v>0?' débiteur':' créditeur')+'. '+d,{a});
  for(const [a,v] of B)if(/^(47[1-5]|58)/.test(a)&&v)push(2,'Soldes','Compte d’attente non soldé : '+a,c.lab(a)+' : '+eur(Math.abs(v))+(/^58/.test(a)?'. Il manque l’autre côté d’un virement interne.':'. Reclassez chaque ligne dans son vrai compte.'),{a});
  for(const [a,v] of B){if(/^6(?!0[39]|[1-6]9|8|59)/.test(a)&&v<-100&&!/^603/.test(a))push(2,'Soldes','Charge créditrice : '+a,c.lab(a)+', '+eur(-v)+'. Avoir ou remboursement supérieur à la charge ? À vérifier.',{a});if(/^70(?!9)/.test(a)&&v>100)push(2,'Soldes','Produit débiteur : '+a,c.lab(a)+', '+eur(v)+'. À vérifier.',{a})}
  /* tiers */
  for(const [side,X] of [['C',c.T.C],['F',c.T.F]]){const S=X.seuls.filter(p=>!p.rep&&!p.avoir),t=S.reduce((x,p)=>x-p.v,0);if(S.length)push(2,'Tiers',S.length+(side==='C'?' encaissement':' règlement')+(S.length>1?'s':'')+(side==='C'?' client':' fournisseur')+(S.length>1?'s':'')+' sans facture',eur(t)+' non rattachés. Factures manquantes, acomptes ou règlements à lettrer.',{go:'tiers',side});
    const v=X.T.filter(t=>t.b[4]>0);if(v.length)push(1,'Tiers',(side==='C'?'Clients':'Fournisseurs')+' en retard de plus de 90 jours : '+v.length,v.slice(0,4).map(t=>t.n+' '+eur(t.b[4])).join(', ')+(side==='C'?'. À relancer, ou à déprécier en fin d’exercice (491).':'.'),{go:'tiers',side})}
  /* TVA */
  if(!c.franchise)for(const e of E){if(liquid(e)||AUTO.test(e.src||''))continue;
    const H=-net(e,/^70/),V=-net(e,/^4457/);if(H>0&&V>0){const q=ventiler(e.lines.filter(l=>/^7/.test(l[0])).map(l=>l[2]-l[1]),e.lines.filter(l=>/^4457/.test(l[0])).map(l=>l[2]-l[1]));if(q.O.some(x=>x.q))push(2,'TVA','TVA de vente inhabituelle : '+e.lib,eur(V)+' pour '+eur(H)+' HT, soit '+(V/H*100).toFixed(1).replace('.',',')+' %. Aucun taux légal ne correspond.',{id:e.id})}
    const D6=net(e,/^(6|2)/),D4=net(e,/^4456[26]/);if(D6>0&&D4>D6*.2+Math.max(5,D6*.002)&&!a1(e,/^(4452|4457)/))push(2,'TVA','TVA déduite trop élevée : '+e.lib,eur(D4)+' pour '+eur(D6)+' HT : plus de 20 %.',{id:e.id});
    if(D4>0&&a1(e,/^2182/))push(1,'TVA','TVA déduite sur un véhicule : '+e.lib,'Déductible pour un utilitaire, pas pour une voiture de tourisme.',{id:e.id});
    if(D4>0&&/\b(hotel|ibis|novotel|airbnb|booking)\b/.test(norm(e.lib)))push(1,'TVA','TVA déduite sur un hébergement : '+e.lib,'La TVA d’hôtel des dirigeants et salariés n’est pas déductible.',{id:e.id})}
  /* numérotation des ventes */
  const S=new Map();for(const e of E)if(e.j==='VT'){const m=/^(.*?)(\d{1,8})$/.exec((e.ref||'').trim());if(m)S.set(m[1],[...(S.get(m[1])||[]),+m[2]])}
  for(const [p,N] of S){if(N.length<4)continue;const u=new Set(N),lo=Math.min(...N),hi=Math.max(...N),z=[];if(hi-lo>N.length*3)continue;for(let i=lo;i<=hi;i++)if(!u.has(i))z.push(i);if(z.length)push(2,'Ventes',z.length+' numéro'+(z.length>1?'s':'')+' de facture de vente manquant'+(z.length>1?'s':''),'Après « '+p+' » : '+z.slice(0,8).join(', ')+(z.length>8?'…':'')+'. La numérotation doit être continue : facture non saisie ou annulée ?')}
  /* charges répétitives */
  for(const x of c.ser){const M=[...x.trou.filter(d=>d>=c.a),...x.du].filter(d=>d<=c.D);if(M.length)push(2,'Régularité',x.lib+' : '+M.length+' échéance'+(M.length>1?'s':'')+' manquante'+(M.length>1?'s':''),'Attendu '+M.slice(0,4).map(d=>'en '+moL(d)).join(', ')+(M.length>4?'…':'')+', environ '+eur(x.md)+'.',{go:'repetitives'});
    for(const y of x.X)if(y.e.date>=c.a&&x.n>=4&&y.v>x.md*1.8&&y.v-x.md>10000)push(1,'Régularité','Montant inhabituel : '+y.e.lib,eur(y.v)+' au lieu de '+eur(x.md)+' d’habitude, le '+fd(y.e.date)+'.',{id:y.e.id})}
  for(const m of [...new Set(E.filter(e=>a1(e,/^641/)&&!/^cut/.test(e.src||'')).map(e=>e.date.slice(0,7)))])if(!E.some(e=>e.date.startsWith(m)&&a1(e,/^645/)))push(2,'Social','Salaires sans cotisations en '+moL(m),'Aucun compte 645 ce mois-là : les charges patronales manquent.',{a:'641'});
  /* classement */
  for(const e of E){const l=e.lines.find(l=>/^(6063|6064|606$|615)/.test(l[0])&&l[1]>=50000);if(l&&/ordinateur|macbook|imprimante|smartphone|iphone|machine|mobilier|bureau assis|fauteuil|serveur/.test(norm(e.lib)))push(1,'Classement','Bien durable en charge ? '+e.lib,eur(l[1])+' HT en '+l[0]+' : à partir de 500 € HT, un bien durable s’immobilise.',{id:e.id});
    if(e.date>c.now)push(2,'Écritures','Date dans le futur : '+e.lib,'Écriture datée du '+fd(e.date)+'.',{id:e.id});}
  /* banque */
  for(const r of c.rap)if(r.e)push(3,'Banque','Écart de rapprochement : '+r.a,'Au '+fd(r.d)+', relevé '+eur(r.s)+', comptabilité '+eur(r.c)+' : écart de '+eur(Math.abs(r.e))+'.',{go:'cloture',a:r.a});
  if(!c.rap.length&&B.size&&s(/^512/))push(1,'Banque','Aucun rapprochement bancaire','Indiquez le solde de votre relevé dans la clôture guidée : le logiciel le compare à la comptabilité.',{go:'cloture'});
  /* capitaux propres */
  const cap=-s(/^101/),cp=-s(/^1[0-4]/)-s(/^[67]/);if(cap>0&&cp<cap/2)push(1,'Capitaux','Capitaux propres sous la moitié du capital',eur(cp)+' pour un capital de '+eur(cap)+'. En société, les associés doivent se prononcer sur la suite dans les quatre mois de l’approbation des comptes.');
  return O.sort((x,y)=>y.g-x.g)}

/* ---------- Impôt sur les sociétés ---------- */
function impot(r,o){/* r : résultat avant impôt ; o : {reint, ded, def, red, mois, ac (acomptes versés)} */
  const f0=r+o.reint-o.ded,cap=f0>0?Math.min(f0,1e8+Math.max(0,f0-1e8)/2):0,di=Math.min(o.def,cap),f=Math.floor((f0-di)/100)*100;
  if(f<=0)return {f0,di,f,b15:0,b25:0,is:0,rest:o.def-di+Math.max(0,-f0)};
  const pl=o.red?Math.round(4250000*o.mois/12):0,b15=Math.min(f,pl),b25=f-b15,is=Math.round((b15*.15+b25*.25)/100)*100;return {f0,di,f,b15,b25,is,rest:o.def-di}}

/* ---------- Trésorerie prévue ---------- */
/* c : {t0 (solde), d0 (date), T (lettrage clients), hist (6 mois : ventes TTC, flux par catégorie), prets:[{d,t}], n (mois), sim} */
function prevoir(c){
  const s=c.sim,n=c.n,fj=+fin(c.d0).slice(8),rs=(fj-+c.d0.slice(8))/fj,k0=rs>.1?c.d0.slice(0,7):mPlus(c.d0,1),pt=i=>i||rs<=.1?1:rs;/* mois entamé : seule la part qui reste est comptée */
  const M=Array.from({length:n},(_,i)=>mPlus(k0,i)),V=()=>M.map(()=>0),ix=d=>{const i=mDiff(k0,d);return i<0?0:i},R={},L=[],row=(k,l,sg)=>{R[k]=V();L.push([k,l,sg]);return R[k]};
  const enc=row('enc','Factures déjà émises',1),ven=row('ven','Ventes à venir',1),fou=row('fou','Fournisseurs et charges',-1),per=row('per','Personnel et cotisations',-1),emb=row('emb','Embauche simulée',-1),tax=row('tax','TVA et impôts',-1),pre=row('pre','Échéances d’emprunt',-1),inv=row('inv','Achat simulé, net du prêt',-1);
  for(const f of c.T.I)if(f.v>0&&f.reste){const t=c.moy.get(f.n),dl=t??c.dso;let d=addJ(f.pd,Math.max(dl,0)+s.ret+(s.cli===f.n?s.cj:0));if(d<=c.d0)d=addJ(c.d0,15+s.ret+(s.cli===f.n?s.cj:0));const i=ix(d);if(i<n)enc[i]+=f.reste}
  const g=1+s.ca/100,dl=Math.max(0,c.dso+s.ret);/* ventes d'un mois encaissées après le délai moyen : réparties entre deux mois */
  const q=Math.floor(dl/30),r=dl%30/30;for(let i=0;i<n;i++){const v=Math.round(c.hist.ven*g*pt(i)),a=Math.round(v*(1-r));if(i+q<n)ven[i+q]+=a;if(i+q+1<n)ven[i+q+1]+=v-a}
  M.forEach((m,i)=>{fou[i]-=Math.round(c.hist.fou*(1+s.ch/100)*pt(i));per[i]-=Math.round(c.hist.per*pt(i));if(s.sal&&i>=s.salm)emb[i]-=Math.round(s.sal*1.42)});
  /* TVA : proportionnelle aux ventes ; l'embauche n'en porte pas */
  M.forEach((m,i)=>{tax[i]-=Math.round(c.hist.tax*(i?g:1)*pt(i))});
  if(c.prets.length)for(const x of c.prets){if(x.d>c.d0&&ix(x.d)<n)pre[ix(x.d)]-=x.t}else M.forEach((_,i)=>pre[i]-=Math.round(c.hist.emb*pt(i)));
  if(s.inv){const i=Math.min(n-1,s.invm);inv[i]-=s.inv;if(s.pret){inv[i]+=s.inv;const t=s.taux/1200,m=t?s.inv*t/(1-(1+t)**-s.pret):s.inv/s.pret;for(let j=i+1;j<n;j++)inv[j]-=Math.round(m)}}
  const net=M.map((_,i)=>L.reduce((x,l)=>x+R[l[0]][i],0)),sf=[];let t=c.t0;for(const v of net){t+=v;sf.push(t)}
  return {M,R,L:L.filter(l=>R[l[0]].some(Boolean)),net,sf}}
window.Controles={series,tva,ventiler,liquid,TX,pieces,moisBanque,reviser,impot,prevoir,mPlus,fin,moL,med,tot,net,a1,AUTO};
})();
