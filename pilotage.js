/* Pilotage : flux de trésorerie, CAF, tableau de financement, graphiques SVG et export Excel (.xlsx).
   Fonctions pures : les écritures arrivent en paramètre, montants en centimes, débit positif. */
(function(){
'use strict';
const TR=/^5[^9]/;/* trésorerie : classe 5 hors dépréciations */
const EX=/^(3[^9]|40(?!4|5|84)|41|42|43|44(?!4)|486|487)/;/* exploitation */
const HE=/^(1688|40(4|5|84)|444|45|46|47|48(?!6|7))/;/* hors exploitation */
const sens=l=>l[1]-l[2];
const somme=(bal,re)=>{let s=0;for(const [a,v] of bal)if(re.test(a))s+=v;return s};

/* ---------- Flux de trésorerie : chaque mouvement de banque est classé d'après sa contrepartie ---------- */
const FX=[['cli','Clients et ventes','e'],['sub','Subventions','e'],['emr','Emprunts reçus','e'],['app','Apports des associés','e'],['aut','Autres encaissements','e'],['fou','Fournisseurs et charges','s'],['per','Personnel et organismes sociaux','s'],['tax','TVA et impôts','s'],['inv','Investissements','s'],['emb','Emprunts : capital, intérêts et assurance','s'],['div','Associés : retraits et dividendes','s'],['aud','Autres décaissements','s'],['rep','Reprise de balance et à-nouveaux','r']];
function cat(a){
  if(/^(41|70|71|72|73)/.test(a))return 'cli';if(/^(13|74)/.test(a))return 'sub';if(/^(16|17|66)/.test(a))return 'emp';if(/^(1[0124]|45)/.test(a))return 'ass';
  if(/^(2|404|405|4084)/.test(a))return 'inv';if(/^(42|43|64|691)/.test(a))return 'per';if(/^(44|63|69)/.test(a))return 'tax';if(/^(40|60|61|62|65)/.test(a))return 'fou';return 'div2'}
function flux(E){/* écriture → [[catégorie, montant]] */
  const C=E.lines.filter(l=>!TR.test(l[0])),t=E.lines.reduce((s,l)=>s+(TR.test(l[0])?sens(l):0),0);if(!t&&!E.lines.some(l=>TR.test(l[0])))return [];
  if(!t)return [];const g=new Map(),put=(k,v)=>g.set(k,(g.get(k)||0)+v);
  const main=C.filter(l=>/^[267]/.test(l[0])).sort((x,y)=>Math.abs(sens(y))-Math.abs(sens(x)))[0],pret=C.some(l=>/^16/.test(l[0]));
  for(const l of C)put(pret&&/^(66|616)/.test(l[0])?'emp':main&&/^445/.test(l[0])?cat(main[0]):cat(l[0]),-sens(l));
  return [...g].filter(x=>x[1]).map(([k,v])=>[k==='emp'?(v>0?'emr':'emb'):k==='ass'?(v>0?'app':'div'):k==='div2'?(v>0?'aut':'aud'):k==='inv'&&v>0||k==='tax'&&v>0||k==='per'&&v>0?'aut':k,v])}
const mois=(a,b)=>{const o=[];let y=+a.slice(0,4),m=+a.slice(5,7);for(let i=0;i<240;i++){const k=y+'-'+String(m).padStart(2,'0');if(k>b.slice(0,7))break;o.push(k);if(++m>12){m=1;y++}}return o};
function tresorerie(entries,a,b,ouv){
  const M=mois(a,b),ix=new Map(M.map((k,i)=>[k,i])),R=new Map(FX.map(f=>[f[0],M.map(()=>0)])),J=new Map();let run=ouv,last='';
  for(const e of entries){if(e.date<a||e.date>b)continue;const i=ix.get(e.date.slice(0,7)),t=e.lines.reduce((s,l)=>s+(TR.test(l[0])?sens(l):0),0);
    if(e.j==='AN'){if(e.date===a)continue;const d=t-run;if(d){R.get('rep')[i]+=d;run=t;J.set(e.date,run)}continue}
    if(e.j==='RB'){if(t){R.get('rep')[i]+=t;run+=t;J.set(e.date,run)}continue}
    if(!t)continue;for(const [k,v] of flux(e))R.get(k)[i]+=v;run+=t;last=e.date;J.set(e.date,run)}
  const net=M.map((_,i)=>[...R.values()].reduce((s,v)=>s+v[i],0)),so=[],sf=[];let s=ouv;for(const n of net){so.push(s);s+=n;sf.push(s)}
  const S=k=>M.map((_,i)=>FX.filter(f=>f[2]===k).reduce((x,f)=>x+R.get(f[0])[i],0));
  return {M,R,FX:FX.filter(f=>R.get(f[0]).some(Boolean)),E:S('e'),D:S('s'),net,so,sf,ouv,fin:s,J,last}}

/* ---------- CAF ---------- */
function caf(m,g){/* m : soldes des classes 6 et 7 (débit positif) ; g : SIG */
  const p=re=>-somme(m,re),c=re=>somme(m,re),RN=p(/^[67]/),dot=c(/^68/),rep=p(/^78/),vnc=c(/^(657|675)/),ces=p(/^(757|775)/),qp=p(/^(747|777)/);
  const v=RN+dot-rep+vnc-ces-qp,EBE=g?g.EBE:0;
  const A=[['Résultat net',RN],['+ Dotations aux amortissements et provisions',dot],['- Reprises sur amortissements et provisions',-rep],['+ Valeur comptable des immobilisations cédées',vnc],['- Prix de cession des immobilisations',-ces],['- Quote-part de subventions virée au résultat',-qp]];
  const B=[['Excédent brut d’exploitation',EBE],['+ Autres produits de gestion encaissables',p(/^(75(?!7)|79)/)],['- Autres charges de gestion décaissables',-c(/^65(?!7)/)],['+ Produits financiers',p(/^76/)],['- Charges financières',-c(/^66/)],['+ Produits exceptionnels',p(/^77(?!5|7)/)],['- Charges exceptionnelles',-c(/^67(?!5)/)],['- Participation et impôt sur les bénéfices',-c(/^69/)],['- Quote-part de subventions d’exploitation (747)',-p(/^747/)]];
  const autre=v-B.reduce((s,x)=>s+x[1],0);if(autre)B.push(['± Autres éléments',autre]);
  return {v,RN,dot,rep,vnc,ces,qp,A:A.filter((x,i)=>!i||x[1]),B:B.filter((x,i)=>!i||x[1])}}

/* ---------- Tableau de financement ---------- */
function financement(entries,a,b,g){
  const E=entries.filter(e=>e.date>=a&&e.date<=b&&!/^(AN|RB)$/.test(e.j)),m=new Map(),add=(k,v)=>m.set(k,(m.get(k)||0)+v),z={inc:0,cor:0,fin:0,rbt:0,div:0,red:0,cap:0,sub:0,emp:0,rif:0};
  for(const e of E){const N=re=>e.lines.reduce((s,l)=>s+(re.test(l[0])?sens(l):0),0),H=re=>e.lines.some(l=>re.test(l[0]));for(const l of e.lines)add(l[0],sens(l));
    const sortie=H(/^(28|657|675)/),im=N(/^2[0-5]/),fi=N(/^2[67]/);
    if(im&&!(im<0&&sortie)){const gros=e.lines.filter(l=>/^2[0-5]/.test(l[0])).sort((x,y)=>Math.abs(sens(y))-Math.abs(sens(x)))[0];z[/^20/.test(gros[0])?'inc':'cor']+=im}
    if(fi>0)z.fin+=fi;else if(fi<0&&!sortie)z.rif-=fi;
    const em=-N(/^1(6(?!88|9)|7)/);if(em>0)z.emp+=em;else z.rbt-=em;
    const cp=-N(/^1[012]/);if(cp>0)z.cap+=cp;else if(cp<0)z[H(/^457/)?'div':'red']-=cp;
    const sb=-N(/^13/);if(sb>0&&!H(/^(747|777)/))z.sub+=sb}
  const c=caf(new Map([...m].filter(x=>/^[67]/.test(x[0]))),g),dE=somme(m,EX),dH=somme(m,HE),dT=somme(m,TR),FR=dE+dH+dT;
  const Rs=[['Capacité d’autofinancement',c.v],['Cessions d’immobilisations',c.ces],['Remboursements d’immobilisations financières',z.rif],['Apports et augmentations de capital',z.cap],['Subventions d’investissement reçues',z.sub],['Nouveaux emprunts',z.emp]];
  const Es=[['Acquisitions d’immobilisations incorporelles',z.inc],['Acquisitions d’immobilisations corporelles',z.cor],['Acquisitions d’immobilisations financières',z.fin],['Remboursements d’emprunts',z.rbt],['Dividendes distribués',z.div],['Réductions de capital et autres prélèvements',z.red]];
  const reste=FR-(Rs.reduce((s,x)=>s+x[1],0)-Es.reduce((s,x)=>s+x[1],0));if(reste>0)Rs.push(['Autres ressources',reste]);if(reste<0)Es.push(['Autres emplois',-reste]);
  const R=Rs.filter((x,i)=>!i||x[1]),D=Es.filter(x=>x[1]);
  return {caf:c,R,E:D,tR:R.reduce((s,x)=>s+x[1],0),tE:D.reduce((s,x)=>s+x[1],0),FR,dE,dH,dT,
    det:[['Stocks',somme(m,/^3[^9]/)],['Créances clients',somme(m,/^41/)],['Dettes fournisseurs',somme(m,/^40(?!4|5|84)/)],['Dettes sociales',somme(m,/^4[23]/)],['TVA et autres impôts',somme(m,/^44(?!4)/)],['Charges et produits constatés d’avance',somme(m,/^48[67]/)]].filter(x=>x[1])}}
const equilibre=bal=>{const bE=somme(bal,EX),bH=somme(bal,HE),T=somme(bal,TR);return {bE,bH,BFR:bE+bH,T,FR:bE+bH+T}};

/* ---------- Graphiques ---------- */
const C={plus:'#2AA3AB',moins:'#E5533A',solde:'#7384F5',autre:'#B8921A'};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const EUR=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}),eur=c=>EUR.format((c||0)/100+0);
const kE=v=>{const a=Math.abs(v);return a>=1e8?(v/1e8).toLocaleString('fr-FR',{maximumFractionDigits:1})+' M€':a>=1e6?(v/1e5).toLocaleString('fr-FR',{maximumFractionDigits:1})+' k€':Math.round(v/100).toLocaleString('fr-FR')+' €'};
function echelle(lo,hi,n=4){lo=Math.min(0,lo);hi=Math.max(0,hi);if(hi===lo)hi=10000;const r=(hi-lo)/n,p=10**Math.floor(Math.log10(r)),st=[1,2,2.5,5,10].map(k=>k*p).find(k=>k>=r),a=Math.floor(lo/st)*st,b=Math.ceil(hi/st)*st,T=[];for(let v=a;v<=b+st/2;v+=st)T.push(Math.round(v)+0);return {a,b,T}}
const tip=(t,L)=>` data-tip="${esc([t,...L.map(x=>x.join('\t'))].join('\n'))}"`;/* titre, puis valeur, libellé, couleur */
/* Barre à l'extrémité arrondie côté valeur, droite sur la ligne de base */
function barre(x,w,y0,y1){const h=Math.abs(y1-y0);if(h<.5)return '';const r=Math.min(4,w/2,h),s=y1<y0?1:-1;return `M${x} ${y0}V${y1+s*r}Q${x} ${y1} ${x+r} ${y1}H${x+w-r}Q${x+w} ${y1} ${x+w} ${y1+s*r}V${y0}Z`}
function axeY(e,y,W,L,R){return e.T.map(v=>`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="${v?'#2a3772':'#5b69a8'}"/><text x="${L-8}" y="${y(v)+4}" text-anchor="end">${esc(kE(v))}</text>`).join('')}
/* Barres groupées par mois */
const barres=(cats,series)=>(W,H)=>{const e=echelle(Math.min(...series.flatMap(s=>s.v)),Math.max(...series.flatMap(s=>s.v))),L=62,R=6,T=10,B=26,n=cats.length,pw=(W-L-R)/n,k=series.length,bw=Math.max(2,Math.min(24,(pw*.72-2*(k-1))/k)),y=v=>T+(H-T-B)*(e.b-v)/(e.b-e.a),pas=Math.ceil(44/pw);
  return axeY(e,y,W,L,R)+cats.map((c,i)=>{const cx=L+pw*(i+.5),x0=cx-(k*bw+(k-1)*2)/2;return `<g class="hit" tabindex="0" role="img" aria-label="${esc(c.t+' : '+series.map(s=>s.n+' '+eur(s.v[i])).join(', '))}"${tip(c.t,series.map(s=>[eur(s.v[i]),s.n,typeof s.c==='function'?s.c(s.v[i]):s.c]))}><rect class="hz" x="${cx-pw/2}" y="${T}" width="${pw}" height="${H-T-B}"/>${series.map((s,j)=>`<path d="${barre(x0+j*(bw+2),bw,y(0),y(s.v[i]))}" fill="${typeof s.c==='function'?s.c(s.v[i]):s.c}"/>`).join('')}</g>${i%pas?'':`<text x="${cx}" y="${H-6}" text-anchor="middle">${esc(c.c)}</text>`}`}).join('')};
/* Courbe : points {t: titre, c: repère d'axe ou vide, v} */
const courbe=(P,nom)=>(W,H)=>{if(!P.length)return '';const e=echelle(Math.min(...P.map(p=>p.v)),Math.max(...P.map(p=>p.v))),L=62,R=16,T=22,B=26,n=P.length,x=i=>L+(W-L-R)*(n>1?i/(n-1):.5),y=v=>T+(H-T-B)*(e.b-v)/(e.b-e.a),d=P.map((p,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(p.v).toFixed(1)).join('');
  const lx=P.map((p,i)=>[i,p.c]).filter(z=>z[1]),pas=Math.ceil(lx.length*44/(W-L-R)),mi=P.reduce((m,p,i)=>p.v<P[m].v?i:m,0),z=P[n-1],pt=(i)=>`<circle cx="${x(i)}" cy="${y(P[i].v)}" r="5" fill="${C.solde}" stroke="var(--pn)" stroke-width="2"/>`;
  const w=Math.max(1,(W-L-R)/Math.max(1,n-1)),yz=Math.min(...P.filter((_,i)=>x(i)>W-R-95).map(p=>y(p.v))),bas=mi>0&&mi<n-1&&n>8&&x(n-1)-x(mi)>110;
  return axeY(e,y,W,L,R)+`<path d="${d}L${x(n-1)} ${y(0)}L${x(0)} ${y(0)}Z" fill="${C.solde}" opacity=".12"/><path d="${d}" fill="none" stroke="${C.solde}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`+lx.filter((_,i)=>i%pas===0).map(([i,c])=>`<text x="${Math.min(x(i),W-R-14)}" y="${H-6}" text-anchor="middle">${esc(c)}</text>`).join('')+P.map((p,i)=>`<g class="hit"${p.c||i===n-1?` tabindex="0" role="img" aria-label="${esc(p.t+' : '+eur(p.v))}"`:''}${tip(p.t,[[eur(p.v),nom,C.solde]])}><rect class="hz0" x="${x(i)-w/2}" y="${T}" width="${w}" height="${H-T-B}"/><line class="cr" x1="${x(i)}" x2="${x(i)}" y1="${T}" y2="${H-B}"/><circle class="cr" cx="${x(i)}" cy="${y(p.v)}" r="5" fill="${C.solde}"/></g>`).join('')+pt(n-1)+`<text class="v" x="${W-R}" y="${Math.max(13,yz-10)}" text-anchor="end">${esc(eur(z.v))}</text>`+(bas?pt(mi)+`<text class="v" x="${Math.max(L+60,x(mi))}" y="${y(P[mi].v)+(y(P[mi].v)>H-B-26?-12:20)}" text-anchor="middle">Plus bas : ${esc(kE(P[mi].v))}</text>`:'')};
/* Plusieurs courbes sur les mêmes repères : cats [{t,c}], séries [{n,c,v}] */
const courbes=(cats,series)=>(W,H)=>{const A=series.flatMap(s=>s.v),e=echelle(Math.min(...A),Math.max(...A)),L=62,R=20,T=14,B=26,n=cats.length,x=i=>L+(W-L-R)*(n>1?i/(n-1):.5),y=v=>T+(H-T-B)*(e.b-v)/(e.b-e.a),w=(W-L-R)/Math.max(1,n-1),pas=Math.ceil(44/w);
  return axeY(e,y,W,L,R)+series.map(s=>`<path d="${s.v.map((v,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(v).toFixed(1)).join('')}" fill="none" stroke="${s.c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`).join('')+cats.map((c,i)=>`<g class="hit" tabindex="0" role="img" aria-label="${esc(c.t+' : '+series.filter(s=>s.v[i]!=null).map(s=>s.n+' '+eur(s.v[i])).join(', '))}"${tip(c.t,series.filter(s=>s.v[i]!=null).map(s=>[eur(s.v[i]),s.n,s.c]))}><rect class="hz0" x="${Math.max(L,x(i)-w/2)}" y="${T}" width="${w}" height="${H-T-B}" fill="transparent"/><line class="cr" x1="${x(i)}" x2="${x(i)}" y1="${T}" y2="${H-B}"/>${series.filter(s=>s.v[i]!=null).map(s=>`<circle cx="${x(i)}" cy="${y(s.v[i])}" r="4" fill="${s.c}" stroke="var(--pn)" stroke-width="2"/>`).join('')}</g>${i%pas||!c.c?'':`<text x="${x(i)}" y="${H-6}" text-anchor="middle">${esc(c.c)}</text>`}`).join('')};
/* Cascade horizontale : étapes {l, v, t: vrai pour un solde} */
const cascade=S=>(W,H)=>{let r=0;const Q=S.map(s=>{const a=s.t?0:r,b=s.t?s.v:r+s.v;r=b;return {...s,a,b}}),lo=Math.min(0,...Q.flatMap(q=>[q.a,q.b])),hi=Math.max(1,...Q.flatMap(q=>[q.a,q.b])),et=W<520,Lb=et?0:Math.min(250,W*.34),V=et?92:110,x=v=>Lb+10+(W-Lb-V-20)*(v-lo)/(hi-lo),h=H/S.length,ep=et?12:18;
  return (et?'':`<line x1="${x(0)}" x2="${x(0)}" y1="0" y2="${H}" stroke="#5b69a8"/>`)+Q.map((q,i)=>{const cy=i*h+(et?h*.68:h/2),x0=Math.min(x(q.a),x(q.b)),w=Math.max(1.5,Math.abs(x(q.b)-x(q.a))),c=q.t?C.solde:q.v<0?C.moins:C.plus;return `<g class="hit" tabindex="0" role="img" aria-label="${esc(q.l+' : '+eur(q.v))}"${tip(q.l,[[eur(q.v),q.t?'Solde':q.v<0?'Diminution':'Augmentation',c],...(q.t?[]:[[eur(q.b),'Niveau atteint',C.solde]])])}><rect class="hz" x="0" y="${i*h}" width="${W}" height="${h}"/><text class="${q.t?'v':'l'}" x="${et?0:Lb}" y="${et?i*h+15:cy+5}" text-anchor="${et?'start':'end'}">${esc(q.l)}</text><rect x="${x0}" y="${cy-ep/2}" width="${w}" height="${ep}" rx="${Math.min(3,w/2)}" fill="${c}"/>${i<Q.length-1&&!et?`<line x1="${x(q.b)}" x2="${x(q.b)}" y1="${cy+ep/2}" y2="${cy+h-ep/2}" stroke="#5b69a8"/>`:''}<text class="v" x="${W}" y="${cy+5}" text-anchor="end">${esc(eur(q.v))}</text></g>`}).join('')};
/* Installe les graphiques de la page et la bulle d'aide */
let ro=null;
function monter(root,defs){
  ro?.disconnect();ro=new ResizeObserver(L=>{for(const x of L){const s=x.target,f=defs[s.dataset.ch],W=s.clientWidth,H=s.clientHeight;if(f&&W&&H)s.innerHTML=f(W,H)}});
  let T=document.getElementById('bulle');if(!T){T=document.createElement('div');T.id='bulle';T.setAttribute('role','status');document.body.appendChild(T)}T.style.display='none';let cur=null;
  const cache=()=>{cur?.classList.remove('on');cur=null;T.style.display='none'},montre=(g,X,Y)=>{if(g!==cur){cur?.classList.remove('on');cur=g;g.classList.add('on');T.textContent='';const [t,...L]=g.dataset.tip.split('\n'),h=document.createElement('p');h.textContent=t;T.appendChild(h);
      for(const l of L){const [v,n,c]=l.split('\t'),d=document.createElement('div'),i=document.createElement('i'),b=document.createElement('b'),s=document.createElement('span');i.style.background=c;b.textContent=v;s.textContent=n;d.append(i,b,s);T.appendChild(d)}}
    T.style.display='block';const w=T.offsetWidth,hh=T.offsetHeight;T.style.left=Math.max(6,Math.min(innerWidth-w-6,X+14))+'px';T.style.top=Math.max(6,Y-hh-12<6?Y+16:Y-hh-12)+'px'};
  for(const s of root.querySelectorAll('svg[data-ch]')){ro.observe(s);s.addEventListener('pointermove',e=>{const g=e.target.closest('.hit');g?montre(g,e.clientX,e.clientY):cache()});s.addEventListener('pointerleave',cache);s.addEventListener('focusin',e=>{const g=e.target.closest('.hit');if(g){const r=g.getBoundingClientRect();montre(g,r.left+r.width/2,r.top+Math.min(40,r.height/2))}});s.addEventListener('focusout',cache)}}

/* ---------- Classeur Excel ---------- */
/* feuilles : [{ n: nom, c: [{t, w, f}], r: [{v: [valeurs], b: gras}] }] ; f : 'm' montant en centimes, 'd' date, 'p' pourcentage */
function xlsx(sheets){
  const X=s=>esc(String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'')),col=i=>{let s='';for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s},enc=new TextEncoder(),H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',NS='http://schemas.openxmlformats.org/spreadsheetml/2006/main',RL='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const st=(f,b)=>({m:2,d:4,p:6}[f]||0)+(b?1:0),used=new Set(),noms=sheets.map(s=>{let n=s.n.replace(/[\\\/?*\[\]:]/g,' ').slice(0,31),b=n,i=2;while(used.has(n.toLowerCase()))n=b.slice(0,28)+' '+i++;used.add(n.toLowerCase());return n});
  const cell=(v,i,r,f,b)=>{if(v==null||v==='')return '';const a=col(i)+r,s=st(f,b);if(f==='d'&&/^\d{4}-/.test(v))return `<c r="${a}" s="${s}"><v>${Math.round(Date.parse(v)/864e5)+25569}</v></c>`;if(typeof v==='number')return `<c r="${a}" s="${s}"><v>${f==='m'?(v/100).toFixed(2):v}</v></c>`;return `<c r="${a}" t="inlineStr" s="${b?1:0}"><is><t xml:space="preserve">${X(v)}</t></is></c>`};
  const Z=[['[Content_Types].xml',H+`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
   ['_rels/.rels',H+`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${RL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
   ['xl/workbook.xml',H+`<workbook xmlns="${NS}" xmlns:r="${RL}"><sheets>${noms.map((n,i)=>`<sheet name="${X(n)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`],
   ['xl/_rels/workbook.xml.rels',H+`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${RL}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length+1}" Type="${RL}/styles" Target="styles.xml"/></Relationships>`],
   ['xl/styles.xml',H+`<styleSheet xmlns="${NS}"><numFmts count="3"><numFmt numFmtId="164" formatCode="#,##0.00"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/><numFmt numFmtId="166" formatCode="0.0%"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDCE3FA"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="9">${[0,0,164,164,165,165,166,166].map((n,i)=>`<xf numFmtId="${n}" fontId="${i%2}" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>`).join('')}<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
   ...sheets.map((s,i)=>{const t=s.titre||[],h=t.length+1;return [`xl/worksheets/sheet${i+1}.xml`,H+`<worksheet xmlns="${NS}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="${h}" topLeftCell="A${h+1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${s.c.map((c,j)=>`<col min="${j+1}" max="${j+1}" width="${c.w||14}" customWidth="1"/>`).join('')}</cols><sheetData>${t.map((x,j)=>`<row r="${j+1}">${cell(x,0,j+1,'',!j)}</row>`).join('')}<row r="${h}">${s.c.map((c,j)=>`<c r="${col(j)+h}" t="inlineStr" s="8"><is><t>${X(c.t)}</t></is></c>`).join('')}</row>${s.r.map((r,k)=>`<row r="${h+1+k}">${r.v.map((v,j)=>cell(v,j,h+1+k,(s.c[j]||{}).f,r.b)).join('')}</row>`).join('')}</sheetData>${s.filtre?`<autoFilter ref="A${h}:${col(s.c.length-1)}${h+s.r.length}"/>`:''}</worksheet>`]})];
  /* archive ZIP sans compression */
  const crcT=[...Array(256).keys()].map(n=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0}),crc=u=>{let c=~0>>>0;for(const b of u)c=crcT[(c^b)&255]^(c>>>8);return ~c>>>0},O=[],K=[];let pos=0;
  const w=(a)=>{const u=new Uint8Array(a.reduce((s,[n])=>s+n,0)),d=new DataView(u.buffer);let p=0;for(const [n,v] of a){n===2?d.setUint16(p,v,true):d.setUint32(p,v,true);p+=n}return u};
  for(const [n,t] of Z){const N=enc.encode(n),D=enc.encode(t),q=crc(D),tail=[[2,0x0800],[2,0],[2,0],[2,0x5a21],[4,q],[4,D.length],[4,D.length],[2,N.length],[2,0]];O.push(w([[4,0x04034b50],[2,20],...tail]),N,D);K.push(w([[4,0x02014b50],[2,20],[2,20],...tail,[2,0],[2,0],[2,0],[4,0],[4,pos]]),N);pos+=30+N.length+D.length}
  const cs=K.reduce((s,k)=>s+k.length,0);return new Blob([...O,...K,w([[4,0x06054b50],[2,0],[2,0],[2,Z.length],[2,Z.length],[4,cs],[4,pos],[2,0]])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
window.Pilotage={TR,tresorerie,caf,financement,equilibre,somme,mois,C,kE,barres,courbe,courbes,cascade,monter,xlsx};
})();
