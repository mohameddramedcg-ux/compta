# Logiciel comptable

Logiciel de comptabilité en partie double, en une seule page web (HTML, CSS et JavaScript, sans serveur).

## Fonctions

- **Saisie** d'écritures équilibrées, avec un assistant pour les opérations courantes et la TVA
- **Journal**, **grand livre**, **balance**, **compte de résultat**, **bilan** et récapitulatif de **TVA**
- **Validation** des écritures : numérotation définitive et continue par exercice, verrouillage de la période validée
- **FEC** conforme à l'article A.47 A-1 du livre des procédures fiscales : 18 colonnes, séparateur tabulation, encodage ISO-8859-15, nom `SIRENFECAAAAMMJJ.txt`, contrôles automatiques avant l'export
- **Imports** : FEC d'un autre logiciel (tabulation ou barre verticale, UTF-8 ou ISO-8859-15)
- **Relevés bancaires** (`releves.js`) aux formats OFX, CFONB 120, CSV et PDF (tableau reconstruit d'après la position du texte, puis vérifié avec les soldes ou totaux imprimés ; scans et photos par reconnaissance de texte, moins fiable ; en cas d'écart, rien n'est coché), plusieurs fichiers et plusieurs dossiers à la fois : classement par numéro de compte, rapprochement avec les factures non réglées (numéro, ou tiers et montant), contrepartie proposée par vos règles, vos imports précédents ou le libellé, repérage des doublons, comparaison avec le solde du relevé. Rien n'est enregistré sans contrôle, et le dernier import peut être annulé tant qu'il est en brouillard. Les relevés en attente restent sur l'appareil ; seuls les comptes en euros sont gérés
- **Menu** à gauche, par catégories qui s'ouvrent et se ferment, à réduire d'un clic pour donner toute la largeur à la page ; sur téléphone, bouton Menu
- **Immobilisations** : registre, plans d'amortissement linéaires (prorata temporis, année de 360 jours) ou dégressifs (coefficients 1,25 / 1,75 / 2,25), passation des dotations à la date choisie (fin de mois, de trimestre ou d'exercice ; seul le complément est passé ensuite), cession ou mise au rebut
- **Pilotage** (`pilotage.js`) sur la période choisie : tableau de bord, trésorerie mois par mois d'après les mouvements de banque, soldes intermédiaires de gestion, capacité d'autofinancement (depuis le résultat et depuis l'EBE), tableau de financement, comparaison avec un an plus tôt, graphiques
- **Grand livre général et balance** filtrés par dates, comptes, journal ou texte ; export Excel (.xlsx) et impression ou PDF
- **Clients et fournisseurs** (`tiers.js`) : lettrage automatique (numéro de facture, tiers et montant, règlements groupés ou en plusieurs fois), retards, délais réels, écarts de règlement ; codes repris dans le FEC
- **Déclaration de TVA** (`controles.js`) : cases de la CA3, sur les débits ou à l'encaissement, détail des écritures, écriture de liquidation
- **Réviseur automatique** : doublons, soldes anormaux, TVA, numérotation des ventes, échéances manquantes, rapprochement bancaire
- **Écritures répétitives**, **pièces à demander** (mail préparé, pièces reçues rattachées au paiement), **vue de tous les dossiers**
- **Prévision de trésorerie** avec simulateur, **clôture guidée** avec stock final et impôt sur les sociétés, **rapport mensuel** en deux pages pour le client (`gestion.js`)
- **Relances clients** en trois niveaux, avec pénalités et indemnité forfaitaire ; **budget comparé au réel** ; **dossier de révision** compte par compte (`outils.js`)
- **Échéancier fiscal et social** (`fiscal.js`) : TVA, impôt sur les sociétés, CFE, cotisations, liasse, approbation et dépôt des comptes, avec montants estimés, vue de tous les dossiers et fichier `.ics` pour l'agenda du téléphone
- **Préparation de la liasse** du régime simplifié : 2065 et cases des 2033-A à E remplies depuis la balance, comptes repris sous chaque case, contrôles, export Excel et PDF. Le logiciel ne télédéclare pas ; 2033-F et G restent à remplir à la main
- **De la pièce à la liasse** (`parcours.js`) : toutes les étapes d'un dossier, de la banque au dépôt, cochées par les contrôles du logiciel ; « Faire la suite » mène à la bonne page et un bandeau enchaîne les étapes. Tableau d'avancement de tous les dossiers, les plus pressés en premier
- **Questionnaire client** (`questionnaire.js`, `questionnaire.html`) : questions de fin d'exercice envoyées par un lien, réponses renvoyées par le mail du client puis relues par simple collage. Les questions sont dans la partie du lien après le `#` et rien n'est enregistré sur un serveur ; aucune suite n'est donnée sans accord
- **Assistant de dépôt** (`depot.js`) : CA3, CA12, liasse et CVAE présentées dans l'ordre des formulaires, copie des montants un par un vers impots.gouv.fr, contrôles avant dépôt, suivi des déclarations déposées et alerte si la comptabilité change ensuite. Calcul de la CVAE 2026 et 2027. Rien n'est transmis par le logiciel
- **Règlements fournisseurs** : factures à payer à cocher, contrôle des IBAN, alerte quand un IBAN change, fichier de virements SEPA (pain.001.001.09 ou .03) à déposer puis valider à la banque. Les IBAN sont enregistrés avec les autres données du dossier
- **Import de la paie** (bulletins, récapitulatif ou fichier d'écritures) et **notes de frais** (tickets photographiés, barème kilométrique)
- **Barre de recherche** (Ctrl K) : pages, tiers, comptes, écritures, dossiers
- **Cut-off et arrêtés** : période concernée sur chaque facture (lue par le robot quand elle est imprimée), charges et produits constatés d'avance (486, 487), factures non parvenues et à établir (4081, 4181, avec TVA), charges à payer, intérêts courus ; comptabilisation à la date d'arrêté choisie et extourne le lendemain ; bilan et résultat à cette date
- **Emprunts** (`emprunts.js`) : lecture du tableau d'amortissement de la banque (PDF, Excel .xlsx, CSV, photo) vérifiée par le calcul, ou échéancier calculé ; passation des échéances, répartition de la mensualité trouvée dans un relevé bancaire, capital restant dû à moins d'un an, de un à cinq ans et au-delà, export de l'échéancier
- **Comptes annuels** : bilan actif et passif, compte de résultat, détail des comptes, soldes intermédiaires de gestion et annexe (règles et méthodes, immobilisations, amortissements, dépréciations, échéances, capitaux propres, provisions, dettes, charges à payer…), au format A4 avec couverture, sommaire et pagination, colonnes N et N-1 (exercice précédent réel, durée indiquée si elle diffère de 12 mois), variations en euros et en pourcentage, textes de l'annexe modifiables avant l'export en PDF
- **Exercices** à dates libres (de 1 à 24 mois, par exemple du 01/07 au 30/06 ou un premier exercice long), création de l'exercice suivant ou antérieur, changement de date de clôture, clôture définitive avec validation des écritures et report des à-nouveaux
- **Import de balance** (CSV) : balance de clôture d'un exercice antérieur, qui sert de comparatif N-1 et alimente les à-nouveaux, ou balance d'ouverture ; rapprochement automatique des comptes (512000 → 512)
- **Clôture** : génération des à-nouveaux au 1er janvier de l'exercice suivant
- **Factures et justificatifs** : dépôt d'un ou plusieurs PDF ou photos à la fois (file d'attente conservée sur l'appareil, enregistrement groupé des factures complètes, repérage des factures déjà saisies), lecture du texte sur l'appareil (texte du PDF, ou reconnaissance de texte pour les scans et photos), repérage du fournisseur, du numéro, de la date, du HT, de la TVA et du TTC, écriture proposée à vérifier ; les fournisseurs et leur compte de charge sont mémorisés ; le justificatif reste rattaché à l'écriture (📎 dans le journal) et, avec la synchronisation, est enregistré dans le dépôt privé sous `justificatifs/`
- **Robot comptable** (`robot.js`), sans service extérieur ni clé : distingue achat et vente, refuse devis et bons de commande, choisit le compte et dit pourquoi, répartit une facture sur plusieurs comptes, immobilise les biens durables à partir de 500 € HT l'unité, traite avoirs, taux multiples, TVA non déductible, franchise et autoliquidation, signale les charges à cheval sur deux exercices et les montants inhabituels ; il retient les écritures enregistrées, dossier par dossier. L'onglet **Robot** répond à des questions simples (trésorerie, TVA, dépenses, compte à utiliser) et prépare une écriture dictée. Il suit des règles et des habitudes : ce n'est pas une IA conversationnelle, et chaque proposition est à vérifier
- **Demander à Claude**, sans API : la question, avec la balance ou les dernières écritures si vous le cochez, s'ouvre dans votre propre compte Claude, où vous l'envoyez vous-même. Collez la réponse dans le logiciel pour reprendre l'écriture, contrôlée puis à vérifier dans la saisie. Rien ne part sans votre action ; ce que vous envoyez est transmis à Anthropic
- **Factures électroniques** : Factur-X (données jointes au PDF) et fichiers XML seuls aux formats UBL et CII
- **Plan comptable général** et journaux modifiables, sauvegarde et import au format JSON

## Données

Par défaut, les données restent dans le navigateur. Pour les retrouver sur plusieurs appareils, activez la **synchronisation** dans Paramètres : elles sont alors enregistrées dans un fichier `donnees-compta.json` d'un dépôt GitHub **privé** de votre compte, à chaque modification (un jeton d'accès précis, limité à ce dépôt avec la permission Contents en lecture et écriture, est demandé une fois par appareil). L'historique du dépôt conserve chaque version. Si deux appareils modifient les données en même temps, le logiciel demande quelle version garder.

Les données sont enregistrées dans le navigateur de chaque utilisateur (localStorage). Chacun a sa propre comptabilité, et rien n'est envoyé à un serveur. Pensez à exporter régulièrement une sauvegarde.

## Bibliothèques

Copiées dans `vendor/` et chargées seulement à la demande (licences dans `vendor/LICENSES.txt`) :

- html2canvas et jsPDF (MIT) : création du PDF des comptes annuels
- pdf.js (Apache 2.0) : lecture et aperçu des factures PDF
- Tesseract.js et tesseract.js-core (Apache 2.0), avec les données de langue française de Tesseract (Apache 2.0) : reconnaissance du texte des factures scannées ou photographiées

Aucune facture n'est envoyée à un service de reconnaissance : tout le traitement a lieu dans le navigateur.

## Limites

Outil de tenue simplifiée, non certifié. Il ne gère pas les comptes auxiliaires, les devises ni les provisions. Faites valider vos comptes annuels et votre FEC par un professionnel, par exemple avec l'outil Test Compta Demat de la DGFiP.

## Mise en ligne

Settings → Pages → Source : « Deploy from a branch », branche `main`, dossier `/ (root)`.
