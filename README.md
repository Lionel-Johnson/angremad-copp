# Site ANGREMAD-COPP

Site en HTML5, CSS et JavaScript, sans WordPress et sans installation. Ouvrir `index.html` dans un navigateur.

## Mise en ligne

Envoyer tout le contenu de ce dossier à la racine de l'hébergement.

## Remarques des collaborateurs

Chaque section a un bouton « Commenter ». On peut aussi sélectionner un passage, puis cliquer sur « Commenter ce passage ».

* Hébergement avec PHP 8.1 ou plus : `envoyer.php` transmet la remarque directement par e-mail.
* Hébergement sans PHP, comme GitHub Pages : la messagerie du visiteur s'ouvre avec le texte prêt à envoyer.

## Réglages

* Adresse qui reçoit les remarques : `js/config.js` (courrielRemarques) et `envoyer.php` (DESTINATAIRE).
* Numéro WhatsApp : chercher `wa.me/24177366896` dans `index.html`.

## Organisation

| Fichier | Rôle |
| --- | --- |
| `index.html` | contenu des chapitres |
| `css/style.css` | mise en forme |
| `js/app.js` | navigation, simulateur, globe, fiches des membres |
| `js/gains.js` | calcul des recettes publiques |
| `js/remarques.js` | commentaires des collaborateurs |
| `js/scene.js` | scènes 3D, avec la bibliothèque Three.js (licence MIT) |
| `img`, `fonts` | images et polices |
| `documents` | PDF, Word et PowerPoint à télécharger |
