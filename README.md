# Transit DZ • Analyse intelligente du dossier

Depuis le tableau de bord, ouvrir **Analyse intelligente**. Depuis la fiche d’un dossier actif, le même bouton ajoute des pièces ou relit les originaux déjà présents. La lecture et les contrôles sont locaux. Le code bureau est affiché par le lanceur.

## Démonstration en deux minutes

1. Dans Exemples/Analyse, choisir ensemble les fichiers 01, 02 et 03. Les six pages donnent cinq pièces. La deuxième page est une annexe de la facture. Vérifier le découpage proposé et modifier au besoin « Nouvelle pièce », « Suite » ou « Exclure ». Les vignettes s’agrandissent au clic.
2. Vérifier le client Azur Transit, le port Alger et les valeurs proposées. La fiche laisse vides les champs contradictoires. Cocher la confirmation après examen puis classer.
3. Sélectionner « Colis » ou « Poids brut » dans le tableau. Les trois pièces sont visibles avec la ligne source surlignée. Une tonne vaut 1 000 kg. Le moteur confronte 2,5 t et 2 500 kg à 2 800 kg. Les quantités de colis sont 50, 50 et 48.
4. Si l’OCR s’est trompé, corriger uniquement la lecture. Pour une vraie différence, demander une correction sur une pièce client. Cette action rouvre son emplacement. Vérifier et partager manuellement le message. Pour poursuivre la démonstration sans retirer la facture, fermer la comparaison.
5. Dans le dossier, essayer 05 seul. Vérifier l’alerte d’attribution puis annuler. Analyser ensuite 04 seul et confirmer le remplacement du connaissement après contrôle. Les deux écarts disparaissent.
6. En variante, utiliser 06 à la place de 01 pour démontrer l’OCR sur trois pages image. Il ne contient pas l’annexe.

## Limites de démonstration

Utiliser des données fictives sur Wi-Fi privé. Le portail fonctionne en HTTP. Les liens de dépôt autorisent la transmission des pièces demandées. L’analyse en lot et les comparaisons restent réservées au bureau. Aucun envoi WhatsApp ni dépôt douanier automatique.

Jusqu’à 12 fichiers, 12 Mo par fichier, 36 Mo et 40 pages par lot. Les brouillons d’analyse sont temporaires et expirent après 20 minutes. Vérifier l’attribution et le sens import/export, la catégorie et les pièces sectorielles. Après création rapide, ajouter les pièces spécifiques manuellement. Un découpage de PDF peut invalider une signature. Conserver les fichiers source. Une même pièce sur plusieurs pages doit être regroupée dans son fichier d’origine. Les pièces inconnues demandent un nom ou une exclusion. Les scans de travers, tableaux complexes, devises multiples et expéditions regroupées demandent une vérification humaine.

# Transit DZ • Démo locale
Sur Mac, ouvrir Lancer Transit.command et garder le terminal ouvert. Le code bureau s’y affiche. Autre système avec Node 26, lancer npm ci puis npm start. Le bureau fonctionne sur http://localhost:3847. Ne partager que les sources compressées, jamais le dossier private.
## Démo maritime en 90 secondes
1. Choisir Nour Emballages ou créer un import marchandises FCL, catégorie générale. Le répertoire Exemples/Maritime contient six PDF fictifs pour cinq emplacements.
2. Créer le lien de dépôt et choisir Tester ici. Importer les PDF Facture commerciale, Liste de colisage, Origine et Domiciliation dans leurs emplacements respectifs.
3. Depuis le bureau, importer BL avec écarts dans Connaissement. Montrer les deux différences, puis remplacer par BL corrigé. Vérifier et valider.
4. Changer le statut de douane en Bloqué. Les pièces restent validées. Modifier l’étape interne, le transport et la douane selon les événements simulés.
5. Après avoir simulé mainlevée et livraison, choisir Clôture et archivage. Les liens sont révoqués. Pour rouvrir un dossier, le retrouver dans Archives et sélectionner une autre étape.
## Démo véhicule
1. Ouvrir Atlas Auto ou créer un import véhicule d’occasion pour un particulier résident. Présenter les trois pièces attendues.
2. Créer un lien de dépôt puis Tester ici. Importer Facture.pdf depuis Exemples. Revenir au bureau et attendre trois secondes.
3. Importer Carte grise - erreur.pdf. Montrer les deux VIN terminés par 6 et 8. Remplacer la carte par Carte grise - correction.pdf.
4. Importer Identité.pdf, Résidence.pdf et Bon fonctionnement.pdf. Ajouter Expertise.pdf depuis le bureau. Le modèle véhicule conduit ne demande pas de connaissement. Contrôler manuellement, valider puis exporter le ZIP. Tester le lien de suivi et révoquer les liens.
5. Pour montrer le scanner, ouvrir un nouveau dossier puis scanner le QR depuis un téléphone sur le même Wi-Fi privé. Autoriser le réseau local sur Mac. Si le réseau isole les appareils, utiliser Tester ici et Photo.png.
## Limites
Démo sur réseau privé uniquement, en HTTP sans chiffrement. Aucune pièce réelle. Quiconque possède le lien peut exercer ses droits. Les dépôts mobiles sont limités aux pièces manquantes. Les fichiers remplacés restent sur disque. Pas de comptes clients, de vérification d’identité ou de connexion douanière. Modèles fictifs à valider avec un professionnel.
Lecture du texte des deux premières pages PDF, OCR anglais sur image ou première page si très peu de texte. Le VIN de la facture est comparé à celui de la carte grise. Le fret bénéficie de contrôles sur les champs reconnus. Voir KNOWLEDGE.md. Vérifier les originaux même sans alerte. Les photos passent par un aperçu avec rotation et réduction JPEG. Le recadrage proposé si une zone claire ressort du fond reste approximatif. Vérifier les bords ou reprendre la photo entière. Pas de correction de perspective.

Voir [le référentiel métier](KNOWLEDGE.md) pour les sources et les modèles. Les étapes se changent manuellement dans la fiche.

## Suivi et documents • version 5
Ouvrir un dossier actif au bureau, cliquer sur « Mettre à jour le suivi », choisir le transport et la douane, ajouter une note interne si nécessaire et enregistrer. Les listes rapides enregistrent immédiatement. Les clients voient les états, jamais les notes. Aucune interrogation ALCES ni tracking externe. Les archives doivent être rouvertes pour être modifiées.

À chaque import, choisir « Envoyer l’original » pour les PDF numériques de la démo et les documents signés. Pour les scans, choisir un niveau, ajuster le cadrage par page, ajouter une marge blanche si besoin puis cliquer sur « Compresser ». Comparer les tailles et envoyer la version voulue. Jusqu’à 40 pages pour cette conversion et 12 Mo par envoi. Le PDF compressé est une copie image, sans signature numérique valide, formulaire ni couche texte. La taille peut augmenter sur les petits PDF. Sur téléphone, la capacité dépend aussi de la mémoire disponible.

Seul le fichier choisi est transmis et conservé. Le transitaire peut ensuite utiliser « Compresser / Recadrer » dans la fiche pour télécharger une autre version sans remplacer la pièce reçue. Le ZIP garde les pièces reçues.

## Taille cible • version 6
Depuis un import ou « Compresser / Recadrer », choisir 200 Ko, 500 Ko, 1 Mo ou saisir une autre taille. La limite porte sur le fichier entier, en unités décimales (1 Ko = 1 000 octets). Pour retrouver les profils manuels, cliquer sur Effacer. Le navigateur teste jusqu’à huit combinaisons de résolution et de qualité, puis mesure le fichier final. Une copie hors limite n’est pas proposée. Si le document original convient et que le cadrage reste inchangé, il est conseillé de le garder. L’envoi de l’original reste une action distincte.
Utiliser « Vérifier la copie » pour contrôler les détails, notamment les montants, références et cachets. En cas de texte peu lisible, augmenter la limite. Pour préserver le texte sélectionnable et les signatures, utiliser les originaux.

## Navigation • version 8
Vue d’ensemble regroupe les dossiers actifs, les actions à traiter et la collecte. Les indicateurs ouvrent les listes correspondantes. Utiliser ⌘ K ou Ctrl K pour rechercher. Les vues Clients, Documents et Tâches sont calculées à partir des dossiers. Les clients y sont regroupés par nom exact. Pour le mode mobile, ouvrir le menu en haut à gauche.

Dans un dossier, Aperçu donne accès au suivi manuel, Documents à la collecte, Analyse aux comparaisons, Expédition et Douane aux informations de la fiche, Partage aux liens et Historique aux actions enregistrées. Le scanner mobile se trouve dans le menu ou dans Partage. Le lien de dépôt présente les pièces avant les statuts sur téléphone.

## Navigation actuelle • version 9
L’accueil propose une action par dossier pour trois dossiers prioritaires. Tout voir donne accès aux autres actions. Les échéances utilisent les dates renseignées dans les fiches. Le bouton à trois points de chaque ligne permet de relancer, modifier le suivi ou scanner. Le message de relance doit être partagé manuellement et le lien donne accès à toutes les pièces client manquantes du dossier.

La fiche regroupe désormais cinq onglets. Aperçu affiche la prochaine action, les étapes et les états indépendants. Cliquer sur une étape puis confirmer pour la changer. Les pastilles Transport et Douane ouvrent la mise à jour manuelle. Documents et analyse réunit les pièces, le contrôle visuel et la validation. Suivi opérationnel regroupe expédition, douane et opérateur. Partage gère les liens. Historique conserve les événements.

## Démonstration en HTTPS

Le tag `v9` conserve la version locale originale. La branche principale permet aussi de lancer une instance séparée en HTTPS.

Sur Render, déployer le fichier `render.yaml` comme Blueprint et fournir un secret aléatoire `ADMIN_CODE` d'au moins 16 caractères. L'application utilise `RENDER_EXTERNAL_URL` pour les liens et QR codes. Sur un autre hébergeur, définir `PUBLIC_URL` avec l'origine HTTPS sans barre finale et placer le serveur derrière un proxy HTTPS. Le port est configurable via `PORT`.

Utiliser uniquement les documents fictifs fournis. Le stockage local du plan gratuit est temporaire. Les redémarrages peuvent supprimer les dossiers et invalider les liens. Garder le code hors du dépôt.
