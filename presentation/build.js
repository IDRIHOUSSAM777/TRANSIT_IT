// Construit presentation.html (page publique /presentation) à partir des diapositives du pitch deck.
// Source : presentation/deck.json + deck.css + slides/<id>.html (mêmes fichiers que le deck Claude).
// Lancer : node presentation/build.js
const fs = require('fs'), path = require('path')
const dir = __dirname, deck = JSON.parse(fs.readFileSync(path.join(dir, 'deck.json'), 'utf8'))
// images du deck (assets Claude) → fichiers servis par Transit
const BLOBS = {
  '/_blob/74cf755c9ffb4c1d432a56cef1e50699': '/brand/transit-mark.png',
  '/_blob/ad612f11a9bc91e0d2a826beafc01051': '/brand/transit-wordmark-navy.png',
  '/_blob/f2b908c8570743f351af825e542896f1': '/brand/transit-wordmark-white.png',
  '/_blob/1affb13f5a648557a9d0ec6899f74ec0': '/brand/deck-cover.jpg',
  '/_blob/a58d18aec77e10bb726908c4981c9a14': '/brand/deck-app.jpg'
}
const slides = deck.order.map(id => {
  let s = fs.readFileSync(path.join(dir, 'slides', id + '.html'), 'utf8')
  for (const [a, b] of Object.entries(BLOBS)) s = s.split(a).join(b)
  return s
})
const css = fs.readFileSync(path.join(dir, 'deck.css'), 'utf8')
const page = fs.readFileSync(path.join(dir, 'viewer.html'), 'utf8')
  .replace('/*DECK_CSS*/', () => css)
  .replace('<!--SLIDES-->', () => slides.join('\n'))
  .replaceAll('%COUNT%', String(slides.length))
fs.writeFileSync(path.join(dir, '..', 'presentation.html'), page)
console.log('presentation.html ·', slides.length, 'diapositives')
