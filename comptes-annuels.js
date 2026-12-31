/* Comptes annuels : bilan, compte de résultat, détail des comptes, SIG et annexe,
   mis en page en A4 (aperçu paginé, export PDF par l'impression du navigateur). */
window.ComptesAnnuels=function(api){
'use strict';
const esc=api.esc,S=()=>api.S();
const NAVY='#0d0d8a',SKY='#87aef0';

/* ---------- Postes du plan comptable (modèle de base, ANC 2014-03 modifié 2022-06) ---------- */
const AR=[
['csna','Capital souscrit non appelé (I)','n',[]],
['fe','Frais d’établissement (II)','n',['201']],
['H1','IMMOBILISATIONS INCORPORELLES','h'],
['fd','Frais de développement','n',['203']],
['cb','Concessions, brevets, licences, marques, procédés, droits et valeurs similaires','n',['205']],
['fc','Fonds commercial','n',['206','207']],
['aii','Autres immobilisations incorporelles','n',['208','20']],
['iic','Immobilisations incorporelles en cours, avances et acomptes','n',['232','237']],
['H2','IMMOBILISATIONS CORPORELLES','h'],
['te','Terrains','n',['211','212']],
['co','Constructions','n',['213','214']],
['it','Installations techniques, matériels et outillage industriels','n',['215']],
['aic','Autres immobilisations corporelles','n',['218','21','22']],
['icc','Immobilisations corporelles en cours, avances et acomptes','n',['231','238','23']],
['H3','IMMOBILISATIONS FINANCIÈRES','h'],
['pa','Participations','n',['261','266','26']],
['crp','Créances rattachées à des participations','n',['267','268']],
['tiap','Titres immobilisés de l’activité de portefeuille','n',['273']],
['ati','Autres titres immobilisés','n',['271','272']],
['pr','Prêts','n',['274']],
['aif','Autres immobilisations financières','n',['275','276','27','2']],
['T1','TOTAL ACTIF IMMOBILISÉ (III)','t',['fd','cb','fc','aii','iic','te','co','it','aic','icc','pa','crp','tiap','ati','pr','aif']],
['H4','STOCKS ET EN-COURS','h'],
['mp','Matières premières et autres approvisionnements','n',['31','32','3']],
['ec','En-cours de production (biens et services)','n',['33','34']],
['pf','Produits finis','n',['35']],
['ma','Marchandises','n',['37']],
['av','Avances et acomptes versés sur commandes','n',[]],
['H5','CRÉANCES','h'],
['cl','Créances clients et comptes rattachés','n',[]],
['ac','Autres créances','n',[]],
['cca','Charges constatées d’avance','n',[]],
['csav','Capital souscrit - appelé, non versé','n',[]],
['H6','VALEURS MOBILIÈRES DE PLACEMENT','h'],
['ap','Actions propres','n',[]],
['at','Autres titres','n',[]],
['if','Instruments financiers à terme et jetons détenus','n',[]],
['di','Disponibilités','n',[]],
['T2','TOTAL ACTIF CIRCULANT (IV)','t',['mp','ec','pf','ma','av','cl','ac','cca','csav','ap','at','if','di']],
['fee','Frais d’émission des emprunts (V)','n',[]],
['prm','Primes de remboursement des emprunts (VI)','n',[]],
['eca','Écarts de conversion et diff. d’évaluation - Actif (VII)','n',[]],
['T3','TOTAL ACTIF (I + II + III + IV + V + VI + VII)','g',['csna','fe','T1','T2','fee','prm','eca']]];
const PR=[
['cap','Capital (dont versé...)','n',['101','108','10']],
['pe','Primes d’émission, de fusion, d’apport','n',['104']],
['er','Écarts de réévaluation','n',['105']],
['eq','Écarts d’équivalence','n',['107']],
['H1','RÉSERVES','h'],
['rl','Réserve légale','n',['1061']],
['rs','Réserves statutaires ou contractuelles','n',['1063']],
['rr','Réserves réglementées','n',['1062','1064']],
['ar','Autres réserves','n',['1068','106']],
['ran','Report à nouveau','n',['11','12']],
['res','Résultat de l’exercice (bénéfice ou perte)','n',[]],
['si','Subventions d’investissement','n',['13']],
['pre','Provisions réglementées','n',['14']],
['T1','TOTAL CAPITAUX PROPRES (I)','t',['cap','pe','er','eq','rl','rs','rr','ar','ran','res','si','pre']],
['tp','Produit des émissions de titres participatifs','n',['1671']],
['avc','Avances conditionnées','n',['1674']],
['T2','TOTAL AUTRES FONDS PROPRES (I BIS)','t',['tp','avc']],
['ppr','Provisions pour risques','n',['151']],
['ppc','Provisions pour charges','n',['15']],
['T3','TOTAL PROVISIONS (II)','t',['ppr','ppc']],
['eoc','Emprunts obligataires convertibles','n',['161']],
['aeo','Autres emprunts obligataires','n',['163']],
['edec','Emprunts et dettes auprès des établissements de crédit','n',['164']],
['edfd','Emprunts et dettes financières diverses','n',['165','166','1675','168','17','16','1']],
['ifp','Instruments financiers à terme','n',[]],
['aar','Avances et acomptes reçus sur commandes en cours','n',[]],
['df','Dettes fournisseurs et comptes rattachés','n',[]],
['dfs','Dettes fiscales et sociales','n',[]],
['dim','Dettes sur immobilisations et comptes rattachés','n',[]],
['ad','Autres dettes','n',[]],
['pca','Produits constatés d’avance','n',[]],
['T4','TOTAL DETTES (III)','t',['eoc','aeo','edec','edfd','ifp','aar','df','dfs','dim','ad','pca']],
['ecp','Écarts de conversion et diff. d’évaluation - Passif (IV)','n',[]],
['T5','TOTAL PASSIF (I + I BIS + II + III + IV)','g',['T1','T2','T3','T4','ecp']]];
const CR=[
['H1','PRODUITS D’EXPLOITATION','h'],
['vm','Vente de marchandises','n',['707','7097']],
['pvb','Production vendue de biens','n',['701','702','703','7091','7092','7093']],
['pvs','Production vendue de services','n',['704','705','706','708','709','70','73']],
['CA','MONTANT NET DU CHIFFRE D’AFFAIRES','t'],
['ps','Production stockée','n',['713','71']],
['pim','Production immobilisée','n',['72']],
['sub','Subventions','n',['74']],
['rep','Reprises sur amortissements, dépréciations et provisions','n',['781','791','78','79']],
['pci','Produits des cessions d’immobilisations incorporelles et corporelles','n',['757']],
['apr','Autres produits','n',['75','7']],
['TPE','TOTAL DES PRODUITS D’EXPLOITATION (I)','t'],
['H2','CHARGES D’EXPLOITATION','h'],
['am','Achats de marchandises','n',['607','6087','6097']],
['vsm','Variation de stocks','n',['6037']],
['amp','Achats de matières premières et autres approvisionnements','n',['601','602','6081','6082','6091','6092']],
['vsa','Variation de stocks','n',['6031','6032','603']],
['aae','Autres achats et charges externes','n',['604','605','606','608','609','60','61','62','6']],
['itx','Impôts, taxes, et versements assimilés','n',['63']],
['sal','Salaires','n',['641','644','64']],
['cs','Cotisations sociales','n',['645','646','647','648']],
['H3','Dotations aux amortissements et aux dépréciations :','s'],
['dam','- Sur immobilisations : dotations aux amortissements','n',['6811','6812','681','68']],
['ddi','- Sur immobilisations : dotations aux dépréciations','n',['6816']],
['dac','- Sur actif circulant : dotations aux dépréciations','n',['6817']],
['dpr','Dotations aux provisions','n',['6815']],
['vci','Valeurs comptables des immobilisations incorp. et corp. cédées','n',['657']],
['ach','Autres charges','n',['65']],
['TCE','TOTAL DES CHARGES D’EXPLOITATION (II)','t'],
['RE','RÉSULTAT D’EXPLOITATION (I - II)','r'],
['H4','QUOTE-PART DE RÉSULTAT SUR OPÉRATIONS FAITES EN COMMUN','h'],
['qp3','Bénéfice attribué ou perte transférée (III)','n',['755']],
['qp4','Perte supportée ou bénéfice transféré (IV)','n',['655']],
['H5','PRODUITS FINANCIERS','h'],
['fpa','De participations','n',['761']],
['fvm','D’autres valeurs mobilières et créances de l’actif immobilisé','n',['762']],
['fai','Autres intérêts et produits assimilés','n',['763','764','765','768','76']],
['frp','Reprises sur dépréciations et provisions','n',['786','796']],
['fdc','Différences positives de change','n',['766']],
['fci','Produits des cessions d’immobilisations financières','n',[]],
['fcv','Produits nets sur cessions de valeurs mobilières de placement et d’instruments de trésorerie','n',['767']],
['TPF','TOTAL PRODUITS FINANCIERS (V)','t'],
['H6','CHARGES FINANCIÈRES','h'],
['cfd','Dotations aux amortissements, aux dépréciations et aux provisions','n',['686']],
['cfi','Intérêts et charges assimilées','n',['661','664','665','668','66']],
['cfc','Différences négatives de change','n',['666']],
['cfv','Valeurs comptables des immobilisations financières cédées','n',[]],
['cfn','Charges nettes sur cessions de valeurs mobilières de placement et d’instruments de trésorerie','n',['667']],
['TCF','TOTAL CHARGES FINANCIÈRES (VI)','t'],
['RF','RÉSULTAT FINANCIER (V - VI)','r'],
['RC','RÉSULTAT COURANT AVANT IMPÔTS (I - II + III - IV + V - VI)','r'],
['pex','Produits exceptionnels (VII)','n',['77','787','797']],
['cex','Charges exceptionnelles (VIII)','n',['67','687']],
['RX','RÉSULTAT EXCEPTIONNEL (VII - VIII)','r'],
['par','Participation des salariés aux résultats de l’entreprise (IX)','n',['691']],
['is','Impôts sur les bénéfices (X)','n',['695','696','697','698','699','69']],
['TP','TOTAL DES PRODUITS (I + III + V + VII)','r'],
['TC','TOTAL DES CHARGES (II + IV + VI + VIII + IX + X)','r'],
['R','RÉSULTAT DE L’EXERCICE','g']];
const SG=[
['ca','CHIFFRE D’AFFAIRES','r'],
['H1','VENTES DE MARCHANDISES','h'],
['vm','+ Ventes de marchandises','n',['707','7097']],
['cam','- Coûts d’achat des marchandises vendues','n',['607','6037','6087','6097']],
['MC','MARGE COMMERCIALE','t'],
['H2','PRODUCTION','h'],
['pv','+ Production vendue','n',['70','73']],
['ps','+ Production stockée ou destockage','n',['71']],
['pi','+ Production immobilisée','n',['72']],
['PE','PRODUCTION DE L’EXERCICE','t'],
['mpc','- MP, approvisionnements consommés','n',['601','602','603','6081','6082','6091','6092']],
['st','- Sous traitance directe','n',['604','605']],
['MBP','MARGE BRUTE DE PRODUCTION','t'],
['MT','MARGE TOTALE','r'],
['aa','- Autres achats','n',['606','60']],
['ce','- Charges externes','n',['61','62','6']],
['VA','VALEUR AJOUTÉE','t'],
['se','+ Subventions d’exploitation','n',['74']],
['it','- Impôts, taxes, et versements assimilés','n',['63']],
['ss','- Salaires et traitements','n',['64']],
['EBE','EXCÉDENT BRUT D’EXPLOITATION','t'],
['agc','+ Autres produits de gestion courante','n',['75','7']],
['rpt','+ Reprises amortissements, provisions, transferts de charges','n',['781','791','78','79']],
['dot','- Dotations aux amortissements et aux dépréciations','n',['681','68']],
['acg','- Autres charges de gestion courante','n',['65']],
['REX','RÉSULTAT D’EXPLOITATION','t'],
['qpp','+ QP de résultat positif sur opérations en commun','n',['755']],
['pfi','+ Produits financiers','n',['76','786','796']],
['qpn','- QP de résultat négatif sur opérations en commun','n',['655']],
['chf','- Charges financières','n',['66','686']],
['RCAI','RÉSULTAT COURANT AVANT IMPÔTS','t'],
['pex','+ Produits exceptionnels','n',['77','787','797']],
['che','- Charges exceptionnelles','n',['67','687']],
['REXC','RÉSULTAT EXCEPTIONNEL','t'],
['pa','- Participation des salariés','n',['691']],
['ib','- Impôts sur les bénéfices','n',['69']],
['RN','RÉSULTAT NET','g']];

/* ---------- Textes par défaut de l'annexe ---------- */
const DUREES='# Bâtiments, installations et agencements\nBâtiments commerciaux | 20 à 50 ans\nBureaux | 25 ans\nAgencements | 10 ans\nMobilier | 10 ans\nTravaux | 5 à 10 ans\n# Matériel et outillage\nMatériel | 5 à 10 ans\nOutillage | 5 à 10 ans\n# Autres immobilisations corporelles\nMatériel de transport | 4 à 5 ans\nMatériel informatique | 3 ans\n# Immobilisations incorporelles\nLogiciels | 1 à 3 ans';
const NOTES=()=>[
{id:'n1',sec:'pre',h2:'Introduction',h3:'Introduction à l’annexe',body:'L’exercice comptable clos le **{fin}** a une durée de **{duree}** mois.\n{exercice_precedent}\nLe total du bilan de l’exercice avant affectation du résultat est de **{total_bilan}**.\nLe résultat net comptable est **{nature_resultat}** de **{resultat}**.\nLes notes et tableaux présentés ci-après font partie intégrante des comptes annuels.'},
{id:'n2',sec:'pm',h2:'Règlement comptable',h3:'Mention du règlement comptable',body:'Les comptes annuels ont été établis conformément :\n- au règlement de l’Autorité des normes comptables n° 2014-03 du 5 juin 2014 relatif au plan comptable général, modifié notamment par le règlement ANC n° 2022-06 du 4 novembre 2022 ;\n- aux articles L123-12 à L123-28 du Code de commerce.\n\nLa méthode de base retenue pour l’évaluation des éléments inscrits en comptabilité est la méthode des coûts historiques.\nLes conventions générales comptables ont été appliquées dans le respect du principe de prudence et conformément aux hypothèses de base suivantes :\n- continuité de l’exploitation ;\n- permanence des méthodes comptables d’un exercice à l’autre ;\n- indépendance des exercices.'},
{id:'n3',sec:'pm',h2:'Liste des méthodes',h3:'Immobilisations incorporelles et corporelles',body:'Les immobilisations incorporelles et corporelles sont évaluées à leur coût d’acquisition, composé du prix d’achat après déduction des remises, rabais et escomptes de règlement, des droits de douane et taxes non récupérables, et des coûts directement attribuables à leur mise en état d’utilisation.\nLes intérêts des emprunts ne sont pas inclus dans le coût d’acquisition des immobilisations.\n\nLes amortissements sont calculés suivant le mode linéaire ou dégressif, en fonction de la durée d’utilisation prévue :'},
{id:'n4',sec:'pm',h2:'Liste des méthodes',h3:'',kind:'durees',body:DUREES},
{id:'n5',sec:'pm',h2:'Liste des méthodes',h3:'Créances et dettes',body:'Les créances et les dettes sont évaluées à leur valeur nominale. Les créances sont, le cas échéant, dépréciées par voie de provision pour tenir compte des difficultés de recouvrement auxquelles elles sont susceptibles de donner lieu.'},
{id:'n6',sec:'pm',h2:'Liste des méthodes',h3:'Disponibilités',body:'Les liquidités disponibles en banque ou en caisse sont évaluées à leur valeur nominale.'},
{id:'n7',sec:'oi',h2:'Engagements',h3:'Engagements financiers donnés et reçus',body:'Néant.'}];
const SECS={pre:'Préambule',pm:'Principes et méthodes comptables',oi:'Autres informations'};
const ANNT=[['immo','Mouvements des immobilisations'],['amort','Amortissements'],['dep','Dépréciations'],['ech','État des échéances des créances'],['cca','Charges constatées d’avance'],['capi','Variation du capital'],['cpro','Variation des capitaux propres'],['prov','Provisions'],['det','Précisions sur les dettes'],['pca','Produits constatés d’avance'],['vca','Ventilation du chiffre d’affaires'],['cap','Charges à payer et produits à recevoir'],['cac','Honoraires des commissaires aux comptes'],['exc','Produits et charges exceptionnels']];
const onT=(ca,k)=>(ca.annT||{})[k]??(k!=='cac');
function ensure(s){
  const c=s.ca=s.ca||{};
  for(const [k,v] of Object.entries({adr:'',forme:'SARL',tva:'',parts:'',nominal:'',export:'',logo:'',cm:{}}))if(c[k]==null)c[k]=v;
  c.prep=c.prep||{name:'',lines:''};c.annT=c.annT||{};c.inc=c.inc||{bilan:true,cr:true,det:true,sig:true,ann:true};
  if(!Array.isArray(c.notes))c.notes=NOTES();
  return c;
}

/* ---------- Calculs ---------- */
const lp=(rows,a)=>{let b=null,l=0;for(const r of rows)if(r[2]==='n')for(const p of r[3]||[])if(a.startsWith(p)&&p.length>l){b=r[0];l=p.length}return b};
function classify(a,s){
  const c=a[0];
  if(c==='1'){if(a.startsWith('109'))return{s:'A',k:'csna',c:'b'};if(a.startsWith('169'))return{s:'A',k:'prm',c:'b'};return{s:'P',k:lp(PR,a)||'edfd'}}
  if(c==='2'){if(/^2[89]/.test(a))return{s:'A',k:lp(AR,'2'+a.slice(2))||'aif',c:'a'};return{s:'A',k:lp(AR,a)||'aif',c:'b'}}
  if(c==='3'){if(a.startsWith('39'))return{s:'A',k:lp(AR,'3'+a.slice(2))||'mp',c:'a'};return{s:'A',k:lp(AR,a)||'mp',c:'b'}}
  if(c==='4'){
    if(a.startsWith('49'))return{s:'A',k:a.startsWith('491')?'cl':'ac',c:'a'};
    for(const [p,sd,k] of [['4091','A','av'],['486','A','cca'],['487','P','pca'],['476','A','eca'],['477','P','ecp'],['4562','A','csav'],['4816','A','fee']])if(a.startsWith(p))return{s:sd,k,c:'b'};
    if(a.startsWith('4191')&&s<0)return{s:'P',k:'aar'};
    if(s>0)return{s:'A',k:a.startsWith('41')?'cl':'ac',c:'b'};
    if(/^(404|405|4084)/.test(a))return{s:'P',k:'dim'};
    if(a.startsWith('40'))return{s:'P',k:'df'};
    if(/^4[234]/.test(a))return{s:'P',k:'dfs'};
    if(a.startsWith('45'))return{s:'P',k:'edfd'};
    return{s:'P',k:'ad'};
  }
  if(c==='5'){
    if(a.startsWith('59'))return{s:'A',k:a.startsWith('5902')?'ap':'at',c:'a'};
    if(s>0)return{s:'A',k:a.startsWith('502')?'ap':a.startsWith('50')?'at':a.startsWith('52')?'if':'di',c:'b'};
    if(a.startsWith('51'))return{s:'P',k:'edec'};
    if(a.startsWith('52'))return{s:'P',k:'ifp'};
    return{s:'P',k:'ad'};
  }
  return null;
}
/* Arrondi à l'euro par la méthode des plus forts restes : la somme des soldes arrondis reste nulle, donc le bilan reste équilibré. */
function hround(tot){
  const L=[...tot].map(([a,v])=>[a,v.d-v.c]).filter(x=>x[1]);let fl=0;
  const R=L.map(([a,b])=>{const f=Math.floor(b/100);fl+=f;return{a,f,r:b/100-f}});
  let k=Math.round(L.reduce((s,x)=>s+x[1],0)/100)-fl;R.sort((x,y)=>y.r-x.r);
  for(let i=0;i<R.length&&k>0;i++,k--)R[i].f++;
  return new Map(R.map(x=>[x.a,x.f]));
}
function bilan(bal){
  const A={},P={},dA={},dP={};let res=0;
  for(const [a,s] of bal){
    if(a[0]==='6'||a[0]==='7'){res-=s;continue}
    const k=classify(a,s);if(!k)continue;
    if(k.s==='A'){const x=A[k.k]||(A[k.k]={b:0,a:0}),m=dA[k.k]||(dA[k.k]=new Map());if(k.c==='a'){x.a-=s;m.set(a,{b:0,a:-s})}else{x.b+=s;m.set(a,{b:s,a:0})}}
    else{P[k.k]=(P[k.k]||0)-s;(dP[k.k]||(dP[k.k]=new Map())).set(a,-s)}
  }
  P.res=res;
  for(const r of AR)if(r[2]==='t'||r[2]==='g')A[r[0]]=r[3].reduce((t,k)=>({b:t.b+(A[k]?.b||0),a:t.a+(A[k]?.a||0)}),{b:0,a:0});
  for(const r of PR)if(r[2]==='t'||r[2]==='g')P[r[0]]=r[3].reduce((t,k)=>t+(P[k]||0),0);
  return{A,P,dA,dP,res};
}
function cres(bal){
  const V={},det={};
  for(const [a,s] of bal){const c=a[0];if(c!=='6'&&c!=='7')continue;const k=lp(CR,a)||(c==='6'?'ach':'apr'),v=c==='7'?-s:s;V[k]=(V[k]||0)+v;(det[k]||(det[k]=new Map())).set(a,v)}
  const g=k=>V[k]||0,sm=ks=>ks.reduce((t,k)=>t+g(k),0);
  V.CA=sm(['vm','pvb','pvs']);V.TPE=V.CA+sm(['ps','pim','sub','rep','pci','apr']);
  V.TCE=sm(['am','vsm','amp','vsa','aae','itx','sal','cs','dam','ddi','dac','dpr','vci','ach']);V.RE=V.TPE-V.TCE;
  V.TPF=sm(['fpa','fvm','fai','frp','fdc','fci','fcv']);V.TCF=sm(['cfd','cfi','cfc','cfv','cfn']);V.RF=V.TPF-V.TCF;
  V.RC=V.RE+g('qp3')-g('qp4')+V.RF;V.RX=g('pex')-g('cex');
  V.TP=V.TPE+g('qp3')+V.TPF+g('pex');V.TC=V.TCE+g('qp4')+V.TCF+g('cex')+g('par')+g('is');V.R=V.TP-V.TC;
  return{V,det};
}
function sig(bal){
  const V={},det={};
  for(const [a,s] of bal){const c=a[0];if(c!=='6'&&c!=='7')continue;const k=lp(SG,a)||(c==='6'?'ce':'agc'),v=c==='7'?-s:s;V[k]=(V[k]||0)+v;(det[k]||(det[k]=new Map())).set(a,v)}
  const g=k=>V[k]||0;
  V.MC=g('vm')-g('cam');V.PE=g('pv')+g('ps')+g('pi');V.MBP=V.PE-g('mpc')-g('st');V.MT=V.MC+V.MBP;
  V.VA=V.MT-g('aa')-g('ce');V.EBE=V.VA+g('se')-g('it')-g('ss');V.REX=V.EBE+g('agc')+g('rpt')-g('dot')-g('acg');
  V.RCAI=V.REX+g('qpp')+g('pfi')-g('qpn')-g('chf');V.REXC=g('pex')-g('che');V.RN=V.RCAI+V.REXC-g('pa')-g('ib');
  V.ca=g('vm')+g('pv');
  return{V,det};
}
function year(f){
  const inY=f?e=>e.date>=f.s&&e.date<=f.e:()=>false,tot=api.totals(inY),Y=f?f.label:'';
  const bal=hround(tot),cents=new Map([...tot].map(([a,v])=>[a,v.d-v.c]));
  return{Y,has:tot.size>0,bal,b:bilan(bal),c:cres(bal),g:sig(bal),bc:bilan(cents),cc:cres(cents),
    an:api.totals(e=>inY(e)&&e.j==='AN'),mv:api.totals(e=>inY(e)&&e.j!=='AN')};
}

/* ---------- Mise en forme ---------- */
const nf=v=>{v=Math.round(v||0);return v?(v<0?'-':'')+Math.abs(v).toLocaleString('fr-FR'):''};
const pc=(v,base)=>base&&v?(v/base*100).toFixed(2).replace('.',','):'';
/* Variation en % : « NS » (non significatif) si la base N-1 est négative, si le signe s'inverse ou au-delà de 999 % */
const vp=(n,p)=>{if(!p||!(n||p))return '';if(p<0||n<0)return 'NS';const v=(n-p)/p*100;return Math.abs(v)>=1000?'NS':v.toFixed(2).replace('.',',')};
const eurc=c=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format((c||0)/100+0);
const UP=a=>esc(a)+' - '+esc((api.lab(a)||'').toLocaleUpperCase('fr-FR'));
const fdt=d=>d?d.split('-').reverse().join('/'):'';
const cur=()=>api.fy().cur,prv=()=>api.fy().prev;
const inl=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
function md(t){
  const U=[];
  for(const p of String(t||'').replace(/\r/g,'').split(/\n\s*\n/)){
    let buf=[],li=[];
    const fp=()=>{if(buf.length){U.push('<p>'+buf.map(inl).join('<br>')+'</p>');buf=[]}};
    const fl=()=>{li.forEach((x,i)=>U.push(`<ul${i===li.length-1?' class="last"':''}><li>${inl(x)}</li></ul>`));li=[]};
    for(const l of p.split('\n')){const m=l.match(/^\s*[-•]\s+(.*)/);
      if(m){fp();li.push(m[1])}else if(/^\s*##\s+/.test(l)){fp();fl();U.push('<h4 class="kwn">'+inl(l.replace(/^\s*##\s+/,''))+'</h4>')}else{fl();if(l.trim())buf.push(l)}}
    fp();fl();
  }
  return U;
}
/* Un tableau : colonnes {l,w,n} (n = numérique) et lignes [classe, cellules] */
const cg=cols=>'<colgroup>'+cols.map(c=>`<col${c.w?` style="width:${c.w}"`:''}>`).join('')+'</colgroup>';
const thd=cols=>'<thead><tr>'+cols.map(c=>`<th class="${c.n?'n':''}">${c.l}</th>`).join('')+'</tr></thead>';
const trw=(cols,cls,cells)=>`<tr class="${cls?'x-'+cls:''}">`+cells.map((v,i)=>`<td class="${cols[i]?.n?'n':''}">${v??''}</td>`).join('')+'</tr>';

/* ---------- Construction du document ---------- */
function units(){
  const s=S(),ca=ensure(s),F=cur(),P0=prv(),Y=F.label,PY=P0?P0.label:'N-1',EY=fdt(F.e),EP=P0?fdt(P0.e):'N-1',N=year(F),Pd=year(P0),hp=Pd.has,U=[],slots=[];
  const dur=f=>f&&f.months!==12?`<br>(${f.months} mois)`:'';
  const T=(cols,rows,cls)=>U.push({k:'table',cols,rows:rows.map(r=>trw(cols,r[0],r[1])),cls});
  const title=(t,id)=>U.push({k:'html',html:`<div class="ttl kwn" data-toc="${id}">${t}</div>`});
  const div=(t,id)=>U.push({k:'div',t,id});
  const brk=()=>U.push({k:'brk'});
  const H=(t,l)=>U.push({k:'html',html:`<h${l} class="kwn">${esc(t)}</h${l}>`});
  const foot=h=>U.push({k:'html',html:`<div class="fn">${h}</div>`});
  const cm=(key,label)=>{slots.push([key,label]);return esc(ca.cm[key]||'')};
  const cBil=[{l:'Postes'},{l:'Brut',w:'18mm',n:1},{l:'Amort. &amp;<br>dépréc.',w:'18mm',n:1},{l:`Net<br>${EY}`,w:'18mm',n:1},{l:`Net<br>${EP}`,w:'18mm',n:1}];
  const cPas=[{l:'Postes'},{l:`${EY}`,w:'20mm',n:1},{l:`${EP}`,w:'20mm',n:1}];
  const cCR=[{l:'Postes'},{l:esc(Y)+dur(F),w:'17mm',n:1},{l:esc(PY)+dur(P0),w:'17mm',n:1},{l:'Variation<br>(€)',w:'16mm',n:1},{l:'Variation<br>(%)',w:'14mm',n:1}];
  const cSG=[{l:'Postes'},{l:esc(Y)+dur(F),w:'18mm',n:1},{l:'Rép. (%)',w:'12.5mm',n:1},{l:esc(PY)+dur(P0),w:'18mm',n:1},{l:'Rép. (%)',w:'12.5mm',n:1},{l:'Var. (€)',w:'18mm',n:1},{l:'Var. (%)',w:'12.5mm',n:1}];
  const cls=t=>t==='n'?'':t==='s'?'':t;
  const actif=det=>{const R=[];for(const [k,l,t] of AR){if(t==='h'){R.push(['h',[l,'','','','']]);continue}
    const x=N.b.A[k]||{b:0,a:0},y=Pd.b.A[k]||{b:0,a:0};R.push([cls(t),[l,nf(x.b),nf(x.a),nf(x.b-x.a),hp?nf(y.b-y.a):'']]);
    if(det&&t==='n'){const m1=N.b.dA[k]||new Map(),m2=Pd.b.dA[k]||new Map(),ks=[...new Set([...m1.keys(),...m2.keys()])].sort();
      if(ks.length){ks.forEach(a=>{const d=m1.get(a)||{b:0,a:0},p=m2.get(a)||{b:0,a:0};R.push(['d',[UP(a),nf(d.b),nf(d.a),nf(d.b-d.a),nf(p.b-p.a)]])});R.push(['sp',['','','','','']])}}}return R};
  const passif=det=>{const R=[];for(const [k,l,t] of PR){if(t==='h'){R.push(['h',[l,'','']]);continue}
    R.push([cls(t),[l,nf(N.b.P[k]),hp?nf(Pd.b.P[k]):'']]);
    if(det&&t==='n'){const m1=N.b.dP[k]||new Map(),m2=Pd.b.dP[k]||new Map(),ks=[...new Set([...m1.keys(),...m2.keys()])].sort();
      if(ks.length){ks.forEach(a=>R.push(['d',[UP(a),nf(m1.get(a)),nf(m2.get(a))]]));R.push(['sp',['','','']])}}}return R};
  const cv=(n,p)=>[nf(n),hp?nf(p):'',hp?nf((n||0)-(p||0)):'',hp?vp(n||0,p||0):''];
  const compte=det=>{const R=[],E5=['','','',''];for(const [k,l,t] of CR){if(t==='h'){R.push(['h',[l,...E5]]);continue}if(t==='s'){R.push(['',[l,...E5]]);continue}
    R.push([cls(t),[l,...cv(N.c.V[k],Pd.c.V[k])]]);
    if(det&&t==='n'){const m1=N.c.det[k]||new Map(),m2=Pd.c.det[k]||new Map(),ks=[...new Set([...m1.keys(),...m2.keys()])].sort();
      if(ks.length){ks.forEach(a=>R.push(['d',[UP(a),...cv(m1.get(a),m2.get(a))]]));R.push(['sp',['',...E5]])}}}return R};
  const gestion=det=>{const R=[],c1=N.g.V.ca,c2=Pd.g.V.ca;
    const line=(cl,l,n,p)=>[cl,[l,nf(n),pc(n,c1),hp?nf(p):'',hp?pc(p,c2):'',hp?nf(n-p):'',hp?vp(n,p):'']];
    for(const [k,l,t] of SG){if(t==='h'){R.push(['h',[l,'','','','','','']]);continue}
      const n=N.g.V[k]||0,p=Pd.g.V[k]||0;R.push(line(cls(t),l,n,p));
      if(det&&t==='n'){const m1=N.g.det[k]||new Map(),m2=Pd.g.det[k]||new Map(),ks=[...new Set([...m1.keys(),...m2.keys()])].sort();
        if(ks.length){ks.forEach(a=>R.push(line('d',UP(a),m1.get(a)||0,m2.get(a)||0)));R.push(['sp',['','','','','','','']])}}}return R};

  /* Couverture et sommaire */
  U.push({k:'cover'});U.push({k:'toc'});
  if(ca.inc.bilan){div('Bilan','bil');title('Bilan actif','ba');T(cBil,actif(false));brk();title('Bilan passif','bp');T(cPas,passif(false))}
  if(ca.inc.cr){div('Compte de résultat','crs');title('Compte de résultat','cr');T(cCR,compte(false))}
  if(ca.inc.det){div('Détails des comptes','det');title('Bilan actif détaillé','bad');T(cBil,actif(true));brk();title('Bilan passif détaillé','bpd');T(cPas,passif(true));brk();title('Compte de résultat détaillé','crd');T(cCR,compte(true))}
  if(ca.inc.sig){div('Dossier de gestion','ges');title('Soldes intermédiaires de gestion','sig');T(cSG,gestion(false));brk();title('Soldes intermédiaires de gestion détaillés','sigd');T(cSG,gestion(true))}
  if(ca.inc.ann){
    div('Annexe','ann');
    const ph={fin:EY,debut:fdt(F.s),duree:String(F.months),societe:s.company,siren:s.siren,
      exercice_precedent:hp?`L’exercice précédent avait une durée de **${P0.months}** mois recouvrant la période du **${fdt(P0.s)}** au **${EP}**.`:'Il s’agit du premier exercice présenté dans ce logiciel.',
      total_bilan:eurc(N.bc.A.T3.b-N.bc.A.T3.a),resultat:eurc(N.cc.V.R),nature_resultat:N.cc.V.R>=0?'un bénéfice':'une perte'};
    const notes=sec=>{let h2='';for(const n of ca.notes.filter(x=>x.sec===sec&&!x.off)){
      if(n.h2&&n.h2!==h2){H(n.h2,2);h2=n.h2}if(n.h3)H(n.h3,3);
      if(n.kind==='durees'){const cD=[{l:'Type d’immobilisation'},{l:'Durée d’amortissement',w:'34mm'}];
        T(cD,String(n.body||'').split('\n').filter(l=>l.trim()).map(l=>l.trim().startsWith('#')?['h2r',[esc(l.replace(/^\s*#\s*/,'')),'']]:['',l.split('|').map(x=>esc(x.trim())).concat(['']).slice(0,2)]))}
      else md(String(n.body||'').replace(/\{(\w+)\}/g,(m,k)=>k in ph?ph[k]:m)).forEach(h=>U.push({k:'html',html:h}))}};
    if(ca.notes.some(n=>n.sec==='pre'&&!n.off)){title('Préambule','pre');notes('pre');brk()}
    if(ca.notes.some(n=>n.sec==='pm'&&!n.off)){title('Principes et méthodes comptables','pm');notes('pm');brk()}
    if(ANNT.some(([k])=>onT(ca,k))){title('Postes du bilan et du compte de résultat','po');annexTables(N,T,H,foot,cm,Y)}
    if(ca.notes.some(n=>n.sec==='oi'&&!n.off)){brk();title('Autres informations','oi');notes('oi')}
  }
  return{U,slots,N,Pd};
}

function annexTables(N,T,H,foot,cm,Y){
  let K='';const on=k=>onT(S().ca,k),H0=H,T0=T,F0=foot,C0=cm;
  H=(t,l)=>{if(l!==2&&on(K))H0(t,l)};T=(c,r)=>{if(on(K))T0(c,r)};foot=h=>{if(on(K))F0(h)};cm=(k,l)=>on(K)?C0(k,l):'';
  const G2=(t,ks)=>{if(ks.some(on))H0(t,2)};
  const s=S(),ca=s.ca,an=N.an,mv=N.mv,r=c=>Math.round((c||0)/100);
  const acc=(map,f)=>{let d=0,c=0;for(const [a,v] of map)if(f(a)){d+=v.d;c+=v.c}return{d,c}};
  const keyOf=a=>{const k=classify(a,1);return k&&k.s==='A'?k.k:null};
  const G=[['Immobilisations incorporelles',[['Frais de développement','fd'],['Concessions, brevets &amp; licences','cb'],['Fonds commercial','fc'],['Autres immobilisations incorporelles','aii'],['Immo. en cours, avances et acomptes','iic']]],
    ['Immobilisations corporelles',[['Terrains','te'],['Constructions','co'],['Installations techniques, matériel et outillage','it'],['Autres immobilisations corporelles','aic'],['Immo. en cours, avances et acomptes','icc']]],
    ['Immobilisations financières',[['Participations','pa'],['Créances rattachées à des participations','crp'],['Titres immobilisés de l’activité de portefeuille','tiap'],['Autres titres immobilisés','ati'],['Prêts','pr'],['Autres immobilisations financières','aif']]]];
  const FN=(b,c)=>`(A) Solde des comptes au dernier jour de l’exercice précédent<br>(B) Valeurs inscrites au ${b} des comptes sur l’exercice<br>(C) Valeurs inscrites au ${c} des comptes sur l’exercice<br>(D) Solde des comptes à la date de clôture de l’exercice`;
  G2('Informations relatives à l’actif',['immo','amort','dep','ech','cca']);K='immo';H('Mouvements des postes d’immobilisations',3);
  {const cols=[{l:'Rubriques'},{l:'Brut à l’ouverture de l’exercice (A)',w:'27mm',n:1},{l:'Augmentations (B)',w:'27mm',n:1},{l:'Diminutions (C)',w:'27mm',n:1},{l:'Brut à la clôture de l’exercice (D)',w:'27mm',n:1}],R=[],t=[0,0,0,0];
    for(const [g,rows] of G){R.push(['h2r',[g,'','','','']]);for(const [l,k] of rows){const f=a=>/^2[^89]/.test(a)&&keyOf(a)===k,A0=acc(an,f),M=acc(mv,f),A=r(A0.d-A0.c),C=r(M.c),D=N.b.A[k]?.b||0,B=D-A+C;t[0]+=A;t[1]+=B;t[2]+=C;t[3]+=D;R.push(['',[l,nf(A),nf(B),nf(C),nf(D)]])}}
    R.push(['g',['TOTAL',...t.map(nf)]]);T(cols,R);foot(FN('débit','crédit'))}
  K='amort';H('Amortissements',3);
  {const cols=[{l:'Amortissements'},{l:'Durée',w:'15mm'},{l:'Mode',w:'17mm'},{l:'À l’ouverture (A)',w:'18mm',n:1},{l:'Dotations (B)',w:'18mm',n:1},{l:'Reprises (C)',w:'18mm',n:1},{l:'À la clôture (D)',w:'18mm',n:1}],R=[],t=[0,0,0,0];
    for(const [g,rows] of G){R.push(['h2r',[g,'','','','','','']]);for(const [l,k] of rows){const f=a=>a.startsWith('28')&&keyOf('2'+a.slice(2))===k,A0=acc(an,f),M=acc(mv,f),A=r(A0.c-A0.d),C=r(M.d),D=N.b.A[k]?.a||0,B=D-A+C;
      const as=(s.assets||[]).filter(x=>keyOf(x.acc)===k),du=[...new Set(as.map(x=>x.dur+' ans'))].join(', '),mo=[...new Set(as.map(x=>x.mode==='D'?'Dégressif':'Linéaire'))].join(', ');
      t[0]+=A;t[1]+=B;t[2]+=C;t[3]+=D;R.push(['',[l,esc(du),esc(mo),nf(A),nf(B),nf(C),nf(D)]])}}
    R.push(['g',['TOTAL','','',...t.map(nf)]]);T(cols,R);foot(FN('crédit','débit'))}
  K='dep';{const cols=[{l:'Dépréciations'},{l:'À l’ouverture (A)',w:'27mm',n:1},{l:'Augmentations (B)',w:'27mm',n:1},{l:'Diminutions (C)',w:'27mm',n:1},{l:'À la clôture (D)',w:'27mm',n:1}],R=[],t=[0,0,0,0];
    const DG=[...G,['Stocks et en-cours',[['Matières premières','mp'],['En-cours de production (biens et services)','ec'],['Produits finis','pf'],['Marchandises','ma']]],['Créances',[['Créances clients et comptes rattachés','cl'],['Autres créances','ac']]]];
    for(const [g,rows] of DG){R.push(['h2r',[g,'','','','']]);for(const [l,k] of rows){const f=a=>{if(a.startsWith('29'))return keyOf('2'+a.slice(2))===k;if(a.startsWith('39'))return keyOf('3'+a.slice(2))===k;if(a.startsWith('49'))return(a.startsWith('491')?'cl':'ac')===k;return false};
      const A0=acc(an,f),M=acc(mv,f),A=r(A0.c-A0.d),B=r(M.c),C=r(M.d),D=A+B-C;t[0]+=A;t[1]+=B;t[2]+=C;t[3]+=D;R.push(['',[l,nf(A),nf(B),nf(C),nf(D)]])}}
    R.push(['g',['TOTAL',...t.map(nf)]]);T(cols,R)}
  /* Échéances des créances */
  const bal=N.bal,deb=f=>{let t=0;for(const [a,v] of bal)if(f(a,v))t+=v;return t};
  K='ech';H('État des échéances à la clôture de l’exercice',3);
  {const cols=[{l:'Rubriques'},{l:'Montant brut',w:'27mm',n:1},{l:'1 an au plus',w:'27mm',n:1},{l:'1 à 5 ans',w:'27mm',n:1},{l:'Plus de 5 ans',w:'27mm',n:1}],used=new Set(),R=[];let tot=0;
    const rowsE=[['Créances rattachées à des participations',a=>/^26[78]/.test(a)],['Prêts',a=>a.startsWith('274')],['Autres immo. financières',a=>/^27[56]/.test(a)],['Clients douteux',a=>a.startsWith('416')],['Autres créances clients',a=>a.startsWith('41')],['Personnel et comptes rattachés',a=>a.startsWith('42')],['Sécurité sociale et autres org. sociaux',a=>a.startsWith('43')],['Impôts sur les bénéfices',a=>a.startsWith('444')],['TVA',a=>a.startsWith('445')],['Autres impôts',a=>a.startsWith('44')],['Groupe et associés',a=>a.startsWith('45')&&!a.startsWith('4562')],['Divers',a=>/^4[67]/.test(a)&&!/^(476|4816)/.test(a)],['Débiteurs divers',a=>/^40/.test(a)&&!a.startsWith('4091')],['Charges constatées d’avance',a=>a.startsWith('486')]];
    for(const [l,f] of rowsE){let v=0;for(const [a,x] of bal)if(!used.has(a)&&x>0&&/^[24]/.test(a)&&!/^2[89]/.test(a)&&f(a)){v+=x;used.add(a)}tot+=v;R.push(['',[l,nf(v),nf(v),'','']])}
    R.push(['g',['TOTAL',nf(tot),nf(tot),'','']]);
    const p=acc(mv,a=>a.startsWith('274'));R.push(['',['Prêts accordés en cours d’exercice',nf(r(p.d)),'','','']]);R.push(['',['Rembours. obtenus en cours d’exercice',nf(r(p.c)),'','','']]);R.push(['',['Prêts et avances consentis aux associés',nf(deb((a,v)=>a.startsWith('45')&&v>0)),'','','']]);
    T(cols,R)}
  const cmtTable=(t,prefix,label)=>{H(t,3);const cols=[{l:label},{l:'Montant',w:'25mm',n:1},{l:'Commentaire',w:'50mm'}],R=[];let tot=0;
    for(const [a,v] of [...bal].sort())if(a.startsWith(prefix)&&v){const x=prefix==='487'?-v:v;tot+=x;R.push(['',[UP(a),nf(x),cm(prefix+':'+a,t+' · '+a)]])}
    R.push(['g',['TOTAL',nf(tot),'']]);T(cols,R)};
  K='cca';cmtTable('État des charges constatées d’avance','486','Charges constatées d’avance');
  /* Passif */
  G2('Informations relatives au passif',['capi','cpro','prov','det','pca']);K='capi';H('Variation du capital',3);
  {const cols=[{l:'Capital social'},{l:'Nombre d’actions ou parts sociales',w:'34mm',n:1},{l:'Valeur nominale',w:'30mm',n:1}],p=String(ca.parts||'').trim(),v=String(ca.nominal||'').trim();
    T(cols,[['',['Titres en début d’exercice',esc(p),esc(v)]],['',['Titres émis','','']],['',['Titres remboursés ou annulés','','']],['',['Titres en fin d’exercice',esc(p),esc(v)]]])}
  K='cpro';H('Variation des capitaux propres',3);
  {const rowsC=[['Capital (dont versé...)',a=>/^10[18]/.test(a)||a==='10','cap'],['Primes liées au capital social',a=>a.startsWith('104'),'o'],['Écarts de réévaluation',a=>a.startsWith('105'),'o'],['Réserve légale',a=>a.startsWith('1061'),'a'],['Autres réserves',a=>a.startsWith('106')||a.startsWith('107'),'a'],['Capital souscrit non versé',a=>a.startsWith('109'),'cap'],['Report à nouveau créditeur',a=>a.startsWith('11')&&!a.startsWith('119'),'a'],['Report à nouveau débiteur',a=>a.startsWith('119'),'a'],['Résultat de l’exercice',a=>a.startsWith('12'),'a'],['Subventions d’investissement',a=>a.startsWith('13'),'o'],['Provisions réglementées',a=>a.startsWith('14'),'o']];
    const used=new Set(),R1=[],R2=[],t1=[0,0,0,0,0],t2=[0,0,0],X=[],div=r(acc(mv,a=>a.startsWith('457')).c);
    for(const [l,f,ty] of rowsC){const g=a=>!used.has(a)&&a[0]==='1'&&f(a),A0=acc(an,g),M=acc(mv,g);for(const a of new Set([...an.keys(),...mv.keys()]))if(g(a))used.add(a);
      const A=r(A0.c-A0.d),m=r(M.c-M.d),isR=l==='Résultat de l’exercice',res=isR?N.c.V.R:0;
      X.push({l,isR,A,m,res,aff:ty==='a'?m+(isR?div:0):0,div:isR?-div:0,aug:ty==='cap'&&m>0?m:0,red:ty==='cap'&&m<0?m:0,oth:ty==='o'?m:0,cl:A+m+res})}
    /* Résultat antérieur non encore affecté (solde des comptes 12) : présenté en report à nouveau, comme au bilan */
    {const xr=X.find(x=>x.isR),rem=xr.A+xr.m;if(rem){const xn=X.find(x=>x.l===(rem>0?'Report à nouveau créditeur':'Report à nouveau débiteur'));xr.oth-=rem;xr.cl-=rem;xn.oth+=rem;xn.cl+=rem}}
    for(const x of X){t1[0]+=x.A;t1[1]+=x.aff;t1[2]+=x.div;t1[3]+=x.aug;t1[4]+=x.red;t2[0]+=x.res;t2[1]+=x.oth;t2[2]+=x.cl;
      R1.push(['',[x.l,nf(x.A),nf(x.aff),nf(x.div),nf(x.aug),nf(x.red)]]);R2.push(['',[x.l,nf(x.res),nf(x.oth),nf(x.cl)]])}
    R1.push(['g',['TOTAL',...t1.map(nf)]]);R2.push(['g',['TOTAL',...t2.map(nf)]]);
    T([{l:'Rubriques'},{l:'Montant à l’ouverture de l’exercice',w:'21mm',n:1},{l:'Affectation du résultat',w:'21mm',n:1},{l:'Distribution de dividendes',w:'21mm',n:1},{l:'Augmentation de capital',w:'21mm',n:1},{l:'Réduction de capital',w:'21mm',n:1}],R1);
    T([{l:'Rubriques'},{l:'Résultat de l’exercice',w:'28mm',n:1},{l:'Autres mouvements',w:'28mm',n:1},{l:'Montant à la clôture de l’exercice',w:'28mm',n:1}],R2)}
  K='prov';H('Provisions',3);
  {const cols=[{l:'Nature de la provision'},{l:'À l’ouverture de l’exercice',w:'21mm',n:1},{l:'Dotations',w:'21mm',n:1},{l:'Reprises utilisées',w:'21mm',n:1},{l:'Reprises non utilisées',w:'21mm',n:1},{l:'À la clôture de l’exercice',w:'21mm',n:1}],R=[],t=[0,0,0,0];
    for(const [l,f] of [['Provisions pour risques',a=>a.startsWith('151')],['Provisions pour charges',a=>a.startsWith('15')&&!a.startsWith('151')]]){const A0=acc(an,f),M=acc(mv,f),A=r(A0.c-A0.d),D=r(M.c),U2=r(M.d),C=A+D-U2;t[0]+=A;t[1]+=D;t[2]+=U2;t[3]+=C;R.push(['',[l,nf(A),nf(D),nf(U2),'',nf(C)]])}
    R.push(['g',['TOTAL',nf(t[0]),nf(t[1]),nf(t[2]),'',nf(t[3])]]);T(cols,R)}
  K='det';H('Précisions sur les dettes',3);
  {const cols=[{l:'Rubriques'},{l:'Montant brut',w:'27mm',n:1},{l:'1 an au plus',w:'27mm',n:1},{l:'1 à 5 ans',w:'27mm',n:1},{l:'Plus de 5 ans',w:'27mm',n:1}],used=new Set(),R=[];let tb=0,t1=0;
    const rowsD=[['Emprunts obligataires convertibles',a=>a.startsWith('161'),0],['Autres emprunts obligataires',a=>a.startsWith('163'),0],['Emprunts et dettes aux étab. de crédit',a=>/^(164|51)/.test(a),0],['Emprunts et dettes financières divers',a=>/^(16|17)/.test(a),0],['Dettes sur immo. et comptes rattachés',a=>/^(404|405|4084|269|279)/.test(a),1],['Fournisseurs et comptes rattachés',a=>a.startsWith('40'),1],['Personnel et comptes rattachés',a=>a.startsWith('42'),1],['Sécurité Sociale et autres org. sociaux',a=>a.startsWith('43'),1],['Impôts sur les bénéfices',a=>a.startsWith('444'),1],['TVA',a=>a.startsWith('445'),1],['Obligations cautionnées',a=>false,1],['Autres impôts, taxes et assimilés',a=>a.startsWith('44'),1],['Groupe et associés',a=>a.startsWith('45'),1],['Produits constatés d’avance',a=>a.startsWith('487'),1],['Autres dettes',a=>/^[45]/.test(a),1]];
    const vals=rowsD.map(([l,f,st])=>{let v=0;for(const [a,x] of bal){if(used.has(a)||x>=0||!/^[1-5]/.test(a))continue;const k=classify(a,x);if(!k||k.s!=='P'||/^1[0-5]/.test(a))continue;if(f(a)){v-=x;used.add(a)}}return[l,v,st]});
    const order=['Emprunts obligataires convertibles','Autres emprunts obligataires','Emprunts et dettes aux étab. de crédit','Emprunts et dettes financières divers','Fournisseurs et comptes rattachés','Personnel et comptes rattachés','Sécurité Sociale et autres org. sociaux','Impôts sur les bénéfices','TVA','Obligations cautionnées','Autres impôts, taxes et assimilés','Dettes sur immo. et comptes rattachés','Groupe et associés','Autres dettes','Produits constatés d’avance'];
    for(const l of order){const [,v,st]=vals.find(x=>x[0]===l);tb+=v;if(st)t1+=v;R.push(['',[l,nf(v),st?nf(v):'','',''] ])}
    R.push(['g',['TOTAL',nf(tb),nf(t1),'','']]);
    const e=acc(mv,a=>/^16[^9]/.test(a)&&!a.startsWith('1688'));R.push(['',['Emprunts souscrits en cours d’exercice',nf(r(e.c)),'','','']]);R.push(['',['Emprunts remboursés en cours d’exercice',nf(r(e.d)),'','','']]);
    R.push(['',['Emprunts et dettes contractés auprès des associés',nf(-deb((a,v)=>a.startsWith('45')&&v<0)),'','','']]);T(cols,R)}
  K='pca';cmtTable('Précisions sur certains postes de passif','487','Produits constatés d’avance');
  /* Compte de résultat */
  G2('Informations relatives au compte de résultat',['vca','cap','cac','exc']);K='vca';H('Ventilation du chiffre d’affaires',3);
  {const CA=N.c.V.CA,ex=Math.min(CA,Math.max(0,Math.round(+String(ca.export||'0').replace(/\s/g,'').replace(',','.')||0)));
    T([{l:'Rubriques'},{l:'France',w:'30mm',n:1},{l:'Étranger',w:'30mm',n:1},{l:'Total',w:'30mm',n:1}],[['',['Chiffre d’affaires',nf(CA-ex),nf(ex),nf(CA)]],['g',['TOTAL',nf(CA-ex),nf(ex),nf(CA)]]])}
  K='cap';H('État des charges à payer et des produits à recevoir',3);
  for(const [lab,list,sign] of [['Charges à payer',[['408','Fournisseurs - Factures non parvenues'],['4282','Personnel - Dettes provisionnées pour congés payés'],['4286','Personnel - Autres charges à payer'],['4382','Organismes sociaux - Charges sociales sur congés payés'],['4386','Organismes sociaux - Autres charges à payer'],['4486','État - Charges à payer'],['1688','Intérêts courus sur emprunts'],['5186','Banque - Intérêts courus à payer'],['4198','Clients - Avoirs à établir']],-1],['Produits à recevoir',[['418','Clients - Factures à établir'],['4098','Fournisseurs - Avoirs à recevoir'],['4287','Personnel - Produits à recevoir'],['4387','Organismes sociaux - Produits à recevoir'],['4487','État - Produits à recevoir'],['4687','Débiteurs divers - Produits à recevoir'],['5187','Banque - Intérêts courus à recevoir']],1]]){
    const R=[];let tot=0;for(const [p,l] of list){const v=deb((a,x)=>a.startsWith(p)&&x*sign>0)*sign;if(v){tot+=v;R.push(['',[esc(l),nf(v),cm('cp:'+p,lab+' · '+l)]])}}
    R.push(['g',['TOTAL',nf(tot),'']]);T([{l:lab},{l:'Montant',w:'25mm',n:1},{l:'Commentaire',w:'50mm'}],R)}
  K='cac';H('Honoraires des commissaires aux comptes',3);
  T([{l:'Honoraires'},{l:'Commissaire<br>aux comptes 1',w:'32mm',n:1},{l:'Commissaire<br>aux comptes 2',w:'32mm',n:1}],[['',['Afférents à la certification des comptes','','']],['',['Afférents aux services autres','','']],['g',['TOTAL','','']]]);
  K='exc';H('Produits et charges exceptionnels',3);
  {const R=[];for(const [l,k] of [['Produits exceptionnels','pex'],['Charges exceptionnelles','cex']]){R.push(['h2r',[l,'','']]);let t=0;for(const [a,v] of [...(N.c.det[k]||new Map())].sort()){t+=v;R.push(['',[UP(a),nf(v),cm('ex:'+a,l+' · '+a)]])}R.push(['g',['TOTAL',nf(t),'']])}
    T([{l:'Rubriques'},{l:'Montant',w:'25mm',n:1},{l:'Commentaire',w:'50mm'}],R)}
}

/* ---------- Pagination A4 ---------- */
function paginate(D){
  const s=S(),ca=s.ca,Y=cur().label,M=document.createElement('div');M.className='ca-doc ca-measure';document.body.appendChild(M);
  const pages=[];let body=null;
  const hdr=`<div class="pg-h"><span>${esc(s.company)}</span><span>Comptes annuels ${esc(Y)}</span></div><div class="pg-f"><span>${esc(ca.prep.name||'')}</span><span class="pg-n"></span></div>`;
  const newPage=(c='')=>{const pg=document.createElement('div');pg.className='pg '+c;pg.innerHTML=hdr+'<div class="pg-b"></div>';M.appendChild(pg);pages.push(pg);body=pg.querySelector('.pg-b');return pg};
  const over=()=>body.scrollHeight>body.clientHeight+1;
  const tpl=document.createElement('template');
  const frag=h=>{tpl.innerHTML=h.trim();return tpl.content.firstElementChild};
  const trFrag=h=>{tpl.innerHTML='<table><tbody>'+h+'</tbody></table>';return tpl.content.querySelector('tr')};
  const toNew=el=>{const k=[];while(body.lastElementChild&&body.lastElementChild.classList.contains('kwn')&&body.childElementCount>1){k.unshift(body.lastElementChild);body.lastElementChild.remove()}newPage();k.forEach(x=>body.appendChild(x));body.appendChild(el)};
  /* Avant de passer à la page suivante, essaie de resserrer les lignes de la page pour y faire tenir la fin */
  const dense=()=>{if(body.classList.contains('dn'))return false;body.classList.add('dn');if(!over())return true;body.classList.remove('dn');return false};
  const place=el=>{body.appendChild(el);if(over()&&body.childElementCount>1&&!dense()){el.remove();toNew(el)}};
  let fresh=false;
  for(const u of D.U){
    if(u.k==='cover'){const pg=newPage('cover');pg.innerHTML=cover();continue}
    if(u.k==='toc'){newPage();place(frag('<div class="ttl" data-toc="toc">Sommaire</div>'));place(frag('<div class="toc"></div>'));fresh=true;continue}
    if(u.k==='div'){newPage('divp');body.innerHTML=`<div class="dv" data-toc="${u.id}"><div class="dv-t">${esc(u.t)}</div><div class="dv-b"><i></i><b></b></div></div>`;fresh=true;continue}
    if(u.k==='brk'){fresh=true;continue}
    if(fresh){newPage();fresh=false}
    if(u.k==='html'){place(frag(u.html));continue}
    if(u.k==='table'){
      const mk=()=>frag(`<table class="t ${u.cls||''}">${cg(u.cols)}${thd(u.cols)}<tbody></tbody></table>`);
      if(u.rows.length<=14){const t=mk();t.tBodies[0].innerHTML=u.rows.join('');place(t);continue}
      let t=mk();place(t);let tb=t.tBodies[0];
      for(let i=0;i<u.rows.length;i++){const tr=trFrag(u.rows[i]);tb.appendChild(tr);
        if(over()&&u.rows.length-i<=12&&!body.classList.contains('dn')){const add=u.rows.slice(i+1).map(trFrag);add.forEach(x=>tb.appendChild(x));if(dense())break;add.forEach(x=>x.remove())}
        if(over()){tr.remove();const mv=[tr];if(/x-[gtr]\b/.test(tr.className)&&tb.rows.length>1&&!/x-h/.test(tb.lastElementChild.className)){mv.unshift(tb.lastElementChild);tb.lastElementChild.remove()}if(!tb.rows.length){t.remove();toNew(t)}else{newPage();t=mk();body.appendChild(t);tb=t.tBodies[0]}mv.forEach(x=>tb.appendChild(x))}}
    }
  }
  /* Numéros de page et sommaire */
  const n=pages.length,tp={};
  pages.forEach((pg,i)=>{const f=pg.querySelector('.pg-n');if(f)f.textContent=(i+1)+' / '+n;pg.querySelectorAll('[data-toc]').forEach(e=>{const k=e.dataset.toc;if(!tp[k]){tp[k]=i+1;if(!pg.id)pg.id='ca-'+k;else{const a=document.createElement('span');a.className='anc';a.id='ca-'+k;e.prepend(a)}}})});
  const T=[['bil','Bilan',[['ba','Bilan actif'],['bp','Bilan passif']]],['crs','Compte de résultat',[['cr','Compte de résultat']]],['det','Détails des comptes',[['bad','Bilan actif détaillé'],['bpd','Bilan passif détaillé'],['crd','Compte de résultat détaillé']]],['ges','Dossier de gestion',[['sig','Soldes intermédiaires de gestion'],['sigd','Soldes intermédiaires de gestion détaillés']]],['ann','Annexe',[['pre','Préambule'],['pm','Principes et méthodes comptables'],['po','Postes du bilan et du compte de résultat'],['oi','Autres informations']]]];
  const toc=M.querySelector('.toc');
  if(toc)toc.innerHTML=T.filter(x=>tp[x[0]]).map(([id,l,sub])=>`<a class="tc s" href="#ca-${id}"><span>${l}</span><span>${tp[id]}</span></a>`+sub.filter(x=>tp[x[0]]).map(([i2,l2])=>`<a class="tc" href="#ca-${i2}"><span>${l2}</span><span>${tp[i2]}</span></a>`).join('')).join('');
  /* Montant trop large pour sa colonne : réduit la taille du texte plutôt que de déborder */
  M.querySelectorAll('table.t td.n').forEach(td=>{if(td.scrollWidth<=td.clientWidth+.5)return;for(const z of [92,84,76,68]){td.style.fontSize=z+'%';if(td.scrollWidth<=td.clientWidth+.5)break}});
  const html=pages.map(p=>p.outerHTML).join('');M.remove();return{html,n};
}
function cover(){
  const s=S(),ca=s.ca,F=cur(),Y=F.label,si=String(s.siren||'').replace(/^(\d{3})(\d{3})(\d{3})$/,'$1.$2.$3');
  const logo=/^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,/.test(ca.logo||'')?`<div class="cv-logo"><img src="${ca.logo}" alt=""></div>`:'';
  const lines=t=>String(t||'').split('\n').filter(x=>x.trim()).map(esc).join('<br>');
  return `<div class="cv-band"></div>${logo}<div class="cv-t">Comptes annuels ${esc(Y)}</div><div class="cv-s">Exercice du ${fdt(F.s)} au ${fdt(F.e)}${F.months!==12?` (${F.months} mois)`:''}</div><div class="cv-r"></div>
<div class="cv-co"><div class="cv-n">${esc(s.company)}</div><div class="cv-a">${lines(ca.adr)}</div>${si?`<div class="cv-i">SIREN : ${esc(si)}</div>`:''}${ca.forme?`<div class="cv-i">Forme juridique : ${esc(ca.forme)}</div>`:''}${ca.tva?`<div class="cv-i">N° TVA : ${esc(ca.tva)}</div>`:''}</div>
${ca.prep.name||ca.prep.lines?`<div class="cv-p"><div class="cv-pn">${esc(ca.prep.name)}</div><div class="cv-pl">${lines(ca.prep.lines)}</div></div>`:''}`;
}

/* ---------- Styles ---------- */
const CSS=`
.ca-doc{font-family:Inter,"Helvetica Neue",Arial,sans-serif;color:#1c1c1e;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.ca-doc *{box-sizing:border-box}
.ca-doc.ca-pdfr *{font-variant-numeric:normal!important;font-feature-settings:normal!important}
.ca-doc h2,.ca-doc h3,.ca-doc h4{font-family:inherit;letter-spacing:0;line-height:1.25;text-wrap:wrap;color:#1c1c1e}
.ca-doc table.t th,.ca-doc table.t td{border:0;white-space:normal;color:#1c1c1e;font-size:inherit;overflow-wrap:anywhere}
.ca-doc table.t th{color:#3a3a3c;overflow-wrap:normal;hyphens:auto}
.ca-measure{position:absolute;left:-10000px;top:0;visibility:hidden}
.ca-doc .pg{position:relative;width:210mm;height:297mm;background:#fff;overflow:hidden}
.ca-doc .pg-h{position:absolute;top:5.3mm;left:7mm;right:7mm;display:flex;justify-content:space-between;font-size:7.5pt;color:#3a3a3c}
.ca-doc .pg-f{position:absolute;bottom:5mm;left:7mm;right:7mm;display:flex;justify-content:space-between;align-items:center;font-size:7pt;color:#3a3a3c;letter-spacing:.02em}
.ca-doc .pg-n{background:#f0f0f3;border-radius:3px;padding:.4mm 1.8mm}
.ca-doc .pg-b{position:absolute;top:13.5mm;bottom:15mm;left:9mm;right:13mm;padding-left:6.5mm;overflow:hidden}
.ca-doc .ttl{display:flex;align-items:center;gap:3.5mm;font-size:17.5pt;font-weight:400;margin:0 0 6mm -6.5mm;line-height:1.2;letter-spacing:-.01em}
.ca-doc .ttl::before{content:"";flex:none;width:2.2mm;height:9mm;background:${NAVY};border-radius:.8mm}
.ca-doc h2{font-size:12.5pt;font-weight:400;margin:3mm 0 3.5mm}
.ca-doc h3{font-size:11pt;font-weight:400;margin:4mm 0 3mm}
.ca-doc h4{font-size:7.8pt;font-weight:600;margin:2mm 0 1mm}
.ca-doc p{font-size:7.6pt;line-height:1.85;margin:0 0 2.6mm;text-align:justify}
.ca-doc ul{margin:0;padding-left:6.5mm}
.ca-doc ul.last{margin-bottom:2.6mm}
.ca-doc li{font-size:7.6pt;line-height:1.85;text-align:justify}
.ca-doc .fn{font-size:7pt;line-height:1.4;margin:-1.5mm 0 4mm}
.ca-doc table.t{width:100%;table-layout:fixed;border-collapse:separate;border-spacing:0;font-size:6.9pt;border:1px solid #dcdce1;border-radius:1.2mm;margin:0 0 4mm;overflow:hidden}
.ca-doc table.t th{background:#f2f2f4;font-weight:400;text-align:left;padding:1mm 1.3mm;border-bottom:1px solid #dcdce1;vertical-align:bottom;line-height:1.35}
.ca-doc table.t td{padding:.75mm 1.3mm;line-height:1.3;vertical-align:top}
.ca-doc table.t td.n{white-space:nowrap;overflow-wrap:normal}
.ca-doc table.t .n{text-align:right;font-variant-numeric:tabular-nums}
.ca-doc table.t th+th,.ca-doc table.t td+td{border-left:1px solid #dcdce1}
.ca-doc tr.x-h td{font-weight:600;padding-top:1.4mm}
.ca-doc tr.x-h2r td{font-weight:600;border-top:1px solid #dcdce1;border-bottom:1px solid #dcdce1}
.ca-doc tr.x-h2r td+td{border-left:0}
.ca-doc tr.x-d td{font-style:italic;font-size:6pt;padding-top:.2mm;padding-bottom:.2mm}
.ca-doc tr.x-d td:first-child{padding-left:3.2mm}
.ca-doc tr.x-sp td{height:2.6mm;padding:0}
.ca-doc tr.x-t td{font-weight:600;border-top:1px solid #dcdce1;border-bottom:1px solid #dcdce1;background:#fbfbfe}
.ca-doc tr.x-t td:first-child{text-align:right}
.ca-doc tr.x-r td{font-weight:600;background:#e7effb;border-top:1px solid #d3dcef}
.ca-doc tr.x-r td:first-child{text-align:right}
.ca-doc tr.x-g td{font-weight:600;background:#cfd0ea}
.ca-doc tbody tr:first-child td{border-top:0}
.ca-doc .pg-b.dn table.t td{padding-top:.42mm;padding-bottom:.42mm;line-height:1.2}
.ca-doc .pg-b.dn tr.x-h td{padding-top:.9mm}
.ca-doc .pg-b.dn tr.x-sp td{height:1.6mm}
.ca-doc .pg-b.dn table.t{margin-bottom:3mm}
.ca-doc .toc{margin:4mm 7mm 0 10mm}
.ca-doc .anc{position:relative;top:-4mm}
.ca-doc a.tc{color:inherit;text-decoration:none;cursor:pointer}
.ca-doc a.tc:hover span:first-child{text-decoration:underline}
.ca-doc .tc{display:flex;justify-content:space-between;font-size:8.4pt;padding:2.1mm 2.4mm 2.1mm 9mm}
.ca-doc .tc.s{background:#f2f2f6;border-radius:1mm;font-weight:600;padding-left:2.4mm;margin-top:2mm}
.ca-doc .dv{position:absolute;top:50mm;left:4mm}
.ca-doc .dv-t{font-size:32pt;font-weight:400;letter-spacing:-.015em}
.ca-doc .dv-b{display:flex;gap:4mm;margin-top:5mm;align-items:center}
.ca-doc .dv-b i{display:block;width:111mm;height:3.3mm;background:${NAVY};border-radius:.8mm}
.ca-doc .dv-b b{display:block;width:3.3mm;height:3.3mm;background:${SKY};border-radius:.6mm}
.ca-doc .cover .pg-h,.ca-doc .cover .pg-f{display:none}
.ca-doc .cv-band{position:absolute;top:0;right:0;bottom:0;width:27.5mm;background:linear-gradient(${NAVY} 0 74%,${SKY} 74% 100%)}
.ca-doc .cv-logo{position:absolute;top:24mm;left:0;right:27.5mm;text-align:center}
.ca-doc .cv-logo img{max-height:16mm;max-width:70mm}
.ca-doc .cv-t{position:absolute;top:104mm;left:22mm;right:36mm;font-size:30pt;letter-spacing:-.01em}
.ca-doc .cv-s{position:absolute;top:123mm;left:22mm;font-size:12pt}
.ca-doc .cv-r{position:absolute;top:143mm;left:22mm;width:110mm;border-top:1px solid #8b8b90}
.ca-doc .cv-co{position:absolute;top:163mm;left:22mm;right:36mm}
.ca-doc .cv-n{font-size:16.5pt;margin-bottom:2.5mm}
.ca-doc .cv-a{font-size:10.5pt;font-weight:500;line-height:1.35;margin-bottom:2.5mm}
.ca-doc .cv-i{font-size:7.4pt;font-weight:600;margin-top:2.4mm}
.ca-doc .cv-p{position:absolute;bottom:22mm;left:22mm;right:36mm}
.ca-doc .cv-pn{font-size:10.5pt;font-weight:600;margin-bottom:2mm}
.ca-doc .cv-pl{font-size:7.4pt;line-height:1.9}
.ca-wrap{display:grid;grid-template-columns:minmax(0,380px) minmax(0,1fr);gap:20px;align-items:start}
.ca-ed{display:grid;gap:16px}
.ca-ed h3{margin-bottom:10px}
.ca-ed textarea{font:15px/1.5 "Red Hat Text",system-ui,sans-serif;min-height:96px}
.ca-ed .ca-note{border:1px solid var(--ln);border-radius:8px;padding:12px;display:grid;gap:8px;background:#0f1a44}
.ca-ed .ca-note .acts{justify-content:flex-end}
.ca-pv{position:sticky;top:52px;background:#060b24;border:1px solid var(--ln);border-radius:10px;padding:12px;max-height:calc(100vh - 64px);overflow:auto}
.ca-prev .pg{margin:0 auto 14px;box-shadow:0 3px 14px rgba(0,0,0,.45)}
.ca-bar{display:flex;justify-content:space-between;gap:10px;align-items:center;color:var(--mu);font-size:14px;margin:0 0 10px}
#ca-print{display:none}
@media(max-width:1020px){.ca-wrap{grid-template-columns:minmax(0,1fr)}.ca-pv{position:static;max-height:none}}
@media print{
  @page{size:A4;margin:0}
  html,body.ca-on{background:#fff!important;margin:0!important;padding:0!important}
  body.ca-on>*:not(#ca-print){display:none!important}
  body.ca-on #ca-print{display:block!important}
  #ca-print .pg{break-after:page;page-break-after:always;margin:0;box-shadow:none}
  #ca-print .pg:last-child{break-after:auto;page-break-after:auto}
  body.ca-webkit #ca-print .pg{zoom:.86;margin:0 auto}
}`;
if(!document.getElementById('ca-css')){const st=document.createElement('style');st.id='ca-css';st.textContent=CSS;document.head.appendChild(st)}

/* ---------- Vue et éditeur ---------- */
let last=null,timer=0,slotsKey='',ro=null;
const v=(o,p)=>p.split('.').reduce((x,k)=>x?.[k],o);
function editor(){
  const s=S(),ca=ensure(s),inc=ca.inc;
  const fld=(id,l,p,ph='',ta=false)=>`<div><label for="${id}">${l}</label>${ta?`<textarea id="${id}" data-cf="${p}" rows="2" style="min-height:64px" placeholder="${esc(ph)}">${esc(v(ca,p)||'')}</textarea>`:`<input id="${id}" data-cf="${p}" value="${esc(v(ca,p)||'')}" placeholder="${esc(ph)}">`}</div>`;
  const ck=(k,l)=>`<label class="ck"><input type="checkbox" data-ci="${k}"${inc[k]?' checked':''}>${l}</label>`;
  const notes=ca.notes.map((n,i)=>`<div class="ca-note"${n.off?' style="opacity:.6"':''}><label class="ck"><input type="checkbox" data-cnoff="${esc(n.id)}"${n.off?'':' checked'}>Afficher cette note dans l’annexe</label><div class="grid"><div><label for="ca-s-${esc(n.id)}">Partie</label><select id="ca-s-${esc(n.id)}" data-cn="${esc(n.id)}" data-nf="sec">${Object.entries(SECS).map(([k,l])=>`<option value="${k}"${k===n.sec?' selected':''}>${l}</option>`).join('')}</select></div><div><label for="ca-h2-${esc(n.id)}">Titre</label><input id="ca-h2-${esc(n.id)}" data-cn="${esc(n.id)}" data-nf="h2" value="${esc(n.h2||'')}"></div></div>
<div><label for="ca-h3-${esc(n.id)}">Sous-titre</label><input id="ca-h3-${esc(n.id)}" data-cn="${esc(n.id)}" data-nf="h3" value="${esc(n.h3||'')}"></div>
<div><label for="ca-b-${esc(n.id)}">${n.kind==='durees'?'Tableau des durées (« Type | durée », « # » pour un groupe)':'Texte'}</label><textarea id="ca-b-${esc(n.id)}" data-cn="${esc(n.id)}" data-nf="body" rows="${Math.min(14,Math.max(4,String(n.body||'').split('\n').length+1))}">${esc(n.body||'')}</textarea></div>
<div class="acts"><button type="button" class="sm" data-ca="up" data-id="${esc(n.id)}"${i?'':' disabled'} aria-label="Monter la note">Monter</button><button type="button" class="sm" data-ca="down" data-id="${esc(n.id)}"${i<ca.notes.length-1?'':' disabled'} aria-label="Descendre la note">Descendre</button><button type="button" class="sm dg" data-ca="del" data-id="${esc(n.id)}">Supprimer</button></div></div>`).join('');
  return `<div class="head"><div><h2>Comptes annuels ${esc(cur().label)}</h2><p>Bilan, compte de résultat, détail des comptes, soldes intermédiaires de gestion et annexe, mis en page en A4, comparés à l’exercice précédent${prv()?' ('+esc(prv().label)+')':''}. Modifiez les textes à gauche : l’aperçu se met à jour, puis exportez en PDF.</p></div><div class="acts" style="justify-content:flex-end"><button class="pri" data-ca="${pdfFile?'dlpdf':'mkpdf'}" id="ca-mk">${pdfFile?'Télécharger le PDF':'Créer le PDF'}</button><button data-ca="pdf" title="Passe par la fenêtre d’impression du navigateur">Imprimer</button></div></div>
<div class="ca-wrap"><div class="ca-ed">
<div class="panel"><h3>Société</h3><div class="grid one"><p class="note" style="margin:0">${esc(s.company)}${s.siren?' · SIREN '+esc(s.siren):''}. La raison sociale et le SIREN se modifient dans Paramètres.</p>
${fld('ca-adr','Adresse','adr','12 rue des Lilas\n69007 Lyon',true)}<div class="grid">${fld('ca-fo','Forme juridique','forme','SARL')}${fld('ca-tva','N° de TVA','tva','FR00123456789')}</div>
<div class="grid">${fld('ca-pa','Nombre de parts','parts','100')}${fld('ca-no','Valeur nominale','nominal','10 €')}</div>${fld('ca-ex','Chiffre d’affaires réalisé à l’étranger (€)','export','0')}</div></div>
<div class="panel"><h3>Établi par</h3><div class="grid one">${fld('ca-pn','Nom (couverture et pied de page)','prep.name','Votre nom ou celui de votre cabinet')}${fld('ca-pl','Coordonnées','prep.lines','Adresse, téléphone, site web',true)}
<div><label for="ca-logo">Logo de la société (facultatif, PNG ou JPEG, 300 Ko au plus)</label><input type="file" id="ca-logo" accept="image/png,image/jpeg,image/webp"></div>${ca.logo?'<button type="button" class="sm" data-ca="nologo">Retirer le logo</button>':''}<p class="err" id="ca-lerr" role="alert" style="margin:0"></p></div></div>
<div class="panel"><h3>Contenu</h3><div class="grid one">${ck('bilan','Bilan actif et passif')}${ck('cr','Compte de résultat')}${ck('det','Détails des comptes')}${ck('sig','Soldes intermédiaires de gestion')}${ck('ann','Annexe')}</div></div>
<div class="panel"><h3>Tableaux de l’annexe</h3><p class="note" style="margin-top:0">Cochez les tableaux à faire figurer dans l’annexe.</p><div class="grid one">${ANNT.map(([k,l])=>`<label class="ck"><input type="checkbox" data-ct="${k}"${onT(ca,k)?' checked':''}>${l}</label>`).join('')}</div></div>
<div class="panel"><h3>Textes de l’annexe</h3><p class="note" style="margin-top:0">Ligne vide : nouveau paragraphe. « - » en début de ligne : puce. **texte** : gras. « ## » : intertitre. Remplacés automatiquement : {fin}, {duree}, {exercice_precedent}, {total_bilan}, {resultat}, {nature_resultat}, {societe}, {siren}.</p><div class="grid one">${notes}</div>
<div class="grid" style="margin-top:12px"><div><label for="ca-ns">Nouvelle note dans</label><select id="ca-ns">${Object.entries(SECS).map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select></div><button type="button" data-ca="add">Ajouter une note</button></div>
<div class="acts" style="margin-top:12px">${last==='reset?'?'<span class="note">Remplacer tous les textes par ceux d’origine ?</span><button type="button" class="sm dg" data-ca="resetOk">Oui, rétablir</button><button type="button" class="sm" data-ca="resetNo">Annuler</button>':'<button type="button" class="sm" data-ca="reset">Rétablir les textes d’origine</button>'}</div></div>
<div class="panel" id="ca-cmp"></div>
</div><div class="ca-pv" id="ca-pv"><div class="ca-bar"><span id="ca-np">Mise en page…</span><span>Aperçu A4</span></div><div class="ca-doc ca-prev" id="ca-prev"></div></div></div>`;
}
function comments(slots){
  const s=S(),ca=s.ca,el=document.getElementById('ca-cmp');if(!el)return;
  const key=slots.map(x=>x[0]).join('|');if(key===slotsKey&&el.childElementCount)return;
  if(el.contains(document.activeElement))return;slotsKey=key;
  el.innerHTML=`<h3>Commentaires des tableaux</h3>${slots.length?`<div class="grid one">${slots.map(([k,l],i)=>`<div><label for="ca-cm${i}">${esc(l)}</label><input id="ca-cm${i}" data-cm="${esc(k)}" value="${esc(ca.cm[k]||'')}"></div>`).join('')}</div>`:'<p class="note" style="margin:0">Aucune ligne à commenter : les charges constatées d’avance, produits constatés d’avance, charges à payer, produits à recevoir et éléments exceptionnels apparaîtront ici.</p>'}`;
}
let html='';
function preview(){
  const prev=document.getElementById('ca-prev');if(!prev)return;
  const D=units(),P=paginate(D);if(P.html!==html&&!pdfBusy){pdfFile=null;mkBtn('Créer le PDF','')}html=P.html;prev.innerHTML=html.replace(/ id="ca-/g,' id="pv-ca-');
  let pr=document.getElementById('ca-print');if(!pr){pr=document.createElement('div');pr.id='ca-print';pr.className='ca-doc';document.body.appendChild(pr)}pr.innerHTML=html;document.body.classList.add('ca-on');
  const ua=navigator.userAgent;if(/iP(hone|ad|od)/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1)||/^((?!chrome|chromium|crios|edg|android|fxios|firefox).)*safari/i.test(ua))document.body.classList.add('ca-webkit');
  const np=document.getElementById('ca-np');if(np)np.textContent=P.n+' pages';
  comments(D.slots);fit();
  return D;
}
function fit(){const pv=document.getElementById('ca-pv'),prev=document.getElementById('ca-prev');if(!pv||!prev)return;const w=pv.clientWidth-26,mm=96/25.4;prev.style.zoom=String(Math.min(1,w/(210*mm)))}
function exportPdf(){
  if(!document.getElementById('ca-print'))preview();
  const t=document.title,s=S();document.title='Comptes annuels '+cur().label.replace('/','-')+' - '+s.company;
  const done=()=>{document.title=t;removeEventListener('afterprint',done)};addEventListener('afterprint',done);setTimeout(done,60000);
  window.print();
}
/* PDF fabriqué dans le navigateur : chaque page est dessinée (html2canvas) puis assemblée (jsPDF), sans passer par l'impression */
let pdfFile=null,pdfBusy=false;
const loadJs=src=>new Promise((ok,ko)=>{const o=document.querySelector('script[data-v="'+src+'"]');if(o){if(o.dataset.ok)return ok();o.addEventListener('load',ok);o.addEventListener('error',()=>ko(src));return}
  const sc=document.createElement('script');sc.src=src;sc.dataset.v=src;sc.onload=()=>{sc.dataset.ok=1;ok()};sc.onerror=()=>{sc.remove();ko(src)};document.head.appendChild(sc)});
function pdfName(){return ('Comptes annuels '+cur().label+' - '+S().company).replace(/[\/:*?"<>|]+/g,'-')+'.pdf'}
function mkBtn(label,state){const b=document.getElementById('ca-mk');if(!b)return;b.textContent=label;b.disabled=state==='busy';b.dataset.ca=state==='ready'?'dlpdf':'mkpdf'}
async function makePdf(){
  if(pdfBusy)return;pdfBusy=true;const np=document.getElementById('ca-np'),say=t=>{if(np)np.textContent=t};
  mkBtn('Création du PDF…','busy');let box=null;
  try{
    if(!html)preview();
    say('Chargement…');await loadJs('vendor/html2canvas.min.js');await loadJs('vendor/jspdf.umd.min.js');
    if(document.fonts)await document.fonts.ready;
    box=document.createElement('div');box.className='ca-doc ca-pdfr';box.style.cssText='position:absolute;left:-30000px;top:0;width:210mm';box.innerHTML=html.replace(/\u202f/g,'\u00a0');document.body.appendChild(box);
    box.querySelectorAll('td.n,th.n').forEach(td=>{const t=td.textContent;if(/^[-\d\s\u00a0,%]+$/.test(t)&&/\s|\u00a0/.test(t))td.innerHTML=t.split(/[\s\u00a0]+/).map(g=>'<span>'+g+'</span>').join('<span style="display:inline-block;width:.28em"></span>')});
    const pages=[...box.querySelectorAll('.pg')],pdf=new window.jspdf.jsPDF({unit:'mm',format:'a4',orientation:'portrait',compress:true});
    for(let i=0;i<pages.length;i++){
      say('Création du PDF : page '+(i+1)+' sur '+pages.length);mkBtn('Page '+(i+1)+' / '+pages.length+'…','busy');
      const pg=pages[i],c=await window.html2canvas(pg,{scale:2.5,backgroundColor:'#ffffff',logging:false,useCORS:true,windowWidth:1200});
      if(i)pdf.addPage('a4','portrait');pdf.addImage(c.toDataURL('image/jpeg',0.86),'JPEG',0,0,210,297,undefined,'FAST');c.width=c.height=0;
      const pr=pg.getBoundingClientRect(),k=210/pr.width;
      pg.querySelectorAll('a.tc').forEach(a=>{const r=a.getBoundingClientRect(),n=+a.lastElementChild.textContent;if(n)pdf.link((r.left-pr.left)*k,(r.top-pr.top)*k,r.width*k,r.height*k,{pageNumber:n})});
      await new Promise(r=>setTimeout(r,0));
    }
    pdf.setProperties({title:pdfName().replace(/\.pdf$/,''),subject:'Comptes annuels',creator:'Logiciel comptable'});
    pdfFile=new File([pdf.output('blob')],pdfName(),{type:'application/pdf'});
    say(pages.length+' pages · PDF prêt ('+Math.max(1,Math.round(pdfFile.size/1024/1024*10)/10).toString().replace('.',',')+' Mo)');mkBtn('Télécharger le PDF','ready');
  }catch(e){say('Échec de la création du PDF : '+(e&&e.message||e)+'. Utilisez Imprimer.');mkBtn('Créer le PDF','')}
  finally{box?.remove();pdfBusy=false}
}
async function dlPdf(){
  if(!pdfFile)return makePdf();
  const mobile=/iP(hone|ad|od)|Android/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
  if(mobile&&navigator.canShare&&navigator.canShare({files:[pdfFile]})){try{await navigator.share({files:[pdfFile],title:pdfFile.name});return}catch(e){if(e.name==='AbortError')return}}
  const u=URL.createObjectURL(pdfFile),a=document.createElement('a');a.href=u;a.download=pdfFile.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
}
function unmount(){document.getElementById('ca-print')?.remove();document.body.classList.remove('ca-on')}
function changed(){clearTimeout(timer);timer=setTimeout(()=>{preview();api.save()},350)}
function mount(){
  const root=document.querySelector('.ca-wrap');if(!root)return;
  preview();
  if(document.fonts&&document.fonts.status!=='loaded')document.fonts.ready.then(()=>preview());
  ro?.disconnect();ro=new ResizeObserver(fit);ro.observe(document.getElementById('ca-pv'));
  const wrap=root.parentElement;
  wrap.addEventListener('input',e=>{const t=e.target,ca=S().ca;
    if(t.dataset.cf){const p=t.dataset.cf.split('.'),o=p.length>1?ca[p[0]]:ca;o[p[p.length-1]]=t.value;changed()}
    else if(t.dataset.cn){const n=ca.notes.find(x=>x.id===t.dataset.cn);if(n){n[t.dataset.nf]=t.value;changed()}}
    else if(t.dataset.cm){ca.cm[t.dataset.cm]=t.value;changed()}});
  wrap.addEventListener('change',e=>{const t=e.target,ca=S().ca;
    if(t.dataset.ci){ca.inc[t.dataset.ci]=t.checked;changed()}
    else if(t.dataset.ct){ca.annT[t.dataset.ct]=t.checked;slotsKey='';changed()}
    else if(t.dataset.cnoff){const n=ca.notes.find(x=>x.id===t.dataset.cnoff);if(n){n.off=!t.checked;t.closest('.ca-note').style.opacity=n.off?'.6':'';changed()}}
    else if(t.id==='ca-logo'&&t.files[0]){const f=t.files[0];if(f.size>300*1024){document.getElementById('ca-lerr').textContent='Image trop lourde : 300 Ko au plus.';return}
      const r=new FileReader();r.onload=()=>{ca.logo=String(r.result);api.save();api.render()};r.readAsDataURL(f)}});
  wrap.addEventListener('click',e=>{const l=e.target.closest('a.tc');if(l){e.preventDefault();const t=document.getElementById('pv-'+l.getAttribute('href').slice(1));if(t)t.scrollIntoView({behavior:'smooth',block:'start'});return}
    const b=e.target.closest('[data-ca]');if(!b)return;const ca=S().ca,a=b.dataset.ca,i=ca.notes.findIndex(x=>x.id===b.dataset.id);
    if(a==='pdf')return exportPdf();
    if(a==='mkpdf')return makePdf();
    if(a==='dlpdf')return dlPdf();
    if(a==='up'&&i>0)[ca.notes[i-1],ca.notes[i]]=[ca.notes[i],ca.notes[i-1]];
    else if(a==='down'&&i>=0&&i<ca.notes.length-1)[ca.notes[i+1],ca.notes[i]]=[ca.notes[i],ca.notes[i+1]];
    else if(a==='del'&&i>=0)ca.notes.splice(i,1);
    else if(a==='add')ca.notes.push({id:'n'+Date.now().toString(36),sec:document.getElementById('ca-ns').value,h2:'Nouvelle note',h3:'',body:''});
    else if(a==='nologo')ca.logo='';
    else if(a==='reset'){last='reset?'}
    else if(a==='resetNo'){last=null}
    else if(a==='resetOk'){ca.notes=NOTES();last=null}
    else return;
    if(a!=='reset'&&a!=='resetNo')api.save();slotsKey='';api.render()});
}
return{sig,SG,ensure,unmount,view:()=>{ensure(S());return editor()},mount,check:()=>{const N=year(cur());return{actif:N.b.A.T3,passif:N.b.P.T5,res:N.c.V.R,resB:N.b.P.res,sig:N.g.V.RN,net:N.b.A.T3.b-N.b.A.T3.a}}};
};
