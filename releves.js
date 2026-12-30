/* Relevés bancaires : lit les fichiers OFX, CFONB 120 et CSV, reconnaît le compte et propose une contrepartie.
   Tout se passe dans le navigateur : aucun relevé n'est envoyé. */
(function(){
'use strict';
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const net=s=>String(s||'').replace(/\s+/g,' ').trim();
const iso=(y,m,d)=>{const t=new Date(Date.UTC(+y,+m-1,+d));return t.getUTCFullYear()===+y&&t.getUTCMonth()===+m-1&&t.getUTCDate()===+d?`${y}-${m}-${d}`:''};
const p2=n=>String(n).padStart(2,'0');
/* Montant en centimes, ou null s'il est illisible : 1 234,56 · 1.234,56 · 1,234.56 · (12,00) · 12,00- */
function montant(v){
  let s=String(v??'').replace(/[\s\u00a0\u202f€]|EUR/gi,'').replace(/[−–]/g,'-');if(!s)return null;
  let neg=false;if(/^\(.*\)$/.test(s)){neg=true;s=s.slice(1,-1)}if(/-$/.test(s)){neg=!neg;s=s.slice(0,-1)}if(/^[+-]/.test(s)){if(s[0]==='-')neg=!neg;s=s.slice(1)}
  if(!/^[\d.,']+$/.test(s)||!/\d/.test(s))return null;s=s.replace(/'/g,'');
  const i=Math.max(s.lastIndexOf(','),s.lastIndexOf('.'));
  if(i>=0){const a=s.slice(0,i),b=s.slice(i+1),sep=s[i];/* « 1.234 » : point de milliers seulement s'il se répète ou s'il est seul avec trois chiffres après */
    if(/[.,]/.test(b))return null;s=(a.split(sep).length>1||(sep==='.'&&b.length===3&&/^\d{1,3}$/.test(a)))?(a+b).replace(/[.,]/g,''):a.replace(/[.,]/g,'')+'.'+b}
  const n=parseFloat(s);return isFinite(n)?Math.round(n*100)*(neg?-1:1)||0:null}
function date(v){const s=String(v||'').trim();let m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s);if(m)return iso(m[1],m[2],m[3]);m=/^(\d{4})(\d{2})(\d{2})$/.exec(s);if(m)return iso(m[1],m[2],m[3]);
  m=/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4}|\d{2})(\s.*)?$/.exec(s);return m?iso(m[3].length===2?'20'+m[3]:m[3],p2(m[2]),p2(m[1])):''}

/* ---------- Numéro de compte ---------- */
/* {b: banque, g: guichet, c: n° de compte sur 11 caractères} ; un IBAN étranger ou un identifiant court reste entier dans c */
function compte(t,b,g){
  const s=String(t||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(!s)return null;
  let m=/^FR\d\d(\d{5})(\d{5})([A-Z0-9]{11})\d\d$/.exec(s)||/^(\d{5})(\d{5})([A-Z0-9]{11})\d\d$/.exec(s);if(m)return {b:m[1],g:m[2],c:m[3]};
  if(/^[A-Z]{2}\d\d/.test(s)&&s.length>14)return {b:'',g:'',c:s};
  const k=x=>{x=String(x||'').replace(/\D/g,'');return x&&x.length<=5&&+x?x.padStart(5,'0'):''};
  return {b:k(b),g:k(g),c:s.length<11?s.padStart(11,'0'):s}}
const meme=(x,y)=>!!x&&!!y&&x.c===y.c&&(!x.b||!y.b||x.b===y.b)&&(!x.g||!y.g||x.g===y.g);
function chercher(t){/* IBAN français ou numéro de compte écrit dans l'en-tête d'un CSV */
  const s=String(t||''),m=/\bFR\s?\d\d(?:[ \u00a0]?[A-Z0-9]){23}\b/i.exec(s);if(m)return compte(m[0]);
  const n=/compte[^\d\n;]{0,25}(?:n\s?[°ºo]\s*:?\s*)?[;"\s:]*(\d[\d \u00a0]{8,28}\d[A-Z]?)(?![\d\/,.])/i.exec(s);return n?compte(n[1]):null}

/* ---------- OFX (balises ouvertes ou XML) ---------- */
function ofx(t){
  const ent=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;|&#39;/g,"'").replace(/&nbsp;/g,' ').replace(/&amp;/g,'&');
  const tag=(b,n)=>{const m=new RegExp('<'+n+'>([^<\\r\\n]*)','i').exec(b);return m?net(ent(m[1])):''},dt=s=>date(s.slice(0,8)),mo=s=>{s=s.replace(/\s/g,'').replace(',','.');return /^[+-]?\d*\.?\d+$/.test(s)?Math.round(parseFloat(s)*100)||0:montant(s)};
  const B=t.split(/<(?:CC)?STMTRS>/i).slice(1);
  return B.map(b=>{let mal=0;const cc=/<CCACCTFROM>/i.test(b),L=b.split(/<LEDGERBAL>/i)[1]||'',ops=[];
    for(const x of b.split(/<STMTTRN>/i).slice(1)){const k=x.split(/<\/STMTTRN>|<\/BANKTRANLIST>|<LEDGERBAL>/i)[0],d=dt(tag(k,'DTPOSTED')),a=mo(tag(k,'TRNAMT'));if(!d||a==null){mal++;continue}if(!a)continue;
      const n=tag(k,'NAME'),m=tag(k,'MEMO');ops.push({d,a,l:(m&&norm(m).startsWith(norm(n))?m:[n,m].filter(Boolean).join(' ')||tag(k,'CHECKNUM')||'Opération').slice(0,140)})}
    const v=mo(tag(L,'BALAMT')),sd=dt(tag(L,'DTASOF'));
    return {fmt:'OFX',cpt:compte(tag(b,'ACCTID'),tag(b,'BANKID'),tag(b,'BRANCHID')),cur:tag(b,'CURDEF')||'EUR',ops,mal,cc,s1:v!=null&&sd?{d:sd,v}:null}})}

/* ---------- CFONB 120 : enregistrements de 120 caractères 01 (ancien solde), 04 (mouvement), 05 (complément), 07 (nouveau solde) ---------- */
const lignes120=t=>{let L=t.split(/\r?\n/).filter(x=>x.trim());if(L.length===1&&L[0].length>120)L=L[0].match(/.{1,120}/g);return L};
const estCfonb=t=>{const L=lignes120(t);return L.length>1&&/^01\d{5}/.test(L[0])&&L.slice(0,20).every(l=>/^0[1457]\d{5}/.test(l)&&l.length<=122)};
function cfonb(t){
  const O=[];let k=null,op=null;
  const mt=l=>{const s=l.slice(90,104),dec=/\d/.test(l[19])?+l[19]:2,i='{ABCDEFGHI'.indexOf(s[13]),j='}JKLMNOPQR'.indexOf(s[13]);if(!/^[\d ]{13}$/.test(s.slice(0,13))||(i<0&&j<0))return null;
    return Math.round((+(s.slice(0,13).replace(/ /g,'0')+(i>=0?i:j)))*10**(2-dec))*(j>=0?-1:1)||0};
  const dt=s=>/^\d{6}$/.test(s)?iso('20'+s.slice(4),s.slice(2,4),s.slice(0,2)):'';
  for(let l of lignes120(t)){l=l.padEnd(120);const c=l.slice(0,2);
    if(c==='01'){k={fmt:'CFONB',cpt:compte(l.slice(21,32),l.slice(2,7),l.slice(11,16)),cur:l.slice(16,19).trim()||'EUR',ops:[],mal:0,s0:mt(l),s1:null};O.push(k);op=null}
    else if(!k)continue;
    else if(c==='04'){const d=dt(l.slice(34,40)),a=mt(l);op=null;if(!d||a==null){k.mal++;continue}if(!a)continue;op={d,a,l:net(l.slice(48,79))||'Opération'};k.ops.push(op)}
    else if(c==='05'){if(op&&/^(LIB|NPY|NBE|RCN|LCC|LC2)/.test(l.slice(45,48))){const x=net(l.slice(48,118));if(x&&!norm(op.l).includes(norm(x)))op.l=(op.l+' '+x).slice(0,140)}}
    else if(c==='07'){const v=mt(l),d=dt(l.slice(34,40));if(v!=null&&d)k.s1={d,v};op=null}}
  /* Un même compte peut être découpé en un relevé par jour : on réunit les morceaux qui se suivent */
  const R=[];for(const x of O){const p=R.find(r=>meme(r.cpt,x.cpt)&&r.cur===x.cur);x.ecart=x.s0!=null&&x.s1?x.s1.v-x.s0-x.ops.reduce((s,o)=>s+o.a,0):0;if(p){if(p.s1&&x.s0!=null&&p.s1.v!==x.s0)p.trou=true;p.ops.push(...x.ops);p.mal+=x.mal;p.ecart=p.ecart||x.ecart;if(x.s1)p.s1=x.s1}else R.push(x)}
  return R}

/* ---------- CSV ---------- */
const SOLDE=/^(ancien|nouveau)?\s*solde\s*(au\b|initial|final|crediteur|debiteur|precedent|comptable|en euros?|$)/;
function csvCols(rows){
  let h=rows.findIndex(r=>r.length>=3&&r.some(c=>/^\W*date/i.test(c))&&!r.some(c=>date(c)));const H=h>=0?rows[h].map(c=>norm(c).trim()):[];
  const f=(re,...no)=>H.findIndex((c,i)=>re.test(c)&&!no.includes(i));let d=f(/date.*(operation|compta)/);if(d<0)d=Math.max(0,f(/^\W*date/));
  const m={date:d,lib:f(/libell|descr|intitul|detail|communication|motif/,d),amt:f(/montant|amount/),deb:f(/debit/),cre:f(/credit/)};
  if(m.lib<0)m.lib=f(/operation|nature/,d);if(m.lib<0)m.lib=1;
  if(h<0&&rows.length){/* Pas d'en-tête : colonnes devinées d'après leur contenu */
    const n=Math.max(...rows.map(r=>r.length)),E=rows.slice(0,40),part=(i,f)=>E.filter(r=>f(String(r[i]??''))).length/E.length,I=[...Array(n).keys()];
    m.date=Math.max(0,I.find(i=>part(i,x=>!!date(x))>.6)??0);const A=I.filter(i=>i!==m.date&&part(i,x=>/[.,]\d{2}\s*€?-?$/.test(x)&&montant(x)!=null)>.6);if(A.length)m.amt=A[0];
    const T=I.filter(i=>i!==m.date&&!A.includes(i)).map(i=>[i,E.reduce((s,r)=>s+(String(r[i]??'').match(/[a-z]/gi)||[]).length,0)]).sort((a,b)=>b[1]-a[1]);if(T.length)m.lib=T[0][0]}
  if(m.deb===m.cre)m.deb=m.cre=-1;if(m.deb>=0&&m.cre>=0)m.amt=-1;else if(m.amt<0){m.amt=2;m.deb=m.cre=-1}
  return {h,m}}
function csvOps(rows,h,m){
  const ops=[];let mal=0;for(const r of rows.slice(h+1)){const d=date(r[m.date]),l=net(r[m.lib]);if(SOLDE.test(norm(l)))continue;let a;
    if(m.amt>=0)a=montant(r[m.amt]);else{const x=montant(r[m.deb]),y=montant(r[m.cre]);a=x==null&&y==null?null:(y||0)-Math.abs(x||0)}
    if(!d||a==null){if(r.filter(c=>String(c).trim()).length>1)mal++;continue}if(a)ops.push({d,a,l:l.slice(0,140)||'Opération'})}
  return {ops,mal}}
function csv(rows,nom){
  if(rows.length<2)return [];const {h,m}=csvCols(rows),H=h>=0?rows[h].map(c=>norm(c).trim()):[];
  const cc=H.findIndex(c=>/\biban\b|^(numero|num|n\W?|no) ?(de |du )?compte|^compte$|^account/.test(c)&&!/contrepartie|beneficiaire|tiers/.test(c)),G=new Map();
  if(cc>=0)for(const r of rows.slice(h+1)){const v=net(r[cc]);if((v.match(/\d/g)||[]).length>=6)G.set(v,[...(G.get(v)||[]),r])}
  const un=(R,c)=>({fmt:'CSV',cpt:c,cur:'EUR',rows:R,h:h>=0?0:-1,m,...csvOps(R,h>=0?0:-1,m),s1:null});
  const tete=h>=0?[rows[h]]:[];
  if(G.size)return [...G].map(([v,R])=>un([...tete,...R],compte(v)));
  return [un([...tete,...rows.slice(h+1)],chercher(rows.slice(0,Math.max(0,h)).map(r=>r.join(';')).join('\n'))||chercher(nom))]}

/* Un fichier peut contenir plusieurs comptes : un relevé par compte */
function lire(txt,nom,parseCSV){
  const t=String(txt||'').replace(/^\ufeff/,'');
  if(/^%PDF/.test(t))throw 'C’est un PDF : téléchargez le relevé au format OFX, CFONB ou CSV depuis le site de la banque.';
  if(/^PK\x03\x04/.test(t)||/^\u00d0\u00cf/.test(t))throw 'Fichier Excel ou archive : enregistrez-le au format CSV.';
  const R=/<OFX>/i.test(t)?ofx(t):estCfonb(t)?cfonb(t):csv(parseCSV(t),nom),O=R.filter(r=>r.ops.length||r.rows);
  if(!O.length)throw R.length?'Aucune opération dans ce relevé.':'Format non reconnu : il faut un fichier OFX, CFONB 120 ou CSV.';
  if(O.every(r=>r.fmt==='CSV'&&!r.ops.length&&r.rows.every(x=>x.length<3)))throw 'Format non reconnu : il faut un fichier OFX, CFONB 120 ou CSV.';
  return O}

/* ---------- Contrepartie ---------- */
const VIDE=new Set('prlv sepa vir virement virt carte paiement achat recu emis europeen inst instantane prelevement faveur ref mandat rum ics facture fact num numero date total compte pour avec votre notre les des par sur client motif eur euro euros sarl sasu sas eurl janvier fevrier mars avril mai juin juillet aout septembre octobre novembre decembre janv fevr juil sept oct nov dec retrait cheque chq remise reglement encaissement france paris'.split(' '));
const mots=s=>[...new Set((norm(s).match(/[a-z]{3,}/g)||[]).filter(w=>!VIDE.has(w)))];
/* Opérations que l'on reconnaît à leur libellé : [sens, motif, compte, raison] */
const TYPES=[
[-1,/\burssaf\b/,'431','cotisations sociales'],
[-1,/agirc|arrco|humanis|\bag2r\b|klesia|pro ?btp|retraite compl/,'437','retraite ou prévoyance'],
[-1,/prelevement a la source|\bpas ?dsn\b|dgfip.*\bpas\b/,'4421','prélèvement à la source'],
[-1,/(dgfip|impots?|tresor public|finances publiques).*(\btva\b|\bca3\b)|\btva\b.*(dgfip|impots?)/,'44551','TVA à payer'],
[-1,/(dgfip|impots?|finances publiques).*(\bis\b|societes)/,'444','impôt sur les sociétés'],
[-1,/(dgfip|impots?|finances publiques).*(\bcfe\b|foncieres des entreprises)/,'63511','CFE'],
[-1,/\bsalaires?\b|\bpaie\b|\bpaye\b/,'421','salaire'],
[-1,/echeance.*pret|pret.*echeance|remboursement.*(pret|emprunt)|\bech(eance)? pret\b/,'164','échéance de prêt : séparez les intérêts (661)'],
[-1,/cotis(ation)?s? .*(carte|cb|compte|visa|mastercard|forfait|offre)|frais .*(tenue|bancaire|compte|virement|rejet|dossier)|commission|\bagios\b|interets debiteurs|tenue de compte|facturation services? bancaires?/,'627','frais bancaires'],
[0,/\bvir(ement)?\b.*(interne|compte a compte|livret)|virement de compte/,'58','virement entre comptes'],
[-1,/retrait|\bdab\b/,'530','retrait d’espèces'],
[1,/versement (especes|d'especes)/,'530','dépôt d’espèces']];
const type=o=>{const n=norm(o.l);return TYPES.find(([s,r])=>(!s||s===Math.sign(o.a))&&r.test(n))||null};
/* Opération passée la plus ressemblante, de même sens : ex = [{m, s, a, t}], les plus récentes à la fin */
function souvenir(o,ex){
  const A=mots(o.l),s=Math.sign(o.a);if(!A.length)return null;let best=null;
  for(let i=ex.length-1;i>=0;i--){const e=ex[i];if(e.s!==s||!e.m.length)continue;const c=e.m.filter(w=>A.includes(w)).length,q=c/Math.max(1,new Set([...A,...e.m]).size);if(q>=.5&&(!best||q>best.q))best={q,e}}
  return best&&best.e}
/* Ressemblance entre le libellé bancaire et une facture : numéro de pièce, sinon nom du tiers */
function lien(o,f){
  const n=norm(o.l).replace(/[^a-z0-9]/g,''),r=norm(f.ref).replace(/[^a-z0-9]/g,'');if(r.length>=4&&(r.match(/\d/g)||[]).length>=3&&n.includes(r))return 3;
  const A=mots(o.l),B=mots(f.lib+' '+(f.nom||''));return B.some(w=>w.length>=4&&A.includes(w))?2:B.some(w=>A.includes(w))?1:0}
window.Releves={lire,csvOps,compte,meme,montant,date,mots,type,souvenir,lien};
})();
