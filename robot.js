/* Robot comptable : lit le texte d'une facture, raisonne avec des règles comptables, explique ses choix et apprend des écritures enregistrées.
   Aucun service extérieur, aucune clé : tout se passe dans le navigateur. */
(function(){
'use strict';
const FX=window.Factures;if(!FX)return;
const norm=FX.norm,amounts=FX.amounts,dates=FX.dates;
const eur=c=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(c/100);
const fd=d=>d.split('-').reverse().join('/');
const core=s=>norm(s).replace(/[^a-z0-9 ]/g,' ').replace(/\b(sas|sasu|sarl|eurl|sa|sci|snc|selarl|ste|societe|ets|et|de|du|des|la|le|les)\b/g,' ').replace(/\s+/g,' ').trim();

/* Clé d'un tiers : son nom sans forme juridique ni ponctuation */
const cle=s=>norm(s).replace(/[^a-z ]/g,' ').replace(/\b(sas|sasu|sarl|eurl|sa|sci|snc|et|de|la|le|les)\b/g,' ').replace(/\s+/g,' ').trim();

/* ---------- Connaissances : comptes de charge du plan comptable général ---------- */
const LAB={'6061':'Fournitures non stockables (eau, énergie)','6063':'Fournitures d’entretien et de petit équipement','6064':'Fournitures administratives','607':'Achats de marchandises','601':'Achats de matières premières','604':'Achats d’études et prestations de services','611':'Sous-traitance générale','6132':'Locations immobilières','6135':'Locations mobilières','614':'Charges locatives et de copropriété','615':'Entretien et réparations','6156':'Maintenance','616':'Primes d’assurances','6181':'Documentation générale','6226':'Honoraires','6227':'Frais d’actes et de contentieux','6228':'Rémunérations d’intermédiaires et honoraires, divers','6231':'Annonces et insertions','6234':'Cadeaux à la clientèle','6236':'Catalogues et imprimés','6241':'Transports sur achats','6251':'Voyages et déplacements','6256':'Missions','6257':'Réceptions','6261':'Frais postaux','6262':'Frais de télécommunications','627':'Services bancaires et assimilés','6281':'Cotisations','63511':'Contribution économique territoriale','2183':'Matériel de bureau et informatique','2184':'Mobilier','2182':'Matériel de transport','2154':'Matériel industriel','404':'Fournisseurs d’immobilisations','44562':'TVA déductible sur immobilisations','44566':'TVA déductible sur biens et services','4452':'TVA due intracommunautaire','44571':'TVA collectée','706':'Prestations de services','707':'Ventes de marchandises','7085':'Ports et frais accessoires facturés'};
/* [compte, mots décrivant l'achat, fournisseurs connus, thème] */
const KB=[
['6061',/electricite|\bkwh\b|gaz naturel|fourniture de gaz|eau potable|consommation d'eau|assainissement|chauffage urbain/,/\bedf\b|engie|total ?energies|veolia|\bsuez\b|\bsaur\b|enercoop|ekwateur|\beni\b|vattenfall|octopus energy/,'énergie ou eau'],
['6061',/carburant|gazole|gasoil|sans plomb|\bsp ?9[58]\b|\be10\b|adblue|station[- ]service/,/\besso\b|\bavia\b|\bshell\b/,'carburant'],
['6064',/fournitures? de bureau|fournitures administratives|papeterie|ramettes?|cartouches?|toners?|stylos?|classeurs?|enveloppes?|post-it|agrafeuse|cahiers?/,/bureau vallee|jpg bureau|\blyreco\b|office depot|bruneau|\btop office\b/,'fournitures de bureau'],
['6063',/petit equipement|petit outillage|outillage|visserie|quincaillerie|ampoules?|produits? d'entretien|vetements? de travail|chaussures? de securite|cables?\b|adaptateur|clavier|souris|casque|webcam|multiprise/,/leroy merlin|castorama|brico|wurth|manomano|\bldlc\b/,'petit équipement'],
['607',/marchandises?|articles? destines a la revente|grossiste/,/\bmetro\b|promocash/,'marchandises'],
['601',/matieres? premieres?/,/(?!)/,'matières premières'],
['611',/sous[- ]traitance/,/(?!)/,'sous-traitance'],
['604',/prestations? de (conseil|developpement|service)|developpement web|etude technique|bureau d'etudes?/,/(?!)/,'prestation de services'],
['6132',/\bloyers?\b|bail commercial|location (de |du |d'un )?(bureaux?|local|locaux|salle|entrepot)|coworking|domiciliation/,/\bwework\b|\bregus\b/,'loyer'],
['614',/charges locatives|charges de copropriete|provisions? (sur|pour) charges/,/(?!)/,'charges locatives'],
['6135',/location (de |d'un |d')?(vehicules?|materiel|voiture|camion|copieur|nacelle|machine)|leasing|credit[- ]bail|\blld\b|loyer financier/,/\bkiloutou\b|\bloxam\b|\bhertz\b|\beuropcar\b|\barval\b|leaseplan|grenke/,'location de matériel'],
['615',/reparations?|entretien (des|du|de la|vehicule|locaux|bureaux)|vidange|\brevision\b|nettoyage|menage|main d'oeuvre|depannage|plaquettes/,/\bnorauto\b|\bmidas\b|speedy/,'entretien ou réparation'],
['6156',/maintenance|logiciels?|\bsaas\b|licences?\b|hebergement (web|mutualise|cloud)|nom de domaine|serveur (vps|dedie|cloud)|sauvegarde en ligne|cloud/,/microsoft|adobe|google (workspace|cloud)|\bovh|\bgandi\b|ionos|amazon web services|\baws\b|\bslack\b|\bnotion\b|\bzoom\b|\bcanva\b|dropbox|pennylane|github|hostinger|\bsage\b|\bcegid\b|\bopenai\b|anthropic/,'logiciel ou maintenance'],
['616',/assurances?\b|cotisation (rc|responsabilite)|multirisque|responsabilite civile professionnelle|prime annuelle/,/\baxa\b|allianz|\bmaif\b|\bmacif\b|generali|\bmma\b|groupama|\bmatmut\b|hiscox|\bmaaf\b|\bgmf\b/,'assurance'],
['6226',/expert[- ]comptable|honoraires|tenue (de )?comptab|consultation juridique|commissariat aux comptes|avocats?\b|notaire/,/(?!)/,'honoraires'],
['6227',/huissier|commissaire de justice|frais de greffe|annonce legale|immatriculation|\bkbis\b|formalites/,/infogreffe|\bgreffe\b/,'actes et formalités'],
['6228',/formation professionnelle|stage de formation|action de formation|\bformation\b/,/(?!)/,'formation'],
['6231',/publicite|publicitaire|campagne|annonces? (sponsorisees?|publicitaires?)|google ads|referencement|insertion presse/,/meta platforms|facebook|linkedin|google ads|\bcriteo\b/,'publicité'],
['6236',/flyers?|cartes? de visite|brochures?|plaquettes? commerciales?|affiches?|kakemono|imprimes?\b/,/vistaprint|exaprint|pixartprinting/,'imprimés'],
['6234',/cadeaux?|coffrets? gourmand|panier garni/,/(?!)/,'cadeaux clients'],
['6241',/transport de marchandises|expedition|affretement|fret\b|livraison express|messagerie/,/chronopost|\bdhl\b|\bfedex\b|\bups\b|\bgls\b|\bdpd\b|mondial relay|\bgeodis\b/,'transport'],
['6251',/billets? (de train|d'avion|train|avion)|\btrajet\b|\bcourse (taxi|vtc)|\btaxi\b|\bvtc\b|peages?|stationnement|parking|\bvol\b/,/\bsncf\b|air france|easyjet|transavia|\buber\b|\bbolt\b|\bratp\b|\bg7\b|\bvinci autoroutes\b|\bindigo\b/,'déplacement'],
['6256',/\bhotel\b|nuitees?|hebergement hotelier|chambre|petit[- ]dejeuner/,/booking|\bibis\b|novotel|mercure|\bairbnb\b|campanile|\bkyriad\b/,'hébergement en mission'],
['6257',/restaurant|menu du jour|\bmenus?\b|plat du jour|couverts?|repas|dejeuner|diner\b|\bcafes?\b|boissons?|traiteur/,/brasserie|bistrot|bouchon|pizzeria|\bcreperie\b/,'repas'],
['6261',/affranchissement|timbres?|lettre recommandee|colissimo|boite postale/,/la poste/,'courrier'],
['6262',/telephon|forfait (mobile|internet)|ligne mobile|fibre|abonnement internet|\badsl\b|\bvoip\b|carte sim/,/\borange\b|\bsfr\b|bouygues telecom|\bfree (mobile|pro)\b|\bfree\b|\bovh telecom\b/,'télécommunications'],
['627',/frais bancaires|commissions? (bancaires?|de paiement|sur transactions?)|tenue de compte|cotisation carte/,/\bstripe\b|\bsumup\b|\bpaypal\b|\bqonto\b|\bshine\b|credit agricole|bnp paribas|societe generale|\bcic\b|credit mutuel|caisse d'epargne/,'services bancaires'],
['6281',/cotisation (annuelle|syndicale|professionnelle)|adhesion/,/(?!)/,'cotisation professionnelle'],
['6181',/documentation|abonnement (revue|presse|journal)|livres?\b|magazine/,/(?!)/,'documentation']];
/* Biens durables : immobilisés à partir de 500 € HT l'unité, sinon petit équipement */
const DUR=[['2183',/ordinateurs?|\bpc (portable|fixe|bureau)|laptop|macbook|\bimac\b|mac mini|station de travail|thinkpad|\bnas\b|serveur (dell|hpe?|lenovo|rack|tour)|ecrans?\b|moniteurs?|imprimante|copieur|smartphone|iphone|galaxy s\d|tablette|\bipad\b|videoprojecteur/,3],
['2184',/bureau (assis|droit|d'angle|reglable|electrique|professionnel)|chaises?|fauteuils?|armoires?|etageres?|mobilier|table de reunion|canape|caisson/,10],
['2182',/vehicule (utilitaire|neuf|d'occasion|de tourisme)|fourgon|camionnette|\bscooter\b|velo (cargo|electrique)|remorque/,5],
['2154',/machine[- ]outil|compresseur|groupe electrogene|\btour numerique\b|fraiseuse|four professionnel|chariot elevateur|poste a souder|imprimante 3d|machine a cafe professionnelle/,5]];
const NODUR=/location|louer|loyer|leasing|reparation|maintenance|abonnement|forfait|assurance|nettoyage|housse|coque|cable|chargeur|support|pied|toner|cartouche|extension de garantie|garantie|installation|livraison|formation|filtre|film/;
const PORT=/frais de port|frais de livraison|livraison|\bport\b|expedition|eco[- ]?(participation|contribution)|emballage|frais de dossier/;
const FOOT=/siret|siren|\brcs\b|r\.c\.s|capital (social )?de|\biban\b|\bbic\b|\bswift\b|penalite|indemnite forfaitaire|recouvrement|escompte|conditions generales|\btel\b|telephone ?:|\bfax\b|www\.|https?:|@|n° ?(de )?tva|tva intra|\bape\b|\bnaf\b|en cas de retard|assurance decennale|garantie decennale|mode de reglement|reglement par|payer par|virement|moyen de paiement/;
const TOT=/total|sous-total|net a payer|reste a payer|a payer|\bacompte\b|montant (ht|tva|ttc)|base ht|dont tva|\btva\b.*%|^\s*(ht|tva|t\.v\.a\.?|ttc|prix (ht|ttc))\b|\bcb\b|carte bancaire|especes|rendu|echeance|solde/;

/* ---------- Factur-X : données exactes jointes au PDF par les factures électroniques ---------- */
/* Format UBL : mêmes informations que le format CII, avec d'autres noms de balises */
function lireUbl(R,{all,one,t,c}){
  const kid=(e,n)=>e&&[...e.children].find(x=>x.localName===n),kt=(e,...p)=>{for(const n of p)e=kid(e,n);return e?e.textContent.trim():''},iso=s=>/^\d{4}-\d{2}-\d{2}/.test(s)?s.slice(0,10):'',sum=kid(R,'LegalMonetaryTotal');if(!sum)return null;
  const party=n=>{const p=one(R,n,'Party');if(!p)return {name:'',siren:'',tva:''};const le=kid(p,'PartyLegalEntity'),org=kt(le,'CompanyID').replace(/\D/g,''),tva=all(p,'PartyTaxScheme').map(x=>kt(x,'CompanyID').replace(/\s/g,'').toUpperCase()).find(x=>/^[A-Z]{2}/.test(x))||'';
    return {name:kt(le,'RegistrationName')||kt(p,'PartyName','Name'),siren:/^\d{9}(\d{5})?$/.test(org)?org.slice(0,9):/^FR..\d{9}$/.test(tva)?tva.slice(4):'',tva,pays:kt(p,'PostalAddress','Country','IdentificationCode')}};
  const dev=kt(R,'DocumentCurrencyCode'),TT=[...R.children].filter(x=>x.localName==='TaxTotal'),tt=TT.find(x=>(kid(x,'TaxAmount')?.getAttribute('currencyID')||dev)===dev)||TT[0];
  const taxes=tt?[...tt.children].filter(x=>x.localName==='TaxSubtotal').map(x=>({cat:kt(x,'TaxCategory','ID'),base:c(kt(x,'TaxableAmount')),tva:c(kt(x,'TaxAmount')),r:parseFloat(kt(x,'TaxCategory','Percent'))||0})):[];
  const items=[...R.children].filter(x=>/^(Invoice|CreditNote)Line$/.test(x.localName)).map(x=>{const q=parseFloat(kt(x,'InvoicedQuantity')||kt(x,'CreditedQuantity'))||1,v=c(kt(x,'LineExtensionAmount'));return {d:kt(x,'Item','Name'),v,u:v==null?null:Math.round(v/Math.abs(q))}}).filter(x=>x.d&&x.v!=null);
  const ht=c(kt(sum,'TaxExclusiveAmount')),ttc=c(kt(sum,'TaxInclusiveAmount'));let tva=tt?c(kt(tt,'TaxAmount')):null;if(tva==null&&ht!=null&&ttc!=null)tva=ttc-ht;
  return {num:kt(R,'ID'),code:R.localName==='CreditNote'?'381':kt(R,'InvoiceTypeCode'),date:iso(kt(R,'IssueDate')),due:iso(kt(R,'DueDate')||t(R,'PaymentMeans','PaymentDueDate')),dev,v:party('AccountingSupplierParty'),a:party('AccountingCustomerParty'),ht,tva,ttc,taxes,items}}
function lireXml(txt){
  const d=new DOMParser().parseFromString(txt,'application/xml');if(d.querySelector('parsererror'))return null;
  const all=(n,...p)=>{let L=[n];for(const x of p)L=L.flatMap(e=>[...e.getElementsByTagNameNS('*',x)]);return L},one=(n,...p)=>all(n,...p)[0],t=(n,...p)=>{const e=n&&one(n,...p);return e?e.textContent.trim():''};
  const c=s=>/^-?\d+(\.\d+)?$/.test(s)?Math.round(parseFloat(s)*100):null,dt=s=>/^\d{8}$/.test(s)?s.slice(0,4)+'-'+s.slice(4,6)+'-'+s.slice(6):'';
  const ra=d.documentElement.localName;if(ra==='Invoice'||ra==='CreditNote')return lireUbl(d.documentElement,{all,one,t,c});
  if(!/CrossIndustryInvoice$/.test(ra))return null;
  const doc=one(d,'ExchangedDocument'),set=one(d,'ApplicableHeaderTradeSettlement'),sum=set&&one(set,'SpecifiedTradeSettlementHeaderMonetarySummation');if(!doc||!sum)return null;
  const party=n=>{const p=one(d,n);if(!p)return {name:'',siren:'',tva:''};const kid=[...p.children].find(x=>x.localName==='Name'),org=t(p,'SpecifiedLegalOrganization','ID').replace(/\D/g,''),va=all(p,'SpecifiedTaxRegistration','ID').find(e=>e.getAttribute('schemeID')==='VA');const tva=va?va.textContent.replace(/\s/g,'').toUpperCase():'';
    return {name:kid?kid.textContent.trim():'',siren:/^\d{9}(\d{5})?$/.test(org)?org.slice(0,9):/^FR..\d{9}$/.test(tva)?tva.slice(4):'',tva,pays:t(p,'PostalTradeAddress','CountryID')}};
  const taxes=[...set.children].filter(x=>x.localName==='ApplicableTradeTax').map(x=>({cat:t(x,'CategoryCode'),base:c(t(x,'BasisAmount')),tva:c(t(x,'CalculatedAmount')),r:parseFloat(t(x,'RateApplicablePercent'))||0}));
  const items=all(d,'IncludedSupplyChainTradeLineItem').map(x=>{const q=parseFloat(t(x,'BilledQuantity'))||1,v=c(t(x,'SpecifiedTradeSettlementLineMonetarySummation','LineTotalAmount'));return {d:t(x,'SpecifiedTradeProduct','Name'),v,u:v==null?null:Math.round(v/Math.abs(q))}}).filter(x=>x.d&&x.v!=null);
  let tva=c(t(sum,'TaxTotalAmount'));const ttc=c(t(sum,'GrandTotalAmount')),ht=c(t(sum,'TaxBasisTotalAmount'));if(tva==null&&ttc!=null&&ht!=null)tva=ttc-ht;
  const kid=[...doc.children].find(x=>x.localName==='ID');
  return {num:kid?kid.textContent.trim():'',code:t(doc,'TypeCode'),date:dt(t(doc,'IssueDateTime','DateTimeString')),due:dt(t(set,'SpecifiedTradePaymentTerms','DueDateDateTime','DateTimeString')),dev:t(set,'InvoiceCurrencyCode'),v:party('SellerTradeParty'),a:party('BuyerTradeParty'),ht,tva,ttc,taxes,items};
}

/* ---------- Apprentissage : écritures déjà enregistrées et corrections ---------- */
const VIDE=new Set('facture numero date total montant tva ttc net payer page client adresse france paris rue avenue euro euros prix quantite unitaire designation description reference reglement echeance mois janvier fevrier mars avril mai juin juillet aout septembre octobre novembre decembre pour avec dans sur par une aux vos votre notre nos'.split(' '));
const mots=s=>[...new Set((norm(s).match(/[a-z]{3,}/g)||[]).filter(w=>!VIDE.has(w)))];
/* Compte le plus probable d'après les achats passés qui se ressemblent (mots rares = plus de poids) */
function souvenir(texte,ex){
  if(!ex.length)return null;const df=new Map();for(const e of ex)for(const w of e.m)df.set(w,(df.get(w)||0)+1);
  const idf=w=>Math.log(1+(ex.length+5)/(df.get(w)||.5)),A=mots(texte),sa=new Set(A),na=Math.sqrt(A.reduce((s,w)=>s+idf(w)**2,0))||1;
  const R=ex.map(e=>{let s=0,n=0;for(const w of e.m){const i=idf(w)**2;n+=i;if(sa.has(w))s+=i}return {a:e.a,s:s/(na*Math.sqrt(n)||1),t:e.t}}).filter(x=>x.s>.12).sort((a,b)=>b.s-a.s).slice(0,7);
  if(!R.length||R[0].s<.3)return null;const v=new Map();for(const r of R)v.set(r.a,(v.get(r.a)||0)+r.s*r.s);const L=[...v].sort((a,b)=>b[1]-a[1]),tot=L.reduce((s,x)=>s+x[1],0);
  return {a:L[0][0],p:L[0][1]/tot,s:R[0].s,n:R.filter(r=>r.a===L[0][0]).length,t:R.find(r=>r.a===L[0][0]).t};
}

/* ---------- Choix du compte pour un texte ---------- */
function choisir(textes,nom,ex){
  const pts=new Map(),add=(a,p,m,q)=>{const x=pts.get(a)||{a,p:0,m:new Set(),q};x.p+=p;if(m)x.m.add(m);pts.set(a,x)};
  const n=norm(nom||'');for(const [a,mo,four,th] of KB){const f=n&&four.exec(n);if(f)add(a,3,f[0].trim(),th);for(const [t,w] of textes){const r=mo.exec(t);if(r&&(w>=2||!(pts.get(a)||{}).h)){add(a,w,r[0].trim(),th);if(w<2)pts.get(a).h=1}}}
  const L=[...pts.values()].sort((a,b)=>b.p-a.p),s=souvenir((nom||'')+' '+textes.filter(x=>x[1]>=2).map(x=>x[0]).join(' '),ex);
  const k=L[0],ecart=k?k.p-(L[1]?L[1].p:0):0;
  if(s&&s.p>=.6&&(s.s>=.5||!k||s.a.startsWith(k.a.slice(0,2))))return {a:s.a,conf:s.s>=.6&&s.n>=2?'haute':'moyenne',why:`Ressemble à « ${s.t} », enregistré en ${s.a}`,src:'appris'};
  if(k)return {a:k.a,conf:k.p>=3&&ecart>=2?'haute':k.p>=2&&ecart>=1?'moyenne':'faible',why:`${k.q[0].toUpperCase()+k.q.slice(1)} : « ${[...k.m].slice(0,3).join(' », « ')} » lu sur la facture`,src:'contenu',autre:L[1]&&ecart<2?L[1].a:''};
  return null;
}
const durable=(d)=>{const n=norm(d);if(NODUR.test(n))return null;return DUR.find(([,r])=>r.test(n))||null};

/* ---------- Lignes d'articles ---------- */
function articles(lines,cible){
  const o=[];let fini=false;lines.forEach(l=>{const n=norm(l);if(fini||FOOT.test(n))return;const a=amounts(l);if(TOT.test(n)&&!/^\S.*\s{3,}.*\s{3,}/.test(l)){if(/total|net a payer/.test(n)&&o.length)fini=true;return}
    if(!a.length||(n.match(/[a-z]/g)||[]).length<3||/\btotal\b|sous-total/.test(n))return;const d=l.split(/\s{3,}/)[0].trim();o.push({d:/[a-zA-Z]{3}/.test(d)?d.replace(/\s+-?\d[\d ,.]*€?$/,''):l.trim(),v:a[a.length-1],u:a.length>1?a[0]:a[0]})});
  return cible!=null&&o.length&&Math.abs(o.reduce((s,x)=>s+x.v,0)-cible)<=2?o:Object.assign(o,{faux:true});
}
/* TVA à plusieurs taux : additionne les lignes « base, taux, TVA » qui se vérifient */
function multiTaux(lines,ttc){
  const m=new Map();for(const l of lines){const n=norm(l);const r=/\b(20|10|5[.,]5|2[.,]1)(?:[.,]0+)?\s?%/.exec(n);if(!r||!/tva|t\.v\.a|taux|base|^\s*(20|10|5[.,]5|2[.,]1)/.test(n))continue;const t=parseFloat(r[1].replace(',','.')),A=amounts(l.replace(/\d+[.,]\d{1,2}\s?%/g,' ')).map(Math.abs);if(!A.length||m.has(t))continue;let b=null,v=null;
    for(const x of A)for(const y of A)if(b==null&&x>y&&Math.abs(Math.round(x*t/100)-y)<=1){b=x;v=y}if(v==null&&A.length===1&&/tva/.test(n))v=A[0];if(v!=null)m.set(t,{t,b,v})}
  if(m.size<2)return null;const L=[...m.values()],tva=L.reduce((s,x)=>s+x.v,0);if(ttc==null||tva>=ttc)return null;const ht=ttc-tva,sb=L.every(x=>x.b!=null)?L.reduce((s,x)=>s+x.b,0):null;
  if(sb!=null?Math.abs(sb-ht)>2:Math.abs(L.reduce((s,x)=>s+x.v*100/x.t,0)-ht)>12*L.length)return null;return {ht,tva,L};
}

/* HT + TVA = TTC à un taux français, sur une même ligne ou entre montants repérés */
const TAUX=[20,10,5.5,2.1],okTaux=(h,v)=>h>0&&v>0&&TAUX.some(t=>Math.abs(h*t/100-v)<=Math.max(2,h*.0004));
function triplet(lines){
  const vus=new Map();for(const l of lines){const A=[...new Set(amounts(l).filter(v=>v>0))];for(const h of A)for(const v of A)if(v<h&&okTaux(h,v)&&A.includes(h+v)){const k=h+'/'+v;vus.set(k,{ht:h,tva:v,ttc:h+v,n:(vus.get(k)?.n||0)+1+(/total/.test(norm(l))?2:0)})}}
  if(vus.size)return [...vus.values()].sort((a,b)=>b.n-a.n||b.ttc-a.ttc)[0];
  const C=new Map();for(const l of lines)for(const v of amounts(l))if(v>0)C.set(v,(C.get(v)||0)+1);const A=[...C.keys()].sort((a,b)=>b-a).slice(0,40),o=[];
  for(const t of A)for(const h of A)if(h<t&&C.has(t-h)&&okTaux(h,t-h))o.push({ht:h,tva:t-h,ttc:t});return o.sort((a,b)=>b.ttc-a.ttc)[0]||null;
}
/* Émetteur d'après sa mention légale : « Free SAS au capital de… », « Au bon moulin SARL - 12 rue… » */
function emetteur(lines,own){
  const F=/^(.{2,45}?)[\s,–-]+(?:SASU|SAS|SARL|S\.A\.R\.L\.?|EURL|SELARL|SNC|SCOP|SCI|SA)\b/i,net=s=>s.replace(/^[^A-Za-zÀ-ÿ0-9]+|[\s,–-]+$/g,'').trim(),bon=s=>s&&s.length>=2&&/[A-Za-zÀ-ÿ]{2}/.test(s)&&!(own&&core(s).includes(own))&&!/facture|client|siege|adresse|capital|page|total/.test(norm(s));
  for(let i=0;i<lines.length;i++){const n=norm(lines[i]);if(!/au capital|\bsiret\b|\brcs\b/.test(n)&&!(i<4&&/\b(sasu?|sarl|eurl|sa)\b\s*[-–,]/.test(n)))continue;if(own&&core(lines[i]).includes(own))continue;
    const m=F.exec(lines[i].trim());if(m&&bon(net(m[1])))return net(m[1]);
    if(/^\W*(sasu?|sarl|eurl|sa)\b.*capital/.test(n))for(const j of [i-1,i-2]){const l=net(lines[j]||'');if(bon(l)&&l.length<=40&&!/\d{3}|:/.test(l))return l}}
  return '';
}

/* Recolle un article coupé sur plusieurs lignes : le texte, puis les montants, puis la fin du texte */
function recoller(lines){
  const o=[],let3=s=>/[a-zà-ÿ]{3}/i.test(s);for(let i=0;i<lines.length;i++){const l=lines[i],n=norm(l),p=o[o.length-1];
    if(p!==undefined&&amounts(l).length&&!let3(n.replace(/unites?|heures?|pcs|jours?/g,''))&&let3(p)&&!amounts(p).length&&!FOOT.test(norm(p))&&!TOT.test(norm(p))&&!/designation|quantite|description|montant|\bqte\b/.test(norm(p))){const x=lines[i+1]||'',suite=x&&!amounts(x).length&&!FOOT.test(norm(x))&&!TOT.test(norm(x))&&(/^\s*\d{1,2}\/\d{1,2}\//.test(x)||/^\s*[a-zà-ÿ(]/.test(x));o[o.length-1]=p+(suite?' '+x.trim():'')+'   '+l.trim();if(suite)i++}
    else o.push(l)}return o;
}

/* ---------- Raisonnement complet sur une facture ---------- */
function analyser(t,ctx){
  let lines=t.lines||[];const x=t.xml?lireXml(t.xml):null,why=[],alerte=[];
  const tete=lines.slice(0,25).filter(l=>!FOOT.test(norm(l))).map(norm),titre=r=>tete.some(l=>l.split(/\s{3,}/).some(s=>r.test(s.trim())));
  const facture=titre(/\b(facture|invoice)\b/)&&!titre(/^facture pro ?-?forma/),avoir=x?x.code==='381'||x.ttc<0:titre(/^(facture d'?\s?)?avoir\b|^note de credit|^credit note/);
  const autre=x?'':[[/^(facture )?pro ?-?forma/,'une facture proforma'],[/^devis\b|^proposition commerciale/,'un devis'],[/^bon de commande/,'un bon de commande'],[/^bon de livraison/,'un bon de livraison'],[/^releve de compte/,'un relevé de compte'],[/^(relance|rappel|mise en demeure)\b/,'une relance']].find(([r])=>titre(r)&&!facture&&!avoir)?.[1]||'';
  const brut=lines;if(avoir)lines=lines.map(l=>l.replace(/(^|\s)[-−–]\s?(?=\d)/g,'$1'));lines=recoller(lines);
  const f=FX.parse(lines,ctx),N=lines.map(norm),full=N.join('\n'),own=core(ctx.company||''),siren=String(ctx.siren||'').replace(/\D/g,'');
  f.guess='';f.tok=[];
  /* Achat ou vente : qui a émis la facture ? */
  let vente=0;const seg=[];N.slice(0,20).forEach((l,i)=>l.split(/\s{3,}/).forEach(s=>s.trim()&&seg.push({s:s.trim(),i})));
  if(x){vente=(siren&&x.v.siren===siren)||(own&&core(x.v.name)===own)?3:-3}
  else{
    if(own.length>=3){const p=seg.findIndex(s=>core(s.s).includes(own)),mk=seg.findIndex(s=>/^(client|facture[er]? a|facturee? a|destinataire|adresse de facturation|adresse a|livre a|bill to|a l'attention)/.test(s.s));
      if(p>=0){const lig=seg[p].i,debut=seg.find(s=>s.i===lig)===seg[p]&&seg.slice(0,p).every(s=>/facture|invoice|page|avoir|^n°|^date|^\W*$/.test(s.s));if(mk>=0&&p>mk&&(p-mk<=3))vente-=2;else if(debut)vente+=2;else vente-=1}
      const pied=N.findIndex(l=>/capital|\brcs\b|siret/.test(l)&&core(l).includes(own));if(pied>=0&&pied>N.length*.6)vente+=2}
    if(f.ownFound)vente+=!f.siren?1:0;
    if(f.num&&(ctx.refsVente||[]).some(r=>{const a=norm(r).replace(/\d+$/,''),b=norm(f.num).replace(/\d+$/,'');return a.length>=2&&a===b}))vente+=2;
    if(f.match)vente=f.match.type==='vente'?3:-3}
  f.type=vente>0?'vente':'achat';if(!f.match)why.push(f.type==='vente'?'Vente : votre société est l’émetteur de la facture':own&&vente<0?'Achat : votre société est le destinataire':'Achat : votre société n’apparaît pas comme émetteur');
  if(f.type==='vente'&&!f.match&&!x){const c=seg.find((s,i)=>i&&/^(client|facture[er]? a|facturee? a|destinataire|adresse de facturation)/.test(seg[i-1].s)&&!/^(client|n°|date)/.test(s.s))||seg.find(s=>!core(s.s).includes(own)&&!/facture|invoice|date|page|n°|\d{4,}|^\d|avoir|echeance|siret|tel|@/.test(s.s)&&/[a-z]{3}/.test(s.s));
    if(c&&(!f.name||core(f.name).includes(own))){const l=lines[c.i].split(/\s{3,}/).find(s=>norm(s).trim()===c.s);f.name=(l||c.s).trim()}}
  if(!x&&f.type==='achat'&&!f.match){const e=emetteur(brut,own);if(e)f.name=e}
  if(!x&&(!f.num||avoir)){for(const l of brut.slice(0,40)){const m=(avoir?/\b(?:avoir|note de credit|credit note)\b[^\d]{0,20}?\s(?:n[°o]\.?\s*:?\s*)?([a-z0-9][a-z0-9\-\/_.]{3,24})/:/\b(?:avoir|invoice|facture|quittance|note d'honoraires|echeance)\b.{0,25}?(?:n[°o]\.?|numero|number|:|#)\s*:?\s*([a-z0-9][a-z0-9\-\/_.]{3,24})/).exec(norm(l));if(m&&/\d{2}/.test(m[1])&&!dates(m[1]).length){f.num=m[1].replace(/[.\-\/]+$/,'').toUpperCase();f.notes=f.notes.filter(n=>!/Numéro/.test(n));break}}}
  /* Montants */
  let arts=[];
  if(x){Object.assign(f,{num:x.num||f.num,date:x.date||f.date,due:x.due||f.due,ht:Math.abs(x.ht??0),tva:Math.abs(x.tva??0),ttc:Math.abs(x.ttc??0),notes:[]});const o=f.type==='vente'?x.a:x.v;f.name=f.match?f.match.n:o.name||f.name;f.siren=o.siren||'';f.tvaNum=o.tva||'';arts=x.items;const s=x.items.reduce((s,i)=>s+i.v,0);if(Math.abs(Math.abs(s)-f.ht)>2)arts=Object.assign([...arts],{faux:true});f.rate=x.taxes.filter(z=>z.tva).length>1?'':f.rate;why.push('Montants repris des données électroniques de la facture');f.how='xml';
    const tx=x.taxes.filter(z=>z.tva);f.rate=tx.length===1?String(tx[0].r):tx.length?'':'0';if(x.dev&&x.dev!=='EUR')alerte.push('Facture en '+x.dev+' : convertissez les montants en euros')}
  else{
    const gros=()=>{const c=new Map();lines.forEach((l,i)=>{if(/total/.test(N[i]))for(const v of amounts(l))c.set(v,(c.get(v)||0)+1)});return [...c].filter(([v,n])=>v>f.ttc&&n>=2).sort((a,b)=>b[1]-a[1]||b[0]-a[0])[0]?.[0]};
    const coh=f.ht!=null&&f.tva!=null&&f.ttc!=null&&f.ht+f.tva===f.ttc&&(!f.tva||okTaux(f.ht,f.tva)),sup=f.notes.some(n=>/calcul|suppos/.test(n));let mt=multiTaux(lines,f.ttc);
    if(!mt&&(!coh||sup)){const z=triplet(lines);if(z&&(f.ttc==null||z.ttc===f.ttc||sup||!coh)){Object.assign(f,z);delete f.n;f.rate=String(TAUX.find(k=>Math.abs(f.ht*k/100-f.tva)<=Math.max(2,f.ht*.0004)));f.notes=f.notes.filter(n=>!/HT et TVA|TTC suppos/.test(n));why.push('Montants recoupés : HT + TVA = TTC à '+f.rate.replace('.',',')+' %')}
      else if(f.ttc!=null&&/\b0(?:[.,]0+)?\s?%|exemption|exonera/.test(full)&&gros())f.ht=f.ttc=gros(),f.tva=0,f.rate='0';
      else if(f.tva>f.ht*.206){f.ht=f.tva=null;f.rate='';f.notes.push('HT et TVA non trouvés')}}
    else if(coh&&!f.tva&&gros())f.ht=f.ttc=gros();
    if(mt){f.ht=mt.ht;f.tva=mt.tva;f.rate='';f.notes=f.notes.filter(n=>!/HT et TVA|TTC suppos/.test(n));why.push('TVA à plusieurs taux vérifiée : '+mt.L.map(z=>String(z.t).replace('.',',')+' % = '+eur(z.v)).join(', '))}
    if(/\$\s?\d|\d\s?\$|\busd\b|£|\bgbp\b|\bchf\b/.test(full)&&!/€|\beur\b|euros?/.test(full))alerte.push('Facture dans une autre devise : convertissez les montants en euros');
    arts=articles(lines,f.ht);if(arts.faux&&f.ttc!=null&&f.tva&&f.ht){const b=articles(lines,f.ttc);if(!b.faux){arts=b.map(i=>({...i,v:Math.round(i.v*f.ht/f.ttc),u:Math.round(i.u*f.ht/f.ttc)}));const e=f.ht-arts.reduce((s,i)=>s+i.v,0);if(arts[0])arts[0].v+=e}}}
  /* TVA étrangère et autoliquidation */
  const ue=x?(x.v.tva&&!/^FR/.test(x.v.tva)&&/^(AT|BE|BG|CY|CZ|DE|DK|EE|EL|ES|FI|HR|HU|IE|IT|LT|LU|LV|MT|NL|PL|PT|RO|SE|SI|SK)/.test(x.v.tva)?x.v.tva:''):N.map(l=>/(tva|vat|btw|ust|mwst|iva)/.test(l)&&!/client|customer|klant|kunde|\buw btw/.test(l)&&/\b(at|be|bg|cy|cz|de|dk|ee|el|es|fi|hr|hu|ie|it|lt|lu|lv|mt|nl|pl|pt|ro|se|si|sk) ?(?=[0-9a-z]*\d{5})[0-9a-z]{8,12}\b/.exec(l)).find(Boolean)?.[0]?.toUpperCase()||'';
  const cats=x?x.taxes.map(z=>z.cat):[],auto=/auto[- ]?liquidation|reverse charge/.test(full)||cats.includes('AE')||cats.includes('K'),n293=/293 ?b|tva non applicable/.test(full);
  let regime='',etr=!x&&!!ue&&N.some((l,i)=>/(btw|vat|mwst|iva|ust|tva)/.test(l)&&/\b(1[5-9]|2[1-7])(?:[.,]0+)?\s?%/.test(l)&&amounts(lines[i]).some(v=>v>0));
  if(etr){if(f.ttc!=null){f.ht=f.ttc;f.tva=0;f.rate='0';f.notes=f.notes.filter(n=>!/HT et TVA/.test(n))}why.push('TVA d’un autre pays ('+ue.slice(0,2)+') : elle n’est pas déductible sur la déclaration française, elle reste dans la charge');alerte.push('Demandez au fournisseur une facture sans TVA en lui donnant votre numéro de TVA intracommunautaire')}
  if(f.ttc!=null&&!f.tva&&!n293&&!etr){if(ue||auto){regime=ue?'intra':'auto';f.ht=f.ttc;f.tva=0;f.rate='0';f.notes=f.notes.filter(n=>!/HT et TVA|TTC suppos/.test(n))}}
  if(n293&&f.ttc!=null&&!f.tva){f.ht=f.ttc;f.tva=0;f.rate='0';why.push('Fournisseur en franchise de TVA : aucune TVA à déduire')}
  /* Tiers déjà connu sous ce nom */
  if(!f.match&&f.name){const k=cle(f.name),t=k.length>=4&&(ctx.tiers||[]).find(t=>t.kw===k&&(t.type||'achat')===f.type);if(t)f.match=t}
  /* Compte */
  const ia={conf:'faible',why,alerte,doc:autre,avoir,L:null,acc:'',src:'',regime:'',nd:false};
  const ex=ctx.exemples||[],fin=N.findIndex((l,i)=>/total|net a payer/.test(l)&&amounts(lines[i]).length&&!/total ht\s.*\bqte|designation/.test(l)),corps=N.map((l,i)=>[l,FOOT.test(l)?0:amounts(lines[i]).length&&!TOT.test(l)?3:fin>=0&&i>fin?0:1]).filter(z=>z[1]);
  if(x){corps.length=0;x.items.forEach(i=>corps.push([norm(i.d),3]))}
  const client=own?corps.filter(([l])=>!core(l).includes(own)||/\s{3,}/.test(l)):corps;
  f.tok=mots((f.name||'')+' '+client.filter(z=>z[1]>=3).map(z=>z[0]).join(' ')).slice(0,40);
  if(f.type==='vente'){
    const bien=/marchandises?|\barticles?\b|produits?\b|livraison de/.test(client.map(z=>z[0]).join(' ')),pre=/prestation|mission|conseil|intervention|main d'oeuvre|honoraires|formation|developpement|maintenance|abonnement|jours?\b|heures?\b/.test(client.map(z=>z[0]).join(' '));
    const m=f.match&&f.match.type==='vente'?f.match.acc:'',s=!m&&souvenir(f.tok.join(' '),(ctx.exemplesVente||[]));
    ia.acc=m||(s?s.a:bien&&!pre?'707':'706');ia.src=m?'mémoire':'contenu';ia.conf=m||(pre&&!bien)?'haute':'moyenne';why.push(m?'Compte '+m+' déjà utilisé pour ce client':s?`Ressemble à « ${s.t} »`:ia.acc==='706'?'Prestation de services : compte 706':'Vente de biens : compte 707');
  }else{
    const m=f.match&&/^6/.test(f.match.acc)?f.match:null,global=choisir(client,f.name,ex);
    /* chaque article : bien durable, puis thème, sinon le thème général de la facture */
    const base=m?{a:m.acc,conf:'haute',why:`Compte ${m.acc} déjà utilisé pour ${m.n}`,src:'mémoire'}:global;
    const G=new Map(),put=(a,v)=>G.set(a,(G.get(a)||0)+v);let immo=null,petit=null,sur=true;
    if(!arts.faux&&arts.length){for(const i of arts){const d=durable(i.d),n=norm(i.d);
        if(d&&Math.abs(i.u)>=50000){immo=immo||{d,i};put(d[0],i.v);continue}
        if(d&&!m){petit=petit||i;put('6063',i.v);continue}
        if(PORT.test(n)&&arts.length>1){put('*',i.v);continue}
        const c=m?null:choisir([[n,3]],'',[]);if(c&&c.conf!=='faible')put(c.a,i.v);else put(immo?'6063':'*',i.v)}}
    else if(f.ht!=null){const l=client.filter(z=>z[1]>=3).map(z=>z[0]).find(l=>durable(l));if(l){const d=durable(l),u=amounts(l)[0]||f.ht;if(u>=50000&&u>=f.ht*.5)immo={d,i:{d:l.trim(),v:f.ht,u}}}if(immo)G.set(immo.d[0],f.ht);sur=!immo}
    /* le reste suit le compte principal */
    const reste=G.get('*')||0;G.delete('*');const nets=[...G].sort((a,b)=>b[1]-a[1]);let L=nets;
    if(reste){const a=base&&(m||!nets.length||global.conf!=='faible')?base.a:nets[0]&&nets[0][0];if(a){const e=L.find(z=>z[0]===a);if(e)e[1]+=reste;else L.push([a,reste])}else L=[]}
    if(m&&!immo)L=[[m.acc,f.ht]];
    if(!L.length&&base)L=[[base.a,f.ht]];
    if(L.length&&f.ht!=null&&L.length>1){const e=f.ht-L.reduce((s,z)=>s+z[1],0);if(Math.abs(e)<=2)L[0][1]+=e;else L=[[L[0][0],f.ht]]}
    if(L.some(z=>z[1]<0)){L=[[(L.sort((a,b)=>b[1]-a[1]))[0][0],f.ht]]}
    if(L.length){ia.L=L.length>1?L:null;ia.acc=L.slice().sort((a,b)=>b[1]-a[1])[0][0];ia.src=base&&ia.acc===base.a?base.src:'contenu'}
    if(immo){why.push(`« ${immo.i.d.slice(0,60)} » : bien durable à ${eur(immo.i.u)} HT l’unité, au-dessus de 500 € HT, donc immobilisé en ${immo.d[0]}`);alerte.push(`Immobilisation à ajouter au registre après l’enregistrement (durée habituelle : ${immo.d[2]} ans), sans repasser l’écriture d’achat`);ia.conf=sur?'haute':'moyenne'}
    else if(petit&&ia.acc==='6063'){why.push(`« ${petit.d.slice(0,60)} » : matériel de moins de 500 € HT l’unité, passé en charge`);ia.conf='haute'}
    else if(base){why.push(base.why);ia.conf=base.a===ia.acc?base.conf:'moyenne';if(base.autre)alerte.push('Autre compte possible : '+base.autre+' '+(LAB[base.autre]||''))}
    if(ia.L){why.push('Facture répartie sur '+ia.L.length+' comptes d’après ses lignes');if(ia.conf==='haute')ia.conf='moyenne'}
    /* TVA */
    const th=ia.acc;
    if(regime&&!ctx.franchise){ia.regime=regime;ia.auto=Math.round(f.ht*.2);why.push(regime==='intra'?'Fournisseur de l’Union européenne ('+ue+') sans TVA : TVA autoliquidée, due et déduite en même temps':'Autoliquidation : la TVA est due et déduite par votre société');alerte.push('TVA autoliquidée calculée à 20 % : vérifiez le taux')}
    else if(f.tva){const tx=client.map(z=>z[0]).join(' ')+' '+norm(f.name||'');
      if(ctx.franchise){ia.nd=true;why.push('Votre société est en franchise de TVA : TVA comprise dans la charge')}
      else if(th==='6251'&&/sncf|train|\bvol\b|avion|air france|easyjet|transavia|taxi|\bvtc\b|\buber\b|\bbolt\b|ratp/.test(tx)){ia.nd=true;why.push('Transport de personnes : TVA non déductible, comprise dans la charge')}
      else if(th==='6256'&&/hotel|nuitee|chambre|hebergement|booking|ibis|novotel|mercure|campanile|kyriad|airbnb/.test(tx)){ia.nd=true;why.push('Hébergement : TVA non déductible pour le dirigeant et les salariés, comprise dans la charge');alerte.push('Si la chambre était pour un client ou un tiers, la TVA est déductible')}
      else if(th==='6061'&&/carburant|gazole|gasoil|sans plomb|sp ?9[58]|e10/.test(tx))alerte.push('Carburant : TVA déductible à 80 % seulement pour une voiture de tourisme, à 100 % pour un utilitaire');
      else if(th==='2182')alerte.push('Véhicule : TVA non déductible sur une voiture de tourisme')}
    if(th==='6257'&&f.ttc>=0)alerte.push('Repas : notez le nom des convives et le motif sur le justificatif');
    /* Montant inhabituel */
    const h=(ctx.histo||(()=>[]))(f.name||'');if(h.length>=3&&f.ttc!=null){const s=[...h].sort((a,b)=>a-b),med=s[s.length>>1];if(med>0&&f.ttc>med*3)alerte.push(`Montant inhabituel : ${eur(f.ttc)}, contre ${eur(med)} d’ordinaire chez ce fournisseur`)}
  }
  /* Période de la prestation : sert au cut-off (charges et produits constatés d'avance, factures non parvenues) */
  {const q=!autre&&/^([67]|$)/.test(ia.acc||'')?periode(lines):null;if(q){ia.per=q;const D=z=>z.split('-').reverse().join('/'),fi=ctx.fin&&f.date?ctx.fin(f.date):'';why.push(`Période lue sur la facture : du ${D(q[0])} au ${D(q[1])}`);
    if(f.ht&&fi&&q[1]>fi){const J=z=>Date.parse(z)/864e5,tot=J(q[1])-J(q[0])+1,ap=Math.min(tot,J(q[1])-J(fi));alerte.push(`Période du ${D(q[0])} au ${D(q[1])} : environ ${eur(Math.round(f.ht*ap/tot))} HT concernent l’exercice suivant, repris dans la rubrique Cut-off (${f.type==='vente'?'produit constaté d’avance, 487':'charge constatée d’avance, 486'})`)}}}
  if(avoir){why.push('Avoir : écriture inversée');}
  if(autre)alerte.unshift('Ce document semble être '+autre+' : il ne se comptabilise pas');
  if(!x&&(f.ttc==null||f.ht==null||f.tva==null||f.ht+f.tva!==f.ttc||f.notes.some(n=>/calcul|suppos/.test(n))))ia.conf='faible';
  if((ue||f.num===undefined&&!x)&&ia.conf==='haute'&&ia.src!=='mémoire')ia.conf='moyenne';
  if(t.how==='ocr'&&ia.conf==='haute'&&ia.src!=='mémoire')ia.conf='moyenne';
  if(!ia.acc)why.push('Aucun indice sûr sur la nature de l’achat : à vous de choisir le compte, je le retiendrai');
  f.ia=ia;return f;
}
const MOP=['janvier','fevrier','mars','avril','mai','juin','juillet','aout','septembre','octobre','novembre','decembre'];
function periode(lines){
  const fin=(y,m)=>new Date(Date.UTC(y,m,0)).toISOString().slice(0,10),p2=n=>String(n).padStart(2,'0');
  for(const l of lines){const n=norm(l);if(/livraison|valable|validite|offre|paiement|reglement|echeance/.test(n)||!/periode|\bdu\b.*\bau\b|abonnement/.test(n))continue;const d=dates(l);if(d.length<2)continue;const [a,b]=[d[0],d[1]].sort(),t=(Date.parse(b)-Date.parse(a))/864e5+1;if(t>=5&&t<=1100)return [a,b]}
  for(const l of lines){const n=norm(l);if(!/periode|abonnement|loyer|mois d|trimestre|redevance|forfait/.test(n))continue;
    let m=/\b([1-4])(?:er|e|eme)? trimestre (20\d\d)\b/.exec(n);if(m){const q=+m[1]*3;return [`${m[2]}-${p2(q-2)}-01`,fin(+m[2],q)]}
    m=new RegExp('(\\d{1,2}(?:er)? )?\\b('+MOP.join('|')+') (20\\d\\d)\\b').exec(n);if(m&&!m[1]){const k=MOP.indexOf(m[2])+1;return [`${m[3]}-${p2(k)}-01`,fin(+m[3],k)]}}
  return null}
/* Lignes de l'écriture, en centimes : [compte, débit, crédit] */
function lignes(f,type,C){
  const ia=f.ia||{},ac=type==='achat',ht=f.ht!=null?f.ht:f.ttc,tva=f.tva||0,same=type===f.type,o=[];if(f.ttc==null)return null;
  if(ac){let G=same&&ia.L?ia.L.map(z=>z.slice()):[[C.acc,ht]];const nd=ia.nd&&same;if(nd){const t=G.reduce((s,z)=>s+z[1],0);let r=tva;G=G.map((z,i)=>{const p=i===G.length-1?r:Math.round(tva*z[1]/t);r-=p;return [z[0],z[1]+p]})}
    const im=G.filter(z=>/^2/.test(z[0])).reduce((s,z)=>s+z[1],0),tot=G.reduce((s,z)=>s+z[1],0)||1;for(const [a,v] of G)o.push([a===ia.acc&&same&&C.acc?C.acc:a,v,0]);
    if(tva&&!nd){const ti=Math.round(tva*im/tot);if(ti)o.push(['44562',ti,0]);if(tva-ti)o.push(['44566',tva-ti,0])}
    if(ia.regime&&same){o.push([im*2>tot?'44562':'44566',ia.auto,0]);o.push([ia.regime==='intra'?'4452':'44571',0,ia.auto])}
    o.push([im*2>tot?'404':'401',0,f.ttc])}
  else{o.push(['411',f.ttc,0],[C.acc,0,ht]);if(tva)o.push(['44571',0,tva])}
  return ia.avoir?o.map(([a,d,c])=>[a,c,d]):o;
}

/* ---------- Questions en français ---------- */
const MO=['janvier','fevrier','mars','avril','mai','juin','juillet','aout','septembre','octobre','novembre','decembre'];
function montant(n){const m=/(\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d+)(?:[.,](\d{1,2}))?\s?(k\b|€|euros?|ttc|ht|eur)/.exec(n);if(!m)return null;return Math.round((parseInt(m[1].replace(/\D/g,''))+(m[2]?parseInt(m[2].padEnd(2,'0'))/100:0))*(m[3]==='k'?1000:1)*100)}
/* D : accès aux données {E, lab, solde(prefixe,filtre), fy, fyLab, exemples, aujourdhui} */
function repondre(q,D){
  const n=norm(q).replace(/\s+/g,' ').trim(),mi=MO.findIndex(m=>new RegExp('\\b'+m+'\\b').test(n)),an=/\b(20\d\d)\b/.exec(n);
  let per=D.fyLab,flt=e=>e.date>=D.fy.s&&e.date<=D.fy.e;
  if(mi>=0){const k=String(mi+1).padStart(2,'0'),y=an?an[1]:[D.fy.s.slice(0,4),D.fy.e.slice(0,4)].find(y=>y+'-'+k>=D.fy.s.slice(0,7)&&y+'-'+k<=D.fy.e.slice(0,7))||D.fy.e.slice(0,4);flt=e=>e.date.startsWith(y+'-'+k);per=MO[mi].replace('fevrier','février').replace('aout','août').replace('decembre','décembre')+' '+y}
  else if(an){flt=e=>e.date.startsWith(an[1]);per=an[1]}
  const E=D.E.filter(flt),S=(p,L=E)=>{let s=0;for(const e of L)for(const [a,d,c] of e.lines)if(a.startsWith(p))s+=d-c;return s},R=(t,l)=>({t,l}),v=montant(n);
  const tx=/\b(20|10|5[.,]5|2[.,]1)\s?%/.exec(n),taux=tx?parseFloat(tx[1].replace(',','.')):20;
  /* Écriture dictée */
  if(v&&/^(passe|passer|enregistre|saisi[rs]?|comptabilise|ajoute|cree|note)\b/.test(n)){
    const vente=/\b(vente|client|encaiss|facture a)\b/.test(n),c=choisir([[n,3]],n,D.exemples),dv=durable(n);let sans=/sans tva|293 ?b|exoner/.test(n);const ht0=/\bht\b/.test(n)&&!/ttc/.test(n);
    const ht=sans?v:ht0?v:Math.round(v/(1+taux/100)),tva=sans?0:ht0?Math.round(v*taux/100):v-ht;let a=vente?'706':dv&&ht>=50000?dv[0]:c?c.a:'';
    const who=/(?:chez|bailleur|fournisseur|client|aupres de|a la societe)\s+([^,.;]+)/i.exec(q),dt=dates(q)[0]||'';
    const f={ht,tva,ttc:ht+tva,type:vente?'vente':'achat',ia:{L:null,acc:a}};
    return {t:`Écriture préparée : ${eur(f.ttc)} TTC, dont ${eur(tva)} de TVA${sans?'':' à '+String(taux).replace('.',',')+' %'}. ${a?'Compte '+a+' '+D.lab(a)+'.':'Je n’ai pas reconnu la nature : choisissez le compte.'} Vérifiez-la avant d’enregistrer.`,ecriture:{f,type:f.type,acc:a,date:dt,lib:(who?who[1].trim():q.replace(/^\S+\s+/,'')).slice(0,80)}}}
  if(/^(explique|pourquoi|comment (?!comptabiliser)|c'est quoi|qu'est[- ]ce|que signifie|puis[- ]je|dois[- ]je|faut[- ]il|conseille|analyse|compare|est[- ]ce que)|difference entre/.test(n))return R('Cette question demande une explication ou un avis : je ne sais répondre qu’avec des chiffres et des règles. Posez-la à Claude.');
  if(/quel(le)?s? compte|dans quel compte|ou (passer|mettre|comptabiliser)|comment comptabiliser/.test(n)){const dv=durable(n),c=choisir([[n,3]],n,D.exemples);if(dv)return R(`Compte ${dv[0]} ${LAB[dv[0]]} si le bien vaut 500 € HT ou plus l’unité (à amortir sur ${dv[2]} ans environ). En dessous : 6063 ${LAB['6063']}.`);return R(c?`Compte ${c.a} ${D.lab(c.a)||LAB[c.a]||''}. ${c.why.replace('lu sur la facture','dans votre question')}.${c.autre?' Autre possibilité : '+c.autre+' '+(LAB[c.autre]||'')+'.':''}`:'Je ne reconnais pas cette dépense. Décrivez-la avec un mot plus précis (loyer, assurance, carburant, logiciel…).')}
  if(v&&/tva|ttc|\bht\b/.test(n)&&/combien|calcul|convert|quel|donne|tva (sur|de)|en ht|en ttc/.test(n)){const ttc=/ttc/.test(n)&&!/en ttc/.test(n),ht=ttc?Math.round(v/(1+taux/100)):v,t=ttc?v-ht:Math.round(v*taux/100);return R(`À ${String(taux).replace('.',',')} % : HT ${eur(ht)}, TVA ${eur(t)}, TTC ${eur(ht+t)}.`)}
  if(/\btva\b/.test(n)){const c=-S('4457')-S('4452'),d=S('4456');return R(`TVA, ${per} : solde de la TVA collectée ou due ${eur(c)}, solde de la TVA déductible ${eur(d)}. ${c-d>=0?'Reste à reverser : '+eur(c-d):'Crédit de TVA : '+eur(d-c)}. Les déclarations déjà passées en écriture sont prises en compte.`)}
  if(/tresorerie|en banque|solde bancaire|combien .*(banque|compte)/.test(n)){const L=D.solde('51')+D.solde('53');return R(`Trésorerie dans vos écritures : ${eur(L)} (banque ${eur(D.solde('51'))}, caisse ${eur(D.solde('53'))}). À comparer avec votre relevé bancaire.`)}
  if(/resultat|benefice|\bperte\b|rentab|marge/.test(n)){const p=-S('7'),c=S('6');return R(`Résultat, ${per} : ${eur(p-c)} (produits ${eur(p)}, charges ${eur(c)}), avant les écritures d’inventaire non passées.`)}
  if(/chiffre d'affaires|\bca\b|ventes?\b|vendu/.test(n))return R(`Chiffre d’affaires HT, ${per} : ${eur(-S('70'))}.`);
  if(/(client|factures?).*(encaiss|impaye|du|doi)|creances?|me doi/.test(n))return R(`Clients à encaisser : ${eur(D.solde('41'))} (solde des comptes 41).`);
  if(/(fournisseur|factures?).*(payer|regler)|dettes?|je dois/.test(n))return R(`Fournisseurs à régler : ${eur(-D.solde('40'))} (solde des comptes 40).`);
  if(/(plus gros|principa|premier|top|repartition).*(depense|charge|poste)|(depense|charge)s? .*(principa|plus|repart)/.test(n)){const m=new Map();for(const e of E)for(const [a,d,c] of e.lines)if(a[0]==='6')m.set(a,(m.get(a)||0)+d-c);const L=[...m].sort((a,b)=>b[1]-a[1]).slice(0,8);return L.length?R(`Principales charges, ${per} (total ${eur(S('6'))}) :`,L.map(([a,x])=>[a+' '+D.lab(a),eur(x)])):R('Aucune charge, '+per+'.')}
  if(/combien|depens|coute|montant|total|liste|montre|ecritures?|factures?/.test(n)){
    const w=mots(n).filter(x=>!/^(les|des|son|combien|depense|depensee?s?|coute|liste|montre|ecritures?|factures?|moi|mes|ai|est|que|quel|quelle|quelles|annee|exercice|charges?|tout|toutes|tous|chez|cout)$/.test(x)&&!MO.includes(x)),k=w.length?choisir([[n,3]],n,[]):null;
    if(!w.length)return R(`Charges, ${per} : ${eur(S('6'))}.`);
    const parNom=E.filter(e=>w.every(x=>norm(e.lib+' '+(e.ref||'')).includes(x.replace(/s$/,''))));
    const parCpt=k?E.filter(e=>e.lines.some(l=>l[0][0]==='6'&&(l[0].startsWith(k.a)||k.a.startsWith(l[0])))):[],L=parNom.length?parNom:parCpt;if(!L.length)return R(`Aucune écriture trouvée pour « ${w.join(' ')} », ${per}.`);
    const s=parNom.length?S('6',L)+S('2',L):L.reduce((s,e)=>s+e.lines.filter(l=>l[0].startsWith(k.a)||k.a.startsWith(l[0])).reduce((s,l)=>s+l[1]-l[2],0),0);
    return R(`${L.length} écriture${L.length>1?'s':''} pour « ${parNom.length?w.join(' '):k.a+' '+(D.lab(k.a)||LAB[k.a])} », ${per} : ${eur(s)} de charges et d’immobilisations.`,L.slice(-12).reverse().map(e=>[fd(e.date)+' · '+e.lib,eur(e.lines.reduce((s,l)=>s+l[1],0))]))}
  return R('Je n’ai pas compris. Je sais répondre sur votre trésorerie, résultat, chiffre d’affaires, TVA, dépenses par fournisseur ou par nature, dire quel compte utiliser, calculer une TVA et préparer une écriture.');
}
window.Robot={cle,analyser,lignes,repondre,mots,choisir,LAB,lireXml};
})();
