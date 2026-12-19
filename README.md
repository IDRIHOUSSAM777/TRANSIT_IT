# TransIT

**Prototype** d'une plateforme documentaire pour les transitaires algériens et leurs clients importateurs. Développé pour un hackathon.

Transit réunit les pièces d'un dossier de dédouanement en un seul endroit, les classe, les lit et les compare entre elles avant le dépôt en douane. Ce dépôt contient les fonctionnalités de base. Plusieurs parties sont volontairement simples et seront améliorées par la suite (voir [Limites](#limites-connues) et [Suite du projet](#suite-du-projet)).

Toutes les données de démonstration sont **fictives**.

## Ce que fait le prototype

- **Dossiers** : un dossier par opération (import marchandises, export, véhicule), avec les pièces attendues selon le type, les étapes du transit et l'historique.
- **Collecte** : liens de dépôt et QR code pour que le client envoie ses pièces depuis son téléphone ; compression et recadrage des scans dans le navigateur.
- **Lecture des documents** : texte des PDF, OCR des scans et photos (français, anglais, arabe), lecture des tableaux et des cases de formulaires.
- **Contrôles croisés** : colis, poids, montants, Incoterm, conteneur (clé ISO 6346), VIN, NIF et désignation comparés d'une pièce à l'autre ; arithmétique des lignes de facture.
- **Signalement plutôt que devinette** : chaque valeur lue est affichée avec sa ligne source ; une valeur clé introuvable est signalée pour un contrôle manuel ; la décision reste au transitaire.
- **Présentation publique** sur `/presentation` (pitch deck du projet).

Tout fonctionne en local : la lecture et les contrôles ne font aucun appel à un service externe.

## Lancer en local

Prérequis : Node.js 24 ou plus récent.

```bash
npm ci
npm start
```

Ouvrir http://localhost:3847. Le code du bureau est affiché dans le terminal au démarrage. Sur Mac, `scripts/Lancer Transit.command` fait la même chose en double-cliquant.

**Mode démo** : `npm run demo` ouvre le bureau directement, sans code (variable `DEMO_OPEN=1`). À utiliser uniquement avec des données fictives.

## Déployer (Docker)

```bash
docker build -t transit .
docker run -d --name transit --restart unless-stopped -p 80:3847 \
  -e PUBLIC_URL=https://votre-domaine \
  -e ADMIN_CODE=<code secret de 16 caractères ou plus> \
  -v transit-data:/app/private transit
```

- `PUBLIC_URL` : adresse HTTPS publique, sans barre finale. Le HTTPS est assuré par le proxy devant le serveur.
- `ADMIN_CODE` : code d'accès du bureau. Ne jamais le mettre dans le dépôt.
- Le volume `transit-data` conserve les dossiers et les pièces déposées.
- Pour une démonstration sans code d'accès, remplacer `ADMIN_CODE` par `-e DEMO_OPEN=1` : le bureau est alors ouvert à toute personne qui a l'adresse.

Un fichier `render.yaml` permet aussi un déploiement sur Render.

## Organisation du code

| Fichier ou dossier | Rôle |
|---|---|
| `server.js` | Serveur Express : bureau, liens de dépôt, téléchargements |
| `analysis-api.js` | API de l'analyse de documents |
| `intelligence.js` | Lecture : texte PDF, préparation des scans, OCR, extraction des valeurs |
| `layout.js` | Lecture par position : libellés, cases, colonnes de tableau, totaux |
| `bureau.js` | Contrôle d'un dossier : comparaisons, niveaux d'alerte, indice de risque |
| `match.js`, `goods.js`, `embed.js` | Rapprochement des noms, familles de marchandises, petit modèle local multilingue |
| `knowledge.js` | Types de dossiers, pièces attendues, étapes |
| `index.html`, `desk.js`, `desk.css`, `editor.js`, `assistant.*` | Interface |
| `presentation/` | Sources du pitch deck (`node presentation/build.js` régénère la page) |
| `models/transit-minilm/` | Modèle d'embeddings quantifié, embarqué pour fonctionner hors ligne |
| `Exemples/` | Pièces fictives simples pour essayer l'interface |
| `scripts/` | Générateurs des pièces d'exemple et lanceur Mac |
| `tests/benchmark/` | Banc de mesure de la lecture (formulaires synthétiques) |
| `docs/` | Référentiel métier, journal des changements, charte, mesures |

## Mesures

Les résultats détaillés, y compris les échecs, sont dans [docs/BENCHMARK.md](docs/BENCHMARK.md). En résumé :

- sur nos formulaires de test scannés à 200 dpi : 83 valeurs justes sur 94 et les 7 erreurs plantées détectées ;
- sur quatre documents publics jamais vus par le moteur : 10 valeurs justes sur 25.

Les données de test sont synthétiques, faute d'accès à de vrais dossiers. Le moteur ne contient aucune valeur tirée de ces documents : ses règles traitent des classes de problèmes (tableaux, confusions de l'OCR, libellés bilingues…).

## Limites connues

- Prototype : un seul compte bureau, stockage sur disque, pas de comptes clients ni de vérification d'identité.
- La lecture est fiable sur des scans propres et des mises en page proches de celles testées ; elle baisse sur les photos floues ou penchées et sur des mises en page nouvelles.
- Les poids en livres ne sont pas convertis ; un PDF regroupant plusieurs pièces n'est pas toujours bien découpé.
- Aucune connexion aux systèmes de la douane ou des banques : Transit prépare le dossier, il ne le dépose pas.
- Les modèles de pièces et d'étapes sont à valider avec des professionnels (voir [docs/KNOWLEDGE.md](docs/KNOWLEDGE.md)).

## Suite du projet

1. Tester avec des transitaires sur de vrais documents anonymisés, utilisés avec leur accord.
2. Étendre la lecture aux mises en page les plus courantes, puis entraîner un modèle d'extraction sur des documents annotés.
3. Comptes multi-utilisateurs, base de données, chiffrement des pièces et journal d'accès.
4. Notifications aux clients et suivi des délais (franchise, surestaries).

## Crédits

- Photo de couverture du pitch deck : *Belfast container terminal, at dusk*, Christine Johnstone, licence [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/), via Wikimedia Commons (recadrée et étalonnée).
- OCR : [Tesseract.js](https://github.com/naptha/tesseract.js) ; police Manrope ; icônes Lucide.
