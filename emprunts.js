/* Emprunts : lit un tableau d'amortissement (Excel, CSV, PDF), le vérifie par le calcul, ou construit l'échéancier.
   Tout se passe dans le navigateur. Montants en centimes. */
(function(){
'use strict';
const R=window.Releves;if(!R)return;
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const p2=n=>String(n).padStart(2,'0');
const MO=['janv','fevr','mars','avr','mai','juin','juil','aout','sept','oct','nov','dec'];
/* n mois plus tard, même quantième ou dernier jour du mois */
function mois(d,n,j){const y=+d.slice(0,4),m=+d.slice(5,7)-1+n,q=j||+d.slice(8),Y=y+Math.floor(m/12),k=((m%12)+12)%12,f=new Date(Date.UTC(Y,k+1,0)).getUTCDate();return `${Y}-${p2(k+1)}-${p2(Math.min(q,f))}`}

/* ---------- Classeur Excel .xlsx : une archive ZIP de fichiers XML ---------- */
async function xlsx(buf){
  const D=new DataView(buf),U=new Uint8Array(buf),dec=new TextDecoder();let e=buf.byteLength-22;while(e>=0&&D.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw 'classeur Excel illisible.';
  const F=new Map();let p=D.getUint32(e+16,true);for(let i=D.getUint16(e+10,true);i>0;i--){if(D.getUint32(p,true)!==0x02014b50)break;const n=D.getUint16(p+28,true);F.set(dec.decode(U.subarray(p+46,p+46+n)),{m:D.getUint16(p+10,true),c:D.getUint32(p+20,true),u:D.getUint32(p+24,true),o:D.getUint32(p+42,true)});p+=46+n+D.getUint16(p+30,true)+D.getUint16(p+32,true)}
  const xml=async n=>{const f=F.get(n);if(!f)return null;if(f.u>4e7)throw 'classeur trop volumineux.';const o=f.o+30+D.getUint16(f.o+26,true)+D.getUint16(f.o+28,true),b=U.subarray(o,o+f.c);let t;
    if(f.m===0)t=dec.decode(b);else{if(!window.DecompressionStream)throw 'ce navigateur est trop ancien pour lire Excel : enregistrez le tableau au format CSV.';t=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()}return new DOMParser().parseFromString(t,'application/xml')};
  const T=(n,t)=>[...n.getElementsByTagNameNS('*',t)],ss=await xml('xl/sharedStrings.xml'),SS=ss?T(ss,'si').map(x=>T(x,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('')):[];
  const st=await xml('xl/styles.xml'),cf=new Map(st?T(st,'numFmt').map(x=>[+x.getAttribute('numFmtId'),x.getAttribute('formatCode')||'']):[]),xf=st&&T(st,'cellXfs')[0]?T(T(st,'cellXfs')[0],'xf').map(x=>{const i=+x.getAttribute('numFmtId');return (i>=14&&i<=17)||i===22||/[dy]|m{3}/i.test((cf.get(i)||'').replace(/"[^"]*"|\[[^\]]*\]|\\./g,''))}):[];
  const wb=await xml('xl/workbook.xml'),k04=wb&&T(wb,'workbookPr').some(x=>/^(1|true)$/.test(x.getAttribute('date1904')||''))?1462:0,O=[];
  for(const n of [...F.keys()].filter(n=>/^xl\/worksheets\/[^\/]+\.xml$/.test(n)).sort((a,b)=>a.length-b.length||(a<b?-1:1)).slice(0,12)){const d=await xml(n),G=[];
    for(const r of T(d,'row').slice(0,3000)){const L=[];for(const c of T(r,'c')){const ref=(c.getAttribute('r')||'').replace(/\d/g,''),i=ref?[...ref].reduce((s,x)=>s*26+x.charCodeAt(0)-64,0)-1:L.length,t=c.getAttribute('t'),v=T(c,'v')[0];if(i>200)continue;
        if(t==='s')L[i]=SS[+(v&&v.textContent)]||'';else if(t==='inlineStr')L[i]=T(c,'t').map(x=>x.textContent).join('');else if(!v||t==='e')L[i]='';else if(t==='str'||t==='b')L[i]=v.textContent;
        else{const x=parseFloat(v.textContent);L[i]=xf[+c.getAttribute('s')||0]&&x>1&&x<120000?new Date(Date.UTC(1899,11,30)+(Math.floor(x)+k04)*864e5).toISOString().slice(0,10):x}}
      G.push(Array.from(L,x=>x??''))}if(G.length)O.push(G)}
  return O}

/* ---------- Tableau brut : { H: intitulés, rows: [{d, A: [montants]}] } ---------- */
const cel=v=>typeof v==='number'?Math.round(v*100):R.montant(v);
function jour(v){if(typeof v==='number')return '';const d=R.date(v);if(d)return d;const m=/^([a-z]{3,9})\.?[ \-\/](\d{4}|\d{2})$/.exec(norm(v));if(m){const i=MO.findIndex(x=>m[1].startsWith(x)||(x==='fevr'&&m[1]==='fev'));if(i>=0)return (m[2].length===2?'20'+m[2]:m[2])+'-'+p2(i+1)+'-01'}return ''}
function grille(G){
  const n=Math.max(0,...G.map(r=>r.length)),I=[...Array(n).keys()],cnt=(i,f)=>G.reduce((s,r)=>s+(f(r[i])?1:0),0);let dc=-1,b=2;for(const i of I){const c=cnt(i,v=>!!jour(v));if(c>b){b=c;dc=i}}
  const entier=v=>/^\d{1,3}$/.test(String(v??'').trim()),seq=I.find(i=>{const V=G.map(r=>r[i]).filter(entier).map(Number);let k=0;V.forEach((v,j)=>{if(j&&v===V[j-1]+1)k++});return i!==dc&&V.length>2&&k>=(V.length-1)*.8});
  const Z=G.map((r,j)=>({r,j})).filter(({r})=>dc>=0?!!jour(r[dc]):seq!=null&&entier(r[seq]));if(Z.length<2)return null;
  const N=I.filter(i=>i!==dc&&i!==seq&&Z.filter(z=>cel(z.r[i])!=null&&!jour(z.r[i])).length>=Z.length*.6),j0=Z[0].j;
  const H=N.map(i=>{const t=[];for(let j=Math.max(0,j0-4);j<j0;j++){const v=G[j][i];if(typeof v==='string'&&v.trim()&&cel(v)==null)t.push(v.trim())}return t.join(' ')});
  return {H,rows:Z.map(z=>({d:dc>=0?jour(z.r[dc]):'',A:N.map(i=>cel(z.r[i]))}))}}
function pdf(doc){
  const {som,dat,L}=R.mise(doc),Z=[];let num=0;
  for(const l of L){let i=0,no=null;if(/^\d{1,3}$/.test(l.T[0].s)&&l.T.length>1){no=+l.T[0].s;i=1}let d=dat(l.T,i);if(!d&&i){d=dat(l.T,0);if(d)i=0}const iso=d&&d.y>1990?`${d.y}-${p2(d.m)}-${p2(d.j)}`:'';
    if(iso?R.date(iso):no!=null&&(no===num+1||!Z.length)){const A=som(l.T).filter(a=>a.a>=i+(iso?d.n:0));if(A.length>=2){Z.push({d:iso,A,l});if(no!=null)num=no}}}
  if(Z.length<2)return null;const c={};Z.forEach(z=>c[z.A.length]=(c[z.A.length]||0)+1);const m=+Object.entries(c).sort((a,b)=>b[1]-a[1]||b[0]-a[0])[0][0],P=Z.filter(z=>z.A.length===m);
  const med=f=>[...Array(m).keys()].map(i=>{const V=P.map(z=>f(z.A[i])).sort((a,b)=>a-b);return V[V.length>>1]}),X=med(a=>a.x1),X0=med(a=>a.x0),l0=Z[0].l;
  const H=X.map((x,i)=>L.filter(l=>l.p===l0.p&&l.y<l0.y-1&&l.y>l0.y-48&&!som(l.T).length).flatMap(l=>l.T).filter(t=>{const q=(t.x0+t.x1)/2;return q>(i?(X[i-1]+X0[i])/2:X0[0]-35)&&q<(i<m-1?(x+X0[i+1])/2:x+35)}).map(t=>t.s).join(' '));
  return {H,rows:Z.map(z=>{const A=Array(m).fill(null);if(z.A.length===m)z.A.forEach((a,i)=>A[i]=a.v);else for(const a of z.A){let b=0;X.forEach((x,i)=>{if(Math.abs(x-a.x1)<Math.abs(X[b]-a.x1))b=i});A[b]=a.v}return {d:z.d,A}})}}

/* ---------- Rôle de chaque colonne : trouvé par les intitulés et confirmé par le calcul ---------- */
const ROLE={r:/restant|\bcrd\b|solde|reste/,k:/capital (amorti|rembourse)|amortissement|principal|^capital|part.*capital|capital/,i:/interet/,a:/assur|\badi\b|prime|cotis/,t:/echeance|mensualite|annuite|total|a payer|versement|reglement|prelev/};
const role=h=>{const n=norm(h).replace(/(hors|sans|avec|dont|y compris|\+|et) (l')?(assurances?|adi)( comprise)?|assurances? (comprise|incluse)/g,'');for(const k of ['r','i','a','t','k'])if(ROLE[k].test(n)&&!(k==='t'&&/capital|interet/.test(n)&&!/total|echeance/.test(n))&&!/taux/.test(n))return k;return ''};
const pres=(x,y,t=2)=>Math.abs(x-y)<=t;
function trouver(M){
  const m=M.H.length,Q=M.rows,g=(q,i)=>i<0?0:q.A[i]||0,hr=M.H.map(role),I=[...Array(m).keys()],vrai=(n,f)=>{let c=0;for(let j=0;j<n;j++)if(f(j))c++;return n>0&&c>=n*.95};let best=null;
  const voir=(r,k,av)=>{for(const i of I){if(i===r||i===k)continue;for(const t of [-1,...I]){if(t>=0&&[r,k,i].includes(t))continue;for(const a of [-1,...I]){if(a>=0&&[r,k,i,t].includes(a))continue;if(t<0&&hr[i]!=='i')continue;
        if(t>=0&&!vrai(Q.length,j=>pres(g(Q[j],t),g(Q[j],k)+g(Q[j],i)+g(Q[j],a),3))&&!(a>=0&&hr[a]==='a'&&vrai(Q.length,j=>pres(g(Q[j],t),g(Q[j],k)+g(Q[j],i),3))))continue;if(a>=0&&(Q.every(q=>!g(q,a))||(t<0&&hr[a]!=='a')))continue;
        const z=Q[Q.length-1];let s=(r>=0?4:0)+(r>=0&&pres(g(z,r),av?g(z,k):0,5)?3:0)+(t>=0?3:0)+(a>=0?1:0);for(const [x,c] of [['r',r],['k',k],['i',i],['a',a],['t',t]])if(c>=0&&hr[c])s+=hr[c]===x?3:-3;
        if(r>=0){const V=Q.map(q=>g(q,i)/Math.max(1,av?g(q,r):g(q,r)+g(q,k))).slice(0,-1).filter(v=>v>0);if(V.length>1){const mo=V.reduce((x,y)=>x+y,0)/V.length,ec=Math.sqrt(V.reduce((x,y)=>x+(y-mo)**2,0)/V.length)/mo;s+=ec<.12?2:-1}}
        if(!best||s>best.s)best={s,m:{r,k,i,a,t},av}}}}};
  for(const r of I)for(const k of I){if(r===k||Q.every(q=>!g(q,k)))continue;const n=Q.length-1;if(vrai(n,j=>pres(g(Q[j+1],r),g(Q[j],r)-g(Q[j+1],k))))voir(r,k,false);if(vrai(n,j=>pres(g(Q[j+1],r),g(Q[j],r)-g(Q[j],k))))voir(r,k,true)}
  if(!best){const f=x=>hr.indexOf(x);if(f('k')>=0&&f('i')>=0)best={s:0,m:{r:f('r'),k:f('k'),i:f('i'),a:f('a'),t:f('t')},av:false}}
  return best}
/* Échéances d'après les colonnes choisies, avec les contrôles */
function echeances(M,c,av,opt={}){
  const g=(q,i)=>i>=0?q.A[i]||0:0;let L=M.rows.map(q=>({d:q.d,k:g(q,c.k),i:g(q,c.i),a:g(q,c.a),t:g(q,c.t),r:c.r>=0&&q.A[c.r]!=null?q.A[c.r]:null}));
  let cap=null;if(c.r>=0&&L.length){while(L.length&&!L[0].k&&!L[0].i&&!L[0].a){cap=L[0].r;L.shift()}if(cap==null&&L.length&&L[0].r!=null)cap=av?L[0].r:L[0].r+L[0].k}
  L=L.filter(x=>x.k||x.i||x.a);const sk=L.reduce((s,x)=>s+x.k,0);if(cap==null)cap=sk;
  let rest=cap,faux=0;const W=[];for(let j=0;j<L.length;j++){const x=L[j];if(c.i<0&&c.t>=0)x.i=x.t-x.k-x.a;const lu=x.t;x.t=x.k+x.i+x.a;if(c.t>=0&&!pres(lu,x.t,3)&&!pres(lu,x.k+x.i,3))faux++;const avant=rest;rest-=x.k;if(x.r!=null&&!pres(x.r,av?avant:rest,3))faux++;x.r=rest}
  if(opt.first)L.forEach((x,j)=>x.d=mois(opt.first,j*(opt.per||1),+opt.first.slice(8)));
  if(L.some(x=>!x.d))W.push('dates');else if(L.some((x,j)=>j&&x.d<=L[j-1].d))W.push('ordre');if(faux)W.push('calcul:'+faux);if(Math.abs(rest)>5)W.push('reste:'+rest);if(L.some(x=>x.k<0||x.i<0||x.a<0))W.push('negatif');
  return {cap,rows:L,W}}
function taux(cap,L){if(L.length<2)return 0;let r=cap,s=0,n=0;for(let j=0;j<L.length;j++){if(j&&r>100){const j30=Math.round((Date.parse(L[j].d)-Date.parse(L[j-1].d))/864e5/30.4375)||1;s+=L[j].i/r*12/j30;n++}r-=L[j].k}return n?Math.round(s/n*10000)/100:0}

async function lire(f,parseCSV,texte,positions,onp){
  const b=new Uint8Array(await f.slice(0,1024).arrayBuffer()),s=String.fromCharCode(...b);let M=[],av;
  if(s.includes('%PDF-')||/^image\//.test(f.type))M=[pdf(await positions(f,onp))];
  else if(s.startsWith('PK'))M=(await xlsx(await f.arrayBuffer())).map(grille);
  else if(b[0]===0xd0&&b[1]===0xcf)throw 'ancien format Excel (.xls) : ouvrez-le et enregistrez-le en .xlsx ou en CSV.';
  else M=[grille(parseCSV(await texte(f)))];
  M=M.filter(Boolean).filter(m=>m.H.length>=2).map(m=>({m,t:trouver(m)})).sort((x,y)=>((y.t?y.t.s:-9)-(x.t?x.t.s:-9))||y.m.rows.length-x.m.rows.length);
  if(!M.length)throw 'aucun tableau d’amortissement reconnu dans ce fichier.';const x=M[0];return {M:x.m,c:x.t?x.t.m:{r:-1,k:-1,i:-1,a:-1,t:-1},av:!!(x.t&&x.t.av)}}

/* Échéancier calculé : C échéance constante, K capital constant, F in fine */
function calculer({cap,tx,n,per,first,type,ass}){
  const q=tx/100*per/12,L=[];let r=cap;const ech=q?cap*q/(1-(1+q)**-n):cap/n;
  for(let j=0;j<n;j++){const i=Math.round(r*q),der=j===n-1,k=der?r:type==='F'?0:type==='K'?Math.round(cap/n):Math.min(r,Math.round(ech)-i);r-=k;L.push({d:mois(first,j*per,+first.slice(8)),k,i,a:ass||0,t:k+i+(ass||0),r})}return L}
window.Emprunts={lire,echeances,taux,calculer,mois,xlsx};
})();
