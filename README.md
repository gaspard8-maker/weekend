# Weekend — N°01

Surprise pour Jade : une carte avec un QR code qui ouvre un site (style magazine) où elle choisit le programme du prochain weekend. Une enveloppe secrète est cachée dans le site.

- `index.html` : le site (une seule page, plusieurs écrans). Réglages en haut du `<script>` : `CONFIG` (adresse mail, prénoms) et la liste `ACTIVITIES`.
- `carte/carte.pdf` : la carte à imprimer (A6, recto-verso).
- `carte/fabriquer-carte.js` : régénère la carte : `cd carte && npm install && node fabriquer-carte.js --url <lien> --prenom Jade`

Les réponses arrivent par mail via FormSubmit (le premier envoi déclenche un mail d'activation à confirmer).
