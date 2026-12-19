// Affiche TransIT (A3 portrait, 1080×1527) → presentation/poster.html, rendue ensuite en PNG et PDF.
// Lancer : node presentation/poster.js
const fs = require('fs'), path = require('path')
const ROOT = path.join(__dirname, '..')
const font = 'file://' + ROOT + '/node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2'
const img = f => 'file://' + ROOT + '/brand/' + f

const doc = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-22" y="-28" width="44" height="56" rx="6" fill="#FCFDFF"/><rect x="-13" y="-16" width="26" height="5" rx="2.5" fill="#0283FA"/><rect x="-13" y="-5" width="26" height="3" rx="1.5" fill="#C3D1E6"/><rect x="-13" y="3" width="20" height="3" rx="1.5" fill="#C3D1E6"/><rect x="-13" y="11" width="24" height="3" rx="1.5" fill="#C3D1E6"/></g>`

const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Affiche TransIT</title>
<style>
@font-face{font-family:M;src:url('${font}');font-weight:200 800}
@page{size:1080px 1527px;margin:0}
*{box-sizing:border-box}html,body{margin:0;width:1080px;height:1527px;font-family:M,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.p{position:relative;width:1080px;height:1527px;overflow:hidden;background:#06142C;color:#F4F7FC}
.photo{position:absolute;inset:0;background:url('${img('poster-photo.jpg')}') center bottom/cover no-repeat}
.shade{position:absolute;inset:0;background:
linear-gradient(180deg,rgba(6,20,44,.97) 0%,rgba(7,24,52,.93) 26%,rgba(8,28,60,.62) 42%,rgba(8,28,60,.10) 56%,rgba(6,20,44,.35) 68%,rgba(6,20,44,.96) 84%,#06142C 100%),
radial-gradient(760px 520px at 90% 6%,rgba(2,131,250,.34),transparent 70%)}
.grid{position:absolute;inset:0;background-image:radial-gradient(rgba(111,182,255,.22) 1.5px,transparent 1.5px);background-size:34px 34px;mask-image:linear-gradient(180deg,rgba(0,0,0,.9) 0%,transparent 44%)}
.top{position:absolute;left:72px;right:72px;top:60px;display:flex;align-items:center;justify-content:space-between}
.brand{display:flex;align-items:center;gap:22px}
.tile{width:100px;height:100px;background:#FCFDFF;border-radius:24px;display:grid;place-items:center;box-shadow:0 10px 30px #00000055}
.tile img{width:80px;height:80px;object-fit:contain}
.brand .wm{height:62px}
.tag{font-size:17px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:#6FB6FF;text-align:right;line-height:1.55}
.h{position:absolute;left:72px;top:214px;width:950px}
.bar{width:112px;height:12px;background:#FA6934;border-radius:8px;margin-bottom:30px}
h1{font-size:108px;line-height:.98;letter-spacing:-.045em;font-weight:800;margin:0;text-shadow:0 6px 40px #06142C99}
h1 em{font-style:normal;color:#2D9BFF}
.sub{font-size:29px;line-height:1.42;color:#D5E1F2;margin:30px 0 0;width:820px;font-weight:500;text-shadow:0 2px 18px #06142CCC}
.sub b{color:#FFFFFF;font-weight:800}
.link{position:absolute;left:72px;right:72px;top:880px;height:220px}
.link svg.wire{position:absolute;left:0;top:0}
.node{position:absolute;top:26px;width:270px;background:#FCFDFF;color:#0A1F3E;border-radius:26px;padding:24px 26px;box-shadow:0 24px 50px #00000066}
.node b{display:block;font-size:30px;letter-spacing:-.02em;margin-top:10px}
.node span{font-size:19px;color:#4A5B76;font-weight:600}
.node .ic{width:52px;height:52px;border-radius:14px;background:#E6F1FE;display:grid;place-items:center}
.hub{position:absolute;left:50%;top:2px;transform:translateX(-50%);width:196px;height:196px;border-radius:50%;background:#FCFDFF;display:grid;place-items:center;box-shadow:0 0 0 14px #0283FA44,0 0 0 32px #0283FA1C,0 24px 50px #00000066}
.hub img{width:136px;height:136px;object-fit:contain}
.hubcap{position:absolute;left:50%;top:214px;transform:translateX(-50%);font-size:16px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:#8FC7FF;white-space:nowrap}
.foot{position:absolute;left:0;right:0;bottom:0;height:170px;background:#FCFDFF;color:#0A1F3E;display:flex;align-items:center;justify-content:space-between;padding:0 72px;border-top:8px solid #0283FA}
.foot .l{font-size:27px;font-weight:800;letter-spacing:-.01em;line-height:1.3;width:500px}
.foot .l small{display:block;font-size:17px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#0268C8;margin-top:9px}
.chips{display:flex;flex-direction:column;gap:10px;align-items:flex-end}
.chips span{white-space:nowrap;font-size:19px;font-weight:800;background:#E6F1FE;color:#0A1F3E;border-radius:99px;padding:8px 18px}
.chips span:last-child{background:#0A1F3E;color:#F4F7FC}
</style>
<div class="p">
<div class="photo"></div><div class="shade"></div><div class="grid"></div>
<div class="top"><div class="brand"><div class="tile"><img src="${img('transit-mark.png')}" alt=""></div><img class="wm" src="${img('transit-wordmark-white.png')}" alt="TransIT"></div>
<div class="tag">SaaS transitaire ↔ importateur<br>Algérie</div></div>
<div class="h"><div class="bar"></div>
<h1>Un seul espace.<br><em>Zéro perte.</em><br>Chaque dossier.</h1>
<p class="sub"><b>Factures, listes de colisage, connaissements :</b> TransIT réunit, organise et vérifie les documents de dédouanement, avant le dépôt.</p></div>
<div class="link">
<svg class="wire" width="936" height="220" viewBox="0 0 936 220" aria-hidden="true">
<defs><linearGradient id="w" x1="0" x2="1"><stop offset="0" stop-color="#0283FA"/><stop offset="1" stop-color="#6FB6FF"/></linearGradient></defs>
<path d="M270 116 H360" stroke="url(#w)" stroke-width="5" stroke-dasharray="3 14" stroke-linecap="round" fill="none"/>
<path d="M352 106 L364 116 L352 126" stroke="#0283FA" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
<path d="M576 116 H666" stroke="url(#w)" stroke-width="5" stroke-dasharray="3 14" stroke-linecap="round" fill="none"/>
<path d="M658 106 L670 116 L658 126" stroke="#6FB6FF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
${doc(318, 116, -8)}${doc(618, 116, 8)}
</svg>
<div class="node" style="left:0"><div class="ic"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#0268C8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V8l7-4 7 4v13"/><path d="M9 21v-6h6v6"/></svg></div><b>Importateur</b><span>verse ses pièces</span></div>
<div class="hub"><img src="${img('transit-mark.png')}" alt=""></div>
<div class="hubcap">TransIT · un seul dossier</div>
<div class="node" style="right:0"><div class="ic"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#0268C8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect x="2" y="6" width="20" height="14" rx="2"/></svg></div><b>Transitaire</b><span>prépare le dossier</span></div>
</div>
<div class="foot"><div class="l">La plateforme algérienne des documents de transit.<small>Transit &amp; logistique maritime</small></div>
<div class="chips"><span>Collecte · Organisation</span><span>Checklists &amp; alertes · Vérification</span></div></div>
</div></html>`
fs.writeFileSync(path.join(__dirname, 'poster.html'), html)
console.log('poster.html écrit')
