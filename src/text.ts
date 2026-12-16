const WORDS = ['null', 'eins', 'zwei', 'drei', 'vier', 'fuenf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwoelf', 'dreizehn', 'vierzehn', 'fuenfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn', 'zwanzig']
export function norm(x: string): string {
  let t = x.toLowerCase().replace(/²/g, '2').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
  t = t.normalize('NFD').replace(/[̀-ͯ]/g, '')
  t = t.replace(/(\d)\.(?=\d{3})/g, '$1').replace(/[^a-z0-9,]+/g, ' ').replace(/,(?!\d)/g, ' ').trim()
  t = t.replace(/^(der|die|das|ein|eine|einen|the|im|in|am|beim|auf|aus)\s+/, '')
  const w = WORDS.indexOf(t)
  return w >= 0 ? String(w) : t.replace(/\s+/g, '')
}
function lev(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length]
}
export function check(text: string, answers: string[]): boolean {
  if (answers.some((a) => a === text.trim())) return true
  const t = norm(text)
  if (!t) return false
  return answers.some((a) => {
    const n = norm(a)
    if (t === n) return true
    if (/\d/.test(n)) return new RegExp('^' + n + '[a-z]+$').test(t)
    if (/\d/.test(t)) return false
    return lev(t, n) <= (n.length >= 9 ? 2 : n.length >= 5 ? 1 : 0)
  })
}

/** Angetrunken lesen: In jedem längeren Wort tanzen die inneren Buchstaben, Anfang und Ende bleiben stehen. */
export const drunk = (text: string) => text.replace(/\p{L}{4,}/gu, (w) => {
  const x = [...w]
  let h = [...w].reduce((a, c) => (a * 31 + c.codePointAt(0)!) % 9973, 7)
  for (let i = x.length - 2; i > 1; i--) {
    h = (h * 137 + 29) % 9973
    const j = 1 + (h % (i - 1))
    ;[x[i], x[j]] = [x[j], x[i]]
  }
  return x.join('')
})
