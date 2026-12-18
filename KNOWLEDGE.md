# Révision 4 • Parcours opérationnel du transitaire

Cette section prévaut sur les anciennes matrices, conservées comme repères commerciaux. Les jalons sont des actions internes déclarées par le transitaire. Aucun statut officiel ne remonte automatiquement.
- Import et véhicule — ouverture → collecte → vérification → préparation → déclaration → contrôle → liquidation et règlement → mainlevée → enlèvement et livraison → clôture.
- Export — mêmes six premiers jalons, puis bon à exporter → embarquement et suivi → clôture.
- Le bureau peut entrer à toute étape. La clôture requiert la validation documentaire interne et désactive les accès par lien. La réouverture est manuelle. Une validation avec écarts exige une justification journalisée.
- Suivis séparés des pièces, du transport et de la douane. Les alertes de dates commencent trois jours avant l’échéance, calendrier d’Alger. Les actions proposées sont des rappels. Aucune relance ne part sans intervention humaine.
- Le régime est descriptif. Les régimes particuliers n’ont pas de checklist réglementaire dédiée. Les suggestions de catégorie et d’assurance sont modifiables à la création. Ensuite, adapter manuellement la liste si la fiche change. Pour une pièce manquante, le menu Gérer permet une réattribution ou une dispense motivée. Ces changements révoquent les liens. Un justificatif d’origine export est désormais sélectionnable. Les dossiers antérieurs conservent leurs pièces.
- Contrôles sur champs reconnus en français ou en anglais, en particulier colis, quantité, poids brut et net en kg ou tonnes, devise, conteneur, NIF, Incoterm et VIN. Comparer uniquement des ensembles comparables. Les libellés atypiques, les chiffres ambigus et les envois fractionnés peuvent donner des erreurs. Les anciennes pièces sans données extraites nécessitent un nouvel import pour ce contrôle. Les doublons stricts sont repérés dans le dossier après traitement. Ni vérification d’authenticité, ni validation réglementaire.
- Compléments documentaires — [SINO, route Chine–Algérie](https://www.sino-shipping.com/fr/fret-chine-algerie/), [ICC, CIF et CIP](https://academy.iccwbo.org/incoterms/article/incoterms-2020-cip-or-cif/), [Douanes, export](https://douane.gov.dz/IMG/pdf/fr_guide_de_l_exportateur_2024_fr.pdf#page=6). Les formalités bancaires et les justificatifs d’origine dépendent du dossier. La déclaration export et les autorisations sont à confirmer selon le régime.

# Transit DZ • Référentiel des dossiers algériens
Version du 17 décembre 2026 • Aide de travail pour le transitaire et l’équipe de développement

## Comparaison des guides

| Question | UpGrowth | Ressources SINO Shipping | Décision pour le prototype |
|---|---|---|---|
| Comment définir un dossier ? | Distingue les flux entrant et sortant, puis les formalités du produit. | Sépare les modes, la route, la nature du chargement et les services. | Choisir une opération, puis son transport. Le groupage et le conteneur complet restent deux options maritimes. |
| Quand contrôler ? | Commence en amont avec la banque ou l’origine, suit les formalités douanières. | Insiste sur le contrôle avant départ, le suivi du fret et les pièces à l’arrivée. | Afficher l’étape métier séparément du nombre de fichiers reçus. |
| Que collecter ? | Ajoute la domiciliation à l’import et identifie la déclaration à l’export. | Précise qui produit la pièce et quoi comparer sur la facture, le colisage et le titre de transport. | Séparer la collecte client des pièces gérées par le bureau. |
| Quelle règle appliquer ? | Guide centré sur l’Algérie, listes générales. | Conseils internationaux, dont une route Chine–Algérie. | Vérifier produit, régime et destination. Ne pas généraliser un exemple chinois, européen ou américain. |

Sources de travail
- [U • UpGrowth, étapes et pièces import/export](https://www.upgrowth.dz/import-export-guide)
- [S1 • SINO, route Chine–Algérie, documents et erreurs fréquentes](https://www.sino-shipping.com/fr/fret-chine-algerie/)
- [S2 • SINO, étapes douanières et intervenants](https://www.sino-shipping.com/fr/droits-douane-depuis-chine/)
- [S3 • SINO, conformité par secteur et par mode](https://www.sino-shipping.com/fr/licences-conformite-chine/)
- [S4 • SINO, aérien](https://www.sino-shipping.com/fr/fret-aerien-depuis-chine/) et [S5 • routier](https://www.sino-shipping.com/fr/transport-routier-depuis-chine/)
- [D • Douanes algériennes, décret 23-74, art. 8 p. 7](https://douane.gov.dz/IMG/pdf/decret_executif_no_23-74_du_29_rajab_1444_correspondant_au_20_fevrier_2023.pdf#page=2)

## Matrice de collecte

Les étapes sont des repères internes. Le rôle désigne qui verse la pièce dans Transit DZ, pas son émetteur légal. Le transitaire peut toujours déposer une pièce reçue au guichet. Les modèles commerciaux sont des exemples à valider par le bureau avant utilisation réelle.

### Import de marchandises • U, S1, S2, S3

| Étape | Client | Bureau et vérification |
|---|---|---|
| 1. Domiciliation bancaire | Justificatif de domiciliation | Examiner la classification, le produit, le mode de règlement et les autorisations avant engagement. |
| 2. Commande | Pro forma si retenue, facture définitive, origine, licence ou conformité si retenues | Relire vendeur, destinataire, description, code SH et identifiants. |
| 3. Paiement documentaire | Justificatif si demandé | Identifier crédit documentaire ou remise documentaire. |
| 4. Réception des pièces d’expédition | Colisage | Joindre le titre du transporteur. Comparer colis et poids brut à périmètre et unités identiques. |
| 5. Dédouanement | Compléments éventuels | Suivre la déclaration et les contrôles. |
| 6. Droits et taxes | — | Confirmer le règlement applicable et la remise. |

### Export de marchandises • U, S2, S3

| Étape | Client | Bureau et vérification |
|---|---|---|
| 1. Facturation | Facture commerciale | Examiner le contrat, la banque et l’Incoterm. |
| 2. Origine | Justificatif d’origine CACI prévu par le modèle | Vérifier le pays destinataire et le régime d’origine. |
| 3. Guichet unique | Attestations techniques, sanitaires ou autorisation selon le produit | Vérifier les démarches auprès du guichet concerné. Aucune attestation ALGEX automatique. |
| 4. Déclaration | — | Verser la déclaration D15 citée par U. Confirmer le formulaire correspondant au régime réel. |
| 5. Expédition | Colisage | Verser le titre de transport et vérifier le départ. Ces deux pièces logistiques complètent la liste de U. |

### Import véhicule d’occasion • particulier résident • D

Le modèle vise uniquement le cas de l’article 8. Il ne couvre ni un concessionnaire ni une cession diplomatique. Vérifier séparément l’éligibilité et les textes en vigueur.
1. Identité et résidence — justificatif d’identité ou carte de résident étranger, plus certificat de résidence.
2. Propriété et immatriculation — preuve d’achat (facture ou contrat) et immatriculation étrangère ou équivalent. Comparer les VIN lisibles.
3. État et expertise — justificatif de bon fonctionnement de moins de trois mois émis par un organisme habilité du pays d’immatriculation. Le bureau rassemble le rapport de conformité de l’expert agréé par le ministère chargé des mines.
4. Dédouanement — vérifier les originaux. Ajouter un titre de fret uniquement si le véhicule voyage comme cargaison. Ce complément ne fait pas partie des six justificatifs de l’article 8.

## Règles d’adaptation

- Maritime FCL ou LCL → B/L. Aérien → LTA ou AWB. Route internationale → lettre de voiture, CMR lorsque applicable. Véhicule conduit → aucun titre de fret. Sources U, S1, S3–S5.
- Ne jamais exiger deux titres alternatifs. Express, rail, multimodal, transit douanier et admission temporaire restent à qualifier avec le professionnel. Les services de sourcing ou de stockage ne définissent pas un régime douanier.
- Les pièces conditionnelles cochées à la création entrent dans le total. Un fichier manquant côté bureau ne doit pas déclencher de relance client. Le suivi indique l’étape confirmée manuellement par le bureau.
- Les contrôles automatiques sont décrits en révision 4. Une lecture absente appelle un examen humain. Un total de 100 % mesure la réception, sans présumer de la conformité ni d’une mainlevée.
- Les anciens dossiers conservent leurs fichiers. Une ancienne pièce de fret reste visible. knowledge.js définit les modèles initiaux et bureau.js applique les adaptations métier. Revoir chaque modèle avec le bureau avant toute utilisation hors démo.

## Couverture complète de la page UpGrowth • révision 3

[Guide consulté](https://www.upgrowth.dz/import-export-guide). La copie transmise porte la date du 23 octobre 2026 et s’arrête aux documents export. La page publique affiche le 24 octobre. Les éléments ci-dessous incluent les blocs qui suivent cet extrait. Les liens annexes constituent des pistes de vérification, sans audit individuel de chaque article.

| Entrée du sommaire | Utilisation dans Transit DZ |
|---|---|
| Import | Six repères dans la matrice. Le guide associe l’Organisme algérien de l’importation au décret 25-233. Aucune transmission à une administration depuis le MVP. |
| Export | Cinq repères. Le guide rattache le guichet unique à l’Organisme algérien des exportations (25-234) et la dissolution d’ALGEX au 25-235. Contrôler les destinataires des courriers réutilisés. |
| Délégation | Identifier qui peut facturer et porter la déclaration. Un bureau de liaison sert à la représentation. La succursale engage sa maison mère. La filiale dispose d’une personnalité propre. Vérifier activité inscrite, NIF et habilitations. Pour la revente en l’état, le guide soulève une condition de participation nationale résidente de 51 %. Alerte humaine, aucun rejet automatique. |
| Documents import | Matrice ci-dessus. Une licence dépend du produit. Examiner en amont télécoms, matériel médical et véhicules selon leur régime. |
| Documents export | Séparer carte d’exportateur et certificat d’origine. Demander les justificatifs selon produit et destination. Domiciliation à examiner avec la banque. |
| Coûts indicatifs | La fiche permet de saisir des montants confirmés. Le guide évoque des droits de 0, 5, 15, 30 ou 60 %, une TVA de 9 ou 19 % et des prélèvements complémentaires possibles. Vérifier le tarif à date, l’origine, la valeur en douane et les exonérations. Aucun calcul automatique à partir du seul montant facturé. |
| Tarifs de départ | Repères commerciaux du prestataire uniquement, ci-dessous. |
| Contacts | Liens dans la fiche vers les [Douanes](https://www.douane.gov.dz/), la [CACI](https://www.caci.dz/) et le [ministère du Commerce extérieur](https://www.mcepe.gov.dz/). |

### Blocs complémentaires du guide

- FAQ et prérequis opérateur — activité inscrite au RC, NIF, banque habilitée, référence de domiciliation, autorisations sectorielles, Incoterm et lieu convenu. Le guide réserve son avis sur les modalités de délivrance de la carte d’importateur. Ne pas bloquer automatiquement le dossier.
- Codes et articles associés — distinguer le code d’activité CNRC de la position douanière à dix chiffres. La page présente notamment des exemples alimentaires, industriels et agricoles et renvoie aux chapitres 84, 85 et 87. La fiche vérifie la longueur de la position, sans valider son classement.
- Simulateur commercial — les sept lignes du devis UpGrowth donnent des minima en DZD HT. Création de l’activité import ou export 180 000 chacune, opération douanière 45 000, admission temporaire de matériel 150 000, classement tarifaire et dossier technique 30 000 chacun, origine 15 000. Ne pas utiliser ces prix comme barème officiel, prix du logiciel ou coût anticipé d’une expédition. Une prestation chiffrée ne fournit pas une checklist réglementaire.
- Implantation et diaspora — constitution EURL/SARL, filiale, siège, mandat consulaire, suivi AAPI, gestion et devis de création concernent la vie de l’entreprise. Le D-U-N-S sert au référencement éventuel par un tiers. Aucun de ces services ne déclenche une pièce systématique.
- Confidentialité — la fiche interne est exclue des réponses client et scanner. Le choix du produit ne déclenche pas automatiquement une licence. Le bureau sélectionne les pièces à l’ouverture. La migration vers le parcours du bureau conserve les pièces et consigne l’ancien jalon dans l’historique.

## Révision 5
Le traitement préparatoire des photos et PDF est local dans le navigateur. L’OCR du serveur porte sur le fichier envoyé. La production d’une copie au bureau ne change ni la pièce du dossier ni sa validation. Les statuts transport et douane restent déclaratifs. La note de suivi est interne.

## Révision 7 • Analyse intelligente
Cette version remplace la lecture limitée aux premières pages. intelligence.js lit le texte PDF page par page, applique Tesseract en français, anglais et arabe aux scans et pages très pauvres en texte, puis conserve les zones et extraits utiles. Les pourcentages affichés concernent la lecture OCR. Les types sont proposés selon les titres, avec rattachement des pages sans titre à la pièce précédente dans un même PDF. Les documents bilingues et textes arabes bénéficient de modèles OCR locaux mais la couverture des libellés arabes est partielle.

analysis-api.js gère les lots et la validation. Les champs sont normalisés par règles, notamment les unités de masse. Les valeurs multiples, absentes ou incertaines demandent une revue. Le rapprochement client et dossier est indicatif. Un même client peut avoir plusieurs dossiers. Aucun transfert automatique. Les corrections de lecture restent journalisées et ne changent pas le fichier. Les demandes de correction peuvent être personnalisées et envoyées manuellement. Les comparaisons n’attestent ni authenticité ni conformité réglementaire.

assistant.js assure l’examen des pages et l’affichage des extraits. Le contrôle avant envoi examine le contraste, les contours, l’exposition et l’orientation possible de la page affichée. Les signalements de flou et de reflets sont des indices. Les doublons peuvent être signalés dans la même session et sont vérifiés sur les fichiers du lot et du dossier. L’archivage, les permissions et le suivi manuel restent applicables.
