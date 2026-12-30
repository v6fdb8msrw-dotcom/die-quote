import { animate, motion } from 'motion/react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { CardId, Kind, Mod, Player } from './engine'

export const COLORS = ['#c8482f', '#2468b0', '#d9981c', '#7650b0', '#13988c', '#d94c84', '#4f8a35', '#3a3d48', '#7d8a99', '#7d4f2e',
  // 10 bis 14 Sonderfiguren, 15 bis 20 wieder wählbar, 21 bis 30 Sonderfiguren
  '#b9b5ab', '#25262f', '#33323a', '#6b4022', '#1c2440', '#8c5a86', '#3f8f96', '#a3702c', '#a82a3a', '#5c7fb8', '#6f7a4a', '#2b2740', '#33507c', '#2a2d38', '#5a2f7d', '#7a1f2b', '#6b5a3a', '#a03a44', '#6d2036', '#2f7d3a', '#8a5a34',
  // 31 bis 39 wieder wählbar, 40 Feuerwehr
  '#8fa9c9', '#c98648', '#a83296', '#e5622a', '#566a80', '#0b7fa8', '#9c7a3c', '#8d7f6c', '#3b3fb0', '#b3261e', '#8f1d2c']
/** Die Pechvögel, gleiche Reihenfolge wie COLORS und die Figuren im Pub */
export const LOOKS = ['Gockel Günther', 'Papagei Paco', 'Ente Elfriede', 'Eule Eulalia', 'Pfau Fabrizio', 'Flamingo Fiona', 'Tukan Toni', 'Pinguin Pit', 'Kakadu Karla', 'Pleitegeier Gerd',
  'Bankvogel', 'Don Krähone', 'Schluckspecht', 'Sheriff', 'Elster Estelle', 'Strauß Stefan', 'Pelikan Pelle', 'Kiwi Kevin', 'Specht Sepp', 'Möwe Moni', 'Dodo Detlef', 'Flattermann', 'Wachtmeister', 'Diebische Elster', 'Uhu Ulf', 'Richter Marabu', 'Kuckuck Kalle', 'Pater Storch', 'Baron Kondor', 'Plapperpapagei', 'Spatz Stibitz',
  'Schwan Siegfried', 'Wiedehopf Wanda', 'Kolibri Kiki', 'Papageitaucher Piet', 'Schuhschnabel Schorsch', 'Eisvogel Elli', 'Rotkehlchen Rudi', 'Gans Gisela', 'Kasuar Kasimir', 'Wasseramsel Wilma', 'Doktor Würger']
const art = import.meta.glob<string>('./birds/*.webp', { eager: true, import: 'default' })
export const BIRDS = LOOKS.map((_, i) => art[`./birds/${i}.webp`])

export const fmt = (n: number) => n.toLocaleString('de-DE').replace('-', '−')
export const signed = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '±') + fmt(Math.abs(n))
export const q1 = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** Die Bilder liegen einzeln in public/bild und werden erst geladen, wenn sie gebraucht werden */
export const picUrl = (id: string) => `${import.meta.env.BASE_URL}bild/${id}.webp`
export const ROUND: Record<Kind, { name: string; how: string }> = {
  normal: { name: 'Die Wette', how: 'Einer antwortet, alle anderen wetten.' },
  all: { name: 'Alle gegen alle', how: 'Gleiche Frage für alle. Erst tippen, dann auf einen Mitspieler wetten.' },
  duel: { name: 'Kopf an Kopf', how: 'Zwei am Buzzer. Wettet auf den Sieger, bevor die Frage kommt.' },
  team: { name: 'Team-Buzzer', how: 'Zwei Teams, drei Fragen. Alle setzen auf ihr eigenes Team.' },
  dumm: { name: 'Der Dümmste fliegt', how: 'Reihum eine Frage, Antwort eintippen. Wettet vorher, wer als Erster fliegt.' },
  bluff: { name: 'Bluff-Runde', how: 'Jeder erfindet eine falsche Antwort. Findet die Wahrheit. Wer andere reinlegt, kassiert.' },
  geier: { name: 'Pleitegeier', how: 'Der Führende gegen alle. Weiß er es nicht, teilen sich die Schlauen seine Beute.' },
  kopfgeld: { name: 'Kopfgeld', how: 'Der Sheriff jagt den Führenden, sobald der zu weit vorne liegt. Weiß er es nicht, knallt es.' },
  gericht: { name: 'Vor Gericht', how: 'Der Richter besucht den mit den meisten Schulden. Eine richtige Antwort streicht die Hälfte.' },
  don: { name: 'Schutzgeld', how: 'Verzockt sich jemand, kommt Don Krähone. Wer falsch antwortet, wird abgeknallt und zahlt.' },
  finale: { name: 'Finale', how: 'Bis zu drei Fragen für alle. Nach jeder: aussteigen oder weiter zocken?' },
  auktion: { name: 'Auktion', how: 'Ihr seht nur die Kategorie. Das höchste Gebot bekommt die Frage.' },
  near: { name: 'Schätzduell', how: 'Alle schätzen. Wer am nächsten dran ist, holt den Topf.' },
  blitz: { name: '60 Sekunden', how: 'Einer gegen die Uhr. Wettet, wie viele Punkte er schafft. Fehler kosten einen Punkt.' },
  liste: { name: 'Nenne fünf', how: 'Eine Kategorie, 60 Sekunden, drei Fehler. Wettet, wie viele er schafft.' },
  emoji: { name: 'Emoji-Rätsel', how: 'Alle rätseln gleichzeitig, drei Mal. Wer am schnellsten ist, bekommt am meisten.' },
  wer: { name: 'Wer von uns?', how: 'Alle stimmen geheim ab. Dann wettet ihr, wen es trifft.' },
}
/** Namen der Extras, die zwischen den Runden kommen */
export const EXTRA: Record<Exclude<CardId, Kind>, string> = { granate: 'Dynamit', spatz: 'Abstauberrunde', molo: 'Molotow', bar: 'Der Barkeeper', roulette: 'Roulette', blackjack: 'Blackjack', kampf: 'Superhelden-Duell', elster: 'Die diebische Elster', uhu: 'Der Wahrsager', razzia: 'Razzia', koffer: 'Schwarzmarkt', hochzeit: 'Hochzeit', testament: 'Das Testament' }
export const titleOf = (id: CardId) => (id in EXTRA ? EXTRA[id as keyof typeof EXTRA] : ROUND[id as Kind].name)
export const MODS: Record<Mod, { name: string; how: string }> = {
  none: { name: '', how: '' },
  blind: { name: 'Blindwette', how: 'Gesetzt wird, bevor die Frage kommt. Gewinne zählen doppelt.' },
  sturz: { name: 'Quotensturz', how: 'Die Quoten sind vertauscht. Der Experte ist Außenseiter.' },
  insider: { name: 'Insider-Tipp', how: 'Einer sieht heimlich, was die anderen setzen.' },
}

export function Chip({ color, size, style }: { color: string; size?: string; style?: CSSProperties }) {
  return (
    <svg className="chip" viewBox="0 0 40 40" style={{ width: size, height: size, ...style }} aria-hidden>
      <circle cx="20" cy="20" r="19.5" fill={color} />
      <circle cx="20" cy="20" r="16.6" fill="none" stroke="#fffdf7" strokeWidth="5.8" strokeDasharray="8.7 8.68" />
      <circle cx="20" cy="20" r="12.4" fill={color} stroke="#fffdf7" strokeWidth="1.1" />
      <circle cx="20" cy="20" r="19.3" fill="none" stroke="#0003" strokeWidth=".6" />
    </svg>
  )
}

export function Avatar({ p, className = '' }: { p: Pick<Player, 'name' | 'color' | 'photo'>; className?: string }) {
  return (
    <span className={'avatar ' + className} style={{ background: COLORS[p.color] }}>
      <img className={p.photo ? '' : 'bird'} src={p.photo || BIRDS[p.color]} alt="" />
    </span>
  )
}

/** Zahl, die sichtbar hoch- oder herunterzählt. */
export function Count({ n }: { n: number }) {
  const [v, set] = useState(n)
  const from = useRef(n)
  useEffect(() => {
    const c = animate(from.current, n, { duration: 0.9, ease: 'easeOut', onUpdate: (x) => { from.current = x; set(x) } })
    return () => c.stop()
  }, [n])
  return <span className="num">{fmt(Math.round(v))}</span>
}

export const Pop = ({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) => (
  <motion.div className={className} initial={{ opacity: 0, y: 14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 26, delay }}>
    {children}
  </motion.div>
)

/** Schriftzug: das „o“ ist ein rollender Pokerchip. */
export function Logo({ className = '' }: { className?: string }) {
  const w = (x: string, at: number) => [...x].map((c, i) => <span key={at + i} className={c === 'o' ? 'coin' : ''} style={{ '--i': at + i } as CSSProperties}>{c === 'o' ? <Chip color="#b8342a" /> : c}</span>)
  return <h1 className={'logo ' + className} aria-label="Die Quote"><span className="l1" aria-hidden>{w('Die', 0)}</span><span className="l2" aria-hidden>{w('Quote', 3)}</span></h1>
}

/** Übergang: ein riesiger Chip rollt durchs Bild und zieht den grünen Filz hinter sich her. */
export function Wipe({ run }: { run: number }) {
  return run ? <div className="wipe" key={run} aria-hidden><div className="cloth" /><div className="roll"><Chip color="#b8342a" /></div></div> : null
}
export const WIPE_MID = 620

export const LETTERS = ['A', 'B', 'C', 'D']
