// Exporte les 7 diapositives en un PDF 16:9 (1920×1080) : presentation/deck-print.html → brand/transit-deck.pdf
const fs = require('fs'), path = require('path')
const dir = __dirname, ROOT = path.join(dir, '..')
const deck = JSON.parse(fs.readFileSync(path.join(dir, 'deck.json'), 'utf8'))
const BLOBS = {
  '/_blob/74cf755c9ffb4c1d432a56cef1e50699': 'file://' + ROOT + '/brand/transit-mark.png',
  '/_blob/ad612f11a9bc91e0d2a826beafc01051': 'file://' + ROOT + '/brand/transit-wordmark-navy.png',
  '/_blob/f2b908c8570743f351af825e542896f1': 'file://' + ROOT + '/brand/transit-wordmark-white.png',
  '/_blob/1affb13f5a648557a9d0ec6899f74ec0': 'file://' + ROOT + '/brand/deck-cover.jpg',
  '/_blob/a58d18aec77e10bb726908c4981c9a14': 'file://' + ROOT + '/brand/deck-app.jpg'
}
const slides = deck.order.map(id => {
  let s = fs.readFileSync(path.join(dir, 'slides', id + '.html'), 'utf8')
  for (const [a, b] of Object.entries(BLOBS)) s = s.split(a).join(b)
  return s
})
const css = fs.readFileSync(path.join(dir, 'deck.css'), 'utf8')
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>TransIT · Pitch deck</title><style>
@font-face{font-family:'Manrope';src:url('file://${ROOT}/node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2') format('woff2');font-weight:200 800}
${css}
@page{size:1920px 1080px;margin:0}
html,body{margin:0;padding:0;width:1920px;background:#0A1F3E}
body>section{display:flex!important;width:1920px!important;height:1080px!important;break-after:page;page-break-after:always}
body>section:last-child{break-after:auto;page-break-after:auto}
body>section#cover{display:grid!important}
body>section aside{display:none!important}
.rise,.grow,.bar-grow{animation:none!important;opacity:1!important;transform:none!important}
.eyebrow::before{animation:none!important}
</style>${slides.join('\n')}</html>`
fs.writeFileSync(path.join(dir, 'deck-print.html'), html)
console.log('deck-print.html écrit ·', slides.length, 'diapositives')
