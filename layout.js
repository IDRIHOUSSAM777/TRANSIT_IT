// Lecture par position : libellé au-dessus de la valeur (cases), libellé à gauche de la valeur,
// colonnes de tableau, ligne TOTAL, sous-total / fret / assurance.
// Entrée : cellules {t, x0, x1, y0, y1} en coordonnées de page 0..1 (texte PDF ou mots OCR regroupés).
// Sortie : lignes « Libellé : valeur » synthétiques (relues par parse), lignes de facture et montants annexes.
const { jaro } = require('./match')
const plain = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().normalize('NFC')
// Restes de traits de tableau et ponctuation parasite laissés par l'OCR en début/fin de cellule.
const clean = s => String(s || '').replace(/(\d[.,])\s+(?=\d)/g, '$1').replace(/^[\s|\[\]{}!¦:;'"‘’“”_~=—–-]+|[\s|\[\]{}!¦;'"‘’“”_~=—–-]+$/g, '').trim()
// Libellés connus, en phrases normalisées (majuscules, sans accents ni ponctuation).
const PHRASES = {
  client: ['CONSIGNEE', 'CONSIGNEES NAME AND ADDRESS', 'CONSIGNEE NAME AND ADDRESS', 'CONSIGNEES NAME', 'CONSIGNATAIRE', 'BUYER', 'IMPORTER', 'IMPORTATEUR', 'DESTINATAIRE', 'CLIENT', 'CUSTOMER', 'ACHETEUR', 'SOLD TO', 'BILL TO', 'المستورد', 'المرسل اليه'],
  fournisseur: ['SELLER', 'SHIPPER', 'SHIPPERS NAME AND ADDRESS', 'SHIPPER NAME AND ADDRESS', 'EXPORTER', 'SHIPPER EXPORTER', 'SUPPLIER', 'VENDEUR', 'FOURNISSEUR', 'EXPEDITEUR', 'EXPORTATEUR', 'BENEFICIARY', 'SENDER', 'المورد'],
  produit: ['DESCRIPTION', 'DESCRIPTION OF GOODS', 'GOODS', 'MARCHANDISE', 'MARCHANDISES', 'DESIGNATION', 'NATURE OF GOODS', 'NATURE DES MARCHANDISES', 'NATURE DE LA MARCHANDISE', 'NATURE OF THE GOODS', 'NATURE AND QUANTITY OF GOODS', 'NATURE AND QUANTITY OF GOODS INCL DIMENSIONS OR VOLUME', 'PRODUIT', 'PRODUITS', 'COMMODITY', 'KIND OF PACKAGES DESCRIPTION OF GOODS', 'PARTICULARS OF GOODS MARKS AND EXCEPTIONS', 'DESCRIPTION DES MARCHANDISES', 'البضاعة'],
  transport: ['B/L', 'BL', 'B/L NO', 'BL NO', 'B/L NUMBER', 'BILL OF LADING NO', 'BILL OF LADING NUMBER', 'NO B/L', 'NO DE CONN', 'AWB', 'AWB NO', 'LTA', 'NO LTA', 'CMR NO'],
  'départ': ['PORT OF LOADING', 'POL', 'PORT DE CHARGEMENT', 'PORT DE DEPART', 'AIRPORT OF DEPARTURE', 'AIRPORT OF DEPARTURE ADDR OF FIRST CARRIER AND REQUESTED ROUTING', 'AEROPORT DE DEPART'],
  'arrivée': ['PORT OF DISCHARGE', 'POD', 'PORT DE DECHARGEMENT', 'PORT D ARRIVEE', 'AIRPORT OF DESTINATION', 'AEROPORT D ARRIVEE'],
  facture: ['INVOICE NO', 'INVOICE NUMBER', 'NO FACTURE', 'FACTURE NO', 'INVOICE REF', 'INVOICE REFERENCE'],
  Incoterm: ['TERMS OF DELIVERY', 'DELIVERY TERMS', 'INCOTERM', 'INCOTERMS', 'PRICE TERM', 'PRICE TERMS', 'CONDITIONS DE LIVRAISON'],
  devise: ['CURRENCY', 'DEVISE', 'MONNAIE'],
  origine: ['COUNTRY OF ORIGIN', 'ORIGIN', 'ORIGINE', 'PAYS D ORIGINE', 'MADE IN'],
  tarif: ['HS CODE', 'H S CODE', 'HS', 'CODE SH', 'NOMENCLATURE', 'POSITION TARIFAIRE', 'TARIFF CODE', 'STATISTICAL NUMBER', 'NO STATISTIQUE'],
  colis: ['NO OF PIECES', 'NO OF PIECES RCP', 'PIECES RCP', 'NUMBER OF PIECES', 'NO PIECES', 'MORCEAUX', 'CARTONS', 'CARTON', 'CTNS', 'CTN', 'PKGS', 'PACKAGES', 'NO OF PACKAGES', 'NUMBER OF PACKAGES', 'NOMBRE DE COLIS', 'NOMBRE DES COLIS', 'NBRE DE COLIS', 'NB COLIS', 'COLIS', 'QTE COLIS', 'TOTAL PACKAGES', 'TOTAL NO OF PIECES', 'NOMBRE TOTAL DE COLIS', 'عدد الطرود'],
  'quantité': ['QTY', 'QUANTITY', 'QUANTITE', 'QTE', 'PCS', 'PIECES'],
  prix: ['UNIT PRICE', 'PRIX UNITAIRE', 'PU', 'P U', 'PRICE', 'PRIX'],
  brut: ['GW', 'G W', 'GROSS WEIGHT', 'GROSS WT', 'POIDS BRUT', 'POIDS BRUT TOTAL', 'TOTAL GROSS WEIGHT', 'WEIGHT', 'POIDS', 'TOTAL WEIGHT', 'POIDS TOTAL', 'الوزن الإجمالي'],
  net: ['NW', 'N W', 'NET WEIGHT', 'NET WT', 'POIDS NET', 'POIDS NET TOTAL', 'TOTAL NET WEIGHT', 'الوزن الصافي'],
  montant: ['AMOUNT', 'TOTAL AMOUNT', 'MONTANT', 'MONTANT TOTAL', 'VALUE', 'VALEUR', 'TOTAL PRICE', 'PRIX TOTAL', 'TOTAL VALUE', 'GRAND TOTAL', 'NET A PAYER', 'TOTAL CIF', 'TOTAL FOB', 'TOTAL CFR', 'TOTAL CPT', 'TOTAL CIP', 'TOTAL DAP', 'TOTAL DDP', 'TOTAL FCA', 'TOTAL EXW'],
  notify: ['NOTIFY PARTY', 'NOTIFY', 'PARTIE A NOTIFIER', 'NOTIFY ADDRESS'],
  conteneur: ['CONTAINER', 'CONTAINER NO', 'CONTAINER NO SEAL', 'CONTAINER SEAL', 'CONTENEUR', 'NO CONTENEUR', 'CONTAINER NO SEAL NO MARKS AND NUMBERS'],
  // montants annexes d'une facture (pour vérifier la somme des lignes)
  soustotal: ['SUB TOTAL', 'SUBTOTAL', 'SUB TOTAL FOB', 'SOUS TOTAL', 'TOTAL FOB SUB'],
  fret: ['FREIGHT', 'OCEAN FREIGHT', 'AIR FREIGHT', 'FRET', 'FRAIS DE TRANSPORT'],
  assurance: ['INSURANCE', 'ASSURANCE']
}
const INDEX = new Map(), ALL = []
for (const [key, list] of Object.entries(PHRASES)) for (const p of list) { INDEX.set(p, key); ALL.push([p, key]) }
const NUMERIC = new Set(['colis', 'quantité', 'prix', 'brut', 'net', 'montant', 'soustotal', 'fret', 'assurance'])
const EXTRA = new Set(['soustotal', 'fret', 'assurance'])
const TOTAL = /^(TOTAL|TOTAUX|GRAND TOTAL|TOTAL GENERAL)\b/
// Texte de formulaire pris pour une valeur : libellé d'un autre champ, consigne d'impression, case vide
const FORM = /^(?:\d{1,2}\s+)?(?:DATE|INVOICE DATE|DATE OF ISSUE|BOOKING|ACCOUNTING|VOLUME|PLEASE|S\.?V\.?P|EXPORT REF|REFERENCES?\b|SIGNATURE|STAMP|CACHET|MARKS|MARQUES|PLACE (?:AND|OF)|LIEU|ISSUED|NOT NEGOTIABLE|HANDLING|AGENT|CARRIER|TRANSPORTEUR|METHOD|MODE D.EMBALLAGE|NATURE|SAID TO CONTAIN|N\/?A$|NIL$|-+$)|\((?:NAME|NOM)\b|\bNAME\b.*\bADDRESS\b|\bNOM\b.*\bADRESSE\b/
// en-tête de colonne sans chiffre (« Montant en DA », « Unit price USD ») : jamais une valeur
const HEAD = /^(?:MONTANT|AMOUNT|PRIX|PRICE|UNIT|QUANTIT|QTY|QTE|DESIGNATION|DESCRIPTION|TOTAL|POIDS|WEIGHT)\b[^\d]*$/
const formish = s => { const t = plain(s).trim(); return FORM.test(t) || HEAD.test(t) }
// Normalise un libellé : n° de case en tête (« 7 »), parenthèses, unités et devises en fin, ponctuation.
function normLabel(t) {
  let unit = ''
  let s = plain(clean(t)).replace(/N°|NO\./g, 'NO ').replace(/#/g, 'NO ').replace(/[’']/g, '')
  s = s.replace(/\(([^)]*)\)/g, (_, u) => { if (/^(KGS?|LBS?|T|M3|CBM|USD|EUR|DZD|PCS)$/.test(u.trim())) unit = u.trim(); return ' ' })
  s = s.replace(/^\d{1,2}\s+(?=\D)/, '').replace(/[.,:;*]+/g, ' ').replace(/\s+/g, ' ').trim()
  s = s.replace(/\s+(?:(?:IN|EN)\s+)?(KGS?|KILOS|USD|EUR|DZD|HT|TTC|M3|CBM|20\d\d)$/, (_, u) => { if (/^KG|KILOS/.test(u)) unit = 'KG'; return '' }).trim()
  return { s, unit }
}
function labelOf(t) {
  const { s, unit } = normLabel(t)
  if (!s || s.length > 70 || /\d{3,}/.test(s)) return null
  const parts = [s, ...s.split(/\s+\/\s+/).map(x => x.trim()).filter(x => x && x !== s)]
  for (const p of parts) if (INDEX.has(p)) return { key: INDEX.get(p), unit }
  // tolérance aux fautes d'OCR : « NOMBRE DE COLS », « POIDS BRUT TOTAI »
  for (const p of parts) {
    if (p.length < 5) continue
    let best = null
    for (const [ph, key] of ALL) if (Math.abs(ph.length - p.length) <= 3) { const sc = jaro(p, ph); if (sc >= .93 && (!best || sc > best.sc)) best = { key, sc } }
    if (best) return { key: best.key, unit, fuzzy: true }
  }
  return null
}
// Nombre au format libre : « 18 400.000 », « 83,800.00 », « 1.234,50 », « 1 000 ».
function num(t) {
  const m = String(t).match(/\d{1,3}(?:[ .,]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?/)
  if (!m) return null
  let s = m[0].replace(/ /g, '')
  if (/^\d{1,3}([.,])\d{3}(\1\d{3})*[.,]\d{1,3}$/.test(s) || /^\d{1,3}(,\d{3})+$/.test(s)) s = s.replace(/[.,](?=\d{3}(?:[.,]|$))/g, '')
  const n = Number(s.replace(',', '.'))
  return Number.isFinite(n) ? n : null
}
function rowsOf(cells) {
  const rows = []
  for (const c of [...cells].sort((a, b) => (a.y0 + a.y1) - (b.y0 + b.y1))) {
    const yc = (c.y0 + c.y1) / 2, h = Math.max(.004, c.y1 - c.y0), row = rows.at(-1)
    if (row && Math.abs(row.yc - yc) < Math.max(h, row.h) * .5) { row.cells.push(c); row.y1 = Math.max(row.y1, c.y1) }
    else rows.push({ yc, h, y0: c.y0, y1: c.y1, cells: [c] })
  }
  rows.forEach(r => r.cells.sort((a, b) => a.x0 - b.x0))
  return rows
}
function line(key, value, unit) {
  let v = clean(value)
  if (!v) return null
  if (NUMERIC.has(key)) {
    const n = num(v); if (n == null) return null
    if (key === 'brut' || key === 'net') {
      const u = (v.match(/\b(KGS?|TONNES?|TONS?|T|LBS?)\b/i)?.[1] || (/^(KGS?|T|TONNES?|LBS?)$/i.test(unit) ? unit : 'KG')).toUpperCase()
      return (key === 'brut' ? 'POIDS BRUT : ' : 'POIDS NET : ') + n + ' ' + u
    }
    if (EXTRA.has(key) || key === 'prix') return null
    return { colis: 'COLIS : ', 'quantité': 'QUANTITE : ', montant: 'MONTANT : ' }[key] + Math.round(n * 100) / 100
  }
  if (key === 'transport' && !/\d/.test(v)) return null
  if (key === 'produit') { v = v.replace(/^\d[\d,. ]*\s*(?:[A-Z]+\s+)?SAID TO CONTAIN:?\s*/i, '').replace(/\bSAID TO CONTAIN:?/i, '').trim(); if ((v.match(/\p{L}/gu) || []).length < 3) return null }
  return ({ notify: 'NOTIFY : ', client: 'CLIENT : ', fournisseur: 'FOURNISSEUR : ', produit: 'PRODUIT : ', transport: 'BL : ', 'départ': 'DEPART : ', 'arrivée': 'ARRIVEE : ', facture: 'FACTURE : ', origine: 'ORIGINE : ', tarif: 'POSITION TARIFAIRE : ', Incoterm: '', devise: '', conteneur: '' }[key] ?? '') + v
}
function read(cells) {
  const rows = rowsOf(cells.map(c => ({ ...c, t: clean(c.t) })).filter(c => c.t))
  rows.forEach(r => r.cells.forEach(c => { c.l = labelOf(c.t) }))
  const out = [], items = [], amounts = {}
  const isHeader = r => r.cells.filter(c => c.l).length >= 2 && r.cells.filter(c => c.l).length >= r.cells.length * .4
  rows.forEach((r, i) => {
    const labels = r.cells.filter(c => c.l)
    if (!labels.length) return
    const bound = c => { const k = r.cells.indexOf(c), p = r.cells[k - 1], n = r.cells[k + 1]; return [p ? (p.x1 + c.x0) / 2 : 0, n ? (c.x1 + n.x0) / 2 : 1] }
    const cellIn = (b, [l, rr]) => b?.cells.find(c => { const xc = (c.x0 + c.x1) / 2; return xc >= l && xc <= rr && !c.l && !TOTAL.test(plain(c.t)) && !formish(c.t) })
    // lignes sous l'en-tête, jusqu'au prochain en-tête
    const below = []
    for (const b of rows.slice(i + 1, i + 30)) { if (b.y0 - r.y1 > .35 || isHeader(b)) break; below.push(b) }
    const header = isHeader(r)
    const total = header ? below.find(b => b.cells.some(c => TOTAL.test(plain(c.t)) && !EXTRA.has(c.l?.key))) : null
    const stop = below.findIndex(b => b === total || b.cells.some(c => EXTRA.has(c.l?.key)))
    const data = below.slice(0, stop < 0 ? below.length : stop).filter(b => !b.cells.every(c => c.l))
    const near = below.filter(b => b.y0 - r.y1 < .07)
    const cols = {}
    for (const c of labels) {
      const key = c.l.key, bd = bound(c); cols[key] = bd
      let hit = null
      // libellé à gauche, valeur à droite (« TOTAL CIF USD | 54,529.00 », « Sub-total FOB | 51,524.00 »)
      const k = r.cells.indexOf(c), right = r.cells[k + 1]
      if (!header && right && !right.l && !formish(right.t)) hit = right
      else if (NUMERIC.has(key) && header && data.filter(b => num(cellIn(b, bd)?.t ?? '') != null).length >= 2) hit = total ? cellIn(total, bd) : null // vrai tableau : seule la ligne TOTAL compte
      else hit = (NUMERIC.has(key) && total ? [total] : near).map(b => cellIn(b, bd)).find(Boolean)
      if (!hit) continue
      if (EXTRA.has(key)) { const n = num(hit.t); if (n != null && amounts[key] == null) amounts[key] = n; continue }
      const text = line(key, hit.t, c.l.unit)
      if (text) out.push({ text, key, box: [Math.min(c.x0, hit.x0), c.y0, Math.max(c.x1, hit.x1), hit.y1], label: c.t + ' → ' + hit.t })
    }
    // lignes de facture : quantité × prix = montant (colonne « Total » d'un tableau = montant)
    if (header) {
      const tcol = r.cells.find(c => !c.l && /^TOTAL\b/.test(normLabel(c.t).s))
      const acol = cols.montant || (tcol && bound(tcol)), qcol = cols['quantité'] || cols.colis
      if (acol && qcol && data.length >= 2)
        for (const b of data) {
          const a = num(cellIn(b, acol)?.t ?? ''), q = num(cellIn(b, qcol)?.t ?? ''), p = cols.prix && num(cellIn(b, cols.prix)?.t ?? '')
          if (a != null) items.push({ q, p, a, text: b.cells.map(c => c.t).join(' ').slice(0, 120) })
        }
    }
  })
  return { lines: out, items, amounts }
}
module.exports = { read, num, labelOf, rowsOf, clean, formish }
