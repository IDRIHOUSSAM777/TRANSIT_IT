// Familles de marchandises courantes à l'import/export algérien.
// hs : débuts de position tarifaire acceptés (SH, 4 chiffres). kg : poids brut plausible par colis [min, max].
// words : mots-clés FR / EN / AR (sans accents, majuscules pour le latin). proto : phrase de référence pour le modèle local.
const families = [
  { id: 'volaille', label: 'Volailles et viandes de volaille', hs: ['0207', '0105', '1602'], kg: [4, 35], words: ['POULET', 'CHICKEN', 'POULTRY', 'VOLAILLE', 'DINDE', 'TURKEY MEAT', 'DUCK', 'CANARD', 'دجاج', 'دواجن'], proto: 'poulet volaille congelée frozen chicken poultry دجاج' },
  { id: 'viande', label: 'Viandes bovines et ovines', hs: ['0201', '0202', '0204', '0206'], kg: [5, 40], words: ['BOEUF', 'BEEF', 'BOVINE', 'VIANDE', 'MEAT', 'MOUTON', 'MUTTON', 'LAMB', 'AGNEAU', 'لحم'], proto: 'viande bovine congelée frozen beef meat لحم' },
  { id: 'poisson', label: 'Poissons et produits de la mer', hs: ['0302', '0303', '0304', '0306', '0307', '1604'], kg: [3, 35], words: ['POISSON', 'FISH', 'SARDINE', 'THON', 'TUNA', 'CREVETTE', 'SHRIMP', 'MERLU', 'HAKE', 'سمك'], proto: 'poisson congelé frozen fish seafood سمك' },
  { id: 'lait', label: 'Lait et produits laitiers', hs: ['0401', '0402', '0404', '0405', '0406'], kg: [10, 1100], words: ['LAIT', 'MILK', 'POUDRE DE LAIT', 'FROMAGE', 'CHEESE', 'BEURRE', 'BUTTER', 'حليب'], proto: 'lait en poudre milk powder dairy حليب' },
  { id: 'cereales', label: 'Céréales et farines', hs: ['1001', '1003', '1005', '1006', '1101', '1102'], kg: [20, 1100], words: ['BLE', 'WHEAT', 'MAIS', 'CORN', 'MAIZE', 'ORGE', 'BARLEY', 'RIZ', 'RICE', 'FARINE', 'FLOUR', 'قمح', 'شعير', 'ذرة'], proto: 'blé céréales wheat grain flour قمح' },
  { id: 'sucre', label: 'Sucre', hs: ['1701', '1702'], kg: [20, 1100], words: ['SUCRE', 'SUGAR', 'سكر'], proto: 'sucre blanc raw sugar سكر' },
  { id: 'huile', label: 'Huiles végétales', hs: ['1507', '1508', '1509', '1511', '1512', '1515', '1517'], kg: [5, 1100], words: ['HUILE', 'OIL', 'SOJA', 'SOYBEAN', 'TOURNESOL', 'SUNFLOWER', 'PALM', 'زيت'], proto: 'huile végétale soja vegetable sunflower oil زيت' },
  { id: 'cafe', label: 'Café, thé et épices', hs: ['0901', '0902', '0904', '0906', '0908', '0909', '0910'], kg: [5, 80], words: ['CAFE', 'COFFEE', 'THE VERT', 'TEA', 'EPICE', 'SPICE', 'POIVRE', 'PEPPER', 'قهوة', 'شاي'], proto: 'café vert coffee beans tea قهوة' },
  { id: 'fruits', label: 'Fruits et légumes', hs: ['07', '08', '2008', '2009'], kg: [3, 40], words: ['BANANE', 'BANANA', 'POMME', 'APPLE', 'ORANGE', 'DATTE', 'DATES', 'FRUIT', 'LEGUME', 'VEGETABLE', 'POMME DE TERRE', 'POTATO', 'AIL', 'GARLIC', 'تمر', 'فواكه', 'خضر'], proto: 'fruits frais dattes bananes fresh fruit vegetables تمر' },
  { id: 'pharma', label: 'Médicaments', hs: ['3002', '3003', '3004'], kg: [1, 60], words: ['MEDICAMENT', 'MEDICINE', 'PHARMACEUTI', 'COMPRIME', 'TABLET', 'VACCIN', 'VACCINE', 'SIROP', 'دواء', 'أدوية'], proto: 'médicaments comprimés pharmaceutical medicines دواء' },
  { id: 'medical', label: 'Dispositifs médicaux', hs: ['9018', '9019', '9021', '9022', '3005', '3006', '4015'], kg: [0.5, 300], words: ['SERINGUE', 'SYRINGE', 'GANT', 'GLOVES', 'CATHETER', 'COMPRESSE', 'BANDAGE', 'MEDICAL', 'MEDICAUX', 'SCANNER', 'ECHOGRAPH', 'IMPLANT', 'MONITEUR', 'معدات طبية'], proto: 'dispositifs médicaux seringues medical devices equipment' },
  { id: 'cosmetique', label: 'Cosmétiques et hygiène', hs: ['3303', '3304', '3305', '3306', '3307', '3401'], kg: [1, 40], words: ['COSMETI', 'SHAMPOO', 'SHAMPOING', 'PARFUM', 'PERFUME', 'CREME', 'CREAM', 'SAVON', 'SOAP', 'DENTIFRICE', 'مستحضرات تجميل'], proto: 'cosmétiques crème shampooing cosmetics perfume' },
  { id: 'telephone', label: 'Téléphones et télécoms', hs: ['8517'], kg: [2, 30], words: ['SMARTPHONE', 'TELEPHONE', 'PHONE', 'MOBILE', 'ROUTEUR', 'ROUTER', 'MODEM', 'هاتف', 'هواتف'], proto: 'téléphones mobiles smartphones mobile phones هاتف' },
  { id: 'informatique', label: 'Informatique', hs: ['8471', '8473', '8528'], kg: [1, 60], words: ['ORDINATEUR', 'COMPUTER', 'LAPTOP', 'PORTABLE', 'SERVEUR', 'SERVER', 'ECRAN', 'MONITOR', 'IMPRIMANTE', 'PRINTER', 'حاسوب'], proto: 'ordinateurs portables computers laptops' },
  { id: 'electromenager', label: 'Électroménager', hs: ['8415', '8418', '8450', '8516', '8509'], kg: [3, 150], words: ['REFRIGERATEUR', 'REFRIGERATOR', 'FRIDGE', 'CLIMATISEUR', 'AIR CONDITIONER', 'LAVE', 'WASHING MACHINE', 'FOUR', 'OVEN', 'CUISINIERE', 'ثلاجة', 'مكيف'], proto: 'électroménager réfrigérateurs climatiseurs home appliances' },
  { id: 'pieces_auto', label: 'Pièces détachées automobiles', hs: ['8708', '8409', '8483', '8511', '8512', '4011', '8421'], kg: [1, 600], words: ['PIECES DETACHEES', 'PIECE DETACHEE', 'SPARE PARTS', 'AUTO PARTS', 'CAR PARTS', 'FREIN', 'BRAKE', 'FILTRE', 'FILTER', 'AMORTISSEUR', 'SHOCK ABSORBER', 'EMBRAYAGE', 'CLUTCH', 'PNEU', 'TYRE', 'TIRE', 'قطع غيار'], proto: 'pièces détachées automobiles car spare parts قطع غيار' },
  { id: 'vehicule', label: 'Véhicules', hs: ['8701', '8702', '8703', '8704', '8711'], kg: [100, 40000], words: ['VEHICULE', 'VEHICLE', 'VOITURE', 'CAR ', 'CAMION', 'TRUCK', 'TRACTEUR', 'TRACTOR', 'MOTO', 'سيارة'], proto: 'véhicule de tourisme voiture passenger car vehicle سيارة' },
  { id: 'machines', label: 'Machines et équipements industriels', hs: ['84', '85'], kg: [5, 40000], words: ['MACHINE', 'MACHINERY', 'EQUIPEMENT', 'EQUIPMENT', 'POMPE', 'PUMP', 'MOTEUR', 'ENGINE', 'MOTOR', 'COMPRESSEUR', 'GENERATEUR', 'GENERATOR', 'آلة', 'معدات'], proto: 'machines industrielles équipements industrial machinery equipment' },
  { id: 'textile', label: 'Textile et habillement', hs: ['50', '51', '52', '53', '54', '55', '56', '58', '60', '61', '62', '63', '64'], kg: [2, 60], words: ['TEXTILE', 'TISSU', 'FABRIC', 'VETEMENT', 'GARMENT', 'CLOTHING', 'T-SHIRT', 'CHEMISE', 'SHIRT', 'CHAUSSURE', 'SHOES', 'FOOTWEAR', 'COTON', 'COTTON', 'ملابس', 'قماش'], proto: 'textile vêtements tissus garments clothing fabric ملابس' },
  { id: 'acier', label: 'Fer, acier et métaux', hs: ['72', '73', '74', '76'], kg: [20, 30000], words: ['ACIER', 'STEEL', 'FER', 'IRON', 'TUBE', 'PIPE', 'ROND A BETON', 'REBAR', 'ALUMINIUM', 'CUIVRE', 'COPPER', 'حديد', 'فولاذ'], proto: 'tubes en acier fer à béton steel pipes iron حديد' },
  { id: 'plastique', label: 'Plastiques et caoutchouc', hs: ['39', '40'], kg: [5, 1500], words: ['PLASTIQUE', 'PLASTIC', 'POLYETHYLENE', 'POLYPROPYLENE', 'PVC', 'GRANULE', 'RESINE', 'RESIN', 'CAOUTCHOUC', 'RUBBER', 'بلاستيك'], proto: 'granulés plastique polyéthylène plastic resin' },
  { id: 'bois_papier', label: 'Bois, papier et carton', hs: ['44', '47', '48'], kg: [5, 30000], words: ['BOIS', 'WOOD', 'TIMBER', 'PAPIER', 'PAPER', 'CARTON', 'CARDBOARD', 'خشب', 'ورق'], proto: 'bois sciés papier carton wood timber paper' },
  { id: 'materiaux', label: 'Matériaux de construction', hs: ['25', '68', '69', '70'], kg: [10, 30000], words: ['CIMENT', 'CEMENT', 'CARRELAGE', 'TILES', 'CERAMIQUE', 'CERAMIC', 'VERRE', 'GLASS', 'PLATRE', 'GYPSUM', 'إسمنت'], proto: 'ciment carrelage céramique cement tiles construction materials' },
  { id: 'chimie', label: 'Produits chimiques et engrais', hs: ['28', '29', '31', '32', '34', '38'], kg: [5, 1500], words: ['CHIMIQUE', 'CHEMICAL', 'ENGRAIS', 'FERTILIZER', 'UREE', 'UREA', 'PEINTURE', 'PAINT', 'DETERGENT', 'SOLVANT', 'SOLVENT', 'أسمدة'], proto: 'produits chimiques engrais chemicals fertilizer paint' },
  { id: 'jouets', label: 'Jouets et articles de sport', hs: ['9503', '9504', '9506'], kg: [1, 40], words: ['JOUET', 'TOY', 'POUPEE', 'DOLL', 'BALLON', 'BALL', 'SPORT', 'ألعاب'], proto: 'jouets pour enfants toys games' },
  { id: 'meubles', label: 'Meubles', hs: ['9401', '9403', '9404'], kg: [3, 200], words: ['MEUBLE', 'FURNITURE', 'CHAISE', 'CHAIR', 'TABLE', 'MATELAS', 'MATTRESS', 'أثاث'], proto: 'meubles chaises tables furniture' }
]
const plain = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().normalize('NFC')
// Recherche par mots-clés (sans modèle) : renvoie la famille la plus citée, ou null.
function byWords(text) {
  const t = ' ' + plain(text).replace(/[^\p{L}\d]+/gu, ' ') + ' '
  let best = null
  for (const f of families) {
    let n = f.words.filter(w => t.includes(' ' + w) || (/^[؀-ۿ]/.test(w) && t.includes(w))).length // « CAR  » : mot entier, pas « CARTONS »
    if (n && (!best || n > best.n)) best = { f, n }
  }
  return best ? best.f : null
}
const byId = id => families.find(f => f.id === id) || null
// Une position tarifaire est compatible si elle commence par l'un des préfixes SH de la famille.
const tariffOk = (f, code) => { const c = String(code || '').replace(/\D/g, ''); return c.length < 2 || f.hs.some(h => c.startsWith(h)) }
module.exports = { families, byWords, byId, tariffOk }
