# Changements depuis le pack de test client

Ce document liste ce qui a été ajouté au moteur de contrôle de Transit depuis le commit `9cc581e` (pack de test client fictif).

## Nouveaux fichiers

| Fichier | Rôle |
|---|---|
| `match.js` | Rapprochement des raisons sociales sans modèle. Il ignore les formes juridiques (SARL, EURL, LTD…) et les mots génériques, compare les noms par similarité Jaro et par squelette de consonnes, et relie un nom arabe à sa forme latine (« حضنة » ↔ « HODNA »). Il renvoie un verdict `same`, `similar` ou `different`. |
| `goods.js` | Dictionnaire des familles de marchandises courantes à l'import et à l'export algériens : volaille, viande, poisson, lait, céréales, sucre, huile, café, fruits, médicaments, dispositifs médicaux, etc. Chaque famille donne les débuts de position tarifaire SH acceptés, un poids brut plausible par colis et des mots-clés en français, anglais et arabe. |
| `embed.js` | Modèle local d'embeddings multilingue (paraphrase-multilingual-MiniLM-L12-v2, version quantifiée). Il reconnaît la famille d'une désignation de marchandise par le sens, sans appel réseau. On le désactive avec `TRANSIT_EMBED=0` ; le moteur se replie alors sur les mots-clés de `goods.js`. |
| `layout.js` | Lecture par position sur la page : libellé au-dessus ou à gauche de la valeur, colonnes de tableau, ligne TOTAL, sous-total, fret et assurance. Il produit des lignes « Libellé : valeur » que l'analyseur relit ensuite. Il reconnaît aussi les libellés mal lus par l'OCR. |
| `models/transit-minilm/` | Fichiers du modèle livrés avec l'application (39 Mo), pour qu'il fonctionne hors ligne. |

## Contrôle d'un dossier (`bureau.js`)

- Chaque constat a maintenant un niveau : **Écart** (à justifier), **À vérifier** (contrôle manuel) ou **Cohérent** (cohérence confirmée).
- Un **indice de risque sur 100** résume le dossier.
- La facture est vérifiée ligne par ligne (quantité × prix = total). Le moteur ne signale une erreur que si la majorité des lignes ont été lues de façon fiable : il évite ainsi de confondre une erreur de lecture avec une fraude.
- La marchandise est contrôlée : famille reconnue, cohérence avec la position tarifaire, poids moyen par colis plausible.
- Quand une pièce lisible ne contient pas une valeur attendue (montant sur la facture, colis et poids sur le colisage et le titre de transport), le moteur le signale au lieu de se taire.
- Les valeurs saisies sur la fiche du dossier sont comparées aux pièces.

## Lecture des documents (`intelligence.js`)

- **Préparation des scans avant OCR :** agrandissement vers environ 300 dpi, correction de l'éclairage (ombres, papier teinté), binarisation et suppression des lignes de tableau. Une photo sans tableau reçoit un traitement plus léger.
- **Libellés mal lus** (« Potds brut ») ramenés au libellé correct.
- **Libellés arabes** reconnus : الوزن الإجمالي, الوزن الصافي, عدد الطرود.
- **Colis :** « 630 CARTONS 8,120 KGS » donne 630 colis et non le poids ; « 603 SAID TO CONTAIN » et « 603 STC » sont lus sur les connaissements.
- **Montants écrits en lettres,** en français et en anglais (« SAY TOTAL … ONLY », « Arrêtée à la somme de … »).
- **Numéros de LTA** au format IATA (999-5512 7734).
- **Conteneurs :** la clé de contrôle ISO 6346 permet de corriger une confusion typique de l'OCR (0/O, 1/I, 8/B…).
- **Position tarifaire** lue comme nouveau champ (`tarif`).
- **Garde-fous :**
  - L'OCR d'une page est limité à 60 secondes, pour ne jamais bloquer le serveur.
  - Une valeur absurde est écartée et signalée.
  - Un document lisible qui ne ressemble à aucune pièce de transit est signalé comme tel.

## Analyse et interface

- `analysis-api.js` :
  - **Comparaison des noms :** il compare les noms de société avec `match.js`. Pour un export, c'est le fournisseur qui doit correspondre au client du dossier.
  - **Familles de marchandises :** il calcule la famille de chaque pièce, à l'enregistrement, à la correction et au démarrage pour les pièces déjà présentes.
  - **Nouvelle route `POST /analysis/alias` :** le bureau confirme que deux orthographes désignent la même société, et Transit s'en souvient (`db.aliases`).
- `index.html` et `desk.css` :
  - affichage par niveau (couleurs Écart, À vérifier, Cohérent) et bandeau d'indice de risque ;
  - nouveau statut « À vérifier » ;
  - bouton « Même société · retenir » sur les écarts de nom.
- `assistant.js` : affiche le champ « Position tarifaire » et ne marque plus comme différentes deux valeurs reconnues comme équivalentes.
- `server.js` : transmet les alias connus au contrôle du dossier.

## Pack de test et dépendances

- `pack-client.js` et `Exemples/Pack client/` : le numéro de conteneur du dossier A passe de `TDZU4815162` à `TDZU4815161`, qui respecte la clé ISO 6346. Les PDF ont été régénérés.
- `package.json` : ajout de `@huggingface/transformers` pour le modèle local ; `sharp` est forcé à une seule version (`overrides`).

## Non versionné

`private/` (données, pièces et code bureau), `.ua/` (analyse Understand-Anything) et `node_modules/` restent hors du dépôt.
