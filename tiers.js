/* Comptes de tiers : retrouve le client ou le fournisseur de chaque ligne 40/41, relie les règlements aux factures
   (lettrage) et calcule les retards. Fonctions pures, montants en centimes : positif = facture, négatif = règlement ou avoir. */
(function(){
'use strict';
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const VIDE=new Set('facture factures fact encaissement encaissements encaisse reglement reglements regle virement virements vir vrt prelevement prelevements prlv prel sepa cheque cheques chq paiement paiements paye client clients fournisseur fournisseurs avoir acompte solde remise recu emis inst instantane instant web carte par pour sur vers les des une avec sans date ref reference numero num janv janvier fevr fevrier fev mars avr avril mai juin juil juillet aout sept septembre oct octobre nov novembre dec decembre sas sasu sarl eurl sci snc selarl euro euros eur ttc achat achats vente ventes note mois trimestre annee du de la le et en au aux'.split(' '));
const mots=s=>(norm(s).replace(/[a-z]*\d[\w\-\/]*/g,' ').match(/[a-z]{3,}/g)||[]).filter(w=>!VIDE.has(w));
const RE={C:/^41(?![89])/,F:/^40(?![89])/};
const jours=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
const addJ=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*864e5).toISOString().slice(0,10);
/* Nom lisible tiré d'un libellé : sans numéros, ni mots d'opération */
function nomLib(l){const w=String(l||'').split(/[\s,;:]+|\s-\s/).filter(x=>x&&!/\d/.test(x)&&!VIDE.has(norm(x).replace(/[^a-z]/g,''))&&/[a-zA-ZÀ-ÿ]/.test(x));return w.join(' ').replace(/^[\s\-–.]+|[\s\-–.]+$/g,'').slice(0,40)}
const collectif=(a,l)=>a.replace(/0+$/,'').length<=3||/^(clients?|fournisseurs?)\b( divers| de biens.*| d.immobilisations.*| - .*| ventes.*| achats.*)?$/i.test(norm(l||'').trim())||!l||/^compte \d/i.test(l);
/* ctx : {E, D (date d'arrêt), tiers (mémoire des factures), lab, al (noms corrigés), let (groupes enregistrés), non (paires refusées)} */
function lire(ctx,side){
  const s=side==='C'?1:-1,re=RE[side],D=ctx.D||'9999',I=[],an0=ctx.E.reduce((m,e)=>e.j!=='AN'&&e.date<m?e.date:m,'9999');
  for(const e of ctx.E){if(e.date>D||(e.j==='AN'&&e.date>an0))continue;const tr=e.lines.some(l=>/^5/.test(l[0]));for(const [a,d,c] of e.lines){if(!re.test(a)||d===c)continue;const v=(d-c)*s;I.push({id:e.id,a,v,date:e.date,pd:e.pd||e.date,ref:e.ref||'',lib:e.lib,j:e.j,pay:e.pay,rep:/^(AN|RB)$/.test(e.j),avoir:v<0&&!tr,num:!!e.num,al:[],g:null})}}
  const al=ctx.al||{},N=new Map(),T=(ctx.tiers||[]).filter(t=>t.kw&&t.kw.length>=4&&(t.type==='vente')===(side==='C'));
  const nomme=(it,n,k)=>{it.k=k;it.n=al[side+k]||n;return it};
  const own=it=>{const l=ctx.lab(it.a);if(!collectif(it.a,l))return nomme(it,l.replace(/^(clients?|fournisseurs?)\s*[-:]?\s+/i,''),'c'+it.a);if(it.rep)return nomme(it,'Soldes repris','repris');
    const L=' '+norm(it.lib).replace(/[^a-z0-9]+/g,' ')+' ',t=T.find(t=>L.includes(' '+t.kw+' '));if(t)return nomme(it,t.n,'t'+t.kw);const m=mots(it.lib);return m.length?nomme(it,nomLib(it.lib)||m.join(' '),[...new Set(m)].sort().join(' ')):null};
  const F=I.filter(i=>i.v>0||i.avoir),P=I.filter(i=>!(i.v>0||i.avoir));
  for(const it of F){if(!own(it))nomme(it,'Non identifié','?');if(!N.has(it.k))N.set(it.k,{n:it.n,k:it.k,w:new Set(mots(it.n).concat(it.k[0]==='?'?[]:mots(it.k)))});it.n=N.get(it.k).n}
  const byId=new Map();for(const f of F)byId.set(f.id,f);
  for(const it of P){const f=it.pay&&byId.get(it.pay);if(f&&f.a===it.a){it.k=f.k;it.n=f.n;continue}const o=own(it);if(o&&N.has(it.k)){it.n=N.get(it.k).n;continue}
    const w=mots(it.lib);let best=[],bs=0;for(const x of N.values()){const c=w.filter(z=>z.length>=4&&x.w.has(z)).length;if(c>bs){bs=c;best=[x]}else if(c&&c===bs)best.push(x)}
    if(bs&&new Set(best.map(x=>x.n)).size===1){it.k=best[0].k;it.n=best[0].n}else if(!o)nomme(it,'Non identifié','?')}
  return I}
const lettre=n=>{let s='';for(n++;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s.padStart(2,'A')};
/* Sous-ensemble dont la somme vaut exactement t ; null s'il n'y en a pas ou s'il y en a plusieurs */
function sommeDe(L,t,max){let sol=null,n=0;const X=L.slice(0,14),go=(i,r,c)=>{if(n>1)return;if(!r&&c.length){n++;sol=c.slice();return}if(i>=X.length||c.length>=max)return;go(i+1,r-X[i].v,[...c,X[i]]);go(i+1,r,c)};go(0,t,[]);return n===1?sol:null}
function lettrer(ctx,side){
  const I=lire(ctx,side),G=[],neuf=[],prop=[],non=new Set(ctx.non||[]);
  const by=new Map();for(const i of I){const k=i.id+'|'+i.a;by.set(k,[...(by.get(k)||[]),i])}
  for(const g of ctx.let||[]){if(g.s!==side)continue;const m=[];for(const [id,v] of g.m){const i=(by.get(id+'|'+g.a)||[]).find(i=>!i.g&&i.v===v&&!m.includes(i));if(!i)break;m.push(i)}if(m.length!==g.m.length||m.reduce((s,i)=>s+i.v,0))continue;for(const i of m)i.g=g;G.push({...g,I:m})}
  const pris=new Set((ctx.let||[]).map(g=>g.k));let c=0;const code=()=>{let k;do k=lettre(c++);while(pris.has(k));pris.add(k);return k};
  const refuse=m=>non.has(side+m.map(i=>i.id).sort((a,b)=>a-b).join('-')),fait=(m,why)=>{if(refuse(m))return false;const g={k:code(),s:side,a:m[0].a,m:m.map(i=>[i.id,i.v]),d:m.reduce((x,i)=>i.date>x?i.date:x,''),w:why};for(const i of m)i.g=g;neuf.push(g);G.push({...g,I:m});return true};
  const F=I.filter(i=>i.v>0).sort((a,b)=>a.pd<b.pd?-1:a.pd>b.pd?1:a.id-b.id),P=I.filter(i=>i.v<0).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.id-b.id);
  const lb=p=>F.filter(f=>!f.g&&f.a===p.a&&f.date<=addJ(p.date,10)),cl=s=>norm(s).replace(/[^a-z0-9]/g,'');
  /* 1. facture désignée à l'import du relevé  2. numéro de facture dans le libellé */
  for(const p of P){if(p.g||!p.pay)continue;const f=F.find(f=>f.id===p.pay&&!f.g&&f.a===p.a);if(f&&f.v===-p.v)fait([f,p],'Facture choisie à l’import')}
  for(const p of P){if(p.g)continue;const t=cl(p.lib+' '+p.ref),L=lb(p).filter(f=>{const r=cl(f.ref);return r.length>=4&&/\d{2}/.test(r)&&t.includes(r)});if(L.length&&L.reduce((s,f)=>s+f.v,0)===-p.v)fait([...L,p],'Numéro de facture dans le libellé')}
  /* 3. même tiers : même montant, puis plusieurs factures payées ensemble, puis une facture payée en plusieurs fois */
  const ok=p=>p.k!=='?'&&p.k!=='repris';
  for(const p of P){if(p.g||!ok(p))continue;const f=lb(p).find(f=>f.n===p.n&&f.v===-p.v&&!refuse([f,p]));if(f)fait([f,p],'Même tiers, même montant')}
  for(const p of P){if(p.g||!ok(p))continue;const L=lb(p).filter(f=>f.n===p.n);let s=0;const suite=[];for(const f of L){s+=f.v;suite.push(f);if(s>=-p.v)break}
    const m=s===-p.v&&suite.length>1?suite:sommeDe(L,-p.v,4);if(m&&m.length>1)fait([...m,p],m.length+' factures réglées ensemble')}
  for(const f of F){if(f.g||!ok(f))continue;const L=P.filter(p=>!p.g&&p.n===f.n&&p.a===f.a&&p.date>=addJ(f.date,-10)),m=sommeDe(L.map(p=>({v:-p.v,p})),f.v,6);if(m&&m.length>1)fait([f,...m.map(x=>x.p)],'Réglée en '+m.length+' fois')}
  /* 4. à confirmer : même montant mais tiers non reconnu */
  for(const p of P){if(p.g)continue;const L=lb(p).filter(f=>f.v===-p.v&&f.n!==p.n&&Math.abs(jours(f.pd,p.date))<=120&&!refuse([f,p]));if(L.length)prop.push({p,F:L.slice(0,3)})}
  /* Imputation des règlements sur les factures, dans chaque groupe puis au plus ancien pour le reste */
  const impute=(A,B)=>{let j=0,r=B.length?-B[0].v:0;for(const f of A){let v=f.v;while(v>0&&j<B.length){const x=Math.min(v,r);if(x>0)f.al.push({d:B[j].date,v:x,id:B[j].id});v-=x;r-=x;if(!r){j++;r=j<B.length?-B[j].v:0}}f.reste=v}return B.slice(j).reduce((s,b,i)=>s+(i?-b.v:r),0)};
  for(const g of G)impute(g.I.filter(i=>i.v>0).sort((a,b)=>a.pd<b.pd?-1:1),g.I.filter(i=>i.v<0).sort((a,b)=>a.date<b.date?-1:1));
  /* une écriture lettrée suit le tiers de la facture du groupe (écart de règlement, banque sans nom) */
  for(const g of G){const f=g.I.find(i=>i.v>0&&i.ref!=='ECART');if(f)for(const i of g.I)if(i.n!==f.n&&(i.ref==='ECART'||i.k==='?')){i.n=f.n;i.k=f.k}}
  const T=new Map();for(const i of I){let t=T.get(i.n);if(!t)T.set(i.n,t={n:i.n,k:new Set(),I:[],solde:0,b:[0,0,0,0,0],av:0,nb:0,dl:[]});t.k.add(i.k);t.I.push(i);t.solde+=i.v}
  const D=ctx.D&&ctx.D<'9'?ctx.D:addJ(new Date().toISOString().slice(0,10),0);
  for(const t of T.values()){const L=t.I.filter(i=>!i.g),by=a=>a.sort((x,y)=>x.pd<y.pd?-1:1),dl=(ctx.fiche||{})[t.n]?.dl??ctx.dl??30;t.dlv=dl;t.av=impute(by(L.filter(i=>i.v>0)),by(L.filter(i=>i.v<0)));
    for(const f of t.I)if(f.v>0){f.ech=addJ(f.pd,dl);if(f.reste){f.ret=jours(f.ech,D);t.nb++;t.b[f.ret<=0?0:f.ret<=30?1:f.ret<=60?2:f.ret<=90?3:4]+=f.reste}else if(f.al.length)t.dl.push(jours(f.pd,f.al[f.al.length-1].d))}
    t.moy=t.dl.length?Math.round(t.dl.slice(-12).reduce((a,b)=>a+b,0)/Math.min(12,t.dl.length)):null}
  return {side,I,G,neuf,prop,T:[...T.values()].sort((a,b)=>b.solde-a.solde),
    seuls:P.filter(p=>!p.g),solde:I.reduce((s,i)=>s+i.v,0),D}}
window.Tiers={lettrer,mots,norm,jours,addJ,nomLib,RE};
})();
