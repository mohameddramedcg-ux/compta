/* Factures et justificatifs : stockage local (IndexedDB), lecture du texte (pdf.js, Tesseract), repérage des informations.
   Tout se passe dans le navigateur : aucune facture n'est envoyée à un service de reconnaissance. */
(function(){
'use strict';
const abs=p=>new URL(p,location.href).href;
const loadJs=src=>new Promise((ok,ko)=>{const o=document.querySelector('script[data-v="'+src+'"]');if(o){if(o.dataset.ok)return ok();o.addEventListener('load',ok);o.addEventListener('error',()=>ko(new Error('Chargement impossible : '+src)));return}
  const s=document.createElement('script');s.src=src;s.dataset.v=src;s.onload=()=>{s.dataset.ok=1;ok()};s.onerror=()=>{s.remove();ko(new Error('Chargement impossible : '+src))};document.head.appendChild(s)});

/* ---------- Stockage local des fichiers ---------- */
let dbp=null;
function db(){return dbp||(dbp=new Promise((ok,ko)=>{const r=indexedDB.open('compta-pj',1);r.onupgradeneeded=()=>r.result.createObjectStore('f',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)}))}
async function tx(mode,fn){const d=await db();return new Promise((ok,ko)=>{const t=d.transaction('f',mode),r=fn(t.objectStore('f'));t.oncomplete=()=>ok(r?r.result:undefined);t.onerror=()=>ko(t.error);t.onabort=()=>ko(t.error)})}
const put=rec=>tx('readwrite',s=>s.put(rec)),get=id=>tx('readonly',s=>s.get(id)),del=id=>tx('readwrite',s=>s.delete(id)),all=()=>tx('readonly',s=>s.getAll());

/* Photo : réduite à 2200 px et recompressée, pour garder des fichiers légers */
async function shrink(file){
  if(!/^image\//.test(file.type)||file.type==='image/gif')return {buf:await file.arrayBuffer(),type:file.type||'application/octet-stream',name:file.name};
  try{const url=URL.createObjectURL(file),img=new Image();await new Promise((ok,ko)=>{img.onload=ok;img.onerror=ko;img.src=url});URL.revokeObjectURL(url);
    const k=Math.min(1,2200/Math.max(img.naturalWidth,img.naturalHeight));
    if(k===1&&file.type==='image/jpeg')return {buf:await file.arrayBuffer(),type:file.type,name:file.name};
    const c=document.createElement('canvas');c.width=Math.round(img.naturalWidth*k);c.height=Math.round(img.naturalHeight*k);
    const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);
    const b=await new Promise(r=>c.toBlob(r,'image/jpeg',0.85));if(b&&b.size<file.size*1.1)return {buf:await b.arrayBuffer(),type:'image/jpeg',name:file.name.replace(/\.(heic|heif|png|webp|jpe?g)$/i,'')+'.jpg'}}catch(e){}
  return {buf:await file.arrayBuffer(),type:file.type,name:file.name};
}

/* ---------- Lecture du texte ---------- */
async function pdfLib(){await loadJs('vendor/pdf.min.js');const L=window.pdfjsLib;L.GlobalWorkerOptions.workerSrc=abs('vendor/pdf.worker.min.js');return L}
async function pdfDoc(buf){const L=await pdfLib();return L.getDocument({data:new Uint8Array(buf.slice(0)),isEvalSupported:false}).promise}
/* Lignes de texte d'une page : regroupe les morceaux par hauteur, de gauche à droite */
async function pageLines(page){
  const tc=await page.getTextContent(),rows=[];
  for(const it of tc.items){const s=it.str;if(!s||!s.trim())continue;const y=it.transform[5],x=it.transform[4];let r=rows.find(r=>Math.abs(r.y-y)<3);if(!r){r={y,it:[]};rows.push(r)}r.it.push({x,s,w:it.width||0})}
  rows.sort((a,b)=>b.y-a.y);
  return rows.map(r=>{r.it.sort((a,b)=>a.x-b.x);let o='',end=null;for(const t of r.it){if(end!==null)o+=t.x-end>12?'   ':(t.x-end>1.5?' ':'');o+=t.s;end=t.x+t.w}return o.replace(/\s+$/,'')});
}
let tw=null;
async function ocrWorker(onp){
  await loadJs('vendor/tess/tesseract.min.js');
  if(!tw)tw=await window.Tesseract.createWorker('fra',1,{workerPath:abs('vendor/tess/worker.min.js'),corePath:abs('vendor/tess/'),langPath:abs('vendor/tess/'),gzip:true,
    logger:m=>{if(onp&&m.status==='recognizing text')onp('Reconnaissance du texte : '+Math.round(m.progress*100)+' %');else if(onp&&/load/.test(m.status))onp('Préparation de la reconnaissance de texte…')}});
  return tw;
}
/* Prépare l'image pour la reconnaissance : agrandie vers 2000 px de large, en niveaux de gris */
async function prep(src){
  let bmp=src;if(!(src instanceof HTMLCanvasElement)){const u=URL.createObjectURL(src),i=new Image();await new Promise((ok,ko)=>{i.onload=ok;i.onerror=ko;i.src=u});URL.revokeObjectURL(u);bmp=i}
  const w=bmp.naturalWidth||bmp.width,h=bmp.naturalHeight||bmp.height,k=Math.max(1,Math.min(3,2000/w)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);
  const g=c.getContext('2d');g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(bmp,0,0,c.width,c.height);
  const d=g.getImageData(0,0,c.width,c.height),a=d.data;
  for(let i=0;i<a.length;i+=4){const v=(a[i]*299+a[i+1]*587+a[i+2]*114)/1000|0;a[i]=a[i+1]=a[i+2]=v}
  g.putImageData(d,0,0);return c;
}
async function ocr(src,onp){src=await prep(src).catch(()=>src);const w=await ocrWorker(onp);const r=await w.recognize(src);return r.data.text.split('\n').map(s=>s.replace(/\s+$/,'')).filter(s=>s.trim())}
async function renderPage(page,scale){const v=page.getViewport({scale}),c=document.createElement('canvas');c.width=Math.ceil(v.width);c.height=Math.ceil(v.height);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);await page.render({canvasContext:g,viewport:v}).promise;return c}
/* Facture électronique (Factur-X) : données exactes jointes au PDF */
async function xmlJoint(pdf){try{const a=await pdf.getAttachments();for(const k in a||{})if(/(factur-x|zugferd-invoice|xrechnung)\.xml$/i.test(a[k].filename||k))return new TextDecoder().decode(a[k].content)}catch(e){}return ''}
/* Texte d'un justificatif : texte du PDF, sinon reconnaissance de texte (scan, photo) */
const estXml=rec=>/xml/.test(rec.type||'')||/\.xml$/i.test(rec.name||'');
async function readText(rec,onp){
  if(estXml(rec)){/* facture électronique seule, au format UBL ou CII */
    const xml=new TextDecoder().decode(rec.buf).replace(/^\ufeff/,'');if(!window.Robot||!window.Robot.lireXml(xml))throw new Error('ce fichier XML n’est pas une facture UBL ou CII');
    const d=new DOMParser().parseFromString(xml,'application/xml'),L=[...d.getElementsByTagNameNS('*','*')].filter(e=>!e.children.length&&/^(Name|RegistrationName|Description|Note|Content)$/.test(e.localName)&&e.textContent.trim()).map(e=>e.textContent.trim().slice(0,200));
    return {lines:[...new Set(L)].slice(0,80),xml,how:'xml',pages:1}}
  if(rec.type==='application/pdf'){
    onp&&onp('Lecture du PDF…');const pdf=await pdfDoc(rec.buf),xml=await xmlJoint(pdf),n=Math.min(pdf.numPages,4);let lines=[];
    for(let p=1;p<=n;p++)lines=lines.concat(await pageLines(await pdf.getPage(p)));
    if(lines.join('').replace(/\s/g,'').length>=40)return {lines,xml,how:'pdf',pages:pdf.numPages};
    lines=[];for(let p=1;p<=Math.min(pdf.numPages,2);p++){onp&&onp('PDF scanné : reconnaissance du texte, page '+p+'…');lines=lines.concat(await ocr(await (async()=>{const pg=await pdf.getPage(p);return renderPage(pg,Math.min(4,2000/pg.getViewport({scale:1}).width))})(),onp))}
    return {lines,xml,how:'ocr',pages:pdf.numPages};
  }
  if(/^image\//.test(rec.type)){const b=new Blob([rec.buf],{type:rec.type});return {lines:await ocr(b,onp),how:'ocr',pages:1}}
  return {lines:[],how:'none',pages:0};
}

/* Mots et leur position (en points, y vers le bas), page par page : sert aux tableaux des relevés bancaires */
async function positions(rec,onp,max=60,maxOcr=12){
  const mots=(s,x,w,y)=>{const o=[],k=w/Math.max(1,s.length),R=/\S+/g;let m;while((m=R.exec(s)))o.push({s:m[0],x0:x+m.index*k,x1:x+(m.index+m[0].length)*k,y});return o};
  const lire=async(src,larg)=>{const c=await prep(src).catch(()=>src),w=await ocrWorker(onp),r=await w.recognize(c,{},{text:true,blocks:true}),k=larg/c.width,o=[];
    const W=r.data.words||(r.data.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines.flatMap(l=>l.words)));
    for(const m of W)if(m.text.trim()&&m.confidence>20)o.push(...mots(m.text,m.bbox.x0*k,(m.bbox.x1-m.bbox.x0)*k,m.bbox.y1*k));return o};
  if(/^image\//.test(rec.type))return {pages:[await lire(new Blob([rec.buf],{type:rec.type}),595)],how:'ocr',total:1};
  const pdf=await pdfDoc(rec.buf),n=Math.min(pdf.numPages,max);let P=[];
  for(let p=1;p<=n;p++){onp&&onp('Lecture du PDF, page '+p+' sur '+n+'…');const pg=await pdf.getPage(p),H=pg.getViewport({scale:1}),tc=await pg.getTextContent(),o=[];
    for(const it of tc.items)if(it.str&&it.str.trim()){const t=it.transform;if(Math.abs(t[1])>Math.abs(t[0]))continue;const [x,y]=H.convertToViewportPoint(t[4],t[5]);o.push(...mots(it.str,x,it.width||0,y))}P.push(o)}
  if(P.reduce((s,o)=>s+o.length,0)>=15*Math.min(n,2))return {pages:P,how:'pdf',total:pdf.numPages,lues:n};
  P=[];const m=Math.min(pdf.numPages,maxOcr);for(let p=1;p<=m;p++){const pg=await pdf.getPage(p),l=pg.getViewport({scale:1}).width;P.push(await lire(await renderPage(pg,Math.min(4,2200/l)),l))}
  return {pages:P,how:'ocr',total:pdf.numPages,lues:m}}

/* ---------- Repérage des informations ---------- */
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,"'");
/* Montants à deux décimales : 1 234,56 · 1.234,56 · 1234.56 · 1 234,56 € */
const AMT=/(^|[^\d.,])(-?\d{1,3}(?:[ \u00a0\u202f.']\d{3})+[.,]\d{2}|-?\d+[.,]\d{2})(?![\d])/g;
function amounts(line){const o=[];let m;AMT.lastIndex=0;while((m=AMT.exec(line))){let t=m[2].replace(/[ \u00a0\u202f']/g,'');const dec=t.slice(-3,-2);t=t.slice(0,-3).replace(/[.,]/g,'')+'.'+t.slice(-2);if(dec!=='.'&&dec!==',')continue;const v=Math.round(parseFloat(t)*100);if(isFinite(v))o.push(v)}return o}
const MOIS={janv:1,janvier:1,fevr:2,fevrier:2,fev:2,mars:3,avr:4,avril:4,mai:5,juin:6,juil:7,juillet:7,aout:8,sept:9,septembre:9,oct:10,octobre:10,nov:11,novembre:11,dec:12,decembre:12};
const pad=n=>String(n).padStart(2,'0');
function okYmd(y,m,d){if(y<100)y+=2000;if(y<1990||y>2100||m<1||m>12||d<1||d>31)return '';const t=new Date(Date.UTC(y,m-1,d));return t.getUTCMonth()===m-1?y+'-'+pad(m)+'-'+pad(d):''}
function dates(line){const o=[],l=norm(line);let m;
  const r1=/\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4}|\d{2})\b/g;while((m=r1.exec(l))){const d=okYmd(+m[3],+m[2],+m[1]);if(d)o.push(d)}
  const r2=/\b(\d{4})-(\d{2})-(\d{2})\b/g;while((m=r2.exec(l))){const d=okYmd(+m[1],+m[2],+m[3]);if(d)o.push(d)}
  const r3=/\b(\d{1,2})(?:er)?\s+(janvier|janv|fevrier|fevr|fev|mars|avril|avr|mai|juin|juillet|juil|aout|septembre|sept|octobre|oct|novembre|nov|decembre|dec)\.?\s+(\d{4})\b/g;while((m=r3.exec(l))){const d=okYmd(+m[3],MOIS[m[2]],+m[1]);if(d)o.push(d)}
  return o}
const luhn=s=>{let t=0;for(let i=0;i<s.length;i++){let n=+s[s.length-1-i];if(i%2){n*=2;if(n>9)n-=9}t+=n}return t%10===0};
const RATES=[[2000,'20'],[1000,'10'],[550,'5.5'],[210,'2.1']];
const rateOf=(ht,tva)=>{if(!ht||tva==null)return '';if(!tva)return '0';const r=tva/ht*10000;const f=RATES.find(([k])=>Math.abs(r-k)<=(k>=1000?35:15));return f?f[1]:'mixte'};
const KEYS={
  ttc:['net a payer','total ttc','montant ttc','total t.t.c','total a payer','reste a payer','montant a payer','montant total','total facture','amount due','total due','a payer','ttc','total'],
  ht:['total ht','montant ht','total h.t','total hors taxes','total hors taxe','montant hors taxe','sous-total','sous total','base ht','net ht','prix total ht','ht'],
  tva:['total tva','montant tva','montant de la tva','total t.v.a','tva','t.v.a','vat']};
function parse(lines,ctx){
  ctx=ctx||{};const L=lines.map(s=>String(s)),N=L.map(norm),full=N.join('\n'),out={notes:[]};
  /* Identifiants : SIREN (SIRET, RCS, n° de TVA intracommunautaire) */
  const ids=new Set(),own=String(ctx.siren||'').replace(/\D/g,'');let tvaNum='';
  N.forEach(l=>{let m;const rt=/\bfr\s?([0-9a-z]{2})\s?(\d{3})\s?(\d{3})\s?(\d{3})\b/g;while((m=rt.exec(l))){const s=m[2]+m[3]+m[4];if(luhn(s)){ids.add(s);if(s!==own&&!tvaNum)tvaNum=('FR'+m[1]+s).toUpperCase()}}
    if(/sire[nt]|rcs|r\.c\.s|immatricul/.test(l)){const rs=/\b(\d{3})\s?(\d{3})\s?(\d{3})(?:\s?(\d{5}))?\b/g;while((m=rs.exec(l))){const s=m[1]+m[2]+m[3];if(luhn(s))ids.add(s)}}});
  out.ownFound=!!own&&ids.has(own);out.siren=[...ids].find(s=>s!==own)||'';out.tvaNum=tvaNum;
  /* Achat ou vente : le SIREN de la société sur la facture indique qu'elle l'a émise */
  out.type=out.ownFound&&!out.siren?'vente':out.ownFound&&out.siren&&ctx.saleHint?'vente':'achat';
  /* Tiers mémorisé */
  const T=ctx.tiers||[];
  out.match=T.find(t=>t.siren&&t.siren===out.siren)||T.find(t=>t.tva&&t.tva===out.tvaNum)||T.find(t=>t.kw&&t.kw.length>=4&&full.includes(t.kw))||null;
  if(out.match&&out.match.type)out.type=out.match.type;
  /* Dates */
  let date='',due='';
  N.forEach((l,i)=>{const ds=dates(L[i]);if(!ds.length)return;
    if(/echeance|a regler avant|a payer avant|payer avant le|date limite|payable (avant|le)|due date|prelevement le/.test(l)){if(!due)due=ds[0];if(ds.length>1&&!date&&/date|facture/.test(l))date=ds[0];return}
    if(!date&&/(date( de)? (la )?facture|facture du|facture .*\bdu \d|date d'emission|emise? le|date :|^date\b|invoice date)/.test(l))date=ds[0]});
  if(!date){for(let i=0;i<L.length&&!date;i++){if(/echeance|naissance|periode|du \d.* au \d|livraison|avant le/.test(N[i]))continue;const ds=dates(L[i]);if(ds.length)date=ds[0]}}
  out.date=date;out.due=due;
  /* Numéro de facture */
  for(const l of L){const m=/(?:facture|invoice|n[°o]\s*de\s*facture|numero de facture|n° facture|ref(?:erence)?\.? facture)\s*(?:n[°o.]?|num(?:ero)?\.?|#|:)?\s*[:#]?\s*([A-Z0-9][A-Z0-9\-\/_.]{2,24})/i.exec(norm(l).replace(/n°/g,'n°'));
    if(m){const v=m[1].replace(/[.\-\/]+$/,'');if(/\d/.test(v)&&!/^(du|le|date)$/i.test(v)&&!dates(v).length){const raw=l.match(new RegExp(v.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'));out.num=(raw?raw[0]:v).toUpperCase();break}}}
  /* Montants étiquetés */
  const cand={ttc:[],ht:[],tva:[]};
  N.forEach((l,i)=>{for(const k of ['ttc','ht','tva']){const key=KEYS[k].find(w=>{const p=l.indexOf(w);if(p<0)return false;const a=p?l[p-1]:' ',b=l[p+w.length]||' ';return !/[a-z0-9]/.test(a)&&!/[a-z]/.test(b)});if(!key)continue;
      if(k==='ttc'&&/sous[- ]total|total ht|total tva|hors tax|total h\.t/.test(l))continue;if(k==='ht'&&/ttc/.test(l))continue;if(k==='tva'&&/(ttc|ht\b|hors tax|non applicable|intracom|n° tva|numero de tva|fr\s?\d{2}\s?\d{3})/.test(l)&&!/total tva|montant tva/.test(l))continue;
      let a=amounts(L[i]);if(!a.length&&L[i+1])a=amounts(L[i+1]).slice(0,1);if(!a.length)continue;
      const v=k==='tva'&&a.length>1&&/%/.test(l)?a[a.length-1]:a[a.length-1];cand[k].push({v,w:KEYS[k].indexOf(key),i})}});
  const by=k=>{const s=new Map();for(const c of cand[k]){if(c.v<=0)continue;const o=s.get(c.v);if(!o||c.w<o.w)s.set(c.v,c)}return [...s.values()].sort((a,b)=>a.w-b.w||b.v-a.v)};
  const H=by('ht'),V=by('tva'),C=by('ttc');let ht=null,tva=null,ttc=null;
  const noVat=/tva non applicable|art\.? ?293 ?b|autoliquidation|exoneration de tva|exonere de tva/.test(full);
  outer:for(const c of C)for(const h of H){const t=c.v-h.v;if(t<0)continue;const tv=V.find(x=>Math.abs(x.v-t)<=1);if(tv||(V.length===0&&rateOf(h.v,t)&&rateOf(h.v,t)!=='mixte')||t===0){ttc=c.v;ht=h.v;tva=t;break outer}}
  if(ttc==null&&C.length&&V.length){const c=C[0],v=V.find(x=>x.v<c.v);if(v&&rateOf(c.v-v.v,v.v)){ttc=c.v;tva=v.v;ht=c.v-v.v}}
  if(ttc==null&&H.length&&V.length){const h=H[0],v=V.find(x=>rateOf(h.v,x.v)&&rateOf(h.v,x.v)!=='mixte');if(v){ht=h.v;tva=v.v;ttc=h.v+v.v}}
  if(ttc==null&&C.length&&noVat){ttc=C[0].v;ht=ttc;tva=0}
  if(ttc==null&&C.length){const c=C[0].v,r=/\b(20|10|5[.,]5|2[.,]1)\s?%/.exec(full);if(r){const k=parseFloat(r[1].replace(',','.'))/100;ttc=c;ht=Math.round(c/(1+k));tva=c-ht;out.notes.push('HT et TVA calculés à partir du TTC et du taux de '+r[1]+' %')}}
  /* Sans étiquette exploitable : le plus grand montant, décomposé en HT + TVA */
  if(ttc==null){const A=[...new Set(L.flatMap(amounts))].filter(v=>v>0).sort((a,b)=>b-a);
    for(const t of A.slice(0,4)){for(const h of A){if(h>=t)continue;const v=t-h,r=rateOf(h,v);if(r&&r!=='mixte'&&r!=='0'&&A.includes(v)){ttc=t;ht=h;tva=v;break}}if(ttc!=null)break}
    if(ttc==null&&A.length){ttc=A[0];out.notes.push('Montant TTC supposé : le plus élevé de la facture')}}
  out.ht=ht;out.tva=tva;out.ttc=ttc;out.rate=rateOf(ht,tva);
  if(ttc!=null&&ht==null)out.notes.push('HT et TVA non trouvés');
  /* Nom du tiers */
  if(out.match)out.name=out.match.n;
  else if(out.type==='vente'){for(let i=0;i<L.length;i++){const m=/^(?:client|facture a|facturee? a|destinataire|adresse de facturation)\s*:?\s*(.*)$/.exec(N[i].trim());if(m){const v=m[1]?L[i].trim().slice(L[i].trim().length-m[1].length):(L[i+1]||'');if(v.trim()){out.name=v.trim().replace(/\s{2,}.*/,'');break}}}}
  else{const bad=/facture|invoice|avoir|devis|date|page|n°|\btel\b|\bfax\b|@|www\.|http|siret|siren|rcs|tva|capital|adresse|client|^\d|total|montant|bon de|commande|^note d|honoraires$|quittance|^[^a-z]*$/;
    const ownN=norm(ctx.company||'');
    const kw=/^(facture|invoice|avoir|devis|note d'honoraires|recu|ticket)\b\s*|\s*\b(facture|invoice|avoir|devis)$/i;
    const C=[];for(let i=0;i<Math.min(L.length,10);i++)for(const seg of L[i].trim().split(/\s{3,}/)){const raw=seg.replace(kw,'').replace(kw,'').trim().replace(/^[^A-Za-zÀ-ÿ0-9]+|[^A-Za-zÀ-ÿ0-9).]+$/g,''),n=norm(raw);
      if(n.length<3||n.length>48||bad.test(n)||/echeance|\d+[.,]\d{2}\b/.test(n)||(ownN&&n.includes(ownN))||!/[a-z]{3}/.test(n))continue;C.push(raw)}
    const FORM=/\b(sas|sasu|sarl|eurl|sa|sci|snc|scp|selarl|scop|ei|entreprise individuelle|cabinet|societe|mutuelle|groupe|ets|etablissements)\b/i;
    out.name=C.find(c=>FORM.test(norm(c)))||C.find(c=>/\S+\s+\S+/.test(c))||C[0]}
  if(!out.date)out.notes.push('Date non trouvée');
  if(!out.num)out.notes.push('Numéro de facture non trouvé');
  return out;
}

/* Compte de charge suggéré d'après le contenu (comptes du plan comptable général) */
const GUESS=[[/electricite|edf\b|engie|gaz naturel|total ?energies|eau potable|veolia|suez/,'6061'],[/marchandises?|bon de livraison|grossiste/,'607'],[/carburant|gazole|sans plomb|station[- ]service/,'6061'],[/fournitures? de bureau|fournitures administratives|papeterie|ramettes?|cartouche|toner/,'6064'],[/petit equipement|outillage/,'6063'],
  [/loyer|bail commercial/,'6132'],[/location de (vehicule|materiel)|leasing|credit[- ]bail/,'6135'],[/maintenance|entretien|reparation/,'615'],[/assurance|axa|allianz|maif|macif|generali|mma\b/,'616'],
  [/expert[- ]comptable|honoraires|avocat|notaire|commissaire aux comptes/,'6226'],[/publicite|annonce|google ads|facebook|meta platforms|impression de flyers/,'6231'],[/transport sur achats|transporteur|colissimo|chronopost|dhl|ups\b|fedex/,'6241'],
  [/sncf|billet de train|air france|easyjet|taxi|uber|vtc|deplacement|peage|parking/,'6251'],[/restaurant|brasserie|bistrot|plat du jour|couverts|repas|hotel|hebergement|booking/,'6256'],[/la poste|affranchissement|timbres/,'6261'],
  [/orange|sfr\b|bouygues telecom|free (mobile|pro)|telephone|internet|forfait mobile|box/,'6262'],[/frais bancaires|commission bancaire|tenue de compte|cotisation carte/,'627'],
  [/logiciel|abonnement|licence|saas|microsoft|adobe|google workspace|ovh|hebergement web|nom de domaine/,'6156'],[/cotisation|adhesion|syndicat/,'6281'],[/formation/,'6333'],[/sous-traitance/,'604']];
function guess(lines){const t=norm(lines.join(' '));const g=GUESS.find(([r])=>r.test(t));return g?g[1]:''}

/* ---------- Aperçu ---------- */
async function preview(rec,box,maxPages=6,scale=1.6){
  box.innerHTML='';
  if(rec.type==='application/pdf'){const pdf=await pdfDoc(rec.buf);for(let p=1;p<=Math.min(pdf.numPages,maxPages);p++){const c=await renderPage(await pdf.getPage(p),scale);c.style.cssText='width:100%;height:auto;display:block;margin:0 0 10px;background:#fff;border-radius:4px';box.appendChild(c)}
    if(pdf.numPages>maxPages){const p=document.createElement('p');p.className='note';p.textContent=(pdf.numPages-maxPages)+' page(s) suivante(s) : ouvrez le fichier pour les voir.';box.appendChild(p)}return}
  if(estXml(rec)&&window.Robot){const x=window.Robot.lireXml(new TextDecoder().decode(rec.buf).replace(/^\ufeff/,''));if(x){const e=v=>v==null?'':(v/100).toLocaleString('fr-FR',{style:'currency',currency:/^[A-Z]{3}$/.test(x.dev)?x.dev:'EUR'}),D=d=>d?d.split('-').reverse().join('/'):'',s=document.createElement('div');s.className='fxml';
    const add=(t,a,b)=>{const r=document.createElement(t);for(const v of [a,b]){const c=document.createElement('td');c.textContent=v;r.appendChild(c)}r.lastChild.className='n';tb.appendChild(r)},h=document.createElement('p'),b=document.createElement('table'),tb=document.createElement('tbody');h.style.whiteSpace='pre-line';h.textContent=(x.code==='381'?'Avoir ':'Facture ')+x.num+' du '+D(x.date)+(x.due?', échéance '+D(x.due):'')+'\nÉmetteur : '+x.v.name+(x.v.siren?' ('+x.v.siren+')':'')+'\nClient : '+x.a.name;
    for(const i of x.items)add('tr',i.d,e(i.v));add('tr','Total HT',e(x.ht));for(const t of x.taxes)add('tr','TVA '+String(t.r).replace('.',',')+' %',e(t.tva));add('tr','Total TTC',e(x.ttc));b.appendChild(tb);s.append(h,b);box.appendChild(s);return}}
  if(/^image\//.test(rec.type)){const u=URL.createObjectURL(new Blob([rec.buf],{type:rec.type})),i=new Image();i.src=u;i.alt=rec.name;i.style.cssText='max-width:100%;height:auto;display:block;border-radius:4px';box.appendChild(i);return}
  box.innerHTML='<p class="note">Aperçu indisponible pour ce type de fichier.</p>';
}

window.Factures={put,get,del,all,shrink,readText,positions,parse,guess,preview,norm,amounts,dates};
})();
