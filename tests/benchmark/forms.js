// Formulaires « réalistes » dessinés par nous (aucune copie de modèle existant) : grilles denses,
// petits caractères, police machine, fond tramé, tampons, signatures, filigrane.
// Tous les noms, numéros et montants sont fictifs.
const APP = process.cwd()
const req = m => require(require.resolve(m, { paths: [APP] }))
const { createCanvas, GlobalFonts } = req('@napi-rs/canvas')
const F = '/System/Library/Fonts/Supplemental/'
GlobalFonts.registerFromPath(F + 'Arial Unicode.ttf', 'Sans')
GlobalFonts.registerFromPath(F + 'Courier New Bold.ttf', 'Mono')
GlobalFonts.registerFromPath(F + 'Times New Roman Bold.ttf', 'Serif')
const W = 2480, H = 3508 // A4 à 300 dpi
const key = s => [...s].reduce((a, ch, i) => a + 2 ** i * (isNaN(+ch) ? '0123456789A_BCDEFGHIJK_LMNOPQRSTU_VWXYZ'.indexOf(ch) : +ch), 0) % 11 % 10
const money = n => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const frMoney = n => n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/ /g, ' ')

function page(tint, lines) {
  const c = createCanvas(W, H), g = c.getContext('2d')
  g.fillStyle = tint || '#ffffff'; g.fillRect(0, 0, W, H)
  if (lines) { g.strokeStyle = lines; g.lineWidth = 1.5; for (let i = -H; i < W; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + H, H); g.stroke() } }
  return { c, g }
}
function cell(g, x, y, w, h, label, value, o = {}) {
  g.strokeStyle = o.stroke || '#222'; g.lineWidth = 3; g.strokeRect(x, y, w, h)
  if (label) { g.fillStyle = o.labelColor || '#333'; g.font = (o.ls || 24) + 'px Sans'; wrap(g, label, x + 10, y + 30, w - 20, (o.ls || 24) * 1.15, 2) }
  if (value != null) {
    g.fillStyle = o.color || '#111'; const s = o.size || 34; g.font = s + 'px ' + (o.font || 'Mono')
    String(value).split('\n').forEach((l, i) => {
      const tw = g.measureText(l).width, tx = o.align === 'right' ? x + w - 14 - tw : x + 14
      g.fillText(l, tx, y + (label ? (o.vy || 88) : 48) + i * s * 1.25)
    })
  }
}
function wrap(g, text, x, y, w, lh, max) {
  let line = '', n = 0
  for (const word of text.split(' ')) { const t = line ? line + ' ' + word : word; if (g.measureText(t).width > w && line) { g.fillText(line, x, y + n * lh); n++; line = word; if (n >= max) return } else line = t }
  g.fillText(line, x, y + n * lh)
}
function stamp(g, x, y, r, color, top, mid, rot = -0.2) {
  g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = .62; g.strokeStyle = color; g.fillStyle = color
  g.lineWidth = 7; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, r - 22, 0, 7); g.stroke()
  g.font = 'bold 34px Sans'; g.textAlign = 'center'; g.fillText(top, 0, -18); g.font = 'bold 44px Sans'; g.fillText(mid, 0, 34); g.restore()
}
function signature(g, x, y, color = '#1b2a7a') {
  g.save(); g.strokeStyle = color; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y)
  for (let i = 0; i < 9; i++) g.bezierCurveTo(x + i * 38 + 20, y - 70 + (i % 3) * 30, x + i * 38 + 40, y + 50 - (i % 2) * 60, x + (i + 1) * 38, y + ((i * 7) % 5) * 6)
  g.stroke(); g.restore()
}
function watermark(g, text) { g.save(); g.translate(W / 2, H * .42); g.rotate(-.5); g.globalAlpha = .1; g.fillStyle = '#000'; g.font = 'bold 330px Serif'; g.textAlign = 'center'; g.fillText(text, 0, 0); g.restore() }
function table(g, x, y, cols, rows, o = {}) {
  const rh = o.rh || 62, total = cols.reduce((a, c) => a + c[1], 0)
  rows.forEach((r, ri) => {
    let cx = x
    r.forEach((v, i) => {
      const w = cols[i][1]; g.strokeStyle = '#222'; g.lineWidth = 2.5; g.strokeRect(cx, y, w, rh)
      const head = ri === 0, bold = head || (o.boldLast && ri === rows.length - 1)
      g.fillStyle = '#111'; g.font = (head ? '24px Sans' : (bold ? 'bold ' : '') + '30px Mono')
      const s = String(v), tw = g.measureText(s).width
      g.fillText(s, cols[i][2] === 'r' && !head ? cx + w - 12 - tw : cx + 10, y + rh / 2 + 11)
      cx += w
    })
    y += rh
  })
  return y
}

// ---------- R1 : import maritime, facture CIF à 12 lignes, liste de colisage, B/L dense ----------
const R1lines = [
  ['Electric kettle 1.7L stainless', '8516.71', 600, 6.80, 50], ['Blender 1.5L 600W', '8509.40', 480, 11.20, 40],
  ['Toaster 2-slice', '8516.72', 360, 9.40, 30], ['Sandwich maker', '8516.79', 360, 8.90, 30],
  ['Hair dryer 2000W', '8516.31', 720, 7.60, 60], ['Steam iron 2200W', '8516.40', 600, 8.30, 50],
  ['Electric fan 16 inch', '8414.51', 240, 18.50, 80, 4640.00], // erreur plantée : 240 x 18,50 = 4 440,00
  ['Rice cooker 1.8L', '8516.60', 300, 14.20, 50], ['Coffee maker 12 cups', '8516.71', 240, 16.40, 40],
  ['Hand mixer 300W', '8509.40', 480, 7.10, 40], ['Juicer 400W', '8509.40', 240, 15.60, 40],
  ['Vacuum cleaner 1400W', '8508.11', 120, 42.00, 120]]
const R1 = (() => {
  const items = R1lines.map(([d, hs, q, p, ctn, wrong]) => ({ d, hs, q, p, ctn, a: wrong ?? +(q * p).toFixed(2) }))
  const fob = +items.reduce((s, i) => s + i.a, 0).toFixed(2), freight = 2850, ins = 155, cif = +(fob + freight + ins).toFixed(2)
  const ctn = items.reduce((s, i) => s + i.ctn, 0), gw = 8120, nw = 7240
  const base = 'TCLU481207', cont = base + key(base)
  return { items, fob, freight, ins, cif, ctn, gw, nw, cont, words: 'FIFTY FOUR THOUSAND FIVE HUNDRED TWENTY NINE' }
})()

function R1invoice() {
  const { c, g } = page()
  g.fillStyle = '#0d2b52'; g.font = 'bold 64px Serif'; g.fillText('GUANGZHOU HEXIN TRADING CO., LTD.', 120, 180)
  g.font = '28px Sans'; g.fillStyle = '#333'; g.fillText('Room 1802, Tianhe Business Tower, Guangzhou 510620, P.R. China  ·  Tel +86 20 0000 0000', 120, 230)
  g.fillStyle = '#111'; g.font = 'bold 72px Serif'; g.textAlign = 'center'; g.fillText('COMMERCIAL INVOICE', W / 2, 360); g.textAlign = 'left'
  cell(g, 120, 410, 1120, 250, 'Buyer / Importer', 'SARL EL BARAKA DISTRIBUTION\nZone d\'activite, Setif 19000, Algeria\nNIF 000519012345678')
  cell(g, 1240, 410, 560, 125, 'Invoice No.', 'HX-INV-26-1187'); cell(g, 1800, 410, 560, 125, 'Date', '03 NOV 2026')
  cell(g, 1240, 535, 560, 125, 'Terms of delivery', 'CIF ALGIERS'); cell(g, 1800, 535, 560, 125, 'Payment', 'L/C AT SIGHT')
  cell(g, 120, 660, 1120, 125, 'Port of loading', 'NANSHA, CHINA'); cell(g, 1240, 660, 1120, 125, 'Port of discharge', 'ALGIERS, ALGERIA')
  const rows = [['No.', 'Description of goods', 'H.S. Code', 'Qty (pcs)', 'Unit price USD', 'Amount USD']]
  R1.items.forEach((i, n) => rows.push([n + 1, i.d, i.hs, i.q.toLocaleString('en-US'), money(i.p), money(i.a)]))
  let y = table(g, 120, 840, [['n', 90], ['d', 900, 'l'], ['h', 250], ['q', 260, 'r'], ['p', 320, 'r'], ['a', 420, 'r']], rows)
  y = table(g, 120 + 1500, y + 10, [['l', 320], ['v', 420, 'r']], [['', ''], ['Sub-total FOB', money(R1.fob)], ['Ocean freight', money(R1.freight)], ['Insurance', money(R1.ins)], ['TOTAL CIF USD', money(R1.cif)]], { boldLast: true })
  g.font = '30px Mono'; g.fillStyle = '#111'
  g.fillText('SAY TOTAL US DOLLARS ' + R1.words, 120, y + 70); g.fillText('ONLY.', 120, y + 110)
  cell(g, 120, y + 160, 740, 125, 'Total packages', R1.ctn + ' CARTONS'); cell(g, 860, y + 160, 750, 125, 'Gross weight', money(R1.gw) + ' KGS'); cell(g, 1610, y + 160, 750, 125, 'Net weight', money(R1.nw) + ' KGS')
  g.font = '28px Sans'; g.fillText('We hereby certify that the goods are of Chinese origin and the particulars above are true and correct.', 120, y + 360)
  stamp(g, 1900, y + 560, 190, '#c0262d', 'HEXIN TRADING', 'GUANGZHOU'); signature(g, 1700, y + 600)
  return c
}
function R1packing() {
  const { c, g } = page()
  g.fillStyle = '#0d2b52'; g.font = 'bold 64px Serif'; g.fillText('GUANGZHOU HEXIN TRADING CO., LTD.', 120, 180)
  g.fillStyle = '#111'; g.font = 'bold 72px Serif'; g.textAlign = 'center'; g.fillText('PACKING LIST', W / 2, 330); g.textAlign = 'left'
  cell(g, 120, 380, 1120, 200, 'Consignee', 'SARL EL BARAKA DISTRIBUTION\nSetif, Algeria'); cell(g, 1240, 380, 1120, 100, 'Invoice ref.', 'HX-INV-26-1187', { vy: 74 })
  cell(g, 1240, 480, 1120, 100, 'Container / Seal', R1.cont + ' / HX884120', { vy: 74 })
  let tn = 0, tg = 0, tc = 0
  const rows = [['No.', 'Description', 'Ctns', 'N.W. (kg)', 'G.W. (kg)', 'CBM']]
  R1.items.forEach((i, n) => {
    const nw = Math.round(R1.nw * i.ctn / R1.ctn), gw = Math.round(R1.gw * i.ctn / R1.ctn), cbm = +(41.6 * i.ctn / R1.ctn).toFixed(2)
    tn += nw; tg += gw; tc += cbm; rows.push([n + 1, i.d, i.ctn, money(nw), money(gw), cbm.toFixed(2)])
  })
  rows.push(['', 'TOTAL', R1.ctn, money(tn), money(tg), tc.toFixed(2)])
  const y = table(g, 120, 640, [['n', 90], ['d', 900], ['c', 240, 'r'], ['nw', 360, 'r'], ['gw', 360, 'r'], ['cbm', 290, 'r']], rows, { boldLast: true })
  g.font = '30px Mono'; g.fillStyle = '#111'; g.fillText('SAY TOTAL SIX HUNDRED THIRTY (630) CARTONS ONLY.', 120, y + 80)
  g.fillText('Marks: EL BARAKA / ALGIERS / C/NO. 1-630 / MADE IN CHINA', 120, y + 130)
  stamp(g, 1950, y + 360, 170, '#c0262d', 'HEXIN TRADING', 'GUANGZHOU', .15); signature(g, 1680, y + 380)
  R1.packTotals = { nw: tn, gw: tg }
  return c
}
function R1bl() {
  const { c, g } = page('#eef4fb', '#dbe7f4')
  g.fillStyle = '#0d2b52'; g.font = 'bold 66px Serif'; g.fillText('ATLAS OCEAN LINES', 120, 190)
  g.font = 'bold 40px Sans'; g.fillText('BILL OF LADING FOR OCEAN TRANSPORT OR MULTIMODAL TRANSPORT', 1080, 150)
  cell(g, 1080, 190, 640, 110, 'B/L No.', 'ATLS26GZ0451', { vy: 82 }); cell(g, 1720, 190, 640, 110, 'Booking No.', '7712045', { vy: 82 })
  cell(g, 120, 330, 1180, 230, 'Shipper', 'GUANGZHOU HEXIN TRADING CO., LTD.\nRoom 1802 Tianhe Business Tower\nGuangzhou, China')
  cell(g, 1300, 330, 1060, 230, 'Export references', 'HX-INV-26-1187\nL/C NO. 0026LC88127')
  cell(g, 120, 560, 1180, 230, 'Consignee (negotiable only if consigned "to order")', 'TO ORDER OF BANQUE EXTERIEURE\nD\'ALGERIE, AGENCE SETIF')
  cell(g, 1300, 560, 1060, 230, 'Notify party', 'SARL EL BARAKA DISTRIBUTION\nSetif, Algeria\nNIF 000519012345678')
  cell(g, 120, 790, 590, 120, 'Vessel', 'ATLAS STAR'); cell(g, 710, 790, 590, 120, 'Voyage No.', '612W')
  cell(g, 1300, 790, 1060, 120, 'Place of receipt', 'GUANGZHOU CY')
  cell(g, 120, 910, 590, 120, 'Port of loading', 'NANSHA'); cell(g, 710, 910, 590, 120, 'Port of discharge', 'ALGIERS')
  cell(g, 1300, 910, 1060, 120, 'Place of delivery', 'ALGIERS CY')
  g.fillStyle = '#0d2b52'; g.font = 'bold 34px Sans'; g.textAlign = 'center'; g.fillText('PARTICULARS FURNISHED BY SHIPPER', W / 2, 1080); g.textAlign = 'left'
  cell(g, 120, 1100, 640, 760, 'Container No. / Seal No. / Marks and Numbers', R1.cont + '\nSEAL HX884120\n40HC\n\nEL BARAKA\nALGIERS\nC/NO. 1-630')
  cell(g, 760, 1100, 300, 760, 'No. of packages', '603\nCARTONS', { align: 'right' })
  cell(g, 1060, 1100, 760, 760, 'Kind of packages; description of goods', 'SAID TO CONTAIN:\nHOUSEHOLD ELECTRICAL\nAPPLIANCES\n\nHS CODE: 8516 / 8509\nFREIGHT PREPAID\nSHIPPER\'S LOAD, STOW\nAND COUNT')
  cell(g, 1820, 1100, 300, 760, 'Gross weight', money(R1.gw) + '\nKGS', { size: 30 }); cell(g, 2120, 1100, 240, 760, 'Measurement', '41.600\nCBM', { size: 30 })
  cell(g, 120, 1860, 1240, 130, 'Freight & charges', 'AS ARRANGED'); cell(g, 1360, 1860, 1000, 130, 'Number of original B(s)/L', 'THREE (3)')
  cell(g, 120, 1990, 1240, 130, 'Place and date of issue', 'GUANGZHOU, 08 NOV 2026'); cell(g, 1360, 1990, 1000, 130, 'Shipped on board date', '08 NOV 2026')
  g.font = '22px Sans'; g.fillStyle = '#333'
  for (let i = 0; i < 14; i++) g.fillText('RECEIVED by the Carrier in apparent good order and condition unless otherwise noted the total number of containers or other packages or units indicated...', 120, 2190 + i * 30)
  watermark(g, 'ORIGINAL'); stamp(g, 1950, 2780, 200, '#1d3f9a', 'SHIPPED ON BOARD', '08 NOV 2026', -.25); signature(g, 1600, 2900)
  return c
}

// ---------- R2 : import aérien, facture en euros, LTA format IATA ----------
const R2 = { items: [['Disposable syringe 5 ml sterile', 'BOX/100', 400, 4.20], ['Nitrile examination gloves M', 'BOX/100', 600, 3.10], ['IV cannula 20G', 'BOX/50', 300, 9.80], ['Blood glucose test strips', 'BOX/50', 500, 6.40], ['Surgical face mask 3-ply', 'BOX/50', 800, 1.95], ['Gauze swab 10x10 cm', 'PACK/100', 450, 2.60]].map(([d, u, q, p]) => ({ d, u, q, p, a: +(q * p).toFixed(2) })), pcs: 18, gw: 468, nw: 402 }
R2.total = +R2.items.reduce((s, i) => s + i.a, 0).toFixed(2)
function R2invoice() {
  const { c, g } = page()
  g.fillStyle = '#123'; g.font = 'bold 60px Serif'; g.fillText('MEDITEC DIAGNOSTICS GMBH', 120, 180)
  g.font = '28px Sans'; g.fillText('Hafenstrasse 12, 20457 Hamburg, Germany · VAT DE000000000', 120, 230)
  g.font = 'bold 66px Serif'; g.fillText('INVOICE', 120, 360)
  cell(g, 120, 400, 1120, 240, 'Bill to', 'EURL SANTE PLUS\nCite des Oliviers, Annaba 23000\nAlgeria - NIF 000723009876543')
  cell(g, 1240, 400, 560, 120, 'Invoice number', 'MD-2026-4471'); cell(g, 1800, 400, 560, 120, 'Invoice date', '21.11.2026')
  cell(g, 1240, 520, 560, 120, 'Incoterms 2020', 'CPT ALGIERS'); cell(g, 1800, 520, 560, 120, 'Currency', 'EUR')
  const rows = [['Pos', 'Description', 'Unit', 'Quantity', 'Unit price', 'Total EUR']]
  R2.items.forEach((i, n) => rows.push([n + 1, i.d, i.u, i.q, money(i.p), money(i.a)]))
  rows.push(['', 'TOTAL AMOUNT', '', '', '', money(R2.total)])
  const y = table(g, 120, 720, [['n', 90], ['d', 900], ['u', 260], ['q', 260, 'r'], ['p', 300, 'r'], ['a', 430, 'r']], rows, { boldLast: true })
  cell(g, 120, y + 60, 740, 125, 'Packages', R2.pcs + ' cartons'); cell(g, 860, y + 60, 750, 125, 'Gross weight', R2.gw + ' kg'); cell(g, 1610, y + 60, 750, 125, 'Net weight', R2.nw + ' kg')
  g.font = '28px Sans'; g.fillStyle = '#111'; g.fillText('Country of origin: Germany. Shipment by air freight Hamburg - Algiers.', 120, y + 260)
  signature(g, 1800, y + 420); return c
}
function R2packing() {
  const { c, g } = page()
  g.fillStyle = '#123'; g.font = 'bold 60px Serif'; g.fillText('MEDITEC DIAGNOSTICS GMBH', 120, 180); g.font = 'bold 66px Serif'; g.fillText('PACKING LIST', 120, 330)
  cell(g, 120, 380, 2240, 130, 'Consignee', 'EURL SANTE PLUS, ANNABA, ALGERIA', { vy: 92 })
  const per = [3, 4, 3, 3, 3, 2], rows = [['Carton No.', 'Contents', 'Cartons', 'Net kg', 'Gross kg']]; let from = 1, tn = 0, tg = 0
  R2.items.forEach((i, n) => { const nw = Math.round(R2.nw * per[n] / 18), gw = Math.round(R2.gw * per[n] / 18); tn += nw; tg += gw; rows.push([from + '-' + (from + per[n] - 1), i.d, per[n], nw, gw]); from += per[n] })
  rows[rows.length - 1][4] += R2.gw - tg; rows[rows.length - 1][3] += R2.nw - tn
  rows.push(['', 'TOTAL', R2.pcs, R2.nw, R2.gw])
  table(g, 120, 580, [['c', 300], ['d', 1000], ['n', 280, 'r'], ['nw', 320, 'r'], ['gw', 340, 'r']], rows, { boldLast: true })
  return c
}
function R2awb(gw = '486.0') {
  const { c, g } = page('#fbf3f6', '#f2dde6')
  g.fillStyle = '#7a1631'; g.font = 'bold 46px Mono'; g.fillText('999 HAM 5512 7734', 120, 150); g.textAlign = 'right'; g.fillText('999-5512 7734', W - 120, 150); g.textAlign = 'left'
  const red = { stroke: '#9b2d48', labelColor: '#9b2d48' }
  cell(g, 120, 180, 1180, 240, "Shipper's Name and Address", 'MEDITEC DIAGNOSTICS GMBH\nHAFENSTRASSE 12\n20457 HAMBURG GERMANY', red)
  g.fillStyle = '#7a1631'; g.font = 'bold 44px Serif'; g.fillText('Air Waybill', 1360, 260); g.font = '28px Sans'; g.fillText('Not negotiable · issued by EUROSKY CARGO', 1360, 310)
  cell(g, 120, 420, 1180, 240, "Consignee's Name and Address", 'EURL SANTE PLUS\nCITE DES OLIVIERS\nANNABA ALGERIA', red)
  cell(g, 1300, 420, 1060, 240, 'Accounting Information', 'FREIGHT PREPAID', red)
  cell(g, 120, 660, 1180, 120, 'Airport of Departure (Addr. of First Carrier) and Requested Routing', 'HAMBURG (HAM)', { ...red, vy: 92 })
  cell(g, 1300, 660, 1060, 120, 'Airport of Destination', 'ALGIERS (ALG)', red)
  cell(g, 120, 780, 590, 120, 'Currency', 'EUR', red); cell(g, 710, 780, 590, 120, 'Declared Value for Customs', 'NCV', red); cell(g, 1300, 780, 1060, 120, 'Handling Information', 'MEDICAL SUPPLIES - KEEP DRY', red)
  const cols = [['No. of Pieces RCP', 230], ['Gross Weight', 270], ['kg lb', 110], ['Rate Class', 170], ['Chargeable Weight', 290], ['Rate / Charge', 260], ['Total', 300], ['Nature and Quantity of Goods (incl. Dimensions or Volume)', 610]]
  let x = 120; const y0 = 960, h0 = 120, h1 = 760
  const vals = ['18', gw, 'K', 'Q', '520.0', '2.85', '1,482.00', 'MEDICAL CONSUMABLES\nSYRINGES, GLOVES,\nCANNULAS, TEST STRIPS\n\nDIMS 120X80X90 CM X 6\nVOLUME 3.12 M3']
  cols.forEach(([l, w], i) => { cell(g, x, y0, w, h0, l, null, { ...red, ls: 22 }); cell(g, x, y0 + h0, w, h1, null, vals[i], { ...red, size: i === 7 ? 30 : 36 }); x += w })
  cell(g, 120, 1840, 740, 120, 'Prepaid · Weight Charge', '1,482.00', red); cell(g, 860, 1840, 740, 120, 'Other Charges', 'AWC 25.00  FSC 312.00', red)
  cell(g, 1600, 1840, 760, 120, 'Total Prepaid', '1,819.00', red)
  cell(g, 120, 1960, 1180, 140, 'Executed on (date) at (place)', '24 NOV 2026   HAMBURG', red); cell(g, 1300, 1960, 1060, 140, 'Signature of Issuing Carrier or its Agent', '', red)
  signature(g, 1500, 2060, '#222'); g.fillStyle = '#7a1631'; g.font = 'bold 40px Sans'; g.fillText('ORIGINAL 3 (FOR SHIPPER)', 900, 2220)
  return c
}

// ---------- R3 : import routier, facture française, lettre de voiture CMR à cases numérotées ----------
const R3 = { items: [['Tube PVC pression Ø110 PN10 (6 m)', 'barre', 900, 9.80], ['Tube PVC pression Ø160 PN10 (6 m)', 'barre', 420, 19.60], ['Coude PVC 90° Ø110', 'pièce', 1200, 1.35], ['Té PVC Ø110', 'pièce', 600, 1.90], ['Colle PVC pot 1 kg', 'pot', 240, 6.50]].map(([d, u, q, p]) => ({ d, u, q, p, a: +(q * p).toFixed(2) })), colis: 69, gw: 12450 }
R3.total = +R3.items.reduce((s, i) => s + i.a, 0).toFixed(2)
function R3invoice() {
  const { c, g } = page()
  g.fillStyle = '#1d3b2a'; g.font = 'bold 60px Serif'; g.fillText('STP PLAST SARL', 120, 180); g.font = '28px Sans'; g.fillText('Zone industrielle Poudrière, Sfax, Tunisie · MF 0000000/A', 120, 230)
  g.fillStyle = '#111'; g.font = 'bold 66px Serif'; g.fillText('FACTURE N° 2026/0784', 120, 360)
  cell(g, 120, 400, 1120, 240, 'Client', 'SARL PLASTIBAT\nRoute de Batna, Setif - Algerie\nNIF 000619005544778')
  cell(g, 1240, 400, 1120, 120, 'Date', '02/12/2026'); cell(g, 1240, 520, 1120, 120, 'Conditions de livraison', 'DAP SETIF (Incoterms 2020)')
  const rows = [['Réf.', 'Désignation', 'Unité', 'Qté', 'P.U. HT', 'Montant HT']]
  R3.items.forEach((i, n) => rows.push(['P' + (n + 1), i.d, i.u, i.q.toLocaleString('fr-FR').replace(/ /g, ' '), frMoney(i.p), frMoney(i.a)]))
  rows.push(['', 'Total HT EUR', '', '', '', frMoney(R3.total)])
  const y = table(g, 120, 720, [['r', 120], ['d', 980], ['u', 200], ['q', 220, 'r'], ['p', 300, 'r'], ['a', 420, 'r']], rows, { boldLast: true })
  g.font = '30px Mono'; g.fillStyle = '#111'
  g.fillText('Arrêtée la présente facture à la somme de : quatorze mille six cent', 120, y + 80); g.fillText('soixante-deux euros.', 120, y + 122)
  cell(g, 120, y + 180, 1120, 125, 'Nombre de colis', R3.colis + ' fardeaux et palettes'); cell(g, 1240, y + 180, 1120, 125, 'Poids brut total', frMoney(R3.gw) + ' kg')
  stamp(g, 1900, y + 520, 180, '#1f4f9a', 'STP PLAST', 'SFAX', .1); signature(g, 1650, y + 560)
  return c
}
function R3cmr() {
  const { c, g } = page('#fff9f9', null)
  const red = { stroke: '#c0262d', labelColor: '#c0262d', ls: 22 }
  g.fillStyle = '#c0262d'; g.font = 'bold 36px Sans'; g.fillText('1  Exemplaire de l\'expéditeur / Copy for sender', 120, 130)
  cell(g, 120, 160, 1180, 250, '1  Expéditeur (nom, adresse, pays) / Sender (name, address, country)', 'STP PLAST SARL\nZI POUDRIERE, SFAX\nTUNISIE', red)
  cell(g, 1300, 160, 1060, 250, 'LETTRE DE VOITURE INTERNATIONALE / INTERNATIONAL CONSIGNMENT NOTE        N° 448120', 'CMR', { ...red, size: 60, vy: 170 })
  cell(g, 120, 410, 1180, 250, '2  Destinataire (nom, adresse, pays) / Consignee (name, address, country)', 'SARL PLASTIBAT\nROUTE DE BATNA, SETIF\nALGERIE', red)
  cell(g, 1300, 410, 1060, 250, '16  Transporteur (nom, adresse, pays) / Carrier (name, address, country)', 'TRANSMAG LOGISTIQUE\nSFAX, TUNISIE', red)
  cell(g, 120, 660, 1180, 170, '3  Lieu prévu pour la livraison de la marchandise / Place of delivery of the goods', 'SETIF, ALGERIE', red)
  cell(g, 1300, 660, 1060, 170, '17  Transporteurs successifs / Successive carriers', '', red)
  cell(g, 120, 830, 1180, 170, '4  Lieu et date de la prise en charge / Place and date of taking over the goods', 'SFAX, 03/12/2026', red)
  cell(g, 1300, 830, 1060, 340, '18  Réserves et observations du transporteur / Carrier\'s reservations', '', red)
  cell(g, 120, 1000, 1180, 170, '5  Documents annexés / Documents attached', 'FACTURE 2026/0784, EUR.1', red)
  const cols = [['6  Marques et numéros / Marks and Nos', 360], ['7  Nombre des colis / Number of packages', 300], ['8  Mode d\'emballage / Method of packing', 340], ['9  Nature de la marchandise / Nature of the goods', 560], ['10  No statistique / Statistical number', 250], ['11  Poids brut, kg / Gross weight in kg', 250], ['12  Cubage m3 / Volume in m3', 180]]
  const vals = ['PLASTIBAT\nSETIF\n1/69', '96', 'FARDEAUX\nPALETTES', 'TUBES ET\nRACCORDS PVC\nPRESSION', '3917.23', frMoney(R3.gw).replace(',00', ''), '58']
  let x = 120
  cols.forEach(([l, w], i) => { cell(g, x, 1190, w, 120, l, null, red); cell(g, x, 1310, w, 600, null, vals[i], { ...red, size: 34 }); x += w })
  cell(g, 120, 1910, 1180, 300, '13  Instructions de l\'expéditeur / Sender\'s instructions', 'DEDOUANEMENT A SETIF', red)
  cell(g, 1300, 1910, 1060, 300, '19  Conventions particulières / Special agreements', '', red)
  cell(g, 120, 2210, 1180, 140, '21  Etablie à / Established in            le / on', 'SFAX            03/12/2026', red)
  cell(g, 120, 2350, 740, 400, '22  Signature et timbre de l\'expéditeur', '', red); cell(g, 860, 2350, 740, 400, '23  Signature et timbre du transporteur', '', red); cell(g, 1600, 2350, 760, 400, '24  Marchandises reçues / Goods received', '', red)
  stamp(g, 480, 2560, 150, '#1f4f9a', 'STP PLAST', 'SFAX', .2); signature(g, 300, 2620); stamp(g, 1230, 2560, 150, '#2b6b3a', 'TRANSMAG', 'SFAX', -.15)
  return c
}


// ---------- R4 : connaissement bilingue FR/EN à libellés doubles (modèle « Bill of lading / Connaissement ») ----------
const R4 = { items: [['Plaquettes de frein avant', 'jeu', 1200, 6.40], ['Disques de frein 280 mm', 'pièce', 400, 14.90], ['Filtres à huile', 'pièce', 1500, 2.15]].map(([d, u, q, p]) => ({ d, u, q, p, a: +(q * p).toFixed(2) })), colis: 42, gw: 1260 }
R4.total = +R4.items.reduce((s, i) => s + i.a, 0).toFixed(2)
function R4invoice() {
  const { c, g } = page()
  g.fillStyle = '#222'; g.font = 'bold 60px Serif'; g.fillText('IBERFRENO PARTS S.L.', 120, 180); g.font = '28px Sans'; g.fillText('Poligono Industrial Norte, Valencia, Espana', 120, 230)
  g.font = 'bold 66px Serif'; g.fillText('FACTURE / INVOICE  IF-26-0391', 120, 360)
  cell(g, 120, 400, 1120, 240, 'Client / Customer', 'SARL ATLAS PIECES AUTO\nBirkhadem, Alger\nNIF 000416007788990')
  cell(g, 1240, 400, 1120, 120, 'Date', '05/12/2026'); cell(g, 1240, 520, 1120, 120, 'Incoterm', 'FCA VALENCIA')
  const rows = [['Ref', 'Désignation / Description', 'Unité', 'Qté', 'P.U.', 'Montant EUR']]
  R4.items.forEach((i, n) => rows.push(['A' + (n + 1), i.d, i.u, i.q, money(i.p), money(i.a)]))
  rows.push(['', 'TOTAL', '', '', '', money(R4.total)])
  const y = table(g, 120, 720, [['r', 120], ['d', 980], ['u', 200], ['q', 220, 'r'], ['p', 300, 'r'], ['a', 420, 'r']], rows, { boldLast: true })
  cell(g, 120, y + 60, 1120, 125, 'Nombre de colis / Packages', R4.colis + ' cartons'); cell(g, 1240, y + 60, 1120, 125, 'Poids brut / Gross weight', R4.gw + ' kg')
  signature(g, 1800, y + 380); return c
}
function R4bl() {
  const { c, g } = page()
  g.fillStyle = '#111'; g.font = 'bold 70px Sans'; g.textAlign = 'center'; g.fillText('BILL OF LADING / CONNAISSEMENT', W / 2, 200)
  g.font = '40px Sans'; g.fillText('Not negotiable / Non négociable', W / 2, 260); g.textAlign = 'left'
  cell(g, 120, 300, 1180, 130, 'BILL OF LADING NO. / N° DE CONN.', 'IBF-BL-77120')
  cell(g, 1300, 300, 1060, 130, 'PLEASE PLACE TOP OF BAR CODE STICKER STRAIGHT ON DOTTED LINE', '')
  cell(g, 120, 430, 1180, 120, 'SHIPPER / EXPÉDITEUR', 'IBERFRENO PARTS S.L.', { ls: 30 })
  cell(g, 120, 550, 1180, 100, 'ADDRESS / ADRESSE', 'POL. IND. NORTE, VALENCIA', { vy: 76 })
  cell(g, 1300, 430, 1060, 220, 'Declared Valuation $ / Valeur déclarée', '18,055.00 EUR')
  cell(g, 120, 650, 1180, 120, 'CONSIGNEE / CONSIGNATAIRE', 'SARL ATLAS PIECES AUTO', { ls: 30 })
  cell(g, 120, 770, 1180, 100, 'ADDRESS / ADRESSE', 'BIRKHADEM, ALGER, ALGERIE', { vy: 76 })
  cell(g, 1300, 650, 1060, 220, 'FREIGHT CHARGES / FRAIS DE TRANSPORT', 'PREPAID / PORT PAYÉ')
  cell(g, 120, 870, 590, 120, 'ROUTING / ROUTE', 'VALENCIA - ALGER'); cell(g, 710, 870, 590, 120, 'CARRIER / TRANSPORTEUR', 'MEDROUTE CARGO')
  const cols = [['# PIECES / MORCEAUX', 300], ['PARTICULARS OF GOODS, MARKS AND EXCEPTIONS / DESCRIPTION DES MARCHANDISES', 1100], ['HM / DANGEROUS GOODS', 300], ['WEIGHT / POIDS', 540]]
  const vals = ['42', 'BRAKE PADS, BRAKE DISCS,\nOIL FILTERS\nMARKS: ATLAS ALGER 1-42', 'NO', '1 620 KG']
  let x = 120; cols.forEach(([l, w], i) => { cell(g, x, 1000, w, 130, l, null, { ls: 22 }); cell(g, x, 1130, w, 560, null, vals[i]); x += w })
  cell(g, 120, 1720, 2240, 70, 'SHIPPER: PLEASE COMPLETE THE FOLLOWING / EXPÉDITEUR: S.V.P. REMPLIR CE QUI SUIT', null, { ls: 26 })
  cell(g, 120, 1790, 560, 150, 'TOTAL NO. OF PIECES / NOMBRE TOTAL DE COLIS', '42'); cell(g, 680, 1790, 560, 150, 'TOTAL CUBIC FEET / TOTAL PIEDS CUBES', '212')
  cell(g, 1240, 1790, 560, 150, 'TOTAL WEIGHT / POIDS TOTAL', '1 620 KG'); cell(g, 1800, 1790, 560, 150, 'C.O.D. AMOUNT / MONTANT', '-')
  g.font = '24px Sans'; g.fillStyle = '#333'
  for (let i = 0; i < 6; i++) g.fillText('Any agreement covering transportation of the goods described herein with other than due dispatch, or for specific time, must be endorsed on this bill of lading.', 120, 2010 + i * 32)
  cell(g, 120, 2240, 1180, 250, 'SHIPPER / EXPÉDITEUR   PER:', ''); cell(g, 1300, 2240, 1060, 250, 'CARRIER / TRANSPORTEUR   PER:', '')
  signature(g, 300, 2420); signature(g, 1500, 2420, '#333')
  return c
}

// ---------- R5 : import maritime FCL complet et cohérent (électroménager, Turquie → Oran) ----------
const R5 = (() => {
  const items = [['Refrigerator 350 L no frost', '8418.21', 40, 285.00, 62, 55], ['Chest freezer 200 L', '8418.30', 30, 198.50, 45, 40], ['Washing machine 7 kg', '8450.11', 40, 236.00, 68, 61], ['Microwave oven 25 L', '8516.50', 90, 54.80, 15, 13]]
    .map(([d, hs, q, p, gw, nw]) => ({ d, hs, q, p, a: +(q * p).toFixed(2), gw: gw * q, nw: nw * q, cbm: +(q * ({ 62: .62, 45: .48, 68: .44, 15: .07 })[gw]).toFixed(2) }))
  const fob = +items.reduce((s, i) => s + i.a, 0).toFixed(2), freight = 2650, cfr = +(fob + freight).toFixed(2)
  const ctn = items.reduce((s, i) => s + i.q, 0), gw = items.reduce((s, i) => s + i.gw, 0), nw = items.reduce((s, i) => s + i.nw, 0), cbm = +items.reduce((s, i) => s + i.cbm, 0).toFixed(2)
  const base = 'MLKU730415', cont = base + key(base)
  return { items, fob, freight, cfr, ctn, gw, nw, cbm, cont }
})()
const R5head = (g, title) => {
  g.fillStyle = '#7a1d1d'; g.font = 'bold 62px Serif'; g.fillText('ANATOLIA HOME APPLIANCES A.S.', 120, 180)
  g.font = '28px Sans'; g.fillStyle = '#333'; g.fillText('Ataturk Organize Sanayi Bolgesi, 10007 Sk. No 4, Cigli / Izmir, Turkiye  ·  Tel +90 232 000 00 00', 120, 228)
  g.strokeStyle = '#7a1d1d'; g.lineWidth = 6; g.beginPath(); g.moveTo(120, 262); g.lineTo(W - 120, 262); g.stroke()
  g.fillStyle = '#111'; g.font = 'bold 70px Serif'; g.textAlign = 'center'; g.fillText(title, W / 2, 370); g.textAlign = 'left'
}
function R5invoice() {
  const { c, g } = page(); R5head(g, 'COMMERCIAL INVOICE')
  cell(g, 120, 420, 1120, 250, 'Buyer / Importer', 'SARL TASSILI ELECTRO\nCite Djamel, Oran 31000, Algeria\nNIF 000431008812345')
  cell(g, 1240, 420, 560, 125, 'Invoice No.', 'AHA-2026-0912'); cell(g, 1800, 420, 560, 125, 'Date', '14 NOV 2026')
  cell(g, 1240, 545, 560, 125, 'Terms of delivery', 'CFR ORAN'); cell(g, 1800, 545, 560, 125, 'Currency', 'USD')
  cell(g, 120, 670, 1120, 125, 'Port of loading', 'IZMIR, TURKIYE'); cell(g, 1240, 670, 1120, 125, 'Port of discharge', 'ORAN, ALGERIA')
  const rows = [['No.', 'Description of goods', 'H.S. Code', 'Qty (pcs)', 'Unit price USD', 'Amount USD']]
  R5.items.forEach((i, n) => rows.push([n + 1, i.d, i.hs, i.q, money(i.p), money(i.a)]))
  let y = table(g, 120, 850, [['n', 90], ['d', 900, 'l'], ['h', 250], ['q', 260, 'r'], ['p', 320, 'r'], ['a', 420, 'r']], rows)
  y = table(g, 120 + 1500, y + 10, [['l', 320], ['v', 420, 'r']], [['', ''], ['Sub-total FOB', money(R5.fob)], ['Ocean freight', money(R5.freight)], ['TOTAL CFR USD', money(R5.cfr)]], { boldLast: true })
  g.font = '30px Mono'; g.fillStyle = '#111'; g.fillText('SAY TOTAL US DOLLARS THIRTY FOUR THOUSAND THREE HUNDRED SEVENTY SEVEN ONLY.', 120, y + 70)
  cell(g, 120, y + 130, 740, 125, 'Total packages', R5.ctn + ' CARTONS'); cell(g, 860, y + 130, 750, 125, 'Gross weight', money(R5.gw) + ' KGS'); cell(g, 1610, y + 130, 750, 125, 'Net weight', money(R5.nw) + ' KGS')
  g.font = '28px Sans'; g.fillText('Country of origin: Turkiye. Payment: documentary remittance through Banque du Sahel, Oran.', 120, y + 330)
  stamp(g, 1950, y + 540, 185, '#7a1d1d', 'ANATOLIA HOME', 'IZMIR', -.15); signature(g, 1680, y + 580)
  return c
}
function R5packing() {
  const { c, g } = page(); R5head(g, 'PACKING LIST')
  cell(g, 120, 420, 1120, 200, 'Consignee', 'SARL TASSILI ELECTRO\nOran, Algeria'); cell(g, 1240, 420, 1120, 100, 'Invoice ref.', 'AHA-2026-0912', { vy: 74 })
  cell(g, 1240, 520, 1120, 100, 'Container / Seal', R5.cont + ' / AH20931', { vy: 74 })
  const rows = [['No.', 'Description', 'Ctns', 'N.W. (kg)', 'G.W. (kg)', 'CBM']]
  R5.items.forEach((i, n) => rows.push([n + 1, i.d, i.q, money(i.nw), money(i.gw), i.cbm.toFixed(2)]))
  rows.push(['', 'TOTAL', R5.ctn, money(R5.nw), money(R5.gw), R5.cbm.toFixed(2)])
  const y = table(g, 120, 680, [['n', 90], ['d', 900], ['c', 240, 'r'], ['nw', 360, 'r'], ['gw', 360, 'r'], ['cbm', 290, 'r']], rows, { boldLast: true })
  g.font = '30px Mono'; g.fillStyle = '#111'; g.fillText('One appliance per carton. Marks: TASSILI / ORAN / C/NO. 1-' + R5.ctn, 120, y + 80)
  stamp(g, 1950, y + 330, 170, '#7a1d1d', 'ANATOLIA HOME', 'IZMIR', .12); signature(g, 1680, y + 350)
  return c
}
function R5bl() {
  const { c, g } = page('#f1f6f2', '#dde9e0')
  g.fillStyle = '#14452c'; g.font = 'bold 66px Serif'; g.fillText('MEDLINK CONTAINER LINE', 120, 190)
  g.font = 'bold 38px Sans'; g.fillText('BILL OF LADING · PORT TO PORT SHIPMENT', 1300, 150)
  cell(g, 1300, 190, 530, 110, 'B/L No.', 'MDLK26IZ7731', { vy: 82 }); cell(g, 1830, 190, 530, 110, 'Booking No.', 'IZM48812', { vy: 82 })
  cell(g, 120, 330, 1180, 230, 'Shipper', 'ANATOLIA HOME APPLIANCES A.S.\nAtaturk OSB, Cigli\nIzmir, Turkiye')
  cell(g, 1300, 330, 1060, 230, 'Export references', 'AHA-2026-0912')
  cell(g, 120, 560, 1180, 230, 'Consignee', 'TO ORDER OF BANQUE DU SAHEL\nAGENCE ORAN')
  cell(g, 1300, 560, 1060, 230, 'Notify party', 'SARL TASSILI ELECTRO\nOran, Algeria\nNIF 000431008812345')
  cell(g, 120, 790, 590, 120, 'Vessel', 'MEDLINK AURORA'); cell(g, 710, 790, 590, 120, 'Voyage No.', '046S')
  cell(g, 1300, 790, 1060, 120, 'Place of receipt', 'IZMIR CY')
  cell(g, 120, 910, 590, 120, 'Port of loading', 'IZMIR'); cell(g, 710, 910, 590, 120, 'Port of discharge', 'ORAN')
  cell(g, 1300, 910, 1060, 120, 'Place of delivery', 'ORAN CY')
  g.fillStyle = '#14452c'; g.font = 'bold 34px Sans'; g.textAlign = 'center'; g.fillText('PARTICULARS FURNISHED BY SHIPPER', W / 2, 1080); g.textAlign = 'left'
  cell(g, 120, 1100, 640, 700, 'Container No. / Seal No. / Marks and Numbers', R5.cont + '\nSEAL AH20931\n40HC\n\nTASSILI\nORAN\nC/NO. 1-' + R5.ctn)
  cell(g, 760, 1100, 300, 700, 'No. of packages', R5.ctn + '\nCARTONS', { align: 'right' })
  cell(g, 1060, 1100, 760, 700, 'Kind of packages; description of goods', 'HOUSEHOLD APPLIANCES:\nREFRIGERATORS, FREEZERS,\nWASHING MACHINES,\nMICROWAVE OVENS\n\nHS 8418 / 8450 / 8516\nFREIGHT PREPAID')
  cell(g, 1820, 1100, 300, 700, 'Gross weight', money(R5.gw) + '\nKGS', { size: 30 }); cell(g, 2120, 1100, 240, 700, 'Measurement', R5.cbm.toFixed(2) + '\nCBM', { size: 30 })
  cell(g, 120, 1800, 1240, 130, 'Freight & charges', 'FREIGHT PREPAID'); cell(g, 1360, 1800, 1000, 130, 'Number of original B(s)/L', 'THREE (3)')
  cell(g, 120, 1930, 1240, 130, 'Place and date of issue', 'IZMIR, 18 NOV 2026'); cell(g, 1360, 1930, 1000, 130, 'Shipped on board date', '18 NOV 2026')
  g.font = '22px Sans'; g.fillStyle = '#333'
  for (let i = 0; i < 12; i++) g.fillText('SHIPPED on board in apparent good order and condition, weight, measure, marks, numbers, quality, contents and value unknown, for carriage to the port of discharge...', 120, 2130 + i * 30)
  watermark(g, 'ORIGINAL'); stamp(g, 1950, 2720, 200, '#14452c', 'SHIPPED ON BOARD', '18 NOV 2026', -.22); signature(g, 1600, 2840)
  return c
}
function R5origin() {
  const { c, g } = page('#fbf8ee', null)
  g.fillStyle = '#5a4a12'; g.font = 'bold 40px Sans'; g.fillText('IZMIR REGIONAL CHAMBER OF INDUSTRY (FICTITIOUS SPECIMEN)', 120, 150)
  g.font = 'bold 76px Serif'; g.textAlign = 'center'; g.fillText('CERTIFICATE OF ORIGIN', W / 2, 290); g.textAlign = 'left'
  const o = { stroke: '#5a4a12', labelColor: '#5a4a12' }
  cell(g, 120, 340, 1120, 260, '1. Exporter (name, full address, country)', 'ANATOLIA HOME APPLIANCES A.S.\nATATURK OSB, CIGLI\nIZMIR, TURKIYE', o)
  cell(g, 1240, 340, 1120, 260, 'No.', 'IZ-CO 2026/118 774', { ...o, size: 40 })
  cell(g, 120, 600, 1120, 260, '2. Consignee (name, full address, country)', 'SARL TASSILI ELECTRO\nCITE DJAMEL, ORAN\nALGERIA', o)
  cell(g, 1240, 600, 1120, 260, '3. Country of origin', 'TURKIYE', { ...o, size: 44 })
  cell(g, 120, 860, 1120, 200, '4. Transport details', 'BY SEA, IZMIR - ORAN\nMEDLINK AURORA V.046S', o)
  cell(g, 1240, 860, 1120, 200, '5. Remarks', 'INVOICE AHA-2026-0912\nDATED 14 NOV 2026', o)
  cell(g, 120, 1060, 1700, 820, '6. Item number; marks, numbers, number and kind of packages; description of goods', 'TASSILI / ORAN / C/NO. 1-' + R5.ctn + '\n\n' + R5.ctn + ' CARTONS OF HOUSEHOLD APPLIANCES:\n- REFRIGERATORS 350 L (40)\n- CHEST FREEZERS 200 L (30)\n- WASHING MACHINES 7 KG (40)\n- MICROWAVE OVENS 25 L (90)', o)
  cell(g, 1820, 1060, 540, 820, '7. Quantity', R5.ctn + ' PCS\n\nG.W.\n' + money(R5.gw) + ' KGS', o)
  cell(g, 120, 1880, 1120, 520, '8. Certification by the issuing authority', '', o); cell(g, 1240, 1880, 1120, 520, '9. Declaration by the exporter', '', o)
  g.font = '26px Sans'; g.fillStyle = '#5a4a12'; g.fillText('It is hereby certified that the goods described above originate in Turkiye.', 140, 1980)
  stamp(g, 680, 2230, 170, '#5a4a12', 'CHAMBER', 'IZMIR', .1); signature(g, 1500, 2250)
  return c
}
function R5bank() {
  const { c, g } = page()
  g.fillStyle = '#0d3a5c'; g.font = 'bold 60px Serif'; g.fillText('BANQUE DU SAHEL', 120, 180); g.font = '28px Sans'; g.fillText('Agence Oran Centre · Direction du commerce extérieur (banque fictive)', 120, 226)
  g.fillStyle = '#111'; g.font = 'bold 64px Serif'; g.textAlign = 'center'; g.fillText('FICHE DE DOMICILIATION BANCAIRE', W / 2, 360); g.font = '34px Sans'; g.fillText('Opération d\'importation de marchandises', W / 2, 410); g.textAlign = 'left'
  cell(g, 120, 470, 1120, 130, 'N° de domiciliation', '31 0062 2026 1 0 004418'); cell(g, 1240, 470, 1120, 130, 'Date de domiciliation', '20/11/2026')
  cell(g, 120, 600, 1120, 240, 'Importateur', 'SARL TASSILI ELECTRO\nCite Djamel, Oran\nNIF 000431008812345')
  cell(g, 1240, 600, 1120, 240, 'Fournisseur', 'ANATOLIA HOME APPLIANCES A.S.\nIzmir, Turkiye')
  cell(g, 120, 840, 1120, 130, 'Facture N°', 'AHA-2026-0912'); cell(g, 1240, 840, 1120, 130, 'Incoterm', 'CFR ORAN')
  cell(g, 120, 970, 1120, 130, 'Montant', money(R5.cfr)); cell(g, 1240, 970, 1120, 130, 'Devise', 'USD')
  cell(g, 120, 1100, 2240, 130, 'Marchandise', 'APPAREILS ELECTROMENAGERS (SH 8418 / 8450 / 8516)')
  cell(g, 120, 1230, 1120, 130, 'Mode de paiement', 'REMISE DOCUMENTAIRE'); cell(g, 1240, 1230, 1120, 130, 'Pays d\'origine', 'TURQUIE')
  g.font = '28px Sans'; g.fillStyle = '#333'
  for (let i = 0; i < 5; i++) g.fillText(['La présente domiciliation est établie conformément à la réglementation des changes en vigueur.', 'Elle ne vaut pas engagement de paiement de la banque.', 'Le dossier comprend la facture définitive et les documents de transport.', 'Toute modification de montant ou de devise donne lieu à un avenant.', 'Document fictif établi pour démonstration.'][i], 120, 1460 + i * 44)
  stamp(g, 1900, 1900, 180, '#0d3a5c', 'BANQUE DU SAHEL', 'ORAN', .18); signature(g, 1600, 1950)
  return c
}

// ---------- R6 : export de dattes (Algérie → France), écart de colis sur la liste de colisage ----------
const R6 = { items: [['Dattes Deglet Nour branchées, carton 5 kg', '0804.10', 960, 17.50], ['Dattes Deglet Nour en vrac, carton 5 kg', '0804.10', 480, 15.00], ['Dattes Deglet Nour dénoyautées, carton 5 kg', '0804.10', 240, 21.00]]
  .map(([d, hs, q, p]) => ({ d, hs, q, p, a: +(q * p).toFixed(2) })), ctn: 1680, gw: 9240, nw: 8400, cont: 'MLKU512208' + key('MLKU512208') }
R6.total = +R6.items.reduce((s, i) => s + i.a, 0).toFixed(2)
const R6head = (g, title) => {
  g.fillStyle = '#6b3d0f'; g.font = 'bold 60px Serif'; g.fillText('SARL PALMERAIES DU ZAB', 120, 180)
  g.font = '28px Sans'; g.fillStyle = '#333'; g.fillText('Route de Tolga, Biskra 07000, Algérie · NIF 000707215566778 · RC 07/00-0123456 B 19', 120, 228)
  g.fillStyle = '#111'; g.font = 'bold 66px Serif'; g.fillText(title, 120, 350)
}
function R6invoice() {
  const { c, g } = page(); R6head(g, 'FACTURE N° PZ-EXP-2026-058')
  cell(g, 120, 400, 1120, 240, 'Destinataire', 'PRIMEURS DU MIDI SAS\nMIN des Arnavaux, 13014 Marseille\nFrance')
  cell(g, 1240, 400, 1120, 120, 'Date', '26/11/2026'); cell(g, 1240, 520, 1120, 120, 'Conditions de livraison', 'FOB ALGER (Incoterms 2020)')
  const rows = [['Réf.', 'Désignation', 'Position', 'Qté', 'P.U. EUR', 'Montant EUR']]
  R6.items.forEach((i, n) => rows.push(['D' + (n + 1), i.d, i.hs, i.q.toLocaleString('fr-FR').replace(/ /g, ' '), frMoney(i.p), frMoney(i.a)]))
  rows.push(['', 'Total FOB EUR', '', '', '', frMoney(R6.total)])
  const y = table(g, 120, 720, [['r', 120], ['d', 1000], ['h', 220], ['q', 200, 'r'], ['p', 260, 'r'], ['a', 440, 'r']], rows, { boldLast: true })
  g.font = '30px Mono'; g.fillStyle = '#111'; g.fillText('Arrêtée la présente facture à la somme de : vingt-neuf mille quarante euros.', 120, y + 80)
  cell(g, 120, y + 140, 740, 125, 'Nombre de colis', frMoney(R6.ctn).replace(',00', '') + ' cartons'); cell(g, 860, y + 140, 750, 125, 'Poids brut', frMoney(R6.gw).replace(',00', '') + ' kg'); cell(g, 1610, y + 140, 750, 125, 'Poids net', frMoney(R6.nw).replace(',00', '') + ' kg')
  g.font = '28px Sans'; g.fillText('Origine : Algérie. Expédition par voie maritime Alger - Marseille, conteneur frigorifique.', 120, y + 340)
  stamp(g, 1900, y + 560, 180, '#6b3d0f', 'PALMERAIES DU ZAB', 'BISKRA', .12); signature(g, 1650, y + 600)
  return c
}
function R6packing() {
  const { c, g } = page(); R6head(g, 'LISTE DE COLISAGE')
  cell(g, 120, 400, 1120, 200, 'Destinataire', 'PRIMEURS DU MIDI SAS\nMarseille, France'); cell(g, 1240, 400, 1120, 100, 'Facture', 'PZ-EXP-2026-058', { vy: 74 })
  cell(g, 1240, 500, 1120, 100, 'Conteneur', R6.cont.slice(0, 4) + ' ' + R6.cont.slice(4, 10) + '-' + R6.cont[10] + ' (reefer)', { vy: 74 })
  // erreur plantée : la palette 7 compte 80 cartons au lieu de 160 → total 1 600 au lieu de 1 680
  const pal = [160, 160, 160, 160, 160, 160, 80, 160, 160, 160, 80].map((n, i) => [i + 1, i < 6 ? 'Deglet Nour branchées' : i < 9 ? 'Deglet Nour en vrac' : 'Deglet Nour dénoyautées', n])
  const rows = [['Palette', 'Contenu', 'Cartons', 'Poids net kg', 'Poids brut kg']]
  pal.forEach(([n, d, q]) => rows.push([n, d, q, '', '']))
  rows.push(['', 'TOTAL', pal.reduce((s, p) => s + p[2], 0), frMoney(R6.nw).replace(',00', ''), frMoney(R6.gw).replace(',00', '')])
  const y = table(g, 120, 660, [['p', 200], ['d', 1000], ['c', 300, 'r'], ['n', 370, 'r'], ['b', 370, 'r']], rows, { boldLast: true })
  g.font = '30px Mono'; g.fillStyle = '#111'; g.fillText('Marques : PRIMEURS DU MIDI / MARSEILLE / DEGLET NOUR / ORIGINE ALGERIE', 120, y + 80)
  stamp(g, 1950, y + 320, 170, '#6b3d0f', 'PALMERAIES DU ZAB', 'BISKRA', -.1); signature(g, 1680, y + 350)
  return c
}
function R6origin() {
  const { c, g } = page('#f4f8f1', null)
  const o = { stroke: '#2b5a2b', labelColor: '#2b5a2b' }
  g.fillStyle = '#2b5a2b'; g.font = 'bold 38px Sans'; g.fillText('CHAMBRE DE COMMERCE DES ZIBANS (spécimen fictif)', 120, 150)
  g.font = 'bold 74px Serif'; g.textAlign = 'center'; g.fillText('CERTIFICAT D\'ORIGINE', W / 2, 290); g.font = '34px Sans'; g.fillText('CERTIFICATE OF ORIGIN', W / 2, 340); g.textAlign = 'left'
  cell(g, 120, 390, 1120, 260, '1. Expéditeur / Exporter', 'SARL PALMERAIES DU ZAB\nROUTE DE TOLGA, BISKRA\nALGERIE', o)
  cell(g, 1240, 390, 1120, 260, 'N°', 'CZ 2026 / 004 512', { ...o, size: 40 })
  cell(g, 120, 650, 1120, 260, '2. Destinataire / Consignee', 'PRIMEURS DU MIDI SAS\nMARSEILLE\nFRANCE', o)
  cell(g, 1240, 650, 1120, 260, '3. Pays d\'origine / Country of origin', 'ALGERIE', { ...o, size: 44 })
  cell(g, 120, 910, 2240, 160, '4. Moyen de transport / Means of transport', 'MARITIME, ALGER - MARSEILLE', o)
  cell(g, 120, 1070, 1700, 760, '5. Marques, nombre et nature des colis ; désignation des marchandises', 'PRIMEURS DU MIDI / MARSEILLE\n\n1 680 CARTONS DE DATTES\nDEGLET NOUR (SH 0804.10)\nFACTURE PZ-EXP-2026-058', o)
  cell(g, 1820, 1070, 540, 760, '6. Poids brut / Gross weight', '9 240 KG', o)
  cell(g, 120, 1830, 2240, 520, '7. Visa de la chambre / Certification', '', o)
  stamp(g, 700, 2120, 170, '#2b5a2b', 'CHAMBRE', 'ZIBANS', -.12); signature(g, 1500, 2150)
  return c
}
function R6bl() {
  const { c, g } = page('#eef3fb', '#dfe8f6')
  g.fillStyle = '#123c74'; g.font = 'bold 64px Serif'; g.fillText('TRANSMED REEFER LINES', 120, 190)
  g.font = 'bold 40px Sans'; g.fillText('BILL OF LADING', 1700, 150)
  cell(g, 1300, 190, 530, 110, 'B/L No.', 'TMR26ALG3390', { vy: 82 }); cell(g, 1830, 190, 530, 110, 'Booking No.', 'ALG77015', { vy: 82 })
  cell(g, 120, 330, 1180, 230, 'Shipper', 'SARL PALMERAIES DU ZAB\nRoute de Tolga\nBiskra, Algeria')
  cell(g, 1300, 330, 1060, 230, 'Export references', 'PZ-EXP-2026-058')
  cell(g, 120, 560, 1180, 230, 'Consignee', 'PRIMEURS DU MIDI SAS\nMIN des Arnavaux\nMarseille, France')
  cell(g, 1300, 560, 1060, 230, 'Notify party', 'SAME AS CONSIGNEE')
  cell(g, 120, 790, 590, 120, 'Vessel', 'TRANSMED ALMA'); cell(g, 710, 790, 590, 120, 'Voyage No.', '211N')
  cell(g, 120, 910, 590, 120, 'Port of loading', 'ALGIERS'); cell(g, 710, 910, 590, 120, 'Port of discharge', 'MARSEILLE')
  cell(g, 1300, 790, 1060, 240, 'Reefer', 'SET TEMPERATURE +2 C\nVENTILATION 25 CBM/H')
  cell(g, 120, 1100, 640, 700, 'Container No. / Seal No. / Marks and Numbers', R6.cont + '\nSEAL PZ00871\n40RH\n\nPRIMEURS DU MIDI\nMARSEILLE')
  cell(g, 760, 1100, 300, 700, 'No. of packages', '1,680\nCARTONS', { align: 'right' })
  cell(g, 1060, 1100, 760, 700, 'Kind of packages; description of goods', 'DATES DEGLET NOUR\nHS CODE 0804.10\nKEEP REFRIGERATED\nFREIGHT COLLECT')
  cell(g, 1820, 1100, 300, 700, 'Gross weight', '9,240.000\nKGS', { size: 30 }); cell(g, 2120, 1100, 240, 700, 'Measurement', '56.200\nCBM', { size: 30 })
  cell(g, 120, 1800, 1240, 130, 'Freight & charges', 'FREIGHT COLLECT'); cell(g, 1360, 1800, 1000, 130, 'Number of original B(s)/L', 'THREE (3)')
  cell(g, 120, 1930, 1240, 130, 'Place and date of issue', 'ALGIERS, 30 NOV 2026'); cell(g, 1360, 1930, 1000, 130, 'Shipped on board date', '30 NOV 2026')
  watermark(g, 'ORIGINAL'); stamp(g, 1950, 2500, 200, '#123c74', 'SHIPPED ON BOARD', '30 NOV 2026', -.2); signature(g, 1600, 2620)
  return c
}

// ---------- R7 : véhicule de tourisme acheté en Allemagne, VIN de la carte grise ----------
const R7vin = 'WVWZZZAUZKW204512'
function R7invoice() {
  const { c, g } = page()
  g.fillStyle = '#1f2a44'; g.font = 'bold 60px Serif'; g.fillText('AUTOHAUS RHEINBLICK GMBH', 120, 180)
  g.font = '28px Sans'; g.fillText('Industriestrasse 21, 55120 Mainz, Deutschland · USt-IdNr DE000000000 (fiktiv)', 120, 228)
  g.fillStyle = '#111'; g.font = 'bold 64px Serif'; g.fillText('RECHNUNG / FACTURE  RB-2026-3318', 120, 350)
  cell(g, 120, 400, 1120, 260, 'Käufer / Acheteur', 'M. KARIM BELKACEM\nCite 500 logements, Bloc C\nSetif 19000, Algerie')
  cell(g, 1240, 400, 1120, 130, 'Datum / Date', '02.12.2026'); cell(g, 1240, 530, 1120, 130, 'Zahlung / Paiement', 'VIREMENT RECU')
  const rows = [['Pos', 'Fahrzeug / Véhicule', 'Montant EUR']]
  rows.push(['1', 'Volkswagen Golf 1.5 TSI, essence, 2019, 64 200 km', money(14900)])
  rows.push(['2', 'Frais de dossier et plaques export', money(350)])
  rows.push(['', 'TOTAL', money(15250)])
  let y = table(g, 120, 740, [['p', 120], ['d', 1600, 'l'], ['a', 520, 'r']], rows, { boldLast: true })
  cell(g, 120, y + 60, 1120, 130, 'Fahrgestellnummer / N° de châssis (VIN)', R7vin, { size: 40 })
  cell(g, 1240, y + 60, 1120, 130, 'Erstzulassung / 1re immatriculation', '14.06.2019')
  cell(g, 120, y + 190, 1120, 130, 'Kilometerstand / Kilométrage', '64 200 km'); cell(g, 1240, y + 190, 1120, 130, 'Farbe / Couleur', 'GRIS URANO')
  g.font = '28px Sans'; g.fillStyle = '#111'; g.fillText('Steuerfreie Ausfuhrlieferung / Livraison export exonérée. Véhicule d\'occasion vendu en l\'état.', 120, y + 420)
  stamp(g, 1900, y + 640, 180, '#1f2a44', 'AUTOHAUS', 'MAINZ', -.12); signature(g, 1650, y + 680)
  return c
}
function R7registration(vin) {
  const { c, g } = page('#f6f4ec', '#ece7d5')
  const o = { stroke: '#3c4a2f', labelColor: '#3c4a2f' }
  g.fillStyle = '#3c4a2f'; g.font = 'bold 40px Sans'; g.fillText('SPECIMEN FICTIF · TRADUCTION POUR DEMONSTRATION', 120, 150)
  g.font = 'bold 66px Serif'; g.textAlign = 'center'; g.fillText('CERTIFICAT D\'IMMATRICULATION', W / 2, 280); g.font = '34px Sans'; g.fillText('Vehicle registration certificate · Partie I', W / 2, 330); g.textAlign = 'left'
  const rows = [['A', 'Numéro d\'immatriculation', 'MZ-KB 4512'], ['B', 'Date de première immatriculation', '14.06.2019'], ['C.1', 'Titulaire', 'AUTOHAUS RHEINBLICK GMBH, MAINZ'], ['D.1', 'Marque', 'VOLKSWAGEN'], ['D.3', 'Désignation commerciale', 'GOLF 1.5 TSI'], ['E', 'Numéro d\'identification du véhicule', vin], ['F.1', 'Masse en charge maximale admissible', '1 790 kg'], ['G', 'Masse en service', '1 274 kg'], ['J', 'Catégorie', 'M1'], ['P.1', 'Cylindrée', '1 498 cm3'], ['P.3', 'Carburant', 'ESSENCE'], ['R', 'Couleur', 'GRIS']]
  let y = 400
  for (const [code, label, v] of rows) { cell(g, 120, y, 220, 130, null, code, { ...o, size: 40 }); cell(g, 340, y, 900, 130, label, null, { ...o, ls: 28 }); cell(g, 1240, y, 1120, 130, null, v, { ...o, size: code === 'E' ? 44 : 36 }); y += 130 }
  stamp(g, 1950, y + 230, 170, '#3c4a2f', 'ZULASSUNG', 'MAINZ', .15); signature(g, 1650, y + 270)
  return c
}

module.exports = {
  scenarios: [
    { id: 'R1', title: 'Import maritime · facture CIF 12 lignes, colisage, B/L dense', client: 'SARL El Baraka Distribution', nif: '000519012345678', type: 'Import marchandises', mode: 'Maritime · FCL',
      docs: [
        { name: 'Facture commerciale', key: 'R1-facture', draw: R1invoice, kind: 'invoice', truth: () => ({ client: 'SARL EL BARAKA DISTRIBUTION', NIF: '000519012345678', colis: R1.ctn, brut: R1.gw, net: R1.nw, montant: R1.cif, Incoterm: 'CIF' }) },
        { name: 'Liste de colisage', key: 'R1-colisage', draw: R1packing, kind: 'packing', truth: () => ({ client: 'SARL EL BARAKA DISTRIBUTION', colis: R1.ctn, brut: R1.packTotals.gw, net: R1.packTotals.nw, conteneur: R1.cont }) },
        { name: 'Connaissement (B/L)', key: 'R1-bl', draw: R1bl, kind: 'bill', truth: () => ({ colis: 603, brut: R1.gw, conteneur: R1.cont, transport: 'ATLS26GZ0451' }) }],
      expect: [
        { label: 'B/L : 603 cartons contre 630 sur la facture et la liste (inversion de chiffres)', re: /^Écart colis/ },
        { label: 'Ligne 7 de la facture : 240 × 18,50 = 4 440,00, pas 4 640,00', re: /Ligne de facture fausse/ },
        { label: 'CIF sans police d’assurance jointe (rappel légitime)', re: /assurance/i, legit: true }] },
    { id: 'R2', title: 'Import aérien · facture en euros, LTA format IATA', client: 'EURL Santé Plus', nif: '000723009876543', type: 'Import marchandises', mode: 'Aérien',
      docs: [
        { name: 'Facture commerciale', key: 'R2-facture', draw: R2invoice, kind: 'invoice', truth: () => ({ client: 'EURL SANTE PLUS', colis: R2.pcs, brut: R2.gw, net: R2.nw, montant: R2.total, Incoterm: 'CPT' }) },
        { name: 'Liste de colisage', key: 'R2-colisage', draw: R2packing, kind: 'packing', truth: () => ({ client: 'EURL SANTE PLUS', colis: R2.pcs, brut: R2.gw, net: R2.nw }) },
        { name: 'Lettre de transport aérien (LTA / AWB)', key: 'R2-lta', draw: R2awb, kind: 'air', truth: () => ({ client: 'EURL SANTE PLUS', colis: R2.pcs, brut: 486, transport: '999-5512 7734' }) }],
      expect: [{ label: 'LTA : 486 kg contre 468 kg sur la facture et la liste', re: /^Écart brut/ }] },
    { id: 'R3', title: 'Import routier · facture française, lettre de voiture CMR', client: 'SARL Plastibat', nif: '000619005544778', type: 'Import marchandises', mode: 'Routier',
      docs: [
        { name: 'Facture commerciale', key: 'R3-facture', draw: R3invoice, kind: 'invoice', truth: () => ({ client: 'SARL PLASTIBAT', colis: R3.colis, brut: R3.gw, montant: R3.total, Incoterm: 'DAP' }) },
        { name: 'Lettre de voiture (CMR si applicable)', key: 'R3-cmr', draw: R3cmr, kind: 'road', truth: () => ({ client: 'SARL PLASTIBAT', colis: 96, brut: R3.gw }) }],
      expect: [{ label: 'CMR case 7 : 96 colis contre 69 sur la facture', re: /^Écart colis/ }] },
    { id: 'R4', title: 'Connaissement bilingue FR/EN · libellés doubles', client: 'SARL Atlas Pièces Auto', nif: '000416007788990', type: 'Import marchandises', mode: 'Routier',
      docs: [
        { name: 'Facture commerciale', key: 'R4-facture', draw: R4invoice, kind: 'invoice', truth: () => ({ client: 'SARL ATLAS PIECES AUTO', colis: R4.colis, brut: R4.gw, montant: R4.total, Incoterm: 'FCA' }) },
        { name: 'Connaissement (B/L)', key: 'R4-bl', draw: R4bl, kind: 'bill', truth: () => ({ client: 'SARL ATLAS PIECES AUTO', colis: 42, brut: 1620, transport: 'IBF-BL-77120' }) }],
      expect: [{ label: 'Connaissement : 1 620 kg contre 1 260 kg sur la facture (chiffres inversés)', re: /^Écart brut/ }] },
    { id: 'R2b', title: 'Import aérien · LTA corrigée (468 kg)', client: 'EURL Santé Plus', nif: '000723009876543', type: 'Import marchandises', mode: 'Aérien',
      docs: [
        { name: 'Facture commerciale', key: 'R2-facture', draw: R2invoice, kind: 'invoice', truth: () => ({ colis: R2.pcs, brut: R2.gw, montant: R2.total, Incoterm: 'CPT' }) },
        { name: 'Liste de colisage', key: 'R2-colisage', draw: R2packing, kind: 'packing', truth: () => ({ colis: R2.pcs, brut: R2.gw, net: R2.nw }) },
        { name: 'Lettre de transport aérien (LTA / AWB)', key: 'R2-lta-corrigee', draw: () => R2awb('468.0'), kind: 'air', truth: () => ({ client: 'EURL SANTE PLUS', colis: R2.pcs, brut: 468, transport: '999-5512 7734' }) }],
      expect: [] },
    { id: 'R5', title: 'Import maritime FCL complet · électroménager, Izmir → Oran', client: 'SARL Tassili Electro', nif: '000431008812345', type: 'Import marchandises', mode: 'Maritime · FCL',
      docs: [
        { name: 'Facture commerciale', key: 'R5-facture', draw: R5invoice, kind: 'invoice', truth: () => ({ client: 'SARL TASSILI ELECTRO', NIF: '000431008812345', colis: R5.ctn, brut: R5.gw, net: R5.nw, montant: R5.cfr, Incoterm: 'CFR' }) },
        { name: 'Liste de colisage', key: 'R5-colisage', draw: R5packing, kind: 'packing', truth: () => ({ client: 'SARL TASSILI ELECTRO', colis: R5.ctn, brut: R5.gw, net: R5.nw, conteneur: R5.cont }) },
        { name: 'Connaissement (B/L)', key: 'R5-bl', draw: R5bl, kind: 'bill', truth: () => ({ colis: R5.ctn, brut: R5.gw, conteneur: R5.cont, transport: 'MDLK26IZ7731' }) },
        { name: 'Certificat d’origine', key: 'R5-origine', draw: R5origin, kind: 'origin', truth: () => ({ origine: 'TURKIYE' }) },
        { name: 'Justificatif de domiciliation bancaire', key: 'R5-domiciliation', draw: R5bank, kind: 'bank', truth: () => ({ client: 'SARL TASSILI ELECTRO', montant: R5.cfr }) }],
      expect: [] },
    { id: 'R6', title: 'Export dattes · Alger → Marseille, liste de colisage à 1 600 cartons', client: 'SARL Palmeraies du Zab', nif: '000707215566778', type: 'Export', mode: 'Maritime · FCL',
      docs: [
        { name: 'Facture commerciale', key: 'R6-facture', draw: R6invoice, kind: 'invoice', truth: () => ({ colis: R6.ctn, brut: R6.gw, net: R6.nw, montant: R6.total, Incoterm: 'FOB' }) },
        { name: 'Liste de colisage', key: 'R6-colisage', draw: R6packing, kind: 'packing', truth: () => ({ colis: 1600, brut: R6.gw, net: R6.nw }) },
        { name: 'Certificat d’origine', key: 'R6-origine', draw: R6origin, kind: 'origin', truth: () => ({ origine: 'ALGERIE' }) },
        { name: 'Connaissement (B/L)', key: 'R6-bl', draw: R6bl, kind: 'bill', truth: () => ({ colis: R6.ctn, brut: R6.gw, transport: 'TMR26ALG3390' }) }],
      expect: [{ label: 'Liste de colisage : 1 600 cartons contre 1 680 sur la facture et le B/L', re: /^Écart colis/ }] },
    { id: 'R7', title: 'Véhicule d’occasion · carte grise avec VIN erroné', client: 'Karim Belkacem', nif: '', type: 'Import véhicule', mode: 'Véhicule conduit',
      docs: [
        { name: 'Facture d’achat ou contrat de vente', key: 'R7-facture', draw: R7invoice, kind: 'invoice', truth: () => ({ VIN: R7vin, montant: 15250 }) },
        { name: 'Carte grise étrangère ou équivalent', key: 'R7-carte-grise-erreur', draw: () => R7registration('WVWZZZAUZKW204518'), kind: 'registration', truth: () => ({ VIN: 'WVWZZZAUZKW204518' }) }],
      expect: [{ label: 'VIN de la carte grise : …204518 contre …204512 sur la facture', re: /^Écart VIN/ }] },
    { id: 'R7b', title: 'Véhicule d’occasion · carte grise corrigée', client: 'Karim Belkacem', nif: '', type: 'Import véhicule', mode: 'Véhicule conduit',
      docs: [
        { name: 'Facture d’achat ou contrat de vente', key: 'R7-facture', draw: R7invoice, kind: 'invoice', truth: () => ({ VIN: R7vin }) },
        { name: 'Carte grise étrangère ou équivalent', key: 'R7-carte-grise-corrigee', draw: () => R7registration(R7vin), kind: 'registration', truth: () => ({ VIN: R7vin }) }],
      expect: [] }],
  W, H
}
