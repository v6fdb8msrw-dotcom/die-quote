import { AnimatePresence, motion } from 'motion/react'
import { STUFEN } from './fragen/stufen'
import { Camera, Check, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { FIGS, betText, BOUNTY, cut, BAD, DUEL, finaleMin, GOOD, scaled, SHERIFF, VISITS, LIST_PAY, missOpen, isAllIn, isSingle, isSolo, nearPot, STEPS, type Msg, type View } from './engine'
import { cardText, colorOf, FIELDS, handValue, isBlackjack } from './casino'
import { connect, LOCAL, type Link } from './net'
import { Avatar, Chip, COLORS, Count, fmt, LETTERS, Logo, LOOKS, BIRDS, MODS, q1, picUrl, ROUND, signed, titleOf } from './parts'
import { fill, RULES } from './regeln'

type V = View & { r: NonNullable<View['r']> }
type Ask = (m: Msg) => void
const store = LOCAL ? sessionStorage : localStorage
const get = (k: string) => { try { return store.getItem('diequote.' + k) ?? '' } catch { return '' } }
const put = (k: string, v: string) => { try { store.setItem('diequote.' + k, v) } catch { /* egal */ } }
let own = ''
const myId = () => {
  // Ohne Speicher (privates Surfen) wenigstens innerhalb der Seite dieselbe Kennung
  let id = get('id') || own
  if (!id) put('id', (id = own = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')))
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
  // Neue Seite, neuer Anfang: nach langen Listen nicht unten stehen bleiben
  useEffect(() => { scrollTo(0, 0) }, [view?.phase, view?.step, !view?.casino?.mine])
  const ask: Ask = (m) => {
    navigator.vibrate?.(12)
    link.current?.send({ m }, hostId.current)
  }
  if (!view) return <div className="ph pub"><Backdrop /><div className="wait"><Chip color="#1f6b4a" size="72px" style={{ animation: 'spin 2.4s linear infinite' }} /><h2>Verbinde mit dem Tisch</h2>{slow ? <><p>Das dauert zu lange. Ist das Spiel am Fernseher noch offen? Am besten sind alle Geräte im selben WLAN.</p><button className="go" onClick={() => location.reload()}>Neu versuchen</button><button className="ghost wide" onClick={() => location.assign(location.pathname)}>Anderer Code</button></> : <p>Das dauert meist nur ein paar Sekunden.</p>}</div></div>
  if (view.waits) return <div className="ph pub"><Backdrop /><div className="wait"><h2>Platz ist frei</h2><p>Die Runde läuft noch. Ab der nächsten bist du dabei.</p></div></div>
  if (!view.you) return <JoinForm err={err} onJoin={(n, p) => { put('name', n); put('photo', p); setErr(''); hello(n, p) }} />
  const me = view.players.find((p) => p.id === view.you)!
  const key = [view.phase === 'heiss' ? 'granate' : view.phase, view.step, view.r?.turn, view.r?.buzzed, view.spatz?.at, view.spatz?.said.length, view.r?.score.A, view.r?.score.B, view.phase === 'blitz' && view.r?.count].join()
  return (
    <div className={'ph' + (view.phase === 'lobby' ? ' pub' : '')}>
      <Backdrop />
      <header style={{ '--me': COLORS[me.color] } as React.CSSProperties}>
        <Avatar p={{ ...me, photo: get('photo') }} /><b>{me.name}</b>
        <span className={'chips' + (me.chips < 0 ? ' red' : '')}><Chip color={COLORS[me.color]} />{view.dark ? '???' : <Count n={me.chips} />}</span>
        <span className="tags">
          {view.armed && <span className="armed">Flinte</span>}
          {view.flame && view.flame.pid === view.you && !view.flame.out && view.phase !== 'brand' && <span className="armed burn">Du brennst</span>}
          {view.ehe && view.ehe.who.includes(view.you!) && <span className="armed glass">Verheiratet</span>}
          {view.jail === view.you && <span className="armed bars">Käfig</span>}
          {me.debt > 0 && view.phase !== 'final' && <span className="debt">{fmt(me.debt)} Schulden</span>}
        </span>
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

function Picker({ me, taken, ask }: { me: View['players'][0]; taken: number[]; ask: Ask }) {
  const x0 = useRef(0)
  const [all, setAll] = useState(false)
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
      <button className="ghost every" onClick={() => setAll(true)}>Alle {FIGS.length} Figuren ansehen</button>
      <p className="hint">Wischen zum Wechseln, antippen zum Ärgern. Gestartet wird am Fernseher.</p>
      <AnimatePresence>{all && <motion.div className="aviary" role="dialog" aria-label="Alle Figuren" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 300 }} onTouchStart={(e) => e.stopPropagation()} onTouchEnd={(e) => e.stopPropagation()}>
        <header><h2>Alle Figuren</h2><button aria-label="Schließen" onClick={() => setAll(false)}><X /></button></header>
        <div>{FIGS.map((k) => { const off = taken.includes(k); return <button key={k} disabled={off} className={k === me.color ? 'on' : ''} style={{ '--me': COLORS[k] } as React.CSSProperties} onClick={() => { ask({ t: 'look', fig: k }); setAll(false) }}><img src={BIRDS[k]} alt="" loading="lazy" /><span>{off ? 'Schon vergeben' : LOOKS[k]}</span></button> })}</div>
      </motion.div>}</AnimatePresence>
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

export function Panel({ v, me, ask }: { v: View; me: View['players'][0]; ask: Ask }) {
  if (v.phase === 'lobby')
    return <Picker me={me} taken={v.players.filter((p) => p.id !== me.id).map((p) => p.color)} ask={ask} />
  if (v.phase === 'debts') return <Wait t={me.debt ? `Du schuldest der Bank ${fmt(me.debt)}` : 'Du bist schuldenfrei'} p="Jetzt wird abgerechnet." />
  if (v.phase === 'final') {
    const place = [...v.players].sort((a, b) => Number(b.online) - Number(a.online) || b.chips - a.chips).findIndex((p) => p.id === v.you) + 1
    return <Wait t={place === 1 ? 'Du hast gewonnen!' : `Platz ${place}`} p={`${fmt(me.chips)} Chips.${me.chips < 0 ? ' Du stehst bei der Bank in der Kreide.' : ''} Deine neuen Quoten gelten ab der nächsten Partie.`} bird={me.color} />
  }
  if (v.phase === 'aim' && v.gun) return v.gun.by === v.you
    ? <><h2>Auf wen schießt du?</h2><p className="hint">Du hast zwei Wetten in Folge gewonnen, darum ist deine Flinte geladen. Wer getroffen wird, zahlt dir 15 Prozent seiner Chips.</p><div className="list grid">{v.players.filter((p) => p.id !== v.you).map((p) => <button key={p.id} onClick={() => ask({ t: 'shoot', pid: p.id })}><Avatar p={p} /><span><b>{p.name}</b>zahlt {fmt(cut(p.chips, ...BAD.gun))}</span></button>)}</div></>
    : <Wait t="Kopf einziehen!" p={`${nameOf(v, v.gun.by)} hat die Flinte geladen.`} />
  if (v.phase === 'shot' && v.gun) return <Shot v={v} />
  if (v.card) return <Rule v={v} ask={ask} />
  if (v.phase === 'wurf' && v.molo) return v.molo.by === v.you
    ? <><h2>Auf wen wirfst du den Molotow?</h2><p className="hint">Wer brennt, verliert nach jeder Frage Chips, bis er selbst etwas richtig beantwortet.</p><div className="list grid">{v.players.filter((p) => v.molo!.targets.includes(p.id)).map((p) => <button key={p.id} onClick={() => ask({ t: 'wurf', pid: p.id })}><Avatar p={p} /><span><b>{p.name}</b>{fmt(p.chips)} Chips</span></button>)}</div></>
    : <Wait t="In Deckung!" p={`${nameOf(v, v.molo.by)} hat einen Molotow.`} />
  if (v.phase === 'brand' && v.flame) return <Late ms={2800}><Burnt v={v} /></Late>
  if (v.phase === 'loeschen' && v.flame) return <Wait t={v.flame.pid === v.you ? 'Die Feuerwehr löscht dich' : `${nameOf(v, v.flame.pid)} wird gelöscht`} p={`${fmt(v.flame.lost)} Chips sind verbrannt.`} bird={v.players.find((p) => p.id === v.flame!.pid)?.color} />
  if (v.nade && v.phase === 'boom') return <Boom v={v} />
  if (v.nade && (v.phase === 'granate' || v.phase === 'heiss')) return <Nade v={v} ask={ask} />
  if (v.phase === 'runde') return <Wait t={v.r?.kind === 'finale' ? 'Letzte Runde' : `Runde ${v.round}`} p="Schau auf den Fernseher." />
  if (v.kampf) return <Fight v={v} me={me} ask={ask} />
  if (v.elster) return <Thief v={v} ask={ask} />
  if (v.uhu) return <Seer v={v} ask={ask} />
  if (v.razzia) return <Raid v={v} ask={ask} />
  if (v.koffer) return <Case v={v} ask={ask} />
  if (v.testament) return <Heirs v={v} ask={ask} />
  if (v.ehe && (v.phase === 'hochzeit' || v.phase === 'scheidung')) return <Couple v={v} />
  if (v.phase === 'halbzeit') return <Wait t="Zwischenstand" p="Wer liegt vorn? Schau auf den Fernseher." />
  if (v.bar) return <Bar v={v} ask={ask} />
  if (v.casino) return <Table v={v} me={me} ask={ask} />
  if (v.phase === 'wahl') return v.r?.who[0] === v.you
    ? <><h2>{v.r!.d === 5 ? 'Expertenfrage! Welches ist dein Fachgebiet?' : 'Du bist Letzter und darfst dir ein Thema wünschen'}</h2><div className="list cats">{v.choices!.map((c, n) => <button key={c} onClick={() => ask({ t: 'wahl', n })}><span><b>{c}</b></span></button>)}</div></>
    : <Wait t={`${nameOf(v, v.r!.who[0])} ${v.r!.d === 5 ? 'bekommt eine Expertenfrage' : 'wünscht sich ein Thema'}`} p={v.choices!.join(' oder ')} />
  if (!v.r) return null
  const w = v as V
  const r = w.r
  const dran = r.who[0] === v.you
  switch (v.phase) {
    case 'title': {
      const m = MODS[r.mod]
      if (r.kind === 'normal') return <Wait t={dran ? 'Du bist dran' : `${nameOf(v, r.who[0])} ist dran`} p={m.name ? `${m.name}: ${m.how}` : undefined} />
      if (r.kind === 'kopfgeld') return <Wait t={dran ? 'Auf dich ist Kopfgeld ausgesetzt' : 'Der Sheriff ist da'} p={dran ? `Du führst, und das gefällt dem Sheriff nicht. Weißt du die Antwort, bekommst du ${fmt(scaled(BOUNTY, v.lvl))} Chips. Wenn nicht, kostet es dich ${fmt(r.price)}.` : `Er sucht ${nameOf(v, r.who[0])}. Wette richtig dagegen und kassiere mit.`} bird={dran ? me.color : undefined} />
      if (r.kind === 'gericht') return <Wait t={dran ? 'Du stehst vor Gericht' : `${nameOf(v, r.who[0])} steht vor Gericht`} p={dran ? `Weißt du die Antwort, streicht dir der Richter ${fmt(r.price)} Schulden. Wenn nicht, kommen 10 Prozent dazu.` : 'Gleich kommt eine Frage. Wette, ob sie gewusst wird.'} bird={25} />
      if (r.kind === 'don') return <Wait t="Don Krähone ist da" p={`Gleich kommt eine Frage für alle. Liegst du falsch, zahlst du ${fmt(cut(me.chips, ...BAD.don))} Chips und fliegst vom Stuhl.`} />
      if (dran && isSolo(r.kind)) return <Wait t={r.kind === 'geier' ? 'Alle gegen dich' : 'Du bist dran'} p={r.kind === 'liste' ? `Gleich kommt eine Kategorie. Jeder Treffer bringt dir ${fmt(scaled(LIST_PAY[r.d], v.lvl))} Chips, alle fünf noch ${fmt(scaled(GOOD.five, v.lvl))} dazu. Nach drei Fehlern ist Schluss.` : r.kind === 'geier' ? `Du führst. Weißt du es nicht, verlierst du bis zu ${fmt(r.price)} Chips.` : `60 Sekunden, so viele Fragen wie möglich. Jeder Punkt bringt dir ${fmt(scaled(GOOD.blitz, v.lvl))} Chips, ein Fehler kostet einen Punkt.`} bird={me.color} />
      const team = r.teams.A.includes(v.you!) ? 'Du spielst für Team Grün.' : r.teams.B.includes(v.you!) ? 'Du spielst für Team Gold.' : 'Du darfst auf ein Team wetten.'
      return <Wait t={ROUND[r.kind].name} p={r.kind === 'team' ? team : ROUND[r.kind].how} />
    }
    case 'stake':
      return dran && r.mySelf === null ? <SelfStake v={w} me={me} ask={ask} /> : <Wait t={dran ? 'Einsatz steht' : `${nameOf(v, r.who[0])} setzt auf sich`} p={`${r.cat}, Quote ${q1(r.quotes[r.who[0]].yes)}`} />
    case 'quote': return <Wait t="Die Quote steht" p={r.kind === 'normal' ? `${nameOf(v, r.who[0])}: ${q1(r.quotes[r.who[0]].yes)} auf „weiß es“` : undefined} />
    case 'lie': return r.lied === null ? <LieForm v={w} ask={ask} /> : <Wait t="Deine Lüge sitzt" p={`„${r.lied}“. Für jeden, der darauf reinfällt, bekommst du ${fmt(scaled(GOOD.fooled, v.lvl))} Chips.`} />
    case 'bid':
      if (r.kind === 'finale') return r.myBid === null ? <FinalForm v={w} me={me} ask={ask} /> : <Wait t={r.myBid ? `${fmt(r.myBid)} Chips auf dich` : 'Du schaust nur zu'} p="Verrat nichts! Gleich kommt Frage 1." />
      return r.myBid === null ? <BidForm v={w} me={me} ask={ask} /> : <Wait t={r.myBid ? `${fmt(r.myBid)} Chips geboten` : 'Du bietest nicht mit'} p="Verrat nichts!" />
    case 'sold': return <Wait t={dran ? 'Die Frage gehört dir' : `${nameOf(v, r.who[0])} bekommt die Frage`} p={dran ? `Richtig bringt ${fmt(r.prize)} Chips, falsch kostet dein Gebot von ${fmt(r.price)}.` : 'Gleich wettest du darauf.'} />
    case 'poll': return r.polled ? <Wait t="Stimme ist drin" p={`Du hast für ${r.polled === v.you ? 'dich selbst' : nameOf(v, r.polled)} gestimmt.`} /> : <><h2>{r.q}</h2><div className="list grid">{v.players.map((p) => <button key={p.id} onClick={() => ask({ t: 'poll', pid: p.id })}><Avatar p={p} /><span><b>{p.id === v.you ? 'Ich' : p.name}</b></span></button>)}</div><p className="hint">Geheim: Am Fernseher stehen nur die Stimmen, nicht wer wen gewählt hat.</p></>
    case 'emoji': return r.emo!.rank >= 0 ? <Wait t={r.emo!.rank ? `Erkannt! Du warst Nummer ${r.emo!.rank + 1}` : 'Erkannt! Du warst am schnellsten'} p={`Das bringt dir ${fmt(r.emo!.gain)} Chips. Verrat nichts!`} /> : <RiddleForm v={w} ask={ask} />
    case 'geloest': return <Wait t={r.emo!.a!} p={r.emo!.rank >= 0 ? `${fmt(r.emo!.gain)} Chips für dich` : 'Das nächste erkennst du!'} />
    case 'blitz': return dran ? <AnswerForm v={w} ask={ask} /> : <Wait t={`${nameOf(v, r.who[0])} hat ${r.points === 1 ? '1 Punkt' : `${r.points} Punkte`}`} p={r.myBet && !r.myBet.pass ? `Du hast auf „${betText(r.myBet.on)}“ gesetzt.` : 'Nicht vorsagen!'} />
    case 'liste': return dran ? <FiveForm v={w} ask={ask} /> : <><h2>{nameOf(v, r.who[0])} hat {r.found.length} von 5</h2><p className="pq">{r.q}</p><Object5 v={w} ask={ask} /><p className="hint">{r.myBet && !r.myBet.pass ? `Du hast auf „${betText(r.myBet.on)}“ gesetzt.` : 'Nicht vorsagen!'}</p></>
    case 'lift': return <Wait t="Nichts geht mehr" p="Der Topf ist zu." />
    case 'bet':
      if (dran && r.kind === 'liste') return <Wait t="Überleg schon mal" p={r.q ?? ''} />
      if (dran && r.kind === 'blitz') return <Wait t="Gleich geht’s los" p="Handy bereithalten: Sobald der Topf weg ist, läuft die Zeit." />
      if (dran && (r.kind === 'geier' || r.kind === 'auktion' || VISITS.includes(r.kind))) return <Wait t="Die anderen wetten auf dich" p={r.q ?? 'Die Frage kommt gleich.'} />
      if (dran && r.kind === 'normal') return r.mySelf === null ? <SelfStake v={w} me={me} ask={ask} /> : <Wait t="Die anderen wetten auf dich" p="Wie viel, erfährst du erst nach deiner Antwort. Überleg dir was Gutes." />
      if (v.jail === v.you && !(r.kind === 'duel' && r.who.includes(v.you!))) return <Wait t="Du sitzt im Käfig" p="Diese Runde wettest du nicht mit. Wenn alle einmal dran waren, kommst du raus." bird={22} />
      if (!r.bettor) return <Wait t="Gleich geht’s los" p="Die anderen wetten gerade auf dich. Finger an den Buzzer!" />
      return r.myBet ? <Wait t={r.myBet.pass ? 'Du setzt aus' : `${fmt(r.myBet.amt)} Chips gesetzt`} p="Verrat nichts! Auf dem Fernseher sieht man nur ungefähr, wie viel." /> : <BetForm v={w} me={me} ask={ask} />
    case 'answer': {
      if (r.kind === 'finale' && !r.up.includes(v.you!)) return <Ladder v={w} />
      const mine = r.kind === 'duel' || r.kind === 'team' ? r.buzzed === v.you : r.kind === 'geier' || r.who.includes(v.you!)
      if (mine && r.myTyped === null) return <AnswerForm v={w} ask={ask} />
      return <Wait t={mine ? 'Antwort ist drin' : `${nameOf(v, r.buzzed ?? r.who[0])} antwortet`} p={r.kind === 'all' || r.kind === 'near' ? 'Gleich wettest du auf die anderen.' : r.kind === 'finale' ? 'Gleich wird aufgedeckt.' : r.kind === 'don' ? 'Gleich geht der Don herum.' : undefined} />
    }
    case 'dreck': case 'stoss': case 'schnapp': return <Dust v={w} ask={ask} />
    case 'buzz': {
      const can = !r.locked.includes(v.you!) && (r.kind === 'team' ? r.teams.A.includes(v.you!) || r.teams.B.includes(v.you!) : r.who.includes(v.you!))
      return can ? <><p className="pq">{r.q}</p><button className="buzzer" onPointerDown={() => ask({ t: 'buzz' })}>Buzzer</button></> : <Wait t={r.locked.includes(v.you!) ? 'Leider falsch' : 'Schau auf den Fernseher'} p={r.q ?? ''} />
    }
    case 'say':
      return r.turn === v.you ? <AnswerForm v={w} ask={ask} /> : <Wait t={`${nameOf(v, r.turn)} antwortet`} p="Nicht vorsagen!" />
    case 'judge': {
      const x = r.said!, me = r.turn === v.you
      return <><Wait t={me ? (x.ok ? 'Richtig!' : 'Leider falsch') : `${nameOf(v, r.turn)}: ${x.text || 'keine Antwort'}`} p={`Richtig ist: ${r.solution}`} />{!me && !x.ok && x.text && <button className="ghost wide" disabled={r.overrode} onClick={() => ask({ t: 'override' })}>{r.overrode ? 'Du lässt es gelten' : 'Zählt doch'}</button>}</>
    }
    case 'weiter': return <Ladder v={w} ask={ask} />
    case 'vote': {
      const c = [...new Set(r.wrong.map((x) => x.pid))].filter((i) => i !== v.you)
      return <><h2>Wer war am dümmsten?</h2><div className="list">{c.map((id) => <button key={id} className={r.myVote === id ? 'on' : ''} onClick={() => ask({ t: 'vote', pid: id })}><Avatar p={v.players.find((p) => p.id === id)!} /><span><b>{nameOf(v, id)}</b>{r.wrong.find((x) => x.pid === id)!.said || 'keine Antwort'}</span></button>)}</div></>
    }
    case 'voted': return <Wait t={r.loser === v.you ? 'Das warst du' : `${nameOf(v, r.loser)} hat’s erwischt`} />
    case 'reveal': {
      if (r.kind === 'liste') return <><Wait t={`${r.found.length} von 5`} p={r.q ?? ''} />{!dran && <Object5 v={w} ask={ask} />}</>
      if (r.don) return <DonHit at={r.don.at} ok={r.don.ok} bird={me.color} />
      if (r.kind === 'finale' && !r.up.includes(v.you!)) return <Ladder v={w} />
      if (!isSingle(r.kind)) return <Wait t="Schau auf den Fernseher" />
      return <Late ms={2000}><Wait t={dran ? (r.ok ? 'Richtig!' : 'Leider falsch') : 'Auflösung'} p={`Richtig ist: ${r.solution}`} />{!dran && <button className="ghost wide" disabled={r.overrode} onClick={() => ask({ t: 'override' })}>{r.overrode ? 'Einspruch notiert' : r.ok ? 'Einspruch: Das war falsch' : 'Einspruch: Das war richtig'}</button>}</Late>
    }
    case 'payout': {
      const mine = r.pays.filter((p) => p.pid === v.you)
      const sum = mine.reduce((a, b) => a + b.delta, 0)
      return <div className="wait"><h2 className={'huge num ' + (sum > 0 ? 'plus' : sum < 0 ? 'minus' : '')}>{!mine.length ? 'Nichts passiert' : mine.every((p) => !p.delta) ? 'Urteil' : signed(sum)}</h2>{mine.map((p, i) => <p key={i}>{p.text}{p.delta ? `: ${signed(p.delta)}` : ''}</p>)}{v.armed ? <p className="tease">Deine Flinte ist geladen. Gleich darfst du schießen.</p> : v.streak > 0 && <p className="tease">Gewinnst du auch die nächste Wette, ist deine Flinte geladen.</p>}</div>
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
  return <Late ms={ms}><Wait t={me ? 'Peng! Du bist getroffen' : g.by === v.you ? 'Volltreffer!' : `${nameOf(v, g.at)} ist getroffen`} p={g.by === SHERIFF ? (me ? `Der Sheriff kassiert ${fmt(g.amt)} Chips von dir.` : 'Der Sheriff hat getroffen.') : me ? `${fmt(g.amt)} Chips gehen an ${nameOf(v, g.by)}.` : g.by === v.you ? `${fmt(g.amt)} Chips Beute von ${nameOf(v, g.at)}.` : undefined} bird={v.players.find((p) => p.id === g.at)?.color} /></Late>
}

function Burnt({ v }: { v: View }) {
  const f = v.flame!, me = f.pid === v.you
  useEffect(() => { if (me) navigator.vibrate?.([80, 40, 80, 40, 300]) }, [me])
  return <Wait t={me ? 'Du brennst!' : `${nameOf(v, f.pid)} brennt`} p={me ? `Jede Frage kostet dich ${fmt(f.amt)} Chips, bis du selbst eine richtig beantwortest.` : `Das kostet ${fmt(f.amt)} Chips je Frage.`} bird={v.players.find((p) => p.id === f.pid)?.color} />
}

/** Erklärkarte zum Nachlesen. Haben alle gedrückt, geht es sofort weiter. */
function Rule({ v, ask }: { v: View; ask: Ask }) {
  const c = v.card!, x = RULES[c.id], rest = v.players.filter((p) => p.online).length - c.n
  return (
    <>
      <div className="rule">
        <h2>{titleOf(c.id)}</h2>
        <ol>{x.steps.map(([Icon, t]) => <li key={t}><Icon aria-hidden /><span>{t}</span></li>)}</ol>
        <p className="win">{fill(x.win, v.lvl)}</p>
      </div>
      <button className="go" disabled={c.read} onClick={() => ask({ t: 'read' })}>{c.read ? (rest === 1 ? 'Einer liest noch' : `${rest} lesen noch`) : 'Verstanden'}</button>
    </>
  )
}
/** Zündschnur: läuft ab der Übergabe von allein herunter */
function Fuse({ ms, paused }: { ms: number; paused: boolean }) {
  const [d] = useState(ms)
  return <div className="fuse" aria-hidden><i style={{ animationDuration: d + 'ms', animationPlayState: paused ? 'paused' : 'running' }} /></div>
}
/**
 * Dynamit: reihum einen Begriff zur Kategorie tippen. Das Feld steht allen die ganze Runde offen,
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
      <h2>{mine ? 'Du hast das Dynamit!' : next ? 'Gleich bist du dran' : hot ? `${nameOf(v, g.at)} hat das Dynamit` : 'Dynamit!'}</h2>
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
  return <Wait t={me ? 'Bumm!' : `${nameOf(v, g.at)} ist explodiert`} p={me ? `${fmt(g.amt)} Chips gehen an die anderen.` : `Du bekommst ${fmt(Math.round(g.amt / Math.max(1, v.players.filter((p) => p.online).length - 1) / 5) * 5)} Chips davon.`} bird={v.players.find((p) => p.id === g.at)?.color} />
}

/** Schutzgeld: Das Handy zuckt genau dann, wenn der Don vor einem steht */
function DonHit({ at, ok, bird }: { at: number; ok: boolean; bird: number }) {
  useEffect(() => {
    const t = setTimeout(() => navigator.vibrate?.(ok ? 30 : [300, 60, 150]), at * 1000)
    return () => clearTimeout(t)
  }, [at, ok])
  return <Late ms={at * 1000}><Wait t={ok ? 'Verschont!' : 'Peng!'} p={ok ? 'Du wusstest es und bekommst deinen Anteil.' : '20 Prozent deiner Chips sind weg.'} bird={bird} /></Late>
}

/** Ist jemand blank, kommt statt des Einsatzes erst einmal die Bank */
function Loan({ v, ask }: { v: View; ask: Ask }) {
  if (!v.loan) return null
  return (
    <div className="loans">
      <h2>{v.players.find((p) => p.id === v.you)!.chips < 0 ? 'Du bist im Minus' : 'Du bist blank'}</h2>
      <p>Die Bank leiht dir was. Abgerechnet wird am Ende.</p>
      <div className="two">{([['small', 'Kleiner Kredit'], ['big', 'Großer Kredit']] as const).map(([k, t]) => <button key={k} onClick={() => ask({ t: 'loan', big: k === 'big' })}>{t}<b className="num">{fmt(v.loan![k].amt)}</b><span>zurück: {fmt(v.loan![k].back)}</span></button>)}</div>
    </div>
  )
}

/** Zwei Vögel gehen aufeinander los, jeder tippt auf einen */
/** Superhelden-Duell: schnell auf einen der beiden setzen */
function Fight({ v, me, ask }: { v: View; me: View['players'][0]; ask: Ask }) {
  const k = v.kampf!
  const [on, setOn] = useState<0 | 1 | null>(null)
  const [amt, set] = useState(k.min)
  if (v.phase === 'ko') return <Late ms={1600}><div className="wait"><div className="show"><span style={{ background: COLORS[DUEL[k.win!]] }} /><img src={BIRDS[DUEL[k.win!]]} alt="" /></div><h2>{LOOKS[DUEL[k.win!]]} gewinnt</h2>{k.out !== null && <p className={'huge num ' + (k.out > 0 ? 'plus' : k.out < 0 ? 'minus' : '')}>{signed(k.out)}</p>}</div></Late>
  if (k.mine) return <Wait t={`${fmt(k.mine.amt)} Chips auf ${LOOKS[DUEL[k.mine.on]]}`} p={v.phase === 'hiebe' ? 'Anfeuern erlaubt!' : 'Gleich fliegen die Fäuste.'} bird={DUEL[k.mine.on]} />
  if (v.phase === 'hiebe') return <Wait t="Der Kampf läuft" p="Diesmal hast du nicht gewettet." />
  return (
    <>
      <h2>Wer gewinnt?</h2>
      <div className="list grid fight">{([0, 1] as const).map((i) => <button key={i} className={on === i ? 'on' : ''} aria-pressed={on === i} onClick={() => setOn(i)}><img src={BIRDS[DUEL[i]]} alt="" /><span><b>{LOOKS[DUEL[i]]}</b></span></button>)}</div>
      {k.free ? <p className="hint">Deine Chips reichen nicht. Das Haus setzt {k.min} für dich, verlieren kannst du nichts.</p> : <Stake amt={amt} set={(n) => set(Math.max(k.min, n))} me={me} min={k.min} cap={k.max} />}
      <button className="go" disabled={on === null} onClick={() => ask({ t: 'kampf', on: on!, amt })}>{on === null ? 'Wähle einen aus' : `Auf ${LOOKS[DUEL[on]]} setzen`}</button>
      <p className="hint">Reiner Zufall. Richtig verdoppelt deinen Einsatz.</p>
    </>
  )
}

/** Elster: Wem fehlt etwas? Keiner sieht Kontostände. */
function Thief({ v, ask }: { v: View; ask: Ask }) {
  const e = v.elster!
  if (v.phase === 'elster') return <Wait t="Wer schleicht da herum?" p="Im Dunkeln wird gleich einer von euch beklaut. Alle Kontostände sind verdeckt." bird={23} />
  if (v.phase === 'ertappt') {
    const me = e.at === v.you
    return <Late ms={2800}><div className="wait"><h2>{me ? 'Dich hat sie beklaut!' : `${nameOf(v, e.at)} wurde beklaut`}</h2>{me && <p className="huge num minus">{signed(-e.amt)}</p>}{e.mine === null ? <p>Du hast nicht geraten.</p> : <p className={'huge num ' + (e.out! > 0 ? 'plus' : 'minus')}>{signed(e.out!)}</p>}{e.mine !== null && <p>{e.out! > 0 ? 'Richtig geraten!' : `Dein Verdacht war ${e.mine === v.you ? 'falsch' : `${nameOf(v, e.mine)}. Falsch`}.`}</p>}</div></Late>
  }
  if (e.mine) return <Wait t={e.mine === v.you ? 'Du glaubst, es war bei dir' : `Du tippst auf ${nameOf(v, e.mine)}`} p="Gleich geht das Licht an." bird={v.players.find((p) => p.id === e.mine)?.color} />
  return <><h2>Wen hat die Elster beklaut?</h2><div className="list grid">{e.picks.map((id) => <button key={id} onClick={() => ask({ t: 'dieb', pid: id })}><Avatar p={v.players.find((p) => p.id === id)!} /><span><b>{id === v.you ? 'Mich selbst' : nameOf(v, id)}</b></span></button>)}</div><p className="hint">Richtig bringt {fmt(e.gain)} Chips, falsch kostet 5 Prozent deiner Chips.</p></>
}

/** Uhu: Welche der drei Visionen wird wahr? */
function Seer({ v, ask }: { v: View; ask: Ask }) {
  const u = v.uhu!, mine = u.mine === null ? null : u.see[u.mine]
  if (v.phase === 'orakel') return <Late ms={3200}><div className="wait">{mine ? <><h2>{mine.ok === null ? 'Das bleibt offen' : mine.ok ? 'Deine Vision wurde wahr!' : 'Deine Vision war falsch'}</h2><p>„{mine.text}“</p>{!!u.out && <p className={'huge num ' + (u.out > 0 ? 'plus' : 'minus')}>{signed(u.out)}</p>}</> : <h2>Du hast keine Vision gewählt</h2>}</div></Late>
  if (mine) return <Wait t={`„${mine.text}“`} p={`Wird das wahr, bekommst du ${fmt(mine.gain)} Chips. Der Uhu kommt am Ende der Runde zurück.`} bird={24} />
  return (
    <>
      <h2>Was wird in der nächsten Runde wahr?</h2>
      <div className="list visions">{u.see.map((o, i) => <button key={i} disabled={o.no} onClick={() => ask({ t: 'omen', n: i })}><span><b>{o.text}</b>{o.no ? 'Das hast du selbst in der Hand, darum geht es nicht' : `bringt ${fmt(o.gain)} Chips`}</span></button>)}</div>
      <p className="hint">Falsch gewählt kostet dich {fmt(u.cost)} Chips.</p>
    </>
  )
}

/** Razzia: eine Frage an alle. Das Handy misst selbst, wie lange du brauchst. */
function Raid({ v, ask }: { v: View; ask: Ask }) {
  const z = v.razzia!, from = useRef(performance.now())
  if (v.phase === 'razzia') return <Wait t="Razzia!" p="Gleich kommt eine Frage an alle. Wer falsch liegt und am längsten braucht, muss in den Käfig." bird={22} />
  if (v.phase === 'kaefig') {
    const me = z.loser === v.you, ok = z.mine === z.right
    return <Late ms={2600}><div className="wait"><h2>{me ? 'Du sitzt im Käfig!' : z.loser ? `${nameOf(v, z.loser)} sitzt im Käfig` : 'Keiner muss in den Käfig'}</h2>{me && <p className="huge num minus">{signed(-z.amt)}</p>}<p>{me ? 'Eine ganze Runde lang darfst du nicht mitwetten. Deine eigene Frage bekommst du trotzdem.' : ok ? 'Du wusstest es. Unschuldig!' : `Richtig war: ${z.right}. ${z.loser ? 'Du kommst noch mal davon.' : ''}`}</p></div></Late>
  }
  if (z.mine !== null) return <Wait t="Deine Aussage steht" p="Jetzt prüft die Polizei, wer falsch lag." bird={22} />
  return (
    <>
      <p className="pq strong">{z.q}</p>
      <div className={'abcd n' + z.opts.length}>{z.opts.map((o, i) => <button key={o} onClick={() => ask({ t: 'verhoer', text: o, ms: performance.now() - from.current })}><i>{LETTERS[i]}</i><b>{o}</b></button>)}</div>
      <p className="hint">Einmal tippen, dann gilt’s.</p>
    </>
  )
}

/** Abstauber: buzzern, der Schnellste antwortet */
function Dust({ v, ask }: { v: V; ask: Ask }) {
  const z = v.spatz!, who = nameOf(v, v.r.who[0]), me = v.r.who[0] === v.you, from = useRef(performance.now())
  if (me) return <Wait t="Leider falsch" p="Jetzt dürfen die anderen bei dir abstauben." bird={30} />
  if (v.phase === 'dreck') return <Wait t={`${who} liegt falsch`} p={`Weißt du es? Gleich kannst du buzzern und ${fmt(z.amt)} Chips abstauben.`} bird={30} />
  if (v.phase === 'schnapp') return z.at === v.you ? <AnswerForm v={{ ...v, r: { ...v.r, opts: z.opts } }} ask={ask} /> : <Wait t={`${nameOf(v, z.at)} war schneller`} p="Ist es falsch, darf der Nächste buzzern." bird={30} />
  if (!z.can) return <Wait t="Leider auch falsch" p={`Das kostet dich ${fmt(z.cost)} Chips. Jetzt sind die anderen dran.`} bird={30} />
  return <><p className="pq">{v.r.q}</p><button className="buzzer" disabled={z.pressed} onPointerDown={() => ask({ t: 'staub', ms: performance.now() - from.current })}>{z.pressed ? 'Gedrückt' : 'Abstauben'}</button><p className="hint">Richtig bringt {fmt(z.amt)} Chips, falsch kostet {fmt(z.cost)}.</p></>
}

/** Schwarzmarkt: Koffer nehmen oder nicht */
function Case({ v, ask }: { v: View; ask: Ask }) {
  const k = v.koffer!, me = k.at === v.you, who = nameOf(v, k.at)
  if (v.phase === 'auf') return <Late ms={3100}><div className="wait"><h2>{k.money ? 'Es war Geld drin' : 'Es war eine Bombe'}</h2>{me && k.take && <p className={'huge num ' + (k.money ? 'plus' : 'minus')}>{signed(k.money ? k.win : -k.lose)}</p>}<p>{k.take ? (me ? (k.money ? 'Guter Riecher!' : 'Das war wohl nichts.') : `${who} hat den Koffer genommen.`) : `${me ? 'Du hast' : `${who} hat`} abgelehnt.`}</p></div></Late>
  if (!me) return <Wait t={`Der Kuckuck will zu ${who}`} p="Geld oder Bombe? Redet ihm ruhig rein." bird={26} />
  return (
    <Late ms={4200}><div className="wait deal">
      <img src={BIRDS[26]} alt="" />
      <h2>„Psst! Willst du den Koffer?“</h2>
      <p>Geld bringt dir {fmt(k.win)} Chips, eine Bombe kostet {fmt(k.lose)}.</p>
      <div className="two"><button className="yes" onClick={() => ask({ t: 'koffer', yes: true })}>Nehmen</button><button className="nope" onClick={() => ask({ t: 'koffer', yes: false })}>Ablehnen</button></div>
    </div></Late>
  )
}

/** Testament: drei Fragen zum Lebenslauf, den nur der Fernseher zeigt */
function Heirs({ v, ask }: { v: View; ask: Ask }) {
  const t = v.testament!, from = useRef(performance.now())
  useEffect(() => { from.current = performance.now() }, [t.no, v.phase])
  if (v.phase === 'testament') return <Wait t="Merk dir alles!" p="Am Fernseher steht das Leben von Baron Kondor. Gleich wird abgefragt." bird={28} />
  if (v.phase === 'erbt') {
    const me = t.heir === v.you
    return <Late ms={2400}><div className="wait"><h2>{me ? 'Du erbst alles!' : t.heir ? `${nameOf(v, t.heir)} erbt alles` : 'Keiner erbt etwas'}</h2>{me && <p className="huge num plus">{signed(t.amt)}</p>}<p>Du wusstest {t.hits} von 3.</p></div></Late>
  }
  if (t.right !== null) return <Wait t={t.mine === t.right ? 'Richtig!' : t.mine === null ? 'Zu langsam' : 'Leider falsch'} p={`Richtig ist: ${t.right}`} />
  if (t.mine !== null) return <Wait t="Antwort ist drin" p={`Du sagst: ${t.mine}`} bird={28} />
  return (
    <>
      <p className="pq strong">{t.q}</p>
      <div className="abcd n4">{t.opts.map((o, i) => <button key={o} onClick={() => ask({ t: 'erbe', n: t.no, text: o, ms: performance.now() - from.current })}><i>{LETTERS[i]}</i><b>{o}</b></button>)}</div>
      <p className="hint">Frage {t.no + 1} von 3. Bei Gleichstand gewinnt der Schnellste.</p>
    </>
  )
}

/** Hochzeit: eine Runde lang alles teilen */
function Couple({ v }: { v: View }) {
  const e = v.ehe!, i = e.who.indexOf(v.you!), [a, b] = e.who.map((x) => nameOf(v, x))
  if (v.phase === 'hochzeit') return i < 0 ? <Wait t={`${a} und ${b} heiraten`} p="Die beiden teilen sich eine Runde lang alles." bird={27} /> : <Wait t={`Du bist jetzt mit ${i ? a : b} verheiratet`} p="Eine Runde lang teilt ihr jeden Gewinn und jeden Verlust. Drück deinem Partner die Daumen!" bird={v.players.find((p) => p.id === e.who[1 - i])?.color} />
  if (i < 0) return <Wait t="Die Ehe ist vorbei" p={`${a} und ${b} teilen alles auf.`} />
  const get = i ? e.amt : -e.amt
  return <Late ms={1800}><div className="wait"><h2>Die Ehe ist vorbei</h2><p className={'huge num ' + (get > 0 ? 'plus' : get < 0 ? 'minus' : '')}>{get ? signed(get) : 'Quitt'}</p><p>Du: {signed(e.plus[i])}, {i ? a : b}: {signed(e.plus[1 - i])}. Das wurde geteilt.</p></div></Late>
}

/** Finale: aussteigen oder weiter zocken */
function Ladder({ v, ask }: { v: V; ask?: Ask }) {
  const r = v.r, bid = r.myBid ?? 0
  if (r.fell) return <Wait t="Von der Leiter gefallen" p={`Dein Einsatz von ${fmt(bid)} Chips ist weg.`} />
  if (r.left !== null) return <Wait t={r.left ? `${fmt(bid * STEPS[r.left])} Chips Gewinn sind sicher` : 'Du schaust zu'} p={r.left ? 'Gut ausgestiegen. Schau, wie es den anderen geht.' : 'Du hattest keinen Einsatz.'} />
  if (!ask || r.went !== null) return <Wait t={r.went ? 'Du zockst weiter' : 'Du steigst aus'} p="Warte auf die anderen." />
  return (
    <>
      <p className="pq theme">Nächste Frage: {r.cat}, {STUFEN[r.d]}</p>
      <h2>Aussteigen oder weiter zocken?</h2>
      <button className="go" onClick={() => ask({ t: 'weiter', yes: true })}>Weiter, für {fmt(bid * STEPS[r.stage + 1])} Gewinn</button>
      <button className="ghost wide" onClick={() => ask({ t: 'weiter', yes: false })}>Aussteigen mit {fmt(bid * STEPS[r.stage])} Gewinn</button>
      <p className="hint">Ist die nächste Antwort falsch, sind Gewinn und Einsatz weg.</p>
    </>
  )
}

/** Einsatz aus Chips zusammentippen. */
function Stake({ amt, set, me, min = 0, cap }: { amt: number; set: (n: number) => void; me: View['players'][0]; min?: number; cap?: number }) {
  const top = cap ?? me.chips
  const kinds = (top > 12000 ? [100, 500, 1000, 5000] : top > 4000 ? [50, 100, 500, 1000] : [10, 50, 100, 500]).map((n, i) => [n, ['#8a8577', '#c8553d', '#1f6b4a', '#2b2b2e'][i]] as const)
  const add = (n: number) => set(Math.min(top, amt + n))
  return (
    <div className="stake">
      <div className="amt num">{fmt(amt)}{cap === undefined && isAllIn(amt, me.chips) && <span>All-in</span>}</div>
      <div className="tokens">{kinds.map(([n, c]) => <button key={n} disabled={amt >= top} onClick={() => add(n)} aria-label={`${n} dazu`}><Chip color={c} /><b>{n >= 1000 ? n / 1000 + 'k' : n}</b></button>)}</div>
      <div className="two small"><button onClick={() => set(Math.min(min, me.chips))}>Zurücksetzen</button><button disabled={!top} onClick={() => set(top)}>{cap === undefined ? 'All-in' : 'Maximum'}</button></div>
    </div>
  )
}

function SelfStake({ v, me, ask }: { v: V; me: View['players'][0]; ask: Ask }) {
  const min = v.r.selfMin
  const [amt, set] = useState(min)
  if (v.loan) return <><p className="pq theme">{v.r.cat}, {STUFEN[v.r.d]}</p><Loan v={v} ask={ask} /><button className="ghost wide" onClick={() => ask({ t: 'selfStake', amt: 0 })}>Ohne Einsatz antworten</button></>
  return (
    <>
      <p className="pq theme">{v.r.cat}, {STUFEN[v.r.d]}</p>
      <h2>Wie sicher bist du dir?</h2>
      <p className="hint">Deine Quote: <b>{q1(v.r.quotes[v.you!].yes)}</b>. Richtig bringt Einsatz mal Quote, falsch kostet den Einsatz.</p>
      <Stake amt={Math.max(amt, min)} set={(n) => set(Math.max(min, n))} me={me} min={min} />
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
  const broke = !!v.loan
  const go = useRef<HTMLButtonElement>(null) // kleine Handys: nach der Auswahl zu den Chips rollen
  return (
    <>
      {r.q ? <p className="pq">{r.q}</p> : <p className="pq theme">{r.kind === 'normal' || r.kind === 'duel' ? `${r.cat}, ${STUFEN[r.d]}` : ROUND[r.kind].name}</p>}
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
      {broke ? <Loan v={v} ask={ask} /> : <Stake amt={amt} set={set} me={me} />}
      <button className="go" hidden={broke} ref={go} disabled={!ready} onClick={() => ready && ask({ t: 'bet', on, side, amt })}>Verdeckt setzen</button>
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
      <p className="pq theme">{v.r.cat}, {STUFEN[v.r.d]}</p>
      <h2>Wie viel bietest du?</h2>
      <p className="hint">Das höchste Gebot bekommt die Frage. Richtig bringt <b>{fmt(v.r.prize)}</b> Chips, falsch kostet dein Gebot.</p>
      {v.loan ? <Loan v={v} ask={ask} /> : <Stake amt={amt} set={set} me={me} />}
      <button className="go" hidden={!!v.loan} disabled={amt < 10} onClick={() => ask({ t: 'bid', amt })}>Verdeckt bieten</button>
      <button className="ghost wide" onClick={() => ask({ t: 'bid', amt: 0 })}>Nicht mitbieten</button>
    </>
  )
}

/** Finale: geheimer Einsatz auf sich selbst, mindestens ein Fünftel, alles ist erlaubt */
function FinalForm({ v, me, ask }: { v: V; me: View['players'][0]; ask: Ask }) {
  const min = finaleMin(me.chips)
  const [raw, set] = useState(min), amt = Math.max(min, raw)
  return (
    <>
      <p className="pq theme">Frage 1: {v.r.cat}, {STUFEN[v.r.d]}</p>
      <h2>Wie viel setzt du auf dich?</h2>
      <div className="steps">{[1, 2, 3].map((i) => <span key={i}>{i} richtig<b className="num">+{fmt(amt * STEPS[i])}</b></span>)}</div>
      {v.loan ? <Loan v={v} ask={ask} /> : <Stake amt={amt} set={(n) => set(Math.max(min, n))} me={me} min={min} />}
      {v.loan ? <button className="ghost wide" onClick={() => ask({ t: 'bid', amt: min })}>Ohne Kredit weiter</button> : <button className="go" onClick={() => ask({ t: 'bid', amt })}>Verdeckt setzen</button>}
      <p className="hint">Nach jeder Frage darfst du aussteigen. Falsch heißt: Einsatz weg.</p>
    </>
  )
}

/** Der Letzte schickt den Barkeeper zu jemandem, der Trinkgeld zahlen muss. */
function Bar({ v, ask }: { v: View; ask: Ask }) {
  const b = v.bar!, mine = b.by === v.you
  if (v.phase === 'tresen') return mine
    ? <><h2>Wer soll Trinkgeld zahlen?</h2><p className="hint">Er zahlt ein Viertel seiner Chips, und du bekommst alles.</p><div className="list grid">{v.players.filter((p) => b.targets.includes(p.id)).map((p) => <button key={p.id} onClick={() => ask({ t: 'bar', pid: p.id })}><Avatar p={p} /><span><b>{p.name}</b>zahlt {fmt(cut(p.chips, ...BAD.bar))}</span></button>)}</div></>
    : <Wait t={`${nameOf(v, b.by)} ruft den Barkeeper`} p="Gleich muss jemand Trinkgeld zahlen." />
  const me = b.at === v.you
  return <Late ms={3700}><Wait t={me ? `${fmt(b.amt)} Chips Trinkgeld, bitte!` : mine ? `${fmt(b.amt)} Chips für dich` : `${nameOf(v, b.at)} muss zahlen`} p={me ? `Das Geld geht an ${nameOf(v, b.by)}.` : mine ? `${nameOf(v, b.at)} zahlt.` : undefined} bird={v.players.find((p) => p.id === b.at)?.color} /></Late>
}

// ---------- Casino ----------
const OUTER = ['low', 'even', 'red', 'black', 'odd', 'high']
function Table({ v, me, ask }: { v: View; me: View['players'][0]; ask: Ask }) {
  const c = v.casino!
  if (v.phase === 'roulette') return c.mine ? <Wait t="Deine Chips liegen" p="Sobald alle gesetzt haben, rollt die Kugel." /> : <Plan v={v} ask={ask} />
  if (v.phase === 'kugel') return <Wait t="Die Kugel rollt" p="Schau auf den Fernseher und drück dir die Daumen." />
  if (v.phase === 'einsatz') return c.mine ? <Wait t={`${fmt(c.mine.bj)} Chips gesetzt`} p="Gleich gibt es Karten." /> : <Ante v={v} me={me} ask={ask} />
  if (v.phase === 'karten') return <Cards v={v} ask={ask} />
  if (v.phase === 'haus') return <><Hand cards={c.hand ?? []} /><Wait t={c.hand && handValue(c.hand) > 21 ? 'Leider zu viel' : 'Die Bank ist dran'} p="Schau auf den Fernseher." /></>
  return <div className="wait"><h2 className={'huge num ' + (c.out! > 0 ? 'plus' : c.out! < 0 ? 'minus' : '')}>{c.out === null ? 'Nichts passiert' : signed(c.out)}</h2><p>{c.game === 'roulette' ? `Gefallen ist die ${c.n}.` : c.hand ? `Du hattest ${handValue(c.hand)}, die Bank ${handValue(c.bank)}.` : ''}</p></div>
}
/** Tischplan hochkant: links die Außenfelder, rechts die Zahlen */
function Plan({ v, ask }: { v: View; ask: Ask }) {
  const c = v.casino!
  const kinds = c.max > 6000 ? [100, 500, 1000] : c.max > 1500 ? [50, 100, 500] : [10, 50, 100]
  const [chip, setChip] = useState(kinds[0])
  const [laid, setLaid] = useState<[string, number][]>([])
  const bets: Record<string, number> = {}
  for (const [f, n] of laid) bets[f] = (bets[f] ?? 0) + n
  const sum = laid.reduce((a, [, n]) => a + n, 0)
  const put = (f: string) => {
    const n = Math.min(chip, c.max - sum, /^n\d/.test(f) ? c.one - (bets[f] ?? 0) : Infinity)
    if (n <= 0) return navigator.vibrate?.([30, 30, 30])
    navigator.vibrate?.(10)
    setLaid([...laid, [f, n]])
  }
  const cell = (f: string, style: React.CSSProperties, cls = '') => <button key={f} className={'cell ' + cls} style={style} onClick={() => put(f)} aria-label={`${FIELDS[f].text}${bets[f] ? `, ${bets[f]} Chips` : ''}`}><span>{FIELDS[f].text}</span>{bets[f] > 0 && <b className="num">{bets[f]}</b>}</button>
  return (
    <>
      <div className="sum"><b className="num">{fmt(sum)}</b><span>{c.free ? 'Das Haus spendiert dir 50 Chips' : `von höchstens ${fmt(c.max)} Chips`}</span><button disabled={!laid.length} onClick={() => setLaid(laid.slice(0, -1))}>Zurück</button></div>
      <div className="plan">
        {cell('n0', { gridArea: '1 / 3 / 2 / 6' }, 'green')}
        {Array.from({ length: 36 }, (_, i) => cell('n' + (i + 1), { gridArea: `${2 + Math.floor(i / 3)} / ${3 + (i % 3)}` }, colorOf(i + 1)))}
        {[1, 2, 3].map((d) => cell('d' + d, { gridArea: `${(d - 1) * 4 + 2} / 2 / span 4` }, 'up'))}
        {OUTER.map((f, i) => cell(f, { gridArea: `${i * 2 + 2} / 1 / span 2` }, 'up ' + (f === 'red' || f === 'black' ? f : '')))}
      </div>
      <div className="tokens three">{kinds.map((n, i) => [n, ['#8a8577', '#c8553d', '#1f6b4a'][i]] as const).map(([n, col]) => <button key={n} className={chip === n ? 'on' : ''} aria-pressed={chip === n} onClick={() => setChip(n)} aria-label={`Chip ${n}`}><Chip color={col} /><b>{n}</b></button>)}</div>
      <button className="go" disabled={sum < c.min} onClick={() => ask({ t: 'table', bets })}>{sum < c.min ? `Mindestens ${fmt(c.min)} Chips legen` : 'Fertig'}</button>
      <p className="hint">Auf eine einzelne Zahl gehen höchstens {fmt(c.one)} Chips.</p>
    </>
  )
}
function Ante({ v, me, ask }: { v: View; me: View['players'][0]; ask: Ask }) {
  const c = v.casino!
  const [amt, set] = useState(c.min)
  return (
    <>
      <h2>Dein Einsatz gegen die Bank</h2>
      <p className="hint">{c.free ? 'Du bist knapp bei Kasse, darum spendiert dir das Haus 50 Chips.' : `Mindestens ${fmt(c.min)}, höchstens ${fmt(c.max)} Chips.`}</p>
      <Stake amt={amt} set={set} me={me} min={c.min} cap={c.max} />
      <button className="go" onClick={() => ask({ t: 'table', bets: { bj: amt } })}>Karten geben</button>
    </>
  )
}
const Hand = ({ cards, hidden }: { cards: number[]; hidden?: boolean }) => <div className="hand">{cards.map((x, i) => <motion.span key={i} className={'pcard' + ([1, 2].includes(Math.floor(x / 13) % 4) ? ' red' : '')} initial={{ y: -60, opacity: 0, rotate: -12 }} animate={{ y: 0, opacity: 1, rotate: (i - (cards.length - 1) / 2) * 4 }} transition={{ delay: i < 2 ? i * 0.15 : 0 }}><b>{cardText(x).slice(1)}</b><i>{cardText(x)[0]}</i></motion.span>)}{hidden && <span className="pcard down" />}</div>
function Cards({ v, ask }: { v: View; ask: Ask }) {
  const c = v.casino!
  if (!c.hand) return <Wait t="Schau auf den Fernseher" p="Die anderen spielen gerade gegen die Bank." />
  const n = handValue(c.hand), done = c.ready.includes(v.you!)
  return (
    <>
      <p className="pq">Die Bank zeigt</p>
      <div className="small"><Hand cards={c.bank} hidden /></div>
      <p className="pq">Du hast <b className="num">{n}</b></p>
      <Hand cards={c.hand} />
      {done ? <Wait t={isBlackjack(c.hand) ? 'Blackjack!' : n > 21 ? 'Leider zu viel' : n === 21 ? 'Genau 21!' : `Du bleibst bei ${n}`} p="Warte auf die anderen." />
        : <div className="two"><button className="yes" onClick={() => ask({ t: 'hit' })}>Noch eine</button><button className="nope" onClick={() => ask({ t: 'stand' })}>Stehen bleiben</button></div>}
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

function RiddleForm({ v, ask }: { v: V; ask: Ask }) {
  const [t, setT] = useState('')
  const e = v.r.emo!, i = e.q.indexOf('?') + 1
  return (
    <form onSubmit={(x) => { x.preventDefault(); if (t.trim()) { ask({ t: 'answer', text: t }); setT('') } }}>
      <p className="pq strong">{e.q.slice(0, i)}</p>
      <input className="field" autoFocus value={t} maxLength={60} onChange={(x) => setT(x.target.value)} placeholder="Deine Lösung" autoComplete="off" autoCorrect="off" enterKeyHint="send" aria-label="Deine Lösung" />
      <button className="go" disabled={!t.trim()}>Raten</button>
      <p className={'hint' + (e.miss ? ' minus' : '')}>{e.miss ? `„${e.miss}“ ist es nicht. Rate weiter!` : 'Die Emojis stehen auf dem Fernseher. Falsch raten kostet nichts.'}</p>
    </form>
  )
}
/** Das Bild gibt es auch am Handy, falls jemand schlecht zum Fernseher sieht */
const Peek = ({ v }: { v: V }) => v.r.pic ? <img className="peek" src={picUrl(v.r.pic)} alt="" /> : v.r.steps ? <p className="pq">{v.r.steps.join(' → ')}</p> : null

function AnswerForm({ v, ask }: { v: V; ask: Ask }) {
  const [t, setT] = useState('')
  const { opts, tol, q, kind, count } = v.r
  const near = kind === 'near'
  const fast = v.phase === 'blitz'
  if (opts)
    return (
      <>
        <p className="pq strong">{q}</p>
        <div className={'abcd n' + opts.length}>{opts.map((o, i) => <button key={o} onClick={() => ask({ t: 'answer', text: o, n: count })}>{opts.length > 2 && <i>{LETTERS[i]}</i>}<b>{o}</b></button>)}</div>
        {fast ? <p className={'hint ' + (v.r.last ? (v.r.last.ok ? 'plus' : 'minus') : '')}>{v.r.points === 1 ? '1 Punkt' : `${v.r.points} Punkte`}{v.r.last && (v.r.last.ok ? ', richtig!' : `, richtig war ${v.r.last.right}`)}</p> : <p className="hint">Einmal tippen, dann gilt’s.</p>}
      </>
    )
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (t.trim()) ask({ t: 'answer', text: t }) }}>
      <Peek v={v} /><p className="pq strong">{q}</p>
      <input className="field" autoFocus value={t} maxLength={60} onChange={(e) => setT(e.target.value)} placeholder={tol === null && !near ? 'Deine Antwort' : 'Deine Schätzung'} inputMode={tol === null && !near ? 'text' : 'decimal'} autoComplete="off" autoCorrect="off" enterKeyHint="send" aria-label="Deine Antwort" />
      <button className="go" disabled={!t.trim()}>Antworten</button>
      <p className="hint">{near ? `Wer am nächsten dran ist, holt ${fmt(scaled(nearPot(v.players.length), v.lvl))} Chips. Genau getroffen zählt doppelt.` : tol === null ? 'Kleine Tippfehler sind egal.' : `Bis ${fmt(tol)} daneben zählt noch.`}</p>
    </form>
  )
}
