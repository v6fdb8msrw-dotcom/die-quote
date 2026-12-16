import { AnimatePresence, motion } from 'motion/react'
import { Heart, Maximize, Pause, Play, SkipForward, Volume2, VolumeX, X } from 'lucide-react'
import QRCode from 'qrcode'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { bombOf, cardDue, cardOf, HALF, halfOrder, here, NADE, donAt, LOAN, PROTECTION, SHERIFF, VISITS, LIST_PAY, LIST_RANGES, missOpen, answering, bettors, bluffOrder, closest, debt, dummTurn, elected, isSingle, minutes, nearPot, num, off, pollCount, PRIZE, questionVisible, RANGES, ranking, revealOrder, SPECIALS, teamOf, type Player, type State } from './engine'
import { colorOf, handValue, isBlackjack } from './casino'
import { LIST_MISSES, LIST_NEED, LISTS } from './lists'
import { code, getSnap, host, now, subscribe } from './host'
import { joinBase, LOCAL } from './net'
import { Avatar, BIRDS, Chip, COLORS, Count, fmt, LETTERS, Logo, LOOKS, MODS, Pop, q1, ROUND, signed, titleOf, Wipe, WIPE_MID } from './parts'
import { RULES } from './regeln'
import { ROLL } from './pub/casino'
import { Stage } from './pub/stage'
import { quick, CATS, options, QUESTIONS, solution, type Question } from './questions'
import { isMuted, setMuted, sfx, unlock } from './sound'

const rand = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

/** Namensschild, wird von der 3D-Bühne an die Figur geheftet. */
function Plate({ s, p, stage }: { s: State; p: Player; stage: Stage | null }) {
  const r = s.r
  const pays = s.phase === 'payout' && r ? r.pays.filter((x) => x.pid === p.id) : []
  const sum = s.phase === 'kasse' ? s.casino!.out[p.id] ?? 0 : pays.reduce((a, b) => a + b.delta, 0)
  let mark = ''
  if (r) {
    if ((s.phase === 'answer' && answering(s).length > 1 && r.typed[p.id] !== undefined) || (s.phase === 'lie' && r.lies[p.id] !== undefined) || (s.phase === 'poll' && r.polls[p.id])) mark = 'fertig'
    if (s.phase === 'bid' && r.bids[p.id] !== undefined) mark = 'hat geboten'
    if (s.phase === 'bet' && r.bets[p.id]) mark = r.bets[p.id].pass ? 'setzt aus' : 'hat gesetzt'
  }
  const c = s.casino
  if (c) {
    const h = c.hands[p.id], v = h ? handValue(h) : 0
    mark = s.phase === 'roulette' || s.phase === 'einsatz' ? (c.ready.includes(p.id) ? 'hat gesetzt' : '') : h ? (isBlackjack(h) ? 'Blackjack' : v > 21 ? `${v}, zu viel` : String(v)) : ''
  }
  const team = r?.kind === 'team' ? teamOf(r, p.id) : null
  return (
    <div className={`plate ${p.online ? '' : 'off'} ${team ? 'team' + team : ''}`} ref={(el) => { if (el) stage?.plates.set(p.id, el); else stage?.plates.delete(p.id) }}>
      {p.photo && <Avatar p={p} />}
      <span className="who"><b>{p.name}</b>
        {r?.kind === 'dumm' ? <span className="lives">{Array.from({ length: r.lives ?? s.settings.lives }, (_, i) => <Heart key={i} className={i < p.lives ? '' : 'gone'} />)}</span>
          : s.phase === 'lobby' ? <span className="sub">{LOOKS[p.color]}</span>
            : <span className="chips"><Chip color={COLORS[p.color]} /><Count n={p.chips} /></span>}
        {p.loans.length > 0 && <span className="debt">{p.loans.length === 1 ? 'Schuldschein' : p.loans.length + ' Schuldscheine'}</span>}
      </span>
      {s.phase === 'lobby' && <button className="kick" onClick={() => host.kick(p.id)} aria-label={`${p.name} vom Tisch nehmen`}><X /></button>}
      <AnimatePresence>
        {mark && <motion.span key={mark} className="mark" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>{mark}</motion.span>}
        {sum !== 0 && <motion.span key="sum" className={'delta ' + (sum > 0 ? 'plus' : 'minus')} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: 1.8 }}>{signed(sum)}</motion.span>}
      </AnimatePresence>
    </div>
  )
}

/** Restzeit als schmale Leiste am unteren Rand. */
function Timer({ s }: { s: State }) {
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let raf = 0
    let beep = 99
    const loop = () => {
      const left = s.pausedLeft ?? (s.until === null ? 0 : s.until - now())
      const f = s.total ? Math.max(0, left / s.total) : 0
      if (bar.current) { bar.current.style.transform = `scaleX(${f})`; bar.current.className = f < 0.2 ? 'hot' : '' }
      const sec = Math.ceil(left / 1000)
      if (sec !== beep && sec > 0 && sec <= 5 && ['bet', 'answer', 'say', 'buzz', 'stake', 'lie', 'bid', 'poll', 'blitz', 'liste', 'wahl', 'tresen', 'roulette', 'einsatz', 'karten'].includes(s.phase) && s.pausedLeft === null) sfx.tick()
      beep = sec
      raf = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [s.seq, s.until, s.pausedLeft, s.total, s.phase])
  return ['stake', 'bet', 'answer', 'buzz', 'say', 'judge', 'vote', 'double', 'lie', 'bid', 'poll', 'blitz', 'liste', 'aim', 'heiss', 'karte', 'wahl', 'tresen', 'roulette', 'einsatz', 'karten'].includes(s.phase) ? <div className="timer" aria-hidden><div ref={bar} /></div> : null
}

/** Wo die Anzeige liegt: auf dem Filz, als Band unten, als Tafel rechts oder groß in der Mitte. */
function place(s: State, potView: boolean): string {
  const k = s.r?.kind
  if (s.phase === 'lobby') return 'left'
  if (s.phase === 'runde') return 'splash start'
  if (s.phase === 'kasse') return 'side'
  if (s.phase === 'zeche') return 'lower late'
  if (s.phase === 'halbzeit' || s.phase === 'wahl' || s.phase === 'tresen' || s.casino && s.phase !== 'karte') return 'lower'
  if (s.phase === 'quote') return 'splash'
  if (s.phase === 'shot') return s.gun?.by === SHERIFF ? 'lower late slow' : 'lower late'
  if (s.phase === 'title' && VISITS.includes(k!)) return k === 'kopfgeld' ? 'side wait' : 'lower wait'
  if (s.phase === 'title') return k === 'normal' ? 'lower' : 'splash'
  if (s.phase === 'karte') return 'splash'
  if (s.phase === 'lie' || s.phase === 'poll') return 'felt'
  if (s.phase === 'bet' && k === 'bluff') return 'side'
  if (s.phase === 'bet') return questionVisible(s) && !potView ? 'felt' : 'lower'
  if (s.phase === 'answer') return k === 'all' || k === 'near' || k === 'geier' || k === 'don' || k === 'finale' ? 'felt' : 'lower'
  if (s.phase === 'reveal') return ['all', 'near', 'geier', 'bluff', 'wer', 'liste', 'finale'].includes(k!) ? 'side' : 'lower'
  if (s.phase === 'buzz') return 'felt'
  if (['payout', 'debts', 'final', 'vote'].includes(s.phase)) return 'side'
  return 'lower'
}

function Lobby({ s }: { s: State }) {
  const url = useMemo(() => {
    const u = new URL(joinBase())
    u.search = ''
    u.hash = ''
    u.searchParams.set('join', code)
    if (LOCAL) u.searchParams.set('net', 'local')
    return u.toString()
  }, [])
  const [qr, setQr] = useState('')
  useEffect(() => void QRCode.toString(url, { type: 'svg', margin: 0, color: { dark: '#16261e', light: '#0000' } }).then(setQr), [url])
  return (
    <Pop className="center lobby">
      <Logo />
      <a className="qr" href={url} target="_blank" rel="noreferrer" aria-label="Als Spieler beitreten" dangerouslySetInnerHTML={{ __html: qr }} />
      <p>{s.players.length ? `${s.players.length} von 10 am Tisch` : 'Mit dem Handy scannen und Platz nehmen'}</p>
      <p className="code">In der App den Code <b>{code}</b> eingeben</p>
    </Pop>
  )
}
function LobbyBar({ s, onStart }: { s: State; onStart: () => void }) {
  const x = s.settings
  const all = [...SPECIALS, ...VISITS.map((k) => [k, 2] as const)]
  const [open, setOpen] = useState(false)
  const opt = <K extends keyof typeof x>(k: K, v: (typeof x)[K], label: string) => (
    <button key={label} className={x[k] === v ? 'on' : ''} aria-pressed={x[k] === v} onClick={() => host.settings({ [k]: v })}>{label}</button>
  )
  return (
    <motion.div className="bar" initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }}>
      <label>{s.players.length < 2 ? 'Partie' : `Partie, etwa ${minutes(s)} Min.`}<span className="seg">{opt('length', 2, 'Kurz')}{opt('length', 3, 'Normal')}{opt('length', 4, 'Lang')}</span></label>
      <label>Spezialrunden<span className="seg"><button aria-expanded={open} onClick={() => setOpen(!open)}>{all.length - x.off.length} von {all.length} an</button></span></label>
      <AnimatePresence>{open && (
        <motion.div className="specials" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 14 }}>
          {all.map(([k, min]) => {
            const on = !x.off.includes(k)
            return <button key={k} className={on ? 'on' : ''} aria-pressed={on} onClick={() => host.settings({ off: on ? [...x.off, k] : x.off.filter((y) => y !== k) })}><b>{ROUND[k].name}</b><span>{s.players.length >= 2 && s.players.length < min ? `ab ${min} Spielern` : ROUND[k].how}</span></button>
          })}
          <div className="more">
            <button className="ghost" aria-pressed={x.gun !== false} onClick={() => host.settings({ gun: x.gun === false })}>Schrotflinte: {x.gun === false ? 'aus' : 'an'}</button>
            <button className="ghost" aria-pressed={x.nade !== false} onClick={() => host.settings({ nade: x.nade === false })}>Dynamit: {x.nade === false ? 'aus' : 'an'}</button>
            <button className="ghost" aria-pressed={x.casino !== false} onClick={() => host.settings({ casino: x.casino === false })}>Casino: {x.casino === false ? 'aus' : 'an'}</button>
            <button className="ghost" aria-pressed={x.bar !== false} onClick={() => host.settings({ bar: x.bar === false })}>Barkeeper: {x.bar === false ? 'aus' : 'an'}</button>
            <button className="ghost" aria-pressed={x.cards !== false} onClick={() => host.settings({ cards: x.cards === false })}>Erklärkarten: {x.cards === false ? 'aus' : 'an'}</button>
            <button className="ghost" onClick={() => host.settings({ off: x.off.length ? [] : all.map(([k]) => k) })}>{x.off.length ? 'Alle an' : 'Alle aus'}</button>
            {!x.off.includes('dumm') && <><label>Dümmster (bei vielen kürzer): Runden<span className="seg">{opt('passes', 1, '1')}{opt('passes', 2, '2')}{opt('passes', 3, '3')}</span></label><label>Leben<span className="seg">{opt('lives', 1, '1')}{opt('lives', 2, '2')}</span></label></>}
          </div>
        </motion.div>
      )}</AnimatePresence>
      <button className="go" disabled={s.players.length < 2} onClick={onStart}>{s.players.length < 2 ? 'Mindestens 2 Spieler' : 'Los geht’s'}</button>
    </motion.div>
  )
}

/** Auswahl A bis D; nach der Auflösung leuchtet die richtige. */
function Opts({ q, solved = false, tol = true }: { q: Question; solved?: boolean; tol?: boolean }) {
  const o = options(q)
  if (!o) return q.tol !== undefined && !solved && tol ? <p className="tol">Schätzen! Bis {fmt(q.tol)} daneben zählt noch.</p> : null
  return <ol className={'opts n' + o.length}>{o.map((x, i) => <li key={x} className={solved ? (x === q.a[0] ? 'ok' : 'dim') : ''}>{o.length > 2 && <i>{LETTERS[i]}</i>}<b>{x}</b></li>)}</ol>
}

const name = (s: State, id: string) => s.players.find((p) => p.id === id)?.name ?? ''

/** Erklärkarte: was in dieser Runde zu tun ist. */
function Rule({ s }: { s: State }) {
  const id = cardOf(s), x = RULES[id], all = here(s), n = all.filter((i) => s.read?.includes(i)).length
  return (
    <motion.div className="rule" initial={{ rotateY: 90, y: 40, opacity: 0 }} animate={{ rotateY: 0, y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 170, damping: 20 }}>
      <h2>{titleOf(id)}</h2>
      <ol>{x.steps.map(([Icon, t], i) => <motion.li key={t} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.35 + i * 0.25 }}><Icon aria-hidden /><span>{t}</span></motion.li>)}</ol>
      <p className="win">{x.win}</p>
      <p className="ready">{n ? `${n} von ${all.length} haben es verstanden` : 'Alles klar? Drückt am Handy auf „Verstanden“.'}</p>
    </motion.div>
  )
}

/** Sekunden seit Beginn der Phase */
function usePast(s: State) {
  const past = () => (s.total - (s.pausedLeft ?? (s.until ?? 0) - now())) / 1000
  const [t, set] = useState(past)
  useEffect(() => {
    const x = setInterval(() => set(past()), 100)
    return () => clearInterval(x)
  }, [s.until, s.pausedLeft])
  return t
}

/** Zwischenstand: Die Kamera fährt vom Letzten zum Ersten, hier steht, wer gerade zu sehen ist. */
function Half({ s }: { s: State }) {
  const ids = halfOrder(s), i = Math.min(ids.length - 1, Math.floor((usePast(s) - 0.8) / HALF(ids.length)))
  if (i < 0) return <Pop className="center"><h2 className="big">Zwischenstand</h2></Pop>
  return <Pop className="center rank" key={i}><i className="num">{ids.length - i}</i><h2 className="big">{name(s, ids[i])}</h2><em className="num">{fmt(s.players.find((p) => p.id === ids[i])!.chips)} Chips</em></Pop>
}

function Table({ s }: { s: State }) {
  const c = s.casino!, t = usePast(s), open = here(s).filter((i) => !c.ready.includes(i))
  const wait = <p>{open.length ? `${open.length === 1 ? `Es fehlt noch ${name(s, open[0])}` : `${open.length} überlegen noch`}` : 'Alle sind fertig'}</p>
  const col = { red: 'Rot', black: 'Schwarz', green: 'Null' }[colorOf(Math.max(0, c.n))]
  switch (s.phase) {
    case 'roulette': return <Pop className="center"><h2 className="big">Macht eure Einsätze</h2><p>Legt eure Chips am Handy auf den Tisch, höchstens die Hälfte.</p>{wait}</Pop>
    case 'einsatz': return <Pop className="center"><h2 className="big">Alle gegen die Bank</h2><p>Setzt am Handy, höchstens die Hälfte eurer Chips.</p>{wait}</Pop>
    case 'karten': return <Pop className="center"><h2 className="big">Noch eine Karte?</h2><p>Nah an 21, aber nicht darüber.</p>{wait}</Pop>
    case 'kugel': return t < ROLL + 1.8 ? <div className="center"><h2 className="big">Nichts geht mehr</h2></div> : <Pop className={'center ball ' + colorOf(c.n)}><b className="num">{c.n}</b>{c.n > 0 && <h2 className="big">{col}</h2>}</Pop>
    case 'haus': {
      const n = Math.min(c.bank.length, t < 1.2 ? 1 : 2 + Math.floor(Math.max(0, t - 1.2) / 1.1)), v = handValue(c.bank.slice(0, n)), done = n === c.bank.length
      return <div className="center"><h2 className="big" key={n}>{done && isBlackjack(c.bank) ? 'Die Bank hat Blackjack' : done && v > 21 ? `Die Bank hat ${v} und verliert` : `Die Bank hat ${v}`}</h2></div>
    }
  }
  const rows = Object.entries(c.out).sort((a, b) => b[1] - a[1])
  return (
    <div className="center wide">
      {c.game === 'roulette' ? <div className={'ball small ' + colorOf(c.n)}><b className="num">{c.n}</b></div> : <h2>{handValue(c.bank) > 21 ? 'Die Bank hat zu viel' : `Die Bank hat ${handValue(c.bank)}`}</h2>}
      <ul className={'pays' + (rows.length > 7 ? ' tight' : '')}>
        {rows.map(([id, d], i) => (
          <motion.li key={id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <b>{name(s, id)}</b><span>{c.game === 'blackjack' ? `${handValue(c.hands[id])} Punkte` : d > 0 ? 'Treffer' : d < 0 ? 'daneben' : c.free.includes(id) ? 'auf Kosten des Hauses' : 'plus minus null'}</span><em className={d > 0 ? 'plus' : d < 0 ? 'minus' : ''}>{signed(d)}</em>
          </motion.li>
        ))}
      </ul>
    </div>
  )
}

function Center({ s }: { s: State }) {
  const r = s.r
  if (s.phase === 'lobby') return <Lobby s={s} />
  if (s.phase === 'runde') {
    const end = r!.kind === 'finale'
    return <><motion.div className="cut" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.55, ease: 'easeOut' }} /><motion.div className="roundno" initial={{ opacity: 0, letterSpacing: '.28em', scale: 0.92 }} animate={{ opacity: [0, 1, 1, 0], letterSpacing: '0em', scale: 1.04 }} transition={{ duration: 3.3, times: [0, 0.16, 0.84, 1], letterSpacing: { duration: 1.1, ease: 'easeOut' } }}>{end ? 'Letzte Runde' : <>Runde <b className="num">{s.idx + 1}</b></>}</motion.div></>
  }
  if (s.phase === 'halbzeit') return <Half s={s} />
  if (s.phase === 'tresen') return <Pop className="center"><h2 className="big">{name(s, s.bar!.by)} ruft den Barkeeper</h2><p>Wer muss gleich Trinkgeld zahlen? Das Geld bekommt {name(s, s.bar!.by)}.</p></Pop>
  if (s.phase === 'zeche') return <Pop className="center"><h2 className="big">{name(s, s.bar!.at!)} zahlt {fmt(s.bar!.amt)} Chips Trinkgeld</h2><p>{s.bar!.amt ? `Alles für ${name(s, s.bar!.by)}. Zum Wohl!` : 'Da war leider nichts zu holen.'}</p></Pop>
  if (s.casino && s.phase !== 'karte') return <Table s={s} />
  if (s.phase === 'debts') return <Debts s={s} />
  if (s.phase === 'final') return <Final s={s} />
  if (s.gun) return s.gun.at
    ? <Pop className="center"><h2>{s.gun.by === SHERIFF ? 'Der Sheriff' : name(s, s.gun.by)} erwischt {name(s, s.gun.at)}</h2><p>{s.gun.amt ? `${fmt(s.gun.amt)} Chips ${s.gun.by === SHERIFF ? 'Kopfgeld' : 'Beute'}` : 'Leider nichts zu holen'}</p></Pop>
    : <Pop className="center"><h2>{name(s, s.gun.by)} hat die Flinte</h2><p>Zweimal in Folge richtig getippt. Wer kriegt die Ladung ab?</p></Pop>
  if (s.phase === 'karte') return <Rule s={s} />
  if (s.nade) {
    const at = name(s, s.nade.at)
    if (s.phase === 'granate') return <Pop className="center"><p className="what">{bombOf(s).q}</p><h2>Dynamit! Nennt reihum einen Begriff</h2><p>Die Lunte wird immer kürzer. Wer nichts mehr weiß, fliegt in die Luft und verliert {NADE} Chips.</p></Pop>
    if (s.phase === 'heiss') {
      const l = s.nade.last
      return <div className="center hot"><p className="what">{bombOf(s).q}</p><h2 key={at}>{at} hat das Dynamit</h2><p className="said" aria-live="polite">{l ? <><em className={l.ok ? 'plus' : 'minus'}>{l.text}</em> {l.ok ? 'zählt' : l.dup ? 'war schon' : 'steht nicht auf der Liste'}</> : 'Einen Begriff ins Handy tippen'}</p></div>
    }
    return <Pop className="center"><h2 className="big">Bumm! {at} fällt nichts mehr ein</h2><p>{s.nade.used.length} {s.nade.used.length === 1 ? 'Begriff' : 'Begriffe'} habt ihr geschafft. {s.nade.amt ? `${fmt(s.nade.amt)} Chips sind futsch` : 'Da war nichts mehr zu holen'}</p></Pop>
  }
  if (s.guest) return <Pop className="center"><h2>Der Bankvogel leiht {name(s, s.guest)} {LOAN} Chips</h2><p>Abgerechnet wird am Ende, mit Zinsen.</p></Pop>
  if (!r) return null
  const q = QUESTIONS[r.q]
  const mod = MODS[r.mod]
  const info = ROUND[r.kind]
  const who = r.who[0]

  if (s.phase === 'title' && r.kind === 'kopfgeld') return <Wanted s={s} />
  if (s.phase === 'title' && r.kind === 'don') return <div className="center"><h2 className="big">Don Krähone kassiert Schutzgeld</h2><p>Eine Frage für alle. Wer falsch liegt, zahlt {PROTECTION} Chips an die, die es wissen.</p></div>
  if (s.phase === 'wahl') return <Pop className="center"><h2>{name(s, who)} darf sich das Thema aussuchen</h2><div className="pickcat">{r.choice!.map((i, k) => <span key={i}>{k > 0 && <i>oder</i>}<b>{CATS[QUESTIONS[i].c]}</b></span>)}</div><p>Das Vorrecht des Letzten.</p></Pop>
  if (s.phase === 'title')
    return (
      <Pop className="center">
        <h2 className="big">{r.kind === 'normal' ? name(s, who) : info.name}</h2>
        {r.kind === 'duel' && <div className="vs"><b>{name(s, r.who[0])}</b><i>gegen</i><b>{name(s, r.who[1])}</b></div>}
        {(r.kind === 'geier' || r.kind === 'blitz' || r.kind === 'liste') && <div className="vs"><b>{name(s, who)}</b>{r.kind === 'geier' && <i>gegen alle</i>}</div>}
        {r.kind === 'geier' && r.price > 0 && <p>Beute: {fmt(r.price)} Chips</p>}
        {mod.name ? <div className="modcard"><b>{mod.name}</b><p>{mod.how}</p></div> : (r.kind === 'normal' || !cardDue(s)) && <p>{r.kind === 'normal' ? 'ist dran' : info.how}</p>}
      </Pop>
    )
  const list = r.li >= 0 ? LISTS[r.li] : null
  const visible = questionVisible(s)
  // Wer setzt, ohne die Frage zu kennen, muss wenigstens das Thema groß sehen
  const ct = 'cat' + (!visible && ['stake', 'bet', 'bid'].includes(s.phase) ? ' theme' : '')
  const cat = list ? <div className="cat">{CATS[list.c]}<span className="dots">{[1, 2, 3].map((i) => <i key={i} className={i <= list.d ? 'on' : ''} />)}</span></div> : r.kind !== 'team' && r.kind !== 'dumm' && r.kind !== 'wer' && r.kind !== 'blitz' && <div className={ct}>{CATS[q.c]}<span className="dots">{[1, 2, 3].map((i) => <i key={i} className={i <= q.d ? 'on' : ''} />)}</span></div>
  const quotes = (isSingle(r.kind) || r.kind === 'geier') && who && <div className="quotes"><div><span>Weiß es</span><b>{q1(r.quotes[who].yes)}</b></div><div><span>Weiß es nicht</span><b>{q1(r.quotes[who].no)}</b></div></div>
  const duelQ = r.kind === 'duel' && s.phase === 'bet' && <div className="quotes">{r.who.map((i) => <div key={i}><span>{name(s, i)}</span><b>{q1(r.quotes[i].yes)}</b></div>)}</div>
  const score = r.kind === 'team' && <div className="score"><span className="tA">Grün <b>{r.score.A}</b></span><span className="tB"><b>{r.score.B}</b> Gold</span></div>
  const n = s.players.length
  const long = (x: string) => (x.length > 70 || (q.opts && !r.ask) ? 'q long' : 'q')

  if (s.phase === 'lie') return <Pop className="center">{cat}<h2 className={long(q.q)}>{q.q}</h2><p>Erfindet eine Antwort, die die anderen glauben.</p><p>{Object.keys(r.lies).length} von {n} Lügen sind fertig</p></Pop>
  if (s.phase === 'poll') return <Pop className="center"><h2 className={long(r.ask!)}>{r.ask}</h2><p>Stimmt geheim am Handy ab.</p><p>{Object.keys(r.polls).length} von {n} haben abgestimmt</p></Pop>
  if (s.phase === 'bid' && r.kind === 'finale') return <Pop className="center">{cat}<h2 className="big">Wie viel riskiert ihr?</h2><p>Eine letzte Frage für alle. Richtig bringt den Einsatz dazu, falsch kostet ihn.</p><p>{Object.keys(r.bids).length} von {n} haben gesetzt</p></Pop>
  if (s.phase === 'bid') return <Pop className="center">{cat}<h2 className="big">Was ist euch die Frage wert?</h2><p>Richtig bringt {fmt(PRIZE[q.d])} Chips, falsch kostet das Gebot.</p><p>{Object.keys(r.bids).length} von {n} haben geboten</p></Pop>
  if (s.phase === 'sold') return <Pop className="center"><h2 className="big">{name(s, who)} bekommt die Frage</h2><p>Für {fmt(r.price)} Chips. Zum Ersten, zum Zweiten und verkauft!</p></Pop>
  if (list && (s.phase === 'liste' || s.phase === 'reveal')) return <Five s={s} />
  if (s.phase === 'blitz') return (
    <div className="center">
      <div className="clock"><span><Secs s={s} /><i>Sekunden</i></span><span><motion.b key={r.points} initial={{ scale: 1.7 }} animate={{ scale: 1 }}>{r.points}</motion.b><i>{r.points === 1 ? 'Punkt' : 'Punkte'}</i></span></div>
      <h2 className="q long">{q.q}</h2><Opts q={quick(q)} />
      <p className="last">{r.last && (r.last.ok ? <em className="plus">{r.last.right} war richtig</em> : <em className="minus">Falsch, richtig war: {r.last.right}</em>)}</p>
    </div>
  )
  if (s.phase === 'bet' && r.kind === 'bluff') return (
    <Pop className="center wide">
      <h2 className="q long">{q.q}</h2>
      <p>Nur eine Antwort ist wahr. Wer sie findet, bekommt Quote {q1(2.5)}.</p>
      <ul className={'answers' + (r.list.length > 7 ? ' tight' : '')}>{r.list.map((x) => <li key={x.id}><b>{x.text}</b></li>)}</ul>
      <p>{Object.keys(r.bets).length} von {n} haben gesetzt</p>
    </Pop>
  )
  if (s.phase === 'reveal' && r.kind === 'bluff') return <RevealBluff s={s} />
  if (s.phase === 'reveal' && r.kind === 'wer') return <RevealWer s={s} />
  if (s.phase === 'reveal' && r.kind === 'blitz') return <Pop className="center"><h2 className="big">{name(s, who)} holt {r.points === 1 ? '1 Punkt' : `${r.points} Punkte`}</h2></Pop>

  if (s.phase === 'quote')
    return (
      <div className="bigq">
        <motion.div className="bq-cat" initial={{ opacity: 0, y: -30 }} animate={{ opacity: 1, y: 0 }}>{CATS[q.c]}{r.mod !== 'none' && ` · ${mod.name}`}</motion.div>
        <div className="bq-row">
          {(r.kind === 'duel' ? r.who.map((i) => [name(s, i), r.quotes[i].yes] as const) : ([['Weiß es', r.quotes[who].yes], ['Weiß es nicht', r.quotes[who].no]] as const)).map(([l, n], i) => (
            <motion.div key={l} className={i ? 'b' : 'a'} initial={{ opacity: 0, scale: 2.6, rotate: i ? 5 : -5 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 210, damping: 15, delay: 0.45 + i * 0.5 }}><strong className="num">{q1(n)}</strong><span>{l}</span></motion.div>
          ))}
        </div>
      </div>
    )
  if (s.phase === 'lift') return <Pop className="center"><h2 className="big">Nichts geht mehr</h2></Pop>
  if (s.phase === 'stake') return <Pop className="center">{cat}<h2>{name(s, who)}, wie sicher bist du dir?</h2><p>Einsatz auf sich selbst läuft</p></Pop>
  if (s.phase === 'bet') {
    const open = bettors(s).filter((i) => !r.bets[i])
    return (
      <Pop className="center" key="bet">
        {cat}{score}
        {visible && <><h2 className={long(r.ask ?? q.q)}>{r.ask ?? q.q}</h2>{!r.ask && <Opts q={q} tol={r.kind !== 'near'} />}</>}
        {!visible && r.kind !== 'normal' && r.kind !== 'duel' && <h2 className="q">{r.kind === 'dumm' ? 'Wer fliegt als Erster?' : r.kind === 'geier' ? `Weiß ${name(s, who)} das?` : r.kind === 'blitz' ? `Wie viele Punkte holt ${name(s, who)}?` : 'Wie viel ist euch euer Team wert?'}</h2>}
        {r.kind === 'near' && <p>Wer ist am nächsten dran? Euch selbst zählt ihr nicht mit.</p>}
        {r.kind === 'wer' && <p>Wer hat die meisten Stimmen bekommen?</p>}
        {list && <><p>Wie viele schafft {name(s, who)}?</p><div className="quotes">{LIST_RANGES.map((x, i) => <div key={x.text}><span>{x.text}</span><b>{q1(r.quotes['n' + i].yes)}</b></div>)}</div></>}
        {r.kind === 'blitz' && <div className="quotes">{RANGES.map((x) => <div key={x.text}><span>{x.text}</span><b>{q1(x.yes)}</b></div>)}</div>}
        {quotes}{duelQ}
        <p>{open.length ? `${open.length === 1 ? 'Einer überlegt' : open.length + ' überlegen'} noch` : 'Alle haben gesetzt'}</p>
      </Pop>
    )
  }
  if (s.phase === 'double') {
    const win = r.pays.find((p) => p.text === 'auf sich selbst')?.delta ?? 0
    return <Pop className="center"><h2 className="big">Doppelt oder nichts?</h2><p>{name(s, who)} kann {fmt(win)} Chips auf eine schwerere Frage setzen.</p></Pop>
  }
  if (s.phase === 'vote')
    return (
      <Pop className="center wide">
        <h2>Wer war am dümmsten?</h2>
        <ul className="wrongs">{r.wrong.slice(-6).map((w, i) => <motion.li key={i} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.15 }}><b>{name(s, w.pid)}</b><span>{w.q}</span><em>{w.a}</em></motion.li>)}</ul>
        <p>{Object.keys(r.votes).length} von {s.players.length} haben abgestimmt</p>
      </Pop>
    )
  if (s.phase === 'voted') {
    const p = s.players.find((x) => x.id === r.loser)!
    return <Pop className="center"><Avatar p={p} className="huge" /><h2 className="big">{p.name} {p.lives > 0 ? 'verliert ein Leben' : 'fliegt!'}</h2></Pop>
  }
  if (s.phase === 'payout') return <Payout s={s} />
  if (s.phase === 'reveal' && r.kind === 'don') return <RevealDon s={s} />
  if (s.phase === 'reveal' && ['all', 'near', 'geier', 'finale'].includes(r.kind)) return <RevealAll s={s} />

  const typed = r.typed[r.buzzed ?? r.winner ?? who]
  const solved = s.phase === 'reveal' || s.phase === 'judge'
  const one = isSingle(r.kind)
  const ok = one ? r.ok[who] : !!r.winner
  const many = s.phase === 'answer' && answering(s).length > 1
  return (
    <Pop className="center" key={r.q + s.phase}>
      {r.doubling > 0 && <div className="cat">Doppelt oder nichts: {fmt(r.doubling)}</div>}
      {!r.doubling && cat}{score}
      <h2 className={long(q.q)}>{q.q}</h2>
      <Opts q={q} solved={solved} tol={r.kind !== 'near'} />
      {r.kind === 'near' && <p className="tol">Im Topf: {fmt(nearPot(n))} Chips, genau getroffen das Doppelte</p>}
      {s.phase === 'buzz' && <p>{r.locked.length ? 'Falsch! Jetzt darf die andere Seite.' : 'Wer zuerst buzzert, antwortet.'}</p>}
      {s.phase === 'answer' && <p>{many ? `${Object.keys(r.typed).length} von ${s.players.length} haben geantwortet` : `${name(s, r.buzzed ?? who)} antwortet …`}</p>}
      {s.phase === 'say' && <p><b>{name(s, dummTurn(s))}</b>, sag es laut!</p>}
      {solved && (
        <>
          {one && <motion.div className="typed" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>„{typed || 'keine Antwort'}“</motion.div>}
          <motion.div className={'solution ' + (r.kind === 'dumm' ? '' : ok ? 'ok' : 'no')} initial={{ rotateX: 90, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} transition={{ delay: one ? 1.4 : 0.2, type: 'spring', stiffness: 160, damping: 16 }}>{solution(q)}</motion.div>
          {r.kind === 'dumm' && <p>Hat {name(s, dummTurn(s))} es gewusst? Stimmt ab.</p>}
          {one && <motion.button className="ghost" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2 }} onClick={() => host.flip(who)}>{ok ? 'Doch falsch' : 'Doch richtig'}</motion.button>}
          {(r.kind === 'duel' || r.kind === 'team') && <p>{r.winner ? `${name(s, r.winner)} hat es gewusst` : 'Keiner hat es gewusst'}</p>}
        </>
      )}
    </Pop>
  )
}

/** „Nenne fünf“: fünf leere Tafeln füllen sich, rechts daneben die Fehlversuche. */
function Five({ s }: { s: State }) {
  const r = s.r!
  const l = LISTS[r.li]
  const over = s.phase === 'reveal'
  const who = name(s, r.who[0])
  // Am Ende: was noch richtig gewesen wäre
  const more = l.a.map((x) => x[0]).filter((x) => !r.found.includes(x))
  const exact = l.a.length === LIST_NEED
  return (
    <div className="center five">
      {over ? <h2>{who} schafft {r.found.length >= LIST_NEED ? 'alle 5!' : r.found.length ? `${r.found.length} von 5` : 'keine einzige'}</h2> : <div className="clock"><span><Secs s={s} /><i>Sekunden</i></span><span className="strikes" aria-label={`${r.miss.length} Fehler`}>{Array.from({ length: LIST_MISSES }, (_, i) => <X key={i} className={i < r.miss.length ? 'on' : ''} />)}</span></div>}
      <p className="five-q">{l.q}</p>
      <ol>
        {Array.from({ length: LIST_NEED }, (_, i) => {
          const hit = r.found[i]
          const missed = over && exact ? more[i - r.found.length] : undefined
          return <li key={i} className={hit ? 'ok' : missed ? 'late' : ''}><i>{i + 1}</i>{(hit || missed) && <motion.b key={hit ?? missed} initial={{ rotateX: 90, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 16, delay: missed ? 0.5 + i * 0.35 : 0 }}>{hit ?? missed}</motion.b>}</li>
        })}
      </ol>
      {over && !exact && more.length > 0 && <p className="more">Auch richtig: {more.slice(0, 8).join(', ')}{more.length > 8 && ' …'}</p>}
      <p className="last">{r.last && (r.last.dup ? `${r.last.right || r.last.text} hatten wir schon` : r.last.ok ? !over && <em className="plus">{r.last.right} zählt</em> : <><em className="minus">„{r.last.text}“ zählt nicht</em> {missOpen(r) && <button className="ghost" onClick={host.accept}>Zählt doch</button>}</>)}{!r.last && `Jeder Treffer bringt ${LIST_PAY[l.d]} Chips, alle fünf noch 200 dazu.`}</p>
    </div>
  )
}

/** Steckbrief: Der Sheriff hängt den Führenden aus */
function Wanted({ s }: { s: State }) {
  const p = s.players.find((x) => x.id === s.r!.who[0])!
  return (
    <motion.div className="center wanted" initial={{ rotate: -14, scale: 1.7, opacity: 0 }} animate={{ rotate: -2, scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 15, delay: 4.2 }}>
      <h2>Wanted</h2>
      <img src={BIRDS[p.color]} alt="" />
      <b>{p.name}</b>
      <em className="num">{fmt(s.r!.price)} Chips</em>
      <p>Falsche Antwort, und der Sheriff drückt ab. Wer dagegen gewettet hat, teilt sich das Kopfgeld.</p>
    </motion.div>
  )
}

/** Schutzgeld: Der Don geht reihum, jede Antwort kommt erst, wenn er vor dem Spieler steht. */
function RevealDon({ s }: { s: State }) {
  const r = s.r!, q = QUESTIONS[r.q]
  const t = usePast(s)
  const i = Math.min(r.who.length - 1, r.who.findLastIndex((_, k) => t >= donAt(k) - 1.4)), id = r.who[i]
  const shot = i >= 0 && t >= donAt(i)
  return (
    <div className="center">
      <p className="five-q">{q.q}</p>
      {i < 0 ? <h2>Richtig ist: {solution(q)}</h2> : <h2 key={id}>{name(s, id)}: {r.typed[id] || 'keine Antwort'} {shot && <em className={r.ok[id] ? 'plus' : 'minus'}>{r.ok[id] ? 'verschont' : 'Peng!'}</em>}</h2>}
      {i >= 0 && <p>Richtig ist: {solution(q)}</p>}
    </div>
  )
}

/** Zählt beim Aufdecken hoch, eine Antwort nach der anderen. */
function useSteps(total: number, ms: number) {
  const [n, setN] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setN((x) => Math.min(x + 1, total)), ms)
    return () => clearInterval(t)
  }, [])
  useEffect(() => { if (n >= total) sfx.title(); else if (n) sfx.tick() }, [n])
  return n
}
const flipIn = { initial: { opacity: 0, rotateX: 80 }, animate: { opacity: 1, rotateX: 0 }, transition: { type: 'spring', stiffness: 180, damping: 18 } } as const

function RevealAll({ s }: { s: State }) {
  const r = s.r!
  const q = QUESTIONS[r.q]
  const near = r.kind === 'near'
  const order = revealOrder(s)
  const n = useSteps(order.length, near ? 2200 : 2600)
  // ganz am Ende die Lösung
  const done = n >= order.length
  const won = near ? closest(r, r.who) : []
  const text = (id: string) => {
    if (!near) return r.typed[id] || 'keine Antwort'
    const x = num(r.typed[id] ?? '')
    return x === null ? 'keine Schätzung' : x.toLocaleString('de-DE', { useGrouping: x > 2100 }) + (done ? ` (${off(r, id) ? fmt(Math.round(off(r, id) * 10) / 10) + ' daneben' : 'Volltreffer'})` : '')
  }
  return (
    <div className="center wide">
      <h2 className="q long">{q.q}</h2>
      <ul className={'answers' + (order.length > 7 ? ' tight' : '')}>
        {order.slice(0, n + 1).map((id) => (
          <motion.li key={id} layout {...flipIn} className={done ? ((near ? won.includes(id) : r.ok[id]) ? 'ok' : 'no') : r.kind === 'geier' && id === r.who[0] ? 'boss' : ''}>
            <b>{name(s, id)}</b><span>{text(id)}</span>
            {r.kind === 'finale' && <em className="num">{fmt(r.bids[id] ?? 0)}</em>}
            {done && !near && r.kind !== 'finale' && <button className="ghost" onClick={() => host.flip(id)}>{r.ok[id] ? 'Doch falsch' : 'Doch richtig'}</button>}
          </motion.li>
        ))}
      </ul>
      {done && <Pop className="solution ok">{solution(q)}</Pop>}
    </div>
  )
}

function RevealBluff({ s }: { s: State }) {
  const r = s.r!
  const order = bluffOrder(r)
  const n = useSteps(order.length - 1, 3000)
  const names = (ids: string[]) => ids.map((i) => name(s, i)).join(', ')
  return (
    <div className="center wide">
      <h2 className="q long">{QUESTIONS[r.q].q}</h2>
      <ul className={'answers bluff' + (order.length > 6 ? ' tight' : '')}>
        {order.slice(0, n + 1).map((x) => {
          const fell = Object.keys(r.bets).filter((i) => r.bets[i].on === x.id)
          return (
            <motion.li key={x.id} layout {...flipIn} className={x.ok ? 'ok' : 'no'}>
              <b>{x.text}</b>
              <span>{x.ok ? (fell.length ? `Das stimmt! Gewusst: ${names(fell)}` : 'Das stimmt! Keiner hat es gemerkt') : `Reingefallen: ${names(fell)}`}</span>
              {!x.ok && <motion.em initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }}>{x.by.length ? `erfunden von ${names(x.by)}` : 'vom Haus erfunden'}</motion.em>}
            </motion.li>
          )
        })}
      </ul>
    </div>
  )
}

function RevealWer({ s }: { s: State }) {
  const r = s.r!
  const won = elected(s)
  const list = s.players.map((p) => ({ p, n: pollCount(r, p.id) })).filter((x) => x.n).sort((a, b) => b.n - a.n)
  return (
    <div className="center wide">
      <h2 className="q long">{r.ask}</h2>
      <ul className={'answers polls' + (list.length > 7 ? ' tight' : '')}>
        {list.map(({ p, n }, i) => (
          <li key={p.id}>
            <motion.i style={{ background: COLORS[p.color] }} initial={{ scaleX: 0 }} animate={{ scaleX: n / list[0].n }} transition={{ delay: 0.5 + (list.length - i) * 0.15, duration: 1.1 }} />
            <b>{p.name}</b><span /><em>{n === 1 ? '1 Stimme' : `${n} Stimmen`}</em>
          </li>
        ))}
      </ul>
      <motion.div className="solution ok" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 2.4, type: 'spring', stiffness: 200, damping: 14 }}>{won.length ? `${won.map((i) => name(s, i)).join(', ').replace(/, ([^,]*)$/, ' und $1')}!` : 'Keiner hat abgestimmt'}</motion.div>
    </div>
  )
}

/** Laufende Sekunden */
function Secs({ s }: { s: State }) {
  const left = () => Math.max(0, Math.ceil((s.pausedLeft ?? (s.until ?? 0) - now()) / 1000))
  const [n, set] = useState(left)
  useEffect(() => {
    const t = setInterval(() => set(left()), 200)
    return () => clearInterval(t)
  }, [s.until, s.pausedLeft])
  return <b className="num">{n}</b>
}

function Payout({ s }: { s: State }) {
  const r = s.r!
  const rows = [...r.pays].sort((a, b) => b.delta - a.delta)
  return (
    <div className="center wide">
      <h2>{rows.length ? 'Auszahlung' : r.kind === 'auktion' && !r.who.length ? 'Keiner wollte die Frage' : 'Niemand gewinnt, niemand verliert'}</h2>
      <ul className={'pays' + (rows.length > 7 ? ' tight' : '')}>
        {rows.map((x, i) => (
          <motion.li key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <b>{name(s, x.pid)}</b><span>{x.text}</span><em className={x.ok ? 'plus' : 'minus'}>{signed(x.delta)}</em>
          </motion.li>
        ))}
      </ul>
    </div>
  )
}
function Debts({ s }: { s: State }) {
  return (
    <div className="center wide">
      <h2 className="big">Die Bank will ihr Geld zurück</h2>
      <div className="notes">
        {s.players.filter((p) => p.loans.length).map((p, i) => (
          <motion.div key={p.id} className="note" initial={{ y: -60, opacity: 0, rotate: 0 }} animate={{ y: 0, opacity: 1, rotate: i % 2 ? 2 : -2 }} transition={{ delay: 0.6 + i * 2, type: 'spring', stiffness: 170, damping: 15 }}>
            <span>Schuldschein</span><b>{p.name}</b><em>{signed(-debt(p))}</em>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
function Final({ s }: { s: State }) {
  const list = ranking(s)
  return (
    <div className="center wide">
      <motion.div initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 140, damping: 11, delay: 0.3 }}><Avatar p={list[0]} className="huge" /></motion.div>
      <h2 className="big">{list[0].name} gewinnt</h2>
      <ol className={'final' + (list.length > 7 ? ' tight' : '')}>
        {list.map((p, i) => (
          <motion.li key={p.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.8 + i * 0.12 }}>
            <i>{i + 1}</i><b>{p.name}</b><span>{p.hits} von {p.bets} Wetten</span><em className="num">{fmt(p.chips)}</em>
          </motion.li>
        ))}
      </ol>
      <button className="go" onClick={() => host.again()}>Nochmal</button>
    </div>
  )
}
function Rain() {
  return <div className="rain" aria-hidden>{Array.from({ length: 36 }, (_, i) => <span key={i} style={{ left: `${rand(i) * 100}%`, animationDelay: `${rand(i + 50) * 4}s`, animationDuration: `${3 + rand(i + 99) * 2.5}s` }}><Chip color={COLORS[i % COLORS.length]} /></span>)}</div>
}

export function Tv() {
  const { s } = useSyncExternalStore(subscribe, getSnap)
  const [mute, setMute] = useState(isMuted())
  const r = s.r
  const canvas = useRef<HTMLCanvasElement>(null)
  const [stage, setStage] = useState<Stage | null>(null)
  const root = useRef<HTMLElement>(null)
  // Titelbild, bis jemand „Spielen“ drückt (nach dem Neuladen mitten in der Partie entfällt es)
  const [intro, setIntro] = useState(s.phase === 'lobby' && !s.players.length)
  const [run, setRun] = useState(0)
  const wipe = (f: () => void) => { unlock(); sfx.roll(); setRun((x) => x + 1); setTimeout(f, WIPE_MID) }
  const play = () => wipe(() => { stage?.endIntro(); setIntro(false) })
  useEffect(() => {
    const st = new Stage(canvas.current!)
    st.onLifted = host.lifted
    st.onClink = sfx.clink
    st.onSound = (n) => sfx[n]()
    if (import.meta.env.DEV) Object.assign(window, { stage: st })
    const fit = () => root.current?.style.setProperty('--felt', st.feltPx() + 'px')
    fit()
    addEventListener('resize', fit)
    if (intro) st.intro()
    setStage(st)
    return () => { removeEventListener('resize', fit); st.dispose() }
  }, [])
  const snap = useSyncExternalStore(subscribe, getSnap).v
  useEffect(() => { if (!intro) stage?.sync(s) }, [stage, snap, intro])
  // Frage erst von oben auf dem Filz, dann fährt die Kamera zum Topf herunter
  const [potView, setPotView] = useState(false)
  useEffect(() => {
    setPotView(false)
    if (s.phase !== 'bet' || s.r?.kind === 'bluff') return
    const t = setTimeout(() => setPotView(true), 6000)
    return () => clearTimeout(t)
  }, [s.seq])
  useEffect(() => {
    if (!(s.phase === 'title' && r && VISITS.includes(r.kind)) && ['title', 'karte', 'quote', 'sold', 'blitz', 'liste'].includes(s.phase)) sfx.title()
    if (s.phase === 'runde') sfx.round()
    if (s.phase === 'kugel') { const t = setTimeout(sfx.right, (ROLL + 1.8) * 1000); return () => clearTimeout(t) }
    if (s.phase === 'final') sfx.win()
    if (s.phase === 'voted') sfx.wrong()
    if (s.phase === 'reveal' && r && (isSingle(r.kind) || r.kind === 'duel' || r.kind === 'team' || r.kind === 'blitz' || r.kind === 'liste')) {
      const ok = r.kind === 'liste' ? r.found.length > 2 : r.kind === 'blitz' ? r.points > 2 : isSingle(r.kind) ? r.ok[r.who[0]] : !!r.winner
      const t = setTimeout(() => (ok ? sfx.right() : sfx.wrong()), isSingle(r.kind) ? 1500 : 250)
      return () => clearTimeout(t)
    }
      }, [s.seq])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (intro && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); return play() }
      if (s.phase === 'lobby' || s.phase === 'final') return
      if (e.code === 'Space') { e.preventDefault(); host.pause() }
      if (e.code === 'ArrowRight') host.skip()
    }
    addEventListener('keydown', key)
    addEventListener('pointerdown', unlock)
    return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', unlock) }
  }, [s.phase, intro, stage])
  const playing = s.phase !== 'lobby' && s.phase !== 'final'
  return (
    <main ref={root} className={'tv ' + (intro ? 'intro' : s.phase) + (r && VISITS.includes(r.kind) ? ' v-' + r.kind : '')}>
      <header>
        <span className="brand">{s.phase !== 'lobby' && 'Die Quote'}</span>
        {playing && r && <span className="round">{s.phase === 'halbzeit' ? 'Zwischenstand' : s.nade || s.casino || s.bar ? titleOf(cardOf(s)) : r.mod !== 'none' ? MODS[r.mod].name : ROUND[r.kind].name}<i>Runde {s.idx + 1} von {s.plan.length}</i><i>{s.waiting?.length ? `${s.waiting.map((p) => p.name).join(', ')} gleich dabei` : `Mitspielen: ${code}`}</i></span>}
        <span className="tools">
          {playing && <button onClick={host.pause} aria-label={s.pausedLeft !== null ? 'Weiter' : 'Pause'} title="Leertaste">{s.pausedLeft !== null ? <Play /> : <Pause />}</button>}
          {playing && <button onClick={host.skip} aria-label="Überspringen" title="Pfeil rechts"><SkipForward /></button>}
          <button onClick={() => { setMuted(!mute); setMute(!mute) }} aria-label={mute ? 'Ton an' : 'Ton aus'}>{mute ? <VolumeX /> : <Volume2 />}</button>
          <button onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())} aria-label="Vollbild"><Maximize /></button>
        </span>
      </header>
      <div className="world"><canvas ref={canvas} /></div>
      <div className="vignette" />
      {!intro && s.players.map((p) => <Plate key={p.id} s={s} p={p} stage={stage} />)}
      {intro && <div className="hello"><Logo className="big" /><p>Das Wettspiel der Pechvögel</p><button className="go" autoFocus onClick={play}>Spielen</button></div>}
      {!intro && <div className={'hud ' + place(s, potView)} key={s.phase + s.idx + (r?.turn ?? 0) + (r?.kind === 'liste' ? 0 : r?.count ?? 0) + potView}><Center s={s} /></div>}
      <Wipe run={run} />
      <Timer s={s} />
      <AnimatePresence>{s.phase === 'lobby' && !intro && <LobbyBar s={s} onStart={() => wipe(host.start)} />}</AnimatePresence>
      <AnimatePresence>{s.pausedLeft !== null && <motion.div className="paused" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><h2>Pause</h2><button className="go" onClick={host.pause}>Weiter</button></motion.div>}</AnimatePresence>
      {s.phase === 'final' && <Rain />}
    </main>
  )
}
