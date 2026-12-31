/* Relevés bancaires : lit les fichiers OFX, CFONB 120, CSV et PDF, reconnaît le compte et propose une contrepartie.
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

/* ---------- PDF : tableau reconstruit d'après la position des mots, puis vérifié avec les soldes imprimés ---------- */
const MO={janv:1,janvier:1,fevr:2,fevrier:2,fev:2,mars:3,avr:4,avril:4,mai:5,juin:6,juil:7,juillet:7,aout:8,sept:9,septembre:9,oct:10,octobre:10,nov:11,novembre:11,dec:12,decembre:12};
const mod97=s=>{let r=0;for(const c of s.slice(4)+s.slice(0,4))r=Number(String(r)+(/\d/.test(c)?c:c.charCodeAt(0)-55))%97;return r===1};
function cptPdf(t){
  const S=String(t).toUpperCase();let m;const I=/\bFR ?\d\d(?: ?[A-Z0-9]){23}/g;while((m=I.exec(S))){const x=m[0].replace(/\s/g,'');if(mod97(x))return compte(x)}
  if((m=/(?:^|[^\d])(\d{5}) +(\d{5}) +([A-Z0-9]{11}) +(\d{2})(?!\d)/.exec(S)))return compte(m[3],m[1],m[2]);
  if(/^.{0,60}\bCOMPTE\b/.test(S)&&!/CARTE|CLIENT/.test(S))return chercher(t);return null}
/* Lignes d'un PDF, montants et dates avec leur position ; sert aussi aux tableaux d'amortissement (emprunts.js) */
function mise(doc){
  const cw=t=>(t.x1-t.x0)/Math.max(1,t.s.length),tous=doc.pages.flat(),virg=tous.filter(t=>/\d,\d\d\D*$/.test(t.s)).length>=tous.filter(t=>/^[+-]?\d+\.\d\d$/.test(t.s)&&!/^[0-3]?\d\.(0[1-9]|1[0-2])$/.test(t.s)).length;
  const D=virg?',':'\\.',M=virg?'[.\\u00a0\\u202f]?':"[,']?",AM=new RegExp('^([+-]?)(\\d{1,3}(?:'+M+'\\d{3})*|\\d+)'+D+'\\d{2}([-+]?)(?:€|EUR)?$');
  const som=T=>{const o=[];for(let i=0;i<T.length;i++){const s=T[i].s.replace(/[−–]/g,'-').replace(/^[(*]|[)*¨]$/g,'');const m=AM.exec(s);if(!m)continue;let a=i,b=i,neg=m[1]==='-'||m[3]==='-',g=m[2];const w=cw(T[i]);let sg=!!m[1];
      while(!sg&&/^\d{3}(\D|$)/.test(g)&&a>0&&/^[+-]?\d{1,3}$/.test(T[a-1].s)&&T[a].x0-T[a-1].x1<1.6*w){a--;const p=T[a].s;if(/^[+-]/.test(p)){sg=true;neg=p[0]==='-'}g=p.replace(/^[+-]/,'')+g.replace(/^/,' ');if(g.split(' ')[0].length<3)break}
      if(!sg&&a>0&&/^[+\-−–]$/.test(T[a-1].s)&&T[a].x0-T[a-1].x1<4*w){a--;sg=true;neg=T[a].s!=='+'}if(!sg&&T[b+1]&&/^[-−–]$/.test(T[b+1].s)&&T[b+1].x0-T[b].x1<2*w){b++;neg=sg=true}
      const v=Math.round(parseFloat(g.replace(/\D/g,'')+s.replace(/€|EUR|[-+]$/g,'').slice(-2))/1*1)*(neg?-1:1);o.push({v,sg:sg||!!m[1]||!!m[3],x0:T[a].x0,x1:T[b].x1,a,b})}return o};
  /* Date en tête de ligne : 02/12, 02.12.26, 02/12/2026, 2 déc. */
  const dat=(T,i)=>{const s=(T[i]||{s:''}).s.replace(/[;:,]$/,'');let m=/^(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{4}|\d{2}))?$/.exec(s);if(m&&+m[1]>0&&+m[1]<32&&+m[2]>0&&+m[2]<13)return {j:+m[1],m:+m[2],y:m[3]?+(m[3].length===2?'20'+m[3]:m[3]):0,n:1};
    if(/^\d{1,2}(er)?$/.test(s)&&T[i+1]&&T[i+1].x0-T[i].x1<8){const k=norm(T[i+1].s).replace(/\W/g,'');if(MO[k]){const y=T[i+2]&&/^20\d\d$/.test(T[i+2].s);return parseInt(s)<32?{j:parseInt(s),m:MO[k],y:y?+T[i+2].s:0,n:y?3:2}:null}
      if(/^\d\d$/.test(s)&&/^\d\d$/.test(T[i+1].s)&&+s>0&&+s<32&&+T[i+1].s>0&&+T[i+1].s<13&&T[i+1].x0-T[i].x1<1.6*cw(T[i]))return {j:+s,m:+T[i+1].s,y:0,n:2}}return null};
  const L=[];doc.pages.forEach((P,p)=>{const R=[];for(const t of [...P].sort((a,b)=>a.y-b.y||a.x0-b.x0)){const l=R[R.length-1];if(l&&Math.abs(l.y-t.y)<(doc.how==='ocr'?5:3))l.T.push(t);else R.push({p,y:t.y,T:[t]})}R.forEach(l=>{l.T.sort((a,b)=>a.x0-b.x0);l.t=l.T.map(t=>t.s).join(' ');l.n=norm(l.t);L.push(l)})});
  return {som,dat,L}}
function pdf(doc){
  const {som,dat,L}=mise(doc);
  const tete=l=>{const f=re=>l.T.find(t=>re.test(norm(t.s).replace(/^\W+/,''))),d=f(/^(debits?|retraits?|sorties?|depenses?)\b/),c=f(/^(credits?|versements?|entrees?|recettes?)\b/),m=f(/^montants?\b/),v=f(/^valeur\b/),s=f(/^soldes?\b/),da=f(/^dates?\b/),mots=/libell|nature|operation|valeur|date|descri|intitul/.test(l.n);if(som(l.T).length||l.T.some((t,i)=>i<2&&dat(l.T,i)))return null;
    if(d&&c&&Math.abs(d.x0-c.x0)>25&&(mots||l.T.length<=6))return {d,c,v,s};if(m&&(da||mots)&&l.T.length<=12)return {m,v,s};return null};
  /* Date de référence, pour les opérations imprimées sans année */
  const pleines=l=>l.T.map((t,i)=>dat(l.T,i)).filter(d=>d&&d.y>1990);let ref=null;for(const re of [/solde/,/\bau\b|periode|arrete/,/releve|edite|date|extrait/,/./]){const F=L.filter(l=>re.test(l.n)).flatMap(pleines);if(F.length){ref=F.sort((a,b)=>a.y-b.y||a.m-b.m||a.j-b.j)[re.source==='.'?F.length>>1:F.length-1];break}}
  const ds=d=>{let y=d.y;if(!y){if(!ref)return '';y=d.m>ref.m?ref.y-1:ref.y}return iso(String(y),p2(d.m),p2(d.j))};
  const O=[];let k=null,H=null,op=null,avant=null,suite=0,cand=null;const neuf=c=>{k={cpt:c||null,ops:[],dout:[],s0:null,s1:null,tot:null,mal:0};O.push(k);op=null};neuf();
  const col=a=>{if(!H)return null;const g=a.x0,r=a.x1,c=(g+r)/2;let b=null;for(const n in H){const h=H[n];if(!h)continue;const e=Math.min(Math.abs(r-h.x1),Math.abs(c-(h.x0+h.x1)/2));if(!b||e<b.e)b={n,e}}return b&&b.e<70?b.n:null};
  const signe=(a,n)=>n==='d'?-Math.abs(a.v):n==='c'?Math.abs(a.v):a.v;
  for(const l of L){
    const h=tete(l);if(h){H=h;op=null;continue}
    const T=l.T;let d=dat(T,0),i=0;if(d&&T.length>d.n){i=d.n;const e=dat(T,i);if(e&&T[i].x0-T[i-1].x1<60)i+=e.n}else d=null;
    const A=som(T).filter(a=>a.a>=i),U=A.map(a=>({...a,n:col(a)})),bon=U.filter(a=>a.n==='d'||a.n==='c'||a.n==='m');
    const so=/\bsolde\b|\breport\b/.test(l.n)&&(!d||SOLDE.test(l.n.replace(/^[\d\/. ]+/,''))||/^[\d\/. ]*(ancien|nouveau|solde|report)/.test(l.n));
    if(so){op=null;const a=(bon.length?bon:U)[(bon.length?bon:U).length-1];if(a){let v=/debiteur/.test(l.n)?-Math.abs(a.v):/crediteur/.test(l.n)?Math.abs(a.v):a.n==='d'||a.n==='c'?signe(a,a.n):a.v;const f=pleines(l),dd=f.length?ds(f[f.length-1]):d?ds(d):'';
        if(k.ops.length&&k.s1&&k.s1.n===k.ops.length&&((cand&&!(k.cpt&&meme(cand,k.cpt)))||(/ancien|precedent|initial/.test(l.n)&&v!==k.s1.v)))neuf(cand);cand=null;
        if(!k.ops.length)k.s0={v,d:dd};else if(!k.s1)k.s1={v,d:dd,n:k.ops.length}}continue}
    if(/^\W*(sous[- ])?tota(l|ux)\b/.test(l.n)||/total des (mouvements|operations|debits|credits)/.test(l.n)){op=null;const x=U.find(a=>a.n==='d'),y=U.find(a=>a.n==='c');if(x&&y)k.tot={v:Math.abs(y.v)-Math.abs(x.v),n:k.ops.length};continue}
    const lbl=(a,z)=>{let q=T.slice(a,z);while(q.length&&(/^(€|EUR|[-+*¨])$/.test(q[q.length-1].s)||dat([q[q.length-1]],0)))q=q.slice(0,-1);return net(q.map(t=>t.s).join(' '))};
    if(d&&H){op=null;avant=null;const a=bon[0],j=ds(d),fin=a?a.a:T.length;if(!j){k.mal++;continue}const x={d:j,a:a?signe(a,a.n):0,l:lbl(i,fin).slice(0,140),x:(T[i]||T[0]).x0,y:l.y,p:l.p};
      if(k.s1&&k.ops.length&&k.s1.n===k.ops.length)k.s1=null;/* un solde intermédiaire n'est pas le solde final */
      if(a){if(x.a){k.ops.push(x);op=x;suite=0}}else if(x.l){avant=x;op=x;suite=0}continue}
    if(op&&op.p===l.p&&l.y-op.y<(doc.how==='ocr'?20:17)&&Math.abs(T[0].x0-op.x)<40&&suite<5){
      if(bon.length&&avant){const a=bon[0];op.a=signe(a,a.n);op.l=net(op.l+' '+lbl(0,a.a)).slice(0,140);if(op.a)k.ops.push(op);avant=null}
      else if(bon.length&&bon[0].x0>op.x+80&&lbl(0,bon[0].a)){const a=bon[0];k.dout.push({d:op.d,a:signe(a,a.n),l:lbl(0,a.a).slice(0,140),apres:k.ops.length});op={...op,y:l.y,l:''};suite=9;continue}
      else{const t=lbl(0,T.length);if(t)op.l=net(op.l+' '+t).slice(0,140)}
      op.y=l.y;suite++;continue}
    op=null;avant=null;const c=cptPdf(l.t);if(c){if(!k.ops.length)k.cpt=c;else if(!k.cpt)k.cpt=c;else if(!meme(c,k.cpt))cand=c}}
  const lus=doc.lues&&doc.lues<doc.total?doc.total-doc.lues:0;
  return O.filter(x=>x.ops.length).map(x=>{const s=()=>x.ops.reduce((q,o)=>q+o.a,0);const cible=x.s0&&x.s1?x.s1.v-x.s0.v:x.tot?x.tot.v:null;let e=cible==null?0:cible-s();
    const cl=o=>({d:o.d,a:o.a,l:o.l||'Opération'});let ops=x.ops.map(cl),mal=x.mal;
    if(x.dout.length){if(cible!=null&&e===x.dout.reduce((q,o)=>q+o.a,0)&&e){e=0;let dec=0;for(const o of x.dout)ops.splice(o.apres+dec++,0,cl(o))}else mal+=x.dout.length}
    const der=ops.map(o=>o.d).sort().pop();return {fmt:'PDF',ocr:doc.how==='ocr',cpt:x.cpt,cur:'EUR',ops,mal,ecart:e,nv:cible==null,lus,s0:x.s0?x.s0.v:null,s1:x.s1?{d:x.s1.d&&x.s1.d>=der?x.s1.d:der,v:x.s1.v}:null}})}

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
window.Releves={lire,pdf,mise,csvOps,compte,meme,montant,date,mots,type,souvenir,lien};
})();
