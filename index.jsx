import { useEffect, useMemo, useRef, useState } from 'react'
import { Plus, Globe, X, FileDocument, Reload } from '@openai/apps-sdk-ui/components/Icon'

const KEY = 'log.json'
const RESULTS = [
  { id: 'pass', label: 'Pass' },
  { id: 'fail', label: 'Fail' },
  { id: 'note', label: 'Note' },
]

const CSS = `
  * { box-sizing: border-box; }
  .tl-root { min-height: 100%; background: var(--bg); color: var(--text); font-family: var(--font); padding: 20px 16px 32px; }
  .tl-wrap { max-width: 680px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; }
  .tl-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .tl-title { margin: 0; font-size: 26px; letter-spacing: -0.02em; }
  .tl-sub { margin: 4px 0 0; color: var(--muted); font-size: 14px; }
  .tl-env { display: inline-flex; align-items: center; gap: 8px; min-height: 36px; padding: 6px 12px; border-radius: 999px;
    border: 1px solid var(--border); background: var(--surface); font-size: 13px; }
  .tl-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--muted); flex: none; }
  .tl-env[data-side="staging"] .tl-dot { background: var(--warning); }
  .tl-env[data-side="production"] .tl-dot { background: var(--green); }
  .tl-env b { font-weight: 650; }
  .tl-card { background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: 16px; }
  .tl-form { display: flex; flex-direction: column; gap: 12px; }
  .tl-input { width: 100%; min-height: 48px; padding: 12px 14px; border-radius: 12px; border: 1px solid var(--border);
    background: var(--bg); color: var(--text); font: inherit; font-size: 16px; }
  .tl-input:focus-visible, .tl-btn:focus-visible, .tl-seg button:focus-visible, .tl-x:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .tl-row { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
  .tl-seg { display: inline-flex; border: 1px solid var(--border); border-radius: 12px; overflow: hidden; }
  .tl-seg button { min-height: 44px; min-width: 72px; padding: 0 14px; border: 0; background: transparent; color: var(--text);
    font: inherit; font-size: 14px; cursor: pointer; }
  .tl-seg button + button { border-left: 1px solid var(--border); }
  .tl-seg button[aria-pressed="true"][data-r="pass"] { background: color-mix(in srgb, var(--green) 22%, transparent); }
  .tl-seg button[aria-pressed="true"][data-r="fail"] { background: color-mix(in srgb, var(--danger) 22%, transparent); }
  .tl-seg button[aria-pressed="true"][data-r="note"] { background: color-mix(in srgb, var(--accent) 22%, transparent); }
  .tl-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; padding: 0 16px;
    border-radius: 12px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); font: inherit; font-size: 14px; cursor: pointer; }
  .tl-btn.primary { background: var(--accent-fill); color: var(--accent-fg); border-color: transparent; margin-left: auto; }
  .tl-btn.primary:hover { background: var(--accent-fill-hover); }
  .tl-btn:disabled { opacity: 0.5; cursor: default; }
  .tl-stats { display: flex; gap: 14px; flex-wrap: wrap; font-size: 13px; color: var(--muted); }
  .tl-stats b { color: var(--text); font-weight: 650; }
  .tl-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  .tl-item { display: grid; grid-template-columns: auto 1fr auto; gap: 12px; align-items: start; padding: 12px 12px 12px 14px;
    background: var(--surface); border: 1px solid var(--border); border-radius: 14px; animation: tl-in 180ms ease-out; }
  .tl-badge { font-size: 12px; font-weight: 650; padding: 4px 8px; border-radius: 8px; text-transform: uppercase; letter-spacing: 0.04em; }
  .tl-badge[data-r="pass"] { color: var(--green-text); background: color-mix(in srgb, var(--green) 14%, transparent); }
  .tl-badge[data-r="fail"] { color: var(--danger-text); background: color-mix(in srgb, var(--danger) 14%, transparent); }
  .tl-badge[data-r="note"] { color: var(--accent-text); background: color-mix(in srgb, var(--accent) 14%, transparent); }
  .tl-text { margin: 0; font-size: 15px; line-height: 1.4; overflow-wrap: anywhere; }
  .tl-time { display: block; margin-top: 2px; color: var(--muted); font-size: 12px; }
  .tl-x { width: 44px; height: 44px; margin: -8px -6px -8px 0; display: grid; place-items: center; border: 0; border-radius: 10px;
    background: transparent; color: var(--muted); cursor: pointer; }
  .tl-x:hover { background: var(--surface-2); color: var(--text); }
  .tl-empty { text-align: center; color: var(--muted); font-size: 14px; padding: 28px 12px; border: 1px dashed var(--border); border-radius: 14px; }
  .tl-copy { width: 100%; min-height: 160px; font-family: ui-monospace, monospace; font-size: 13px; }
  .tl-msg { font-size: 13px; color: var(--muted); }
  .tl-msg.err { color: var(--danger-text); }
  @keyframes tl-in { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
  @media (prefers-reduced-motion: reduce) { .tl-item { animation: none; } }
`

function sideOf(issuer) {
  if (!issuer) return 'unknown'
  return /staging/i.test(issuer) ? 'staging' : 'production'
}

function useEnvironment() {
  const [env, setEnv] = useState({ side: 'checking', issuer: '', build: '' })
  const check = async () => {
    setEnv((e) => ({ ...e, side: 'checking' }))
    try {
      const res = await fetch('/api/health', { cache: 'no-store' })
      const body = await res.json()
      setEnv({ side: sideOf(body.issuer), issuer: body.issuer || '', build: (body.build_sha || '').slice(0, 7) })
    } catch {
      setEnv({ side: 'unknown', issuer: '', build: '' })
    }
  }
  useEffect(() => { check() }, [])
  return [env, check]
}

function asText(entries, env) {
  const fmt = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
  const lines = [`Test log · launcher: ${env.issuer || env.side}${env.build ? ` · build ${env.build}` : ''}`]
  for (const e of [...entries].reverse()) lines.push(`${fmt.format(new Date(e.at))}  [${e.result.toUpperCase()}]  ${e.text}`)
  return lines.join('\n')
}

export default function App() {
  const store = window.mobius?.storage
  const [entries, setEntries] = useState([])
  const [text, setText] = useState('')
  const [result, setResult] = useState('pass')
  const [msg, setMsg] = useState({ text: '', err: false })
  const [showCopy, setShowCopy] = useState(false)
  const [env, recheck] = useEnvironment()
  const inputRef = useRef(null)

  useEffect(() => {
    if (!store) return
    store.get(KEY).then((v) => { if (Array.isArray(v)) setEntries(v) })
      .catch(() => setMsg({ text: 'Could not load the saved log; new entries stay in this view.', err: true }))
    return store.subscribe(KEY, (v) => { if (Array.isArray(v)) setEntries(v) })
  }, [])

  const save = async (next) => {
    setEntries(next)
    try { await store?.set(KEY, next); setMsg({ text: '', err: false }) }
    catch { setMsg({ text: 'Not saved. The entry is kept in this view only.', err: true }) }
  }

  const add = (ev) => {
    ev.preventDefault()
    const t = text.trim()
    if (!t) return
    save([{ id: crypto.randomUUID(), at: Date.now(), result, text: t }, ...entries])
    setText('')
    inputRef.current?.focus()
  }

  const remove = (id) => save(entries.filter((e) => e.id !== id))

  const counts = useMemo(() => {
    const c = { pass: 0, fail: 0, note: 0 }
    for (const e of entries) c[e.result] = (c[e.result] || 0) + 1
    return c
  }, [entries])

  const copy = async () => {
    try { await navigator.clipboard.writeText(asText(entries, env)); setMsg({ text: 'Copied the log as text.', err: false }) }
    catch { setShowCopy(true) }
  }

  const fmt = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
  const envLabel = env.side === 'checking' ? 'Checking launcher…' : env.side === 'unknown' ? 'Launcher unknown' : env.side === 'staging' ? 'Staging' : 'Production'

  return (
    <div className="tl-root">
      <style>{CSS}</style>
      <div className="tl-wrap">
        <header className="tl-head">
          <div>
            <h1 className="tl-title">Test Log</h1>
            <p className="tl-sub">Write down each test step and how it went.</p>
          </div>
          <button type="button" className="tl-env tl-btn" data-side={env.side} onClick={recheck} title={env.issuer || 'Check again'}>
            <span className="tl-dot" aria-hidden="true" />
            <Globe aria-hidden="true" />
            <span>Linked to <b>{envLabel}</b>{env.build ? ` · ${env.build}` : ''}</span>
            <Reload aria-hidden="true" />
          </button>
        </header>

        <form className="tl-card tl-form" onSubmit={add}>
          <label htmlFor="tl-what" className="tl-sub" style={{ margin: 0 }}>What did you test?</label>
          <input id="tl-what" ref={inputRef} className="tl-input" value={text} onChange={(e) => setText(e.target.value)}
            placeholder="e.g. Created a new instance" autoComplete="off" enterKeyHint="done" maxLength={300} />
          <div className="tl-row">
            <div className="tl-seg" role="group" aria-label="Result">
              {RESULTS.map((r) => (
                <button key={r.id} type="button" data-r={r.id} aria-pressed={result === r.id} onClick={() => setResult(r.id)}>{r.label}</button>
              ))}
            </div>
            <button type="submit" className="tl-btn primary" disabled={!text.trim()}><Plus aria-hidden="true" />Add</button>
          </div>
        </form>

        <div className="tl-row">
          <div className="tl-stats" aria-live="polite">
            <span><b>{counts.pass}</b> pass</span><span><b>{counts.fail}</b> fail</span><span><b>{counts.note}</b> notes</span>
          </div>
          <button type="button" className="tl-btn" style={{ marginLeft: 'auto' }} onClick={copy} disabled={!entries.length}>
            <FileDocument aria-hidden="true" />Copy as text
          </button>
        </div>
        {msg.text && <p className={`tl-msg${msg.err ? ' err' : ''}`} role="status">{msg.text}</p>}
        {showCopy && (
          <div className="tl-card">
            <p className="tl-msg">Copying is blocked here. Select the text below and copy it.</p>
            <textarea className="tl-input tl-copy" readOnly value={asText(entries, env)} onFocus={(e) => e.target.select()} />
          </div>
        )}

        {entries.length === 0 ? (
          <div className="tl-empty">No steps yet. Add the first test above; it is saved right away.</div>
        ) : (
          <ul className="tl-list">
            {entries.map((e) => (
              <li key={e.id} className="tl-item">
                <span className="tl-badge" data-r={e.result}>{e.result}</span>
                <p className="tl-text">{e.text}<span className="tl-time">{fmt.format(new Date(e.at))}</span></p>
                <button type="button" className="tl-x" aria-label={`Delete "${e.text}"`} onClick={() => remove(e.id)}><X aria-hidden="true" /></button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
