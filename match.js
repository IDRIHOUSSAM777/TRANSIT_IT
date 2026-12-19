// Rapprochement des noms de sociétés et des pays, sans modèle.
const plain = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().normalize('NFC')
// Formes juridiques et mots génériques ignorés pour comparer deux raisons sociales.
const noise = new Set(['SARL', 'EURL', 'SPA', 'SNC', 'SAS', 'SA', 'LTD', 'LIMITED', 'LLC', 'INC', 'CO', 'CORP', 'COMPANY', 'GMBH', 'SRL', 'ETS', 'ETABLISSEMENTS', 'STE', 'SOCIETE', 'GROUP', 'GROUPE', 'THE', 'DE', 'DU', 'DES', 'LA', 'LE', 'ET', 'AND',
  'ALGERIE', 'ALGERIA', 'ALGER', 'ALGIERS', 'DZ', 'CHINA', 'CHINE', 'TRADING', 'IMPORT', 'EXPORT', 'IMPORTEXPORT',
  'شركة', 'مؤسسة', 'ذات', 'المسؤولية', 'المحدودة', 'الجزائر'])
function tokens(s) {
  const t = plain(s).replace(/\b([A-Z])\.(?=[A-Z]\.?)/g, '$1').replace(/\./g, '').replace(/[^\p{L}\d]+/gu, ' ').trim()
  return t.split(' ').filter(w => w && !noise.has(w))
}
// Arabe → squelette latin (consonnes seulement), pour rapprocher un nom écrit en arabe de sa transcription latine.
const ar = { 'ا': '', 'أ': '', 'إ': '', 'آ': '', 'ء': '', 'ئ': 'Y', 'ؤ': 'W', 'ب': 'B', 'ت': 'T', 'ث': 'T', 'ج': 'J', 'ح': 'H', 'خ': 'K', 'د': 'D', 'ذ': 'D', 'ر': 'R', 'ز': 'Z', 'س': 'S', 'ش': 'C', 'ص': 'S', 'ض': 'D', 'ط': 'T', 'ظ': 'D', 'ع': '', 'غ': 'G', 'ف': 'F', 'ق': 'K', 'ك': 'K', 'ل': 'L', 'م': 'M', 'ن': 'N', 'ه': 'H', 'ة': '', 'و': '', 'ي': '', 'ى': '' }
const skel = w => /[؀-ۿ]/.test(w)
  ? [...w.replace(/^ال/, '')].map(c => ar[c] ?? '').join('').replace(/(.)\1+/g, '$1')
  : w.replace(/^(EL|AL)(?=[A-Z]{3})/, '').replace(/[AEIOUY]/g, '').replace(/[CQ]/g, 'K').replace(/SH|CH/g, 'C').replace(/(.)\1+/g, '$1')
function jaro(a, b) {
  if (a === b) return 1
  const r = Math.max(0, (Math.max(a.length, b.length) >> 1) - 1), ma = [], mb = []
  let m = 0
  for (let i = 0; i < a.length; i++) for (let j = Math.max(0, i - r); j < Math.min(b.length, i + r + 1); j++) if (!mb[j] && a[i] === b[j]) { ma[i] = mb[j] = true; m++; break }
  if (!m) return 0
  let t = 0, k = 0
  for (let i = 0; i < a.length; i++) if (ma[i]) { while (!mb[k]) k++; if (a[i] !== b[k]) t++; k++ }
  const j = (m / a.length + m / b.length + (m - t / 2) / m) / 3
  let p = 0; while (p < 4 && a[p] === b[p]) p++
  return j + p * .1 * (1 - j)
}
// Résultat : 'same' (même société), 'probable' (même nom en écritures différentes, à confirmer) ou 'different'.
function sameName(a, b, aliases = []) {
  const ka = tokens(a), kb = tokens(b)
  if (!ka.length || !kb.length) return { verdict: 'same', how: 'vide' }
  const A = ka.join(' '), Bk = kb.join(' ')
  if (A === Bk) return { verdict: 'same', how: 'forme juridique ignorée' }
  if (aliases.some(([x, y]) => (x === A && y === Bk) || (x === Bk && y === A))) return { verdict: 'same', how: 'alias confirmé' }
  const sa = new Set(ka), sb = new Set(kb)
  if (ka.every(w => sb.has(w)) || kb.every(w => sa.has(w))) return { verdict: 'same', how: 'mêmes mots' }
  const score = jaro(ka.join(''), kb.join(''))
  if (score >= .93) return { verdict: 'same', how: 'orthographe proche', score }
  // écritures différentes : comparer les squelettes de consonnes des mots distinctifs
  const ra = /[؀-ۿ]/.test(A), rb = /[؀-ۿ]/.test(Bk)
  if (ra !== rb) {
    const xa = ka.map(skel).filter(s => s.length >= 2), xb = kb.map(skel).filter(s => s.length >= 2)
    const hit = xa.find(x => xb.some(y => x === y || (x.length >= 3 && y.length >= 3 && jaro(x, y) >= .9)))
    if (hit) return { verdict: 'probable', how: 'translittération', key: hit }
  }
  return { verdict: 'different', score }
}
const countries = { CN: ['CHINE', 'CHINA', 'PRC', 'الصين'], TR: ['TURQUIE', 'TURKEY', 'TURKIYE', 'تركيا'], FR: ['FRANCE', 'فرنسا'], ES: ['ESPAGNE', 'SPAIN', 'إسبانيا'], IT: ['ITALIE', 'ITALY', 'إيطاليا'], DE: ['ALLEMAGNE', 'GERMANY', 'ألمانيا'], BR: ['BRESIL', 'BRAZIL', 'البرازيل'], AR: ['ARGENTINE', 'ARGENTINA', 'الأرجنتين'], IN: ['INDE', 'INDIA', 'الهند'], US: ['ETATS-UNIS', 'ETATS UNIS', 'USA', 'UNITED STATES', 'الولايات المتحدة'], AE: ['EMIRATS ARABES UNIS', 'EAU', 'UAE', 'UNITED ARAB EMIRATES', 'الإمارات'], TN: ['TUNISIE', 'TUNISIA', 'تونس'], MA: ['MAROC', 'MOROCCO', 'المغرب'], EG: ['EGYPTE', 'EGYPT', 'مصر'], SA: ['ARABIE SAOUDITE', 'SAUDI ARABIA', 'السعودية'], DZ: ['ALGERIE', 'ALGERIA', 'الجزائر'], VN: ['VIETNAM', 'VIET NAM'], KR: ['COREE DU SUD', 'SOUTH KOREA', 'KOREA'], JP: ['JAPON', 'JAPAN'], UA: ['UKRAINE'], RU: ['RUSSIE', 'RUSSIA'], NL: ['PAYS-BAS', 'NETHERLANDS', 'HOLLAND'], BE: ['BELGIQUE', 'BELGIUM'], PT: ['PORTUGAL'], GB: ['ROYAUME-UNI', 'UNITED KINGDOM', 'UK'], CA: ['CANADA'], MY: ['MALAISIE', 'MALAYSIA'], ID: ['INDONESIE', 'INDONESIA'], TH: ['THAILANDE', 'THAILAND'], PK: ['PAKISTAN'] }
function country(s) {
  const t = plain(s).replace(/[^\p{L} -]/gu, ' ').trim()
  for (const [code, names] of Object.entries(countries)) if (names.some(n => t === n || t.startsWith(n + ' ') || t.endsWith(' ' + n)) || t === code) return code
  return t || null
}
module.exports = { sameName, tokens, country, jaro }
