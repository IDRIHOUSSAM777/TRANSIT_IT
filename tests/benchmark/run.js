// Banc « formulaires réels » : chaque document en 3 qualités de scan, passé dans le vrai moteur.
// Lancer depuis la racine du projet : npm run benchmark  (ONLY=R1,R3 et QS=q200 pour filtrer). Polices macOS requises (voir forms.js).
const APP = process.cwd(), DIR = __dirname, fs = require('fs')
const req = m => require(require.resolve(m, { paths: [APP] }))
const A = require(APP + '/intelligence'), B = require(APP + '/bureau'), E = require(APP + '/embed')
const sharp = req('sharp'), PDF = req('pdfkit'), { createCanvas } = req('@napi-rs/canvas')
const { scenarios, W, H } = require(DIR + '/forms.js')
const OUT = DIR + '/docs'; fs.mkdirSync(OUT, { recursive: true })
const tag = process.argv[2] || 'run'

// qualités de numérisation
const Q = {
  q200: { label: 'Scan 200 dpi (PDF image + bandeau texte)', async make(png) {
    const jpg = await sharp(png).resize({ width: 1654 }).greyscale().jpeg({ quality: 85 }).toBuffer()
    return new Promise(res => { const d = new PDF({ size: 'A4', margin: 0 }), b = []; d.on('data', x => b.push(x)); d.on('end', () => res({ buf: Buffer.concat(b), ext: '.pdf' }))
      d.image(jpg, 0, 0, { width: 595.28, height: 841.89 }); d.fontSize(6).fillColor('#555').text('Numérisé le 18/12/2026 - page 1/1', 20, 8); d.end() }) } },
  q150: { label: 'Photo/scan 150 dpi penché, éclairage inégal, JPEG', async make(png) {
    const w = 1240, h = 1754, shade = createCanvas(w, h), g = shade.getContext('2d'), gr = g.createLinearGradient(0, 0, w, h)
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(60,45,20,0.28)'); g.fillStyle = gr; g.fillRect(0, 0, w, h)
    const base = await sharp(png).resize({ width: w }).composite([{ input: shade.toBuffer('image/png') }]).png().toBuffer()
    return { buf: await sharp(base).rotate(1.3, { background: '#dcd6c8' }).jpeg({ quality: 60 }).toBuffer(), ext: '.jpg' } } },
  q100: { label: 'Scan 100 dpi flou (qualité « fax »)', async make(png) {
    return { buf: await sharp(png).resize({ width: 827 }).blur(.6).greyscale().jpeg({ quality: 50 }).toBuffer(), ext: '.jpg' } } }
}
const strip = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^\p{L}\d]/gu, '')
function grade(truth, got) {
  if (got === undefined) return 'missed'
  if (typeof truth === 'number') return Math.abs(+got - truth) < .5 ? 'ok' : 'wrong'
  const t = strip(truth), g = strip(got); return g.includes(t) || t.includes(g) ? 'ok' : 'wrong'
}
;(async () => {
  const pngs = {}
  for (const s of scenarios) for (const d of s.docs) { pngs[d.key] = d.draw().toBuffer('image/png'); fs.writeFileSync(OUT + '/' + d.key + '-300dpi.png', pngs[d.key]) }
  const results = []
  for (const [qk, q] of Object.entries(Q)) for (const s of scenarios) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(s.id) || process.env.QS && !process.env.QS.split(',').includes(qk)) continue
    const docs = []
    for (const d of s.docs) {
      const { buf, ext } = await q.make(pngs[d.key]); const file = d.key + '-' + qk + ext; fs.writeFileSync(OUT + '/' + file, buf)
      const t0 = Date.now(), r = await A.scan(buf), comb = A.combine(r.pages), ms = Date.now() - t0
      const truth = d.truth(), goods = await E.goods(comb.values.produit)
      const fields = Object.entries(truth).map(([k, v]) => ({ k, truth: v, got: comb.values[k], status: grade(v, comb.values[k]) }))
      docs.push({ name: d.name, file, kindTruth: d.kind, kindGot: comb.kind, ocr: r.pages[0].confidence, chars: comb.chars, ms, fields,
        lines: Object.fromEntries(Object.entries(comb.evidence).map(([k, e]) => [k, (e.how || 'ligne') + ': ' + String(e.line).slice(0, 70)])),
        _c: { name: d.name, file, hash: r.hash, values: comb.values, warnings: comb.warnings, vin: comb.vin, extra: comb.extra, goods } })
    }
    const c = { id: s.id, client: s.client, type: s.type, mode: s.mode, info: { nif: s.nif }, step: 0, docs: docs.map(d => d._c) }
    const { alerts, findings, risk } = B.inspect(c), used = new Set()
    const expect = s.expect.map(e => { const hit = alerts.find(a => e.re.test(a)); if (hit) used.add(hit); return { label: e.label, legit: !!e.legit, caught: !!hit, by: hit || null } })
    const unread = alerts.filter(a => !used.has(a) && /^(Non lu|Montant introuvable)/.test(a))
    const falseAlarms = alerts.filter(a => !used.has(a) && !unread.includes(a))
    docs.forEach(d => delete d._c)
    results.push({ q: qk, qLabel: q.label, id: s.id, title: s.title, docs, alerts, findings, risk, expect, falseAlarms, unread })
    const f = docs.flatMap(d => d.fields), real = expect.filter(e => !e.legit)
    console.log(`${qk} ${s.id} | champs ${f.filter(x => x.status === 'ok').length}/${f.length} | anomalies ${real.filter(e => e.caught).length}/${real.length} | fausses alertes ${falseAlarms.length} | non lus ${unread.length} | OCR ${docs.map(d => d.ocr == null ? 'txt' : Math.round(d.ocr)).join('/')} | ${docs.map(d => d.ms).join('/')} ms`)
    for (const d of docs) for (const x of d.fields) if (x.status !== 'ok') console.log(`      ${d.file} ${x.k}: attendu ${x.truth} · lu ${x.got ?? '—'}`)
    falseAlarms.forEach(a => console.log('      ! ' + a))
  }
  fs.writeFileSync(DIR + '/results-' + tag + '.json', JSON.stringify(results, null, 1))
  const tot = k => { const R = results.filter(r => r.q === k), f = R.flatMap(r => r.docs.flatMap(d => d.fields)), e = R.flatMap(r => r.expect.filter(x => !x.legit))
    return `${k}: champs ${f.filter(x => x.status === 'ok').length}/${f.length} · anomalies ${e.filter(x => x.caught).length}/${e.length} · fausses alertes ${R.reduce((a, r) => a + r.falseAlarms.length, 0)}` }
  console.log('\nTOTAL  ' + Object.keys(Q).filter(k => results.some(r => r.q === k)).map(tot).join('  |  '))
  process.exit(0)
})()
