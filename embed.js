// Modèle local d'embeddings multilingue (français, anglais, arabe). Aucun appel réseau à l'usage.
// Sert à comparer le sens des désignations de marchandises et à reconnaître leur famille.
// Désactivable avec TRANSIT_EMBED=0 : le moteur retombe alors sur le dictionnaire de mots-clés.
const path = require('path'), fs = require('fs'), G = require('./goods')
const LOCAL = path.join(__dirname, 'models', 'transit-minilm') // version réduite livrée avec l'application
const REMOTE = 'Xenova/paraphrase-multilingual-MiniLM-L12-v2'
let pipe = null, loading = null, protos = null
async function load() {
  if (process.env.TRANSIT_EMBED === '0') return null
  if (pipe) return pipe
  loading ??= (async () => {
    try {
      const T = await import('@huggingface/transformers')
      const local = fs.existsSync(path.join(LOCAL, 'onnx', 'model_quantized.onnx'))
      if (local) { T.env.localModelPath = path.dirname(LOCAL) + '/'; T.env.allowRemoteModels = false }
      else T.env.cacheDir = path.resolve('private/models')
      pipe = await T.pipeline('feature-extraction', local ? path.basename(LOCAL) : REMOTE, {
        dtype: 'q8', session_options: { enableCpuMemArena: false, enableMemPattern: false, intraOpNumThreads: 1 } })
      console.log('Modèle local chargé · ' + (local ? 'transit-minilm (FR/EN/AR)' : REMOTE))
    } catch (e) { console.log('Modèle local indisponible · dictionnaire seul · ' + e.message) }
    return pipe
  })()
  return loading
}
// Le modèle est sensible à la casse : les documents en MAJUSCULES sont passés en minuscules.
async function vectors(texts) {
  const p = await load()
  if (!p) return null
  const out = await p(texts.map(t => String(t).toLowerCase().slice(0, 300)), { pooling: 'mean', normalize: true })
  return out.tolist().map(v => v.map(x => Math.round(x * 1e4) / 1e4))
}
const cos = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0)
// Famille de marchandise : mots-clés d'abord (explicites), modèle ensuite (sens).
async function goods(text) {
  if (!text) return null
  const kw = G.byWords(text)
  let v = null
  try { v = await vectors([text]) } catch { v = null }
  if (!v) return kw ? { family: kw.id, by: 'dictionnaire' } : null
  protos ??= await vectors(G.families.map(f => f.proto))
  const ranked = protos.map((p, i) => [cos(v[0], p), G.families[i]]).sort((a, b) => b[0] - a[0])
  const [score, best] = ranked[0]
  const family = kw ? kw.id : score >= .45 ? best.id : null
  return { family, by: kw ? (kw.id === best.id ? 'dictionnaire et modèle' : 'dictionnaire') : 'modèle', score: +score.toFixed(2), vec: v[0] }
}
module.exports = { load, vectors, goods, cos }
