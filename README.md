# Logiciel comptable

Logiciel de comptabilité en partie double, en une seule page web (HTML, CSS et JavaScript, sans serveur).

## Fonctions

- **Saisie** d'écritures équilibrées, avec un assistant pour les opérations courantes et la TVA
- **Journal**, **grand livre**, **balance**, **compte de résultat**, **bilan** et récapitulatif de **TVA**
- **Validation** des écritures : numérotation définitive et continue par exercice, verrouillage de la période validée
- **FEC** conforme à l'article A.47 A-1 du livre des procédures fiscales : 18 colonnes, séparateur tabulation, encodage ISO-8859-15, nom `SIRENFECAAAAMMJJ.txt`, contrôles automatiques avant l'export
- **Imports** : FEC d'un autre logiciel (tabulation ou barre verticale, UTF-8 ou ISO-8859-15) et relevés bancaires CSV, avec des règles d'affectation par mot-clé et la détection des doublons
- **Immobilisations** : registre, plans d'amortissement linéaires (prorata temporis, année de 360 jours) ou dégressifs (coefficients 1,25 / 1,75 / 2,25), passation des dotations, cession ou mise au rebut
- **Comptes annuels** : bilan actif et passif, compte de résultat, détail des comptes, soldes intermédiaires de gestion et annexe (règles et méthodes, immobilisations, amortissements, dépréciations, échéances, capitaux propres, provisions, dettes, charges à payer…), au format A4 avec couverture, sommaire et pagination, colonnes N et N-1, textes de l'annexe modifiables avant l'export en PDF
- **Clôture** : génération des à-nouveaux au 1er janvier de l'exercice suivant
- **Plan comptable général** et journaux modifiables, sauvegarde et import au format JSON

## Données

Les données sont enregistrées dans le navigateur de chaque utilisateur (localStorage). Chacun a sa propre comptabilité, et rien n'est envoyé à un serveur. Pensez à exporter régulièrement une sauvegarde.

## Limites

Outil de tenue simplifiée, non certifié. Il ne gère pas les exercices décalés (exercice du 1er janvier au 31 décembre uniquement), les comptes auxiliaires, le lettrage, les devises, les stocks ni les provisions. Faites valider vos comptes annuels et votre FEC par un professionnel, par exemple avec l'outil Test Compta Demat de la DGFiP.

## Mise en ligne

Settings → Pages → Source : « Deploy from a branch », branche `main`, dossier `/ (root)`.
