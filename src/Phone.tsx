import { AnimatePresence, motion } from 'motion/react'
import { Camera, Check, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { betText, BOUNTY, DRINKS, PROTECTION, SHERIFF, VISITS, LOOT, STREAK, LIST_PAY, missOpen, isAllIn, isSingle, isSolo, LOAN, LOAN_LIMIT, loanCost, nearPot, type Msg, type View } from './engine'
import { drunk } from './text'
import { connect, LOCAL, type Link } from './net'
import { Avatar, Chip, COLORS, Count, fmt, LETTERS, Logo, LOOKS, BIRDS, MODS, q1, ROUND, signed } from './parts'

type V = View & { r: NonNullable<View['r']> }
type Ask = (m: Msg) => void
const store = LOCAL ? sessionStorage : localStorage
const get = (k: string) => { try { return store.getItem('diequote.' + k) ?? '' } catch { return '' } }
const put = (k: string, v: string) => { try { store.setItem('diequote.' + k, v) } catch { /* egal */ } }
const myId = () => {
  let id = get('id')
  if (!id) put('id', (id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')))
  return id
}
const nameOf = (v: View, id: string | null) => v.players.find((p) => p.id === id)?.name ?? ''

/** Foto quadratisch zuschneiden und klein rechnen; es geht nur an den Fernseher im Raum. */
async function shrink(f: File): Promise<string> {
  const b = await createImageBitmap(f)
  const c = document.createElement('canvas')
  c.width = c.height = 200
  const m = Math.min(b.width, b.height)
  c.getContext('2d')!.drawImage(b, (b.width - m) / 2, (b.height - m) / 2, m, m, 0, 0, 200, 200)
  return c.toDataURL('image/jpeg', 0.8)
}

export function Phone({ code }: { code: string }) {
  const [view, setView] = useState<View | null>(null)
  const [lost, setLost] = useState(false)
  const [err, setErr] = useState('')
  const link = useRef<Link | null>(null)
  const hostId = useRef<string | undefined>(undefined)
  const joined = useRef(get('in') === code)
  const heard = useRef(0)
  const [slow, setSlow] = useState(false)
  const hello = (name = get('name'), photo = get('photo')) => link.current?.send({ id: myId(), m: { t: 'hello', name, photo } }, hostId.current)
  useEffect(() => {
    link.current = connect(code, {
      onJoin: () => {
        if (joined.current) hello()
      },
      onLeave: (id) => {
        if (id === hostId.current) {
          hostId.current = undefined
          setLost(true)
        }
      },
      onData: (d, from) => {
        if (d.err) {
          joined.current = false
          return setErr(d.err)
        }
        if (!d.v) return
        hostId.current = from
        heard.current = Date.now()
        setLost(false)
        setView(d.v)
        if (d.v.you || d.v.waits) {
          setErr('')
          joined.current = true
          put('in', code)
        }
      },
    })
    return () => link.current?.leave()
  }, [code])
  // Der Fernseher meldet sich alle vier Sekunden. Bleibt es still (Handy war gesperrt, WLAN gewechselt), neu verbinden.
  useEffect(() => {
    const begin = Date.now()
    let awake = begin
    const wake = () => { if (!document.hidden) awake = Date.now() }
    document.addEventListener('visibilitychange', wake)
    const t = setInterval(() => {
      const now = Date.now()
      if (!heard.current) return setSlow(now - begin > 15000)
      const quiet = now - Math.max(heard.current, awake - 5000)
      if (quiet > 9000) setLost(true)
      if (quiet > 13000 && !document.hidden) location.reload()
    }, 1000)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', wake) }
  }, [])
  const ask: Ask = (m) => {
    navigator.vibrate?.(12)
    link.current?.send({ m }, hostId.current)
  }
  if (!view) return <div className="ph pub"><Backdrop /><div className="wait"><Chip color="#1f6b4a" size="72px" style={{ animation: 'spin 2.4s linear infinite' }} /><h2>Verbinde mit dem Tisch</h2>{slow ? <><p>Das dauert zu lange. Ist das Spiel am Fernseher noch offen? Am besten sind alle Geräte im selben WLAN.</p><button className="go" onClick={() => location.reload()}>Neu versuchen</button><button className="ghost wide" onClick={() => location.assign(location.pathname)}>Anderer Code</button></> : <p>Das dauert meist nur ein paar Sekunden.</p>}</div></div>
  if (view.waits) return <div className="ph pub"><Backdrop /><div className="wait"><h2>Platz ist frei</h2><p>Die Runde läuft noch. Ab der nächsten bist du dabei.</p></div></div>
  if (!view.you) return <JoinForm err={err} onJoin={(n, p) => { put('name', n); put('photo', p); setErr(''); hello(n, p) }} />
  const me = view.players.find((p) => p.id === view.you)!
  const key = [view.phase === 'heiss' ? 'granate' : view.phase, view.round, view.r?.turn, view.r?.buzzed, view.r?.score.A, view.r?.score.B, view.phase === 'blitz' && view.r?.count].join()
  return (
    <div className={'ph' + (view.phase === 'lobby' ? ' pub' : '')}>
      <Backdrop />
      <header style={{ '--me': COLORS[me.color] } as React.CSSProperties}>
        <Avatar p={{ ...me, photo: get('photo') }} /><b>{me.name}</b>
        {me.debt > 0 && view.phase !== 'final' && <span className="debt">{fmt(me.debt)} Schulden</span>}
        <span className="chips"><Chip color={COLORS[me.color]} /><Count n={me.chips} /></span>
      </header>
      {lost && <div className="lost">Verbindung zum Tisch verloren. Verbinde neu …</div>}
      {view.paused && <div className="lost">Pause</div>}
      <AnimatePresence>{view.guest && <motion.div className="guest" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><div><h2>Der Bankvogel ist da</h2><p>{view.guest === view.you ? 'Er bringt dir dein Geld.' : `Er bringt ${nameOf(view, view.guest)} Geld.`} Gleich geht’s weiter.</p></div></motion.div>}</AnimatePresence>
      <AnimatePresence mode="wait">
        <motion.section key={key} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.18 }}>
          <Panel v={view} me={me} ask={ask} />
        </motion.section>
      </AnimatePresence>
    </div>
  )
}

/** Hintergrund: unscharfer Pub zum Ankommen, grüner Filz beim Spielen. Beide liegen übereinander und blenden über. */
const Backdrop = () => <div className="back" aria-hidden><div className="scene" /><div className="dust">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${-i * 1.3}s`, animationDuration: `${9 + (i % 5) * 2}s` }} />)}</div></div>

/** Der Vogel in echtem 3D auf einem Chipstapel; bis er geladen ist, steht dort sein Porträt. */
function LiveBird({ kind }: { kind: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const solo = useRef<import('./pub/solo').Solo | null>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    let dead = false
    import('./pub/solo').then(({ Solo }) => {
      if (dead) return
      solo.current = new Solo(ref.current!, kind)
      setOn(true)
    }).catch(() => { /* kein 3D auf diesem Handy: das Porträt bleibt stehen */ })
    return () => { dead = true; solo.current?.dispose(); solo.current = null }
  }, [])
  useEffect(() => solo.current?.show(kind), [kind])
  return (
    <div className="live" onClick={() => solo.current?.poke()}>
      <div className="glow" style={{ background: COLORS[kind] }} />
      {!on && <img key={kind} src={BIRDS[kind]} alt={LOOKS[kind]} />}
      <canvas ref={ref} aria-label={LOOKS[kind]} role="img" />
    </div>
  )
}

function Picker({ me, ask }: { me: View['players'][0]; ask: Ask }) {
  const x0 = useRef(0)
  const turn = (dir: 1 | -1) => ask({ t: 'look', dir })
  return (
    <div className="looks" onTouchStart={(e) => { x0.current = e.touches[0].clientX }} onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - x0.current; if (Math.abs(d) > 45) turn(d < 0 ? 1 : -1) }}>
      <h2>Wer willst du sein?</h2>
      <LiveBird kind={me.color} />
      <div className="pick">
        <button aria-label="Vorherige Figur" onClick={() => turn(-1)}><ChevronLeft /></button>
        <AnimatePresence mode="wait"><motion.b key={me.color} style={{ background: COLORS[me.color] }} initial={{ opacity: 0, y: 12, rotate: -3 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.14 }}>{LOOKS[me.color]}</motion.b></AnimatePresence>
        <button aria-label="Nächste Figur" onClick={() => turn(1)}><ChevronRight /></button>
      </div>
      <p className="hint">Wischen zum Wechseln, antippen zum Ärgern. Gestartet wird am Fernseher.</p>
    </div>
  )
}

function JoinForm({ onJoin, err }: { onJoin: (n: string, p: string) => void; err: string }) {
  const [n, setN] = useState(get('name'))
  const [photo, setPhoto] = useState(get('photo'))
  return (
    <form className="ph pub join" onSubmit={(e) => { e.preventDefault(); if (n.trim()) onJoin(n.trim(), photo) }}>
      <Backdrop />
      <Logo />
      <div className="gang" aria-hidden>{[9, 8, 0, 5].map((b, i) => <img key={b} src={BIRDS[b]} alt="" style={{ '--i': i } as React.CSSProperties} />)}</div>
      <div className="card">
      <label className="cam">
        {photo ? <img src={photo} alt="Dein Foto" /> : <Camera />}
        <input type="file" accept="image/*" capture="user" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setPhoto(await shrink(f).catch(() => '')) }} />
      </label>
      <p>{photo ? 'Antippen für ein neues Foto' : 'Foto machen, wenn du magst'}</p>
      <input className="field" value={n} maxLength={14} onChange={(e) => setN(e.target.value)} placeholder="Dein Name" autoComplete="off" aria-label="Dein Name" />
      {err && <p className="err" role="alert">{err}</p>}
      <button className="go" disabled={!n.trim()}>An den Tisch</button>
      </div>
    </form>
  )
}

/** Startseite der App am Handy: Code vom Fernseher eintippen oder dieses Gerät zum Bildschirm machen. */
export function Start(_: { code: string }) {
  const [c, setC] = useState('')
  const go = (p: string) => location.assign(location.pathname + p)
  return (
    <form className="ph pub join" onSubmit={(e) => { e.preventDefault(); if (c.length === 6) go('?join=' + c) }}>
      <Backdrop />
      <Logo />
      <div className="gang" aria-hidden>{[9, 8, 0, 5].map((b, i) => <img key={b} src={BIRDS[b]} alt="" style={{ '--i': i } as React.CSSProperties} />)}</div>
      <div className="card">
        <p>Scanne den QR-Code am Fernseher oder tippe den Code ein.</p>
        <input className="field code" value={c} maxLength={6} onChange={(e) => setC(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} placeholder="CODE" autoComplete="off" autoCapitalize="characters" aria-label="Spielcode" />
        <button className="go" disabled={c.length !== 6}>Mitspielen</button>
        <button type="button" className="link" onClick={() => go('?tv')}>Dieses Gerät ist der Fernseher</button>
      </div>
    </form>
  )
}

const Wait = ({ t, p, bird }: { t: string; p?: string; bird?: number }) => <div className="wait">{bird !== undefined && <div className="show"><span style={{ background: COLORS[bird] }} /><img src={BIRDS[bird]} alt="" /></div>}<h2>{t}</h2>{p && <p>{p}</p>}</div>

/** Das Handy wartet, bis der Fernseher aufgedeckt hat. */
function Late({ ms, children }: { ms: number; children: React.ReactNode }) {
  const [on, set] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => set(true), ms)
    return () => clearTimeout(t)
  }, [ms])
  return on ? <>{children}</> : <Wait t="Schau auf den Fernseher" />
}

function Panel({ v, me, ask }: { v: View; me: View['players'][0]; ask: Ask }) {
  if (v.phase === 'lobby')
    return <Picker me={me} ask={ask} />
  if (v.phase === 'debts') return <Wait t={me.debt ? `Du schuldest der Bank ${fmt(me.debt)}` : 'Du bist schuldenfrei'} p="Jetzt wird abgerechnet." />
  if (v.phase === 'final') {
    const place = [...v.players].sort((a, b) => Number(b.online) - Number(a.online) || b.chips - a.chips).findIndex((p) => p.id === v.you) + 1
    return <Wait t={place === 1 ? 'Du hast gewonnen!' : `Platz ${place}`} p={`${fmt(me.chips)} Chips. Deine neuen Quoten gelten ab der nächsten Partie.`} bird={me.color} />
  }
  if (v.phase === 'aim' && v.gun) return v.gun.by === v.you
    ? <><h2>Dreimal richtig! Auf wen schießt du?</h2><p className="hint">Wer getroffen wird, verliert {LOOT} Chips an dich.</p><div className="list grid">{v.players.filter((p) => p.id !== v.you).map((p) => <button key={p.id} onClick={() => ask({ t: 'shoot', pid: p.id })}><Avatar p={p} /><span><b>{p.name}</b>{fmt(p.chips)} Chips</span></button>)}</div></>
    : <Wait t="Kopf einziehen!" p={`${nameOf(v, v.gun.by)} hat die Flinte geladen.`} />
  if (v.phase === 'shot' && v.gun) return <Shot v={v} />
  if (v.nade && v.phase === 'boom') return <Boom v={v} />
  if (v.nade && (v.phase === 'granate' || v.phase === 'heiss')) return <Nade v={v} ask={ask} />
  if (!v.r) return null
  const w = v as V
  const r = w.r
  const dran = r.who[0] === v.you
  switch (v.phase) {
    case 'title': {
      const m = MODS[r.mod]
      if (r.kind === 'normal') return <Wait t={dran ? 'Du bist dran' : `${nameOf(v, r.who[0])} ist dran`} p={m.name ? `${m.name}: ${m.how}` : undefined} />
      if (r.kind === 'kopfgeld') return <Wait t={dran ? 'Auf dich ist Kopfgeld ausgesetzt' : 'Der Sheriff ist da'} p={dran ? `Du führst, und das gefällt dem Sheriff nicht. Weißt du die Antwort, bekommst du ${BOUNTY} Chips. Wenn nicht, kostet es dich bis zu ${fmt(r.price)}.` : `Er sucht ${nameOf(v, r.who[0])}. Wette richtig dagegen und kassiere mit.`} bird={dran ? me.color : undefined} />
      if (r.kind === 'don') return <Wait t="Don Krähone ist da" p={`Gleich kommt eine Frage für alle. Liegst du falsch, zahlst du ${PROTECTION} Chips und fliegst vom Stuhl.`} />
      if (r.kind === 'schnaps') return <Wait t={dran ? 'Der geht aufs Haus' : 'Schnapsrunde'} p={dran ? 'Der Barkeeper hat Mitleid. Gleich darfst du bestellen.' : `${nameOf(v, r.who[0])} darf gleich etwas bestellen und muss dann eine Frage lösen.`} bird={dran ? me.color : undefined} />
      if (dran && isSolo(r.kind)) return <Wait t={r.kind === 'geier' ? 'Alle gegen dich' : 'Du bist dran'} p={r.kind === 'liste' ? `Gleich kommt eine Kategorie. Jeder Treffer bringt dir ${LIST_PAY[r.d]} Chips, alle fünf noch 200 dazu. Nach drei Fehlern ist Schluss.` : r.kind === 'geier' ? `Du führst. Weißt du es nicht, verlierst du bis zu ${fmt(r.price)} Chips.` : '60 Sekunden, so viele Fragen wie möglich. Jeder Punkt bringt dir 50 Chips, ein Fehler kostet einen Punkt.'} bird={me.color} />
      const team = r.teams.A.includes(v.you!) ? 'Du spielst für Team Grün.' : r.teams.B.includes(v.you!) ? 'Du spielst für Team Gold.' : 'Du darfst auf ein Team wetten.'
      return <Wait t={ROUND[r.kind].name} p={r.kind === 'team' ? team : ROUND[r.kind].how} />
    }
    case 'stake':
      return dran && r.mySelf === null ? <SelfStake v={w} me={me} ask={ask} /> : <Wait t={dran ? 'Einsatz steht' : `${nameOf(v, r.who[0])} setzt auf sich`} p={`${r.cat}, Quote ${q1(r.quotes[r.who[0]].yes)}`} />
    case 'order': return dran ? <><h2>Was darf’s sein?</h2><p className="hint">Je härter der Drink, desto mehr Trinkgeld für die richtige Antwort. Falsch kostet nichts.</p><div className="list">{DRINKS.map((d, n) => <button key={d.name} onClick={() => ask({ t: 'order', n })}><span><b>{d.name}: {fmt(d.pays)} Chips</b>{d.how}</span></button>)}</div></> : <Wait t={`${nameOf(v, r.who[0])} bestellt`} p="Danach wettest du, ob es für die Antwort noch reicht." />
    case 'quote': return <Wait t="Die Quote steht" p={r.kind === 'normal' ? `${nameOf(v, r.who[0])}: ${q1(r.quotes[r.who[0]].yes)} auf „weiß es“` : undefined} />
    case 'lie': return r.lied === null ? <LieForm v={w} ask={ask} /> : <Wait t="Deine Lüge sitzt" p={`„${r.lied}“. Für jeden, der darauf reinfällt, bekommst du 100 Chips.`} />
    case 'bid': return r.myBid === null ? <BidForm v={w} me={me} ask={ask} /> : <Wait t={r.myBid ? `${fmt(r.myBid)} Chips geboten` : 'Du bietest nicht mit'} p="Verrat nichts!" />
    case 'sold': return <Wait t={dran ? 'Die Frage gehört dir' : `${nameOf(v, r.who[0])} bekommt die Frage`} p={dran ? `Richtig bringt ${fmt(r.prize)} Chips, falsch kostet dein Gebot von ${fmt(r.price)}.` : 'Gleich wettest du darauf.'} />
    case 'poll': return r.polled ? <Wait t="Stimme ist drin" p={`Du hast für ${r.polled === v.you ? 'dich selbst' : nameOf(v, r.polled)} gestimmt.`} /> : <><h2>{r.q}</h2><div className="list grid">{v.players.map((p) => <button key={p.id} onClick={() => ask({ t: 'poll', pid: p.id })}><Avatar p={p} /><span><b>{p.id === v.you ? 'Ich' : p.name}</b></span></button>)}</div><p className="hint">Geheim: Am Fernseher stehen nur die Stimmen, nicht wer wen gewählt hat.</p></>
    case 'blitz': return dran ? <AnswerForm v={w} ask={ask} /> : <Wait t={`${nameOf(v, r.who[0])} hat ${r.points === 1 ? '1 Punkt' : `${r.points} Punkte`}`} p={r.myBet && !r.myBet.pass ? `Du hast auf „${betText(r.myBet.on)}“ gesetzt.` : 'Nicht vorsagen!'} />
    case 'liste': return dran ? <FiveForm v={w} ask={ask} /> : <><h2>{nameOf(v, r.who[0])} hat {r.found.length} von 5</h2><p className="pq">{r.q}</p><Object5 v={w} ask={ask} /><p className="hint">{r.myBet && !r.myBet.pass ? `Du hast auf „${betText(r.myBet.on)}“ gesetzt.` : 'Nicht vorsagen!'}</p></>
    case 'lift': return <Wait t="Nichts geht mehr" p="Der Topf ist zu." />
    case 'bet':
      if (dran && r.kind === 'liste') return <Wait t="Überleg schon mal" p={r.q ?? ''} />
      if (dran && r.kind === 'blitz') return <Wait t="Gleich geht’s los" p="Handy bereithalten: Sobald der Topf weg ist, läuft die Zeit." />
      if (dran && (r.kind === 'geier' || r.kind === 'auktion' || VISITS.includes(r.kind))) return <Wait t="Die anderen wetten auf dich" p={r.q ?? 'Die Frage kommt gleich.'} />
      if (dran && r.kind === 'normal') return r.mySelf === null ? <SelfStake v={w} me={me} ask={ask} /> : <Wait t="Die anderen wetten auf dich" p="Wie viel, erfährst du erst nach deiner Antwort. Überleg dir was Gutes." />
      if (!r.bettor) return <Wait t="Gleich geht’s los" p="Die anderen wetten gerade auf dich. Finger an den Buzzer!" />
      return r.myBet ? <Wait t={r.myBet.pass ? 'Du setzt aus' : `${fmt(r.myBet.amt)} Chips gesetzt`} p="Verrat nichts! Auf dem Fernseher sieht man nur ungefähr, wie viel." /> : <BetForm v={w} me={me} ask={ask} />
    case 'answer': {
      const mine = r.kind === 'duel' || r.kind === 'team' ? r.buzzed === v.you : r.kind === 'geier' || r.who.includes(v.you!)
      if (mine && r.myTyped === null) return <AnswerForm v={w} ask={ask} />
      return <Wait t={mine ? 'Antwort ist drin' : `${nameOf(v, r.buzzed ?? r.who[0])} antwortet`} p={r.kind === 'all' || r.kind === 'near' ? 'Gleich wettest du auf die anderen.' : r.kind === 'don' ? 'Gleich geht der Don herum.' : undefined} />
    }
    case 'buzz': {
      const can = !r.locked.includes(v.you!) && (r.kind === 'team' ? r.teams.A.includes(v.you!) || r.teams.B.includes(v.you!) : r.who.includes(v.you!))
      return can ? <><p className="pq">{r.q}</p><button className="buzzer" onPointerDown={() => ask({ t: 'buzz' })}>Buzzer</button></> : <Wait t={r.locked.includes(v.you!) ? 'Leider falsch' : 'Schau auf den Fernseher'} p={r.q ?? ''} />
    }
    case 'say':
      return r.turn === v.you ? <><p className="pq">{r.q}</p><button className="buzzer calm" onClick={() => ask({ t: 'said' })}>Gesagt</button><p className="hint">Erst laut antworten, dann drücken.</p></> : <Wait t={`${nameOf(v, r.turn)} antwortet`} p="Gut zuhören, gleich entscheidet ihr." />
    case 'judge':
      if (r.turn === v.you) return <Wait t={r.solution ?? ''} p="Die anderen entscheiden, ob das gepasst hat." />
      return <><p className="pq">Richtig wäre</p><h2 className="sol">{r.solution}</h2><div className="two"><button className={'yes' + (r.judged === true ? ' on' : '')} onClick={() => ask({ t: 'judge', ok: true })}><Check />Gewusst</button><button className={'nope' + (r.judged === false ? ' on' : '')} onClick={() => ask({ t: 'judge', ok: false })}><X />Falsch</button></div></>
    case 'vote': {
      const c = [...new Set(r.wrong.map((x) => x.pid))].filter((i) => i !== v.you)
      return <><h2>Wer war am dümmsten?</h2><div className="list">{c.map((id) => <button key={id} className={r.myVote === id ? 'on' : ''} onClick={() => ask({ t: 'vote', pid: id })}><Avatar p={v.players.find((p) => p.id === id)!} /><span><b>{nameOf(v, id)}</b>{r.wrong.filter((x) => x.pid === id).length}× falsch</span></button>)}</div></>
    }
    case 'voted': return <Wait t={r.loser === v.you ? 'Das warst du' : `${nameOf(v, r.loser)} hat’s erwischt`} />
    case 'reveal': {
      if (r.kind === 'liste') return <><Wait t={`${r.found.length} von 5`} p={r.q ?? ''} />{!dran && <Object5 v={w} ask={ask} />}</>
      if (r.don) return <DonHit at={r.don.at} ok={r.don.ok} bird={me.color} />
      if (!isSingle(r.kind)) return <Wait t="Schau auf den Fernseher" />
      return <Late ms={2000}><Wait t={dran ? (r.ok ? 'Richtig!' : 'Leider falsch') : 'Auflösung'} p={`Richtig ist: ${r.solution}`} />{!dran && <button className="ghost wide" disabled={r.overrode} onClick={() => ask({ t: 'override' })}>{r.overrode ? 'Einspruch notiert' : r.ok ? 'Einspruch: Das war falsch' : 'Einspruch: Das war richtig'}</button>}</Late>
    }
    case 'payout': {
      const mine = r.pays.filter((p) => p.pid === v.you)
      const sum = mine.reduce((a, b) => a + b.delta, 0)
      return <div className="wait"><h2 className={'huge num ' + (sum > 0 ? 'plus' : sum < 0 ? 'minus' : '')}>{mine.length ? signed(sum) : 'Nichts passiert'}</h2>{mine.map((p, i) => <p key={i}>{p.text}: {signed(p.delta)}</p>)}{v.streak === STREAK - 1 && <p className="tease">Noch eine richtige Wette, dann hast du die Flinte.</p>}</div>
    }
    case 'double':
      return dran ? <><h2>Doppelt oder nichts?</h2><p className="hint">Eine schwerere Frage. Richtig bringt noch einmal {fmt(r.doubleWin)}, falsch kostet {fmt(r.doubleWin)}.</p><button className="go" onClick={() => ask({ t: 'double', yes: true })}>Ich riskiere es</button><button className="ghost wide" onClick={() => ask({ t: 'double', yes: false })}>Lieber behalten</button></> : <Wait t={`${nameOf(v, r.who[0])} überlegt`} p="Doppelt oder nichts?" />
  }
  return null
}

/** Knall erst zeigen, wenn es am Fernseher knallt */
function Shot({ v }: { v: View }) {
  const g = v.gun!, me = g.at === v.you
  const ms = g.by === SHERIFF ? 4500 : 2100
  useEffect(() => {
    const t = setTimeout(() => me && navigator.vibrate?.([250, 60, 120]), ms)
    return () => clearTimeout(t)
  }, [me, ms])
  return <Late ms={ms}><Wait t={me ? 'Peng! Du bist getroffen' : g.by === v.you ? 'Volltreffer!' : `${nameOf(v, g.at)} ist getroffen`} p={g.by === SHERIFF ? (me ? `Der Sheriff kassiert ${fmt(g.amt)} Chips von dir.` : 'Der Sheriff hat getroffen.') : me ? `${g.amt} Chips gehen an ${nameOf(v, g.by)}.` : g.by === v.you ? `${g.amt} Chips Beute von ${nameOf(v, g.at)}.` : undefined} bird={v.players.find((p) => p.id === g.at)?.color} /></Late>
}

/** Zündschnur: läuft ab der Übergabe von allein herunter */
function Fuse({ ms, paused }: { ms: number; paused: boolean }) {
  const [d] = useState(ms)
  return <div className="fuse" aria-hidden><i style={{ animationDuration: d + 'ms', animationPlayState: paused ? 'paused' : 'running' }} /></div>
}
/**
 * Granate: reihum einen Begriff zur Kategorie tippen. Das Feld steht allen die ganze Runde offen,
 * damit die Tastatur nicht jedes Mal neu aufgeht und man schon vortippen kann.
 */
function Nade({ v, ask }: { v: View; ask: Ask }) {
  const g = v.nade!, hot = v.phase === 'heiss', mine = hot && g.at === v.you, next = hot && g.next === v.you, l = g.last
  const [t, setT] = useState('')
  useEffect(() => { if (mine) navigator.vibrate?.([90, 40, 90]) }, [mine])
  const mark = l && <p className={'said ' + (l.ok ? 'ok' : 'no')} role="status">{l.ok ? `${l.text} zählt` : l.dup ? `${l.text} war schon` : `${l.text} steht nicht auf der Liste`}</p>
  return (
    <form className={'nade' + (mine ? ' hot' : '')} onSubmit={(e) => { e.preventDefault(); if (mine && t.trim()) { ask({ t: 'answer', text: t }); setT('') } }}>
      {hot && <Fuse key={g.at + g.n} ms={v.left ?? 0} paused={v.paused} />}
      <p className="what">{g.what}</p>
      <h2>{mine ? 'Du hast die Granate!' : next ? 'Gleich bist du dran' : hot ? `${nameOf(v, g.at)} hat die Granate` : 'Granate!'}</h2>
      {!hot && <p>Reihum nennt jeder einen Begriff. Wer keinen mehr weiß, fliegt in die Luft.</p>}
      <input className="field" value={t} maxLength={40} onChange={(e) => setT(e.target.value)} placeholder={mine ? 'Schnell, ein Begriff!' : 'Schon mal vortippen'} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="send" aria-label="Begriff" />
      <button className="go" disabled={!mine || !t.trim()} onPointerDown={(e) => e.preventDefault()}>{mine ? 'Weg damit' : 'Noch nicht dran'}</button>
      {hot && mark}
      {hot && !mine && l && !l.ok && !l.dup && <button type="button" className="ghost wide" disabled={g.voted} onPointerDown={(e) => e.preventDefault()} onClick={() => ask({ t: 'override' })}>{g.voted ? 'Du lässt es gelten' : `${l.text} zählt doch`}</button>}
    </form>
  )
}
function Boom({ v }: { v: View }) {
  const g = v.nade!, me = g.at === v.you
  useEffect(() => { if (me) navigator.vibrate?.([500, 60, 300]) }, [me])
  return <Wait t={me ? 'Bumm!' : `${nameOf(v, g.at)} ist explodiert`} p={me ? (g.amt ? `${fmt(g.amt)} Chips sind futsch.` : 'Zum Glück war bei dir nichts mehr zu holen.') : 'Glück gehabt.'} bird={v.players.find((p) => p.id === g.at)?.color} />
}

/** Schutzgeld: Das Handy zuckt genau dann, wenn der Don vor einem steht */
function DonHit({ at, ok, bird }: { at: number; ok: boolean; bird: number }) {
  useEffect(() => {
    const t = setTimeout(() => navigator.vibrate?.(ok ? 30 : [300, 60, 150]), at * 1000)
    return () => clearTimeout(t)
  }, [at, ok])
  return <Late ms={at * 1000}><Wait t={ok ? 'Verschont!' : 'Peng!'} p={ok ? 'Du wusstest es und bekommst deinen Anteil.' : `Schutzgeld: bis zu ${PROTECTION} Chips weg.`} bird={bird} /></Late>
}

function Loan({ me, ask }: { me: View['players'][0]; ask: Ask }) {
  if (me.chips >= LOAN_LIMIT) return null
  return <button className="loan" onClick={() => ask({ t: 'loan' })}><b>Schuldschein: {LOAN} Chips leihen</b><span>Kostet dich am Ende {loanCost(me.loans)}</span></button>
}

/** Einsatz aus Chips zusammentippen. */
function Stake({ amt, set, me, min = 0 }: { amt: number; set: (n: number) => void; me: View['players'][0]; min?: number }) {
  const add = (n: number) => set(Math.min(me.chips, amt + n))
  return (
    <div className="stake">
      <div className="amt num">{fmt(amt)}{isAllIn(amt, me.chips) && <span>All-in</span>}</div>
      <div className="tokens">{([[10, '#8a8577'], [50, '#c8553d'], [100, '#1f6b4a'], [500, '#2b2b2e']] as const).map(([n, c]) => <button key={n} disabled={amt >= me.chips} onClick={() => add(n)} aria-label={`${n} dazu`}><Chip color={c} /><b>{n}</b></button>)}</div>
      <div className="two small"><button onClick={() => set(Math.min(min, me.chips))}>Zurücksetzen</button><button disabled={!me.chips} onClick={() => set(me.chips)}>All-in</button></div>
    </div>
  )
}

function SelfStake({ v, me, ask }: { v: V; me: View['players'][0]; ask: Ask }) {
  const min = Math.min(100, me.chips)
  const [amt, set] = useState(min)
  return (
    <>
      <p className="pq">{v.r.cat}, {['', 'leicht', 'mittel', 'schwer'][v.r.d]}</p>
      <h2>Wie sicher bist du dir?</h2>
      <p className="hint">Deine Quote: <b>{q1(v.r.quotes[v.you!].yes)}</b>. Richtig bringt Einsatz mal Quote, falsch kostet den Einsatz.</p>
      <Stake amt={Math.max(amt, min)} set={(n) => set(Math.max(min, n))} me={me} min={min} />
      <Loan me={me} ask={ask} />
      <button className="go" onClick={() => ask({ t: 'selfStake', amt: Math.max(amt, min) })}>Auf mich setzen</button>
    </>
  )
}

function BetForm({ v, me, ask }: { v: V; me: View['players'][0]; ask: Ask }) {
  const r = v.r
  const single = r.targets.length === 1
  const [on, setOn] = useState(single ? r.targets[0] : '')
  const sides = isSingle(r.kind) || r.kind === 'geier' || r.kind === 'all'
  const [side, setSide] = useState<'yes' | 'no' | ''>(sides ? '' : 'yes')
  const [amt, set] = useState(0)
  const label = (id: string) => (id === 'A' ? 'Team Grün' : id === 'B' ? 'Team Gold' : r.kind === 'blitz' || r.kind === 'liste' ? betText(id) : r.list.find((x) => x.id === id)?.text ?? (id === v.you ? 'Ich' : nameOf(v, id)))
  const ready = on && side && amt >= 10
  const go = useRef<HTMLButtonElement>(null) // kleine Handys: nach der Auswahl zu den Chips rollen
  return (
    <>
      {r.q ? <p className="pq">{r.q}</p> : <p className="pq">{r.kind === 'normal' || r.kind === 'duel' ? `${r.cat}, ${['', 'leicht', 'mittel', 'schwer'][r.d]}` : ROUND[r.kind].name}</p>}
      {(isSingle(r.kind) || r.kind === 'geier') && <h2>Weiß {nameOf(v, r.who[0])} das?</h2>}
      {r.kind === 'bluff' && <><h2>Was ist die Wahrheit?</h2><p className="hint">Wer sie findet, bekommt Quote {q1(2.5)}. Deine eigene Lüge fehlt in der Liste.</p></>}
      {r.kind === 'near' && <><h2>Wer ist am nächsten dran?</h2><p className="hint">Du selbst zählst bei deiner Wette nicht mit.</p></>}
      {r.kind === 'wer' && <h2>Wer hat die meisten Stimmen?</h2>}
      {r.kind === 'blitz' && <h2>Wie viele Punkte holt {nameOf(v, r.who[0])}?</h2>}
      {r.kind === 'liste' && <h2>Wie viele schafft {nameOf(v, r.who[0])}?</h2>}
      {r.kind === 'duel' && <h2>Wer gewinnt?</h2>}
      {r.kind === 'dumm' && <h2>Wer fliegt als Erster?</h2>}
      {r.kind === 'team' && <h2>{single ? `Setz auf ${label(on)}` : 'Welches Team gewinnt?'}</h2>}
      {r.kind === 'all' && <h2>Auf wen wettest du?</h2>}
      {!single && <div className={'list' + (r.kind === 'bluff' ? '' : ' grid')}>{r.targets.map((id) => { const p = v.players.find((x) => x.id === id); return <button key={id} className={on === id ? 'on' : ''} aria-pressed={on === id} onClick={() => { setOn(id); requestAnimationFrame(() => go.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })) }}>{p && <Avatar p={p} />}<span><b>{label(id)}</b>{r.kind !== 'all' && r.kind !== 'bluff' && `Quote ${q1(r.quotes[id].yes)}`}</span></button> })}</div>}
      {sides && on && <div className="two"><button className={'yes' + (side === 'yes' ? ' on' : '')} aria-pressed={side === 'yes'} onClick={() => setSide('yes')}>Weiß es<b className="num">{q1(r.quotes[on].yes)}</b></button><button className={'nope' + (side === 'no' ? ' on' : '')} aria-pressed={side === 'no'} onClick={() => setSide('no')}>Weiß es nicht<b className="num">{q1(r.quotes[on].no)}</b></button></div>}
      {r.insider && <div className="insider"><b>Nur du siehst das</b>{r.insider.map((i) => <p key={i.pid}>{nameOf(v, i.pid)}: {!i.bet ? 'überlegt noch' : i.bet.pass ? 'setzt aus' : `${fmt(i.bet.amt)} auf „weiß es${i.bet.side === 'yes' ? '' : ' nicht'}“`}</p>)}</div>}
      <Stake amt={amt} set={set} me={me} />
      <Loan me={me} ask={ask} />
      <button className="go" ref={go} disabled={!ready} onClick={() => ready && ask({ t: 'bet', on, side, amt })}>Verdeckt setzen</button>
      <button className="ghost wide" onClick={() => ask({ t: 'pass' })}>Diese Runde aussetzen</button>
    </>
  )
}

function LieForm({ v, ask }: { v: V; ask: Ask }) {
  const [t, setT] = useState('')
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (t.trim()) ask({ t: 'lie', text: t }) }}>
      <p className="pq strong">{v.r.q}</p>
      <h2>Erfinde eine falsche Antwort</h2>
      <input className="field" autoFocus value={t} maxLength={40} onChange={(e) => setT(e.target.value)} placeholder="Deine Lüge" autoComplete="off" enterKeyHint="send" aria-label="Deine Lüge" />
      {v.r.nope && <p className="err" role="alert">Psst, das ist die richtige Antwort! Schreib etwas Falsches.</p>}
      <button className="go" disabled={!t.trim()}>Lüge abgeben</button>
      <p className="hint">Sie soll so klingen, dass die anderen sie glauben.</p>
    </form>
  )
}

function BidForm({ v, me, ask }: { v: V; me: View['players'][0]; ask: Ask }) {
  const [amt, set] = useState(0)
  return (
    <>
      <p className="pq">{v.r.cat}, {['', 'leicht', 'mittel', 'schwer'][v.r.d]}</p>
      <h2>Wie viel bietest du?</h2>
      <p className="hint">Das höchste Gebot bekommt die Frage. Richtig bringt <b>{fmt(v.r.prize)}</b> Chips, falsch kostet dein Gebot.</p>
      <Stake amt={amt} set={set} me={me} />
      <Loan me={me} ask={ask} />
      <button className="go" disabled={amt < 10} onClick={() => ask({ t: 'bid', amt })}>Verdeckt bieten</button>
      <button className="ghost wide" onClick={() => ask({ t: 'bid', amt: 0 })}>Nicht mitbieten</button>
    </>
  )
}

/** Einspruch der anderen: Die Liste kennt nicht alles. */
function Object5({ v, ask }: { v: V; ask: Ask }) {
  const r = v.r
  if (!missOpen(r)) return null
  return <button className="ghost wide" disabled={r.overrode} onClick={() => ask({ t: 'override' })}>{r.overrode ? 'Einspruch notiert' : `„${r.last!.text}“ zählt doch`}</button>
}
function FiveForm({ v, ask }: { v: V; ask: Ask }) {
  const [t, setT] = useState('')
  const r = v.r
  const l = r.last
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (t.trim()) { ask({ t: 'answer', text: t, n: r.count }); setT('') } }}>
      <p className="pq strong">{r.q}</p>
      <input className="field" autoFocus value={t} maxLength={60} onChange={(e) => setT(e.target.value)} placeholder={`Nummer ${r.found.length + 1}`} autoComplete="off" autoCorrect="off" enterKeyHint="send" aria-label="Deine Antwort" />
      <button className="go" disabled={!t.trim()}>Nennen</button>
      <p className={'hint ' + (l ? (l.dup ? '' : l.ok ? 'plus' : 'minus') : '')}>{!l ? 'Eine Antwort nach der anderen. Kleine Tippfehler sind egal.' : l.dup ? 'Das hatten wir schon.' : l.ok ? `${l.right} zählt!` : `„${l.text}“ zählt nicht.`}</p>
      <p className="hint">{r.found.length} von 5 gefunden, {r.miss.length} von 3 Fehlern</p>
    </form>
  )
}

function AnswerForm({ v, ask }: { v: V; ask: Ask }) {
  const [t, setT] = useState('')
  const { opts, tol, q, kind, count, drink } = v.r
  const hard = kind === 'schnaps' && drink > 1
  const near = kind === 'near'
  const fast = v.phase === 'blitz'
  if (opts)
    return (
      <>
        <p className={'pq strong' + (hard ? ' upside' : '')}>{q}</p>
        <div className={'abcd n' + opts.length}>{opts.map((o, i) => <button key={o} onClick={() => ask({ t: 'answer', text: o, n: count })}>{opts.length > 2 && <i>{LETTERS[i]}</i>}<b>{hard ? drunk(o) : o}</b></button>)}</div>
        {fast ? <p className={'hint ' + (v.r.last ? (v.r.last.ok ? 'plus' : 'minus') : '')}>{v.r.points === 1 ? '1 Punkt' : `${v.r.points} Punkte`}{v.r.last && (v.r.last.ok ? ', richtig!' : `, richtig war ${v.r.last.right}`)}</p> : <p className="hint">Einmal tippen, dann gilt’s.</p>}
      </>
    )
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (t.trim()) ask({ t: 'answer', text: t }) }}>
      <p className={'pq strong' + (hard ? ' upside' : '')}>{q}</p>
      <input className="field" autoFocus value={t} maxLength={60} onChange={(e) => setT(e.target.value)} placeholder={tol === null && !near ? 'Deine Antwort' : 'Deine Schätzung'} inputMode={tol === null && !near ? 'text' : 'decimal'} autoComplete="off" autoCorrect="off" enterKeyHint="send" aria-label="Deine Antwort" />
      <button className="go" disabled={!t.trim()}>Antworten</button>
      <p className="hint">{near ? `Wer am nächsten dran ist, holt ${fmt(nearPot(v.players.length))} Chips. Genau getroffen zählt doppelt.` : tol === null ? 'Kleine Tippfehler sind egal.' : `Bis ${fmt(tol)} daneben zählt noch.`}</p>
    </form>
  )
}
