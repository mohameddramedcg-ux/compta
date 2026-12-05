# Logiciel comptable

Logiciel de comptabilité en partie double, en une seule page web (HTML, CSS et JavaScript, sans serveur).

- Saisie d'écritures équilibrées, avec un assistant pour la TVA
- Journal, grand livre, balance, compte de résultat, bilan et récapitulatif de TVA
- Plan comptable général modifiable
- Export CSV (colonnes du FEC), sauvegarde et import au format JSON

Les données sont enregistrées dans le navigateur de chaque utilisateur (localStorage) : chacun a sa propre comptabilité, et rien n'est envoyé à un serveur. Pensez à exporter régulièrement une sauvegarde.

Outil de suivi simplifié : il ne remplace pas un logiciel comptable certifié (pas d'amortissements, de clôture ni de FEC conforme).

## Mise en ligne

Settings → Pages → Source : « Deploy from a branch », branche `main`, dossier `/ (root)`.
