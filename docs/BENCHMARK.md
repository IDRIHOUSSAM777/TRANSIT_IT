# Mesures de lecture et de contrôle

Ce document publie les mesures du moteur de lecture, y compris ses échecs. Transit est un prototype : ces chiffres servent à savoir où il en est, pas à le présenter comme fini.

## Méthode

- **Données synthétiques.** Nous n'avons pas encore accès à de vrais dossiers de transitaires. Les formulaires de test sont dessinés par nous (`tests/benchmark/forms.js`), avec des sociétés, numéros et montants fictifs. Certains contiennent des erreurs plantées (écart de colis, ligne de facture fausse, VIN erroné…).
- **Trois qualités de numérisation.** Scan propre à 200 dpi ; photo à 150 dpi penchée et mal éclairée ; scan flou à 100 dpi.
- **Règles générales uniquement.** Le moteur ne contient aucune valeur tirée des documents de test. Chaque correction traite une classe de problème (chiffres alignés à droite dans un tableau, confusions de caractères de l'OCR, bordures colorées, ligne de total sans le mot « TOTAL »…).
- **Documents jamais vus.** Pour limiter le sur-apprentissage, le moteur est aussi mesuré sur des documents publics qu'il n'a jamais vus, en un seul passage, avec les valeurs attendues fixées avant le passage.

Relancer la mesure : `npm run benchmark` (environ 5 minutes, à lancer seul sur la machine ; le générateur utilise des polices de macOS).

## Résultats (19/12/2026)

### Formulaires de test, scan à 200 dpi

| Jeu | Valeurs lues justes | Erreurs plantées détectées | Fausses alertes |
|---|---|---|---|
| 9 dossiers, 26 pièces | 83 / 94 | 7 / 7 | 3 |

### Qualités dégradées (4 premiers dossiers ; lignes 150 et 100 dpi mesurées avant les dernières corrections)

| Qualité | Valeurs lues justes | Erreurs plantées détectées |
|---|---|---|
| Scan 200 dpi | 44 / 47 | 5 / 5 |
| Photo 150 dpi penchée | 32 / 47 | 3 / 5 |
| Scan flou 100 dpi | 12 / 47 | 0 / 5 |

### Documents publics jamais vus (un seul passage)

Quatre exemples publiés par des transporteurs ou des organismes (connaissements, liste de colisage, facture commerciale) : **10 valeurs justes sur 25**. Le type de pièce est reconnu 3 fois sur 4. Les documents eux-mêmes ne sont pas inclus dans ce dépôt ; ils sont accessibles en ligne :

- [Sample Bill of Lading, Land Transport Authority (Singapour)](https://onemotoring.lta.gov.sg/content/dam/onemotoring/Selling%20%26%20Deregistering/pdf/SampleBL(label).pdf)
- [Sample Bill of Lading, Union Pacific](https://www.up.com/content/dam/upcom/migration/uprr/suppliers/documents/up-pdf-nativedocs/pdf-up-supply-sample-bol.pdf)
- [Packing list template, Cleverence](https://www.cleverence.com/inventory/files/packing-list-template/packing-list-template.pdf)
- [Commercial invoice sample, Schenker](https://www.ismrm.org/07/tech/Schenker%20Commercial%20Invoice.pdf)

## Ce que ces chiffres veulent dire

- Sur des mises en page proches de celles que nous avons testées, la lecture est utilisable et les contrôles croisés détectent les erreurs plantées.
- Sur des mises en page nouvelles, la lecture baisse nettement. Il arrive aussi qu'une valeur soit mal lue au lieu d'être absente.
- Les poids en livres (lbs) ne sont pas encore convertis en kilogrammes.
- C'est pourquoi l'interface montre chaque valeur avec sa ligne source, signale les valeurs clés introuvables pour un contrôle manuel, et laisse toujours la décision au transitaire.

## Prochaine étape

Mesurer et améliorer la lecture sur de vrais documents de transitaires, anonymisés et utilisés avec leur accord : d'abord en étendant les règles aux mises en page courantes, puis, avec assez de documents annotés, en entraînant un modèle d'extraction.
