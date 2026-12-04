import { forecastLimit, SESSION_WINDOW_MS, WEEK_WINDOW_MS } from '../../core/forecast'
import type { AttentionStats, CodexUsage, LimitWindow, Limits, Session, UsageTotals } from '../../core/types'
import type { Settings } from '../../shared/types'
import { formatLimitWindow, type UsageGauge } from '../../shared/usageDisplay'
import {
  formatAge, formatClock, formatDuration, formatReset, formatTokens,
  limitLevel, sessionStatusText, shortModel, sourceLabel, tokenValue,
} from './format'
import { IconClose, IconSnooze, SourceIcon, StatusIcon } from './icons'

export interface ViewProps {
  sessions: Session[]
  limits: Limits | null
  codex?: CodexUsage
  gauges: UsageGauge[]
  totals: UsageTotals
  attention: AttentionStats
  settings: Settings
  now: number
  open: (id: string) => void
}

const SNOOZE_MINUTES = 15

/** "runs out 23:50" when the current pace hits the limit before the reset, else "~84% at reset". */
const paceOf = (window: LimitWindow | null | undefined, lengthMs: number, now: number) => {
  const f = forecastLimit(window ?? null, lengthMs, now)
  if (!f) return null
  return f.exhaustsAt
    ? { warn: true, text: `runs out ${formatClock(f.exhaustsAt, now)}`, hint: `At this pace the limit runs out at ${formatClock(f.exhaustsAt, now)}. Stay under ${f.safePerHour.toFixed(1)}%/h to last until the reset.` }
    : { warn: false, text: `~${f.projectedPercent}% at reset`, hint: `At this pace you reach about ${f.projectedPercent}% by the reset.` }
}

const SIGN_IN_HINT = 'Opens Terminal with "claude auth login". The limits come back once you are signed in.'

/** In place of the bars while Claude Code is signed out: what's wrong and the one click that fixes it. */
const SignedOut = ({ compact }: { compact?: boolean }) => (
  <div className={compact ? 'signed-out signed-out-compact' : 'signed-out'}>
    <span className="muted">{compact ? 'Signed out' : 'Claude Code is signed out'}</span>
    <button type="button" className="btn btn-primary" title={SIGN_IN_HINT} onClick={() => window.pulse.signInClaude()}>Sign in…</button>
  </div>
)

/** Session and weekly bars. `compact` puts them in one tight grid for strips. */
export const LimitBars = ({ limits, now, compact, pace }: { limits: Limits | null, now: number, compact?: boolean, pace?: boolean }) => {
  if (limits?.signedOut) return <SignedOut compact={compact} />
  const rows = [
    { label: compact ? '5h' : 'Session', window: limits?.session, length: SESSION_WINDOW_MS },
    { label: compact ? 'wk' : 'Week', window: limits?.week, length: WEEK_WINDOW_MS },
  ]
  return <LimitGrid rows={rows} now={now} compact={compact} pace={pace} error={limits?.error} />
}

const LimitGrid = ({ rows, now, compact, pace, error }: {
  rows: { label: string, window: LimitWindow | null | undefined, length: number }[]
  now: number
  compact?: boolean
  pace?: boolean
  error?: string | null
}) => {
  return (
    <div className={compact ? 'limits limits-compact' : 'limits'} title={error ? `Last refresh failed: ${error}` : undefined}>
      {rows.map(({ label, window, length }) => {
        const level = window ? limitLevel(window.percent) : 'ok'
        const forecast = pace ? paceOf(window, length, now) : null
        return (
          <div className="limit-row" key={label} title={forecast?.hint}>
            <span className="muted">{label}</span>
            <div className="bar"><div className={`bar-fill lvl-${level}`} style={{ width: `${window?.percent ?? 0}%` }} /></div>
            <span className={`pct lvl-${level}-text`}>
              {window ? `${window.percent}%` : '–'}
              {compact && forecast?.warn && <span className="pace-warn"> ⚠</span>}
            </span>
            <span className="limit-reset muted num">{window && formatReset(window, now) ? `↻ ${formatReset(window, now)}` : ''}</span>
            {!compact && forecast && <span className={`pace ${forecast.warn ? 'pace-warn' : 'muted'}`}>{forecast.text}</span>}
          </div>
        )
      })}
    </div>
  )
}

export const CodexLimitBars = ({ codex, now, compact }: { codex: CodexUsage, now: number, compact?: boolean }) => {
  const rows = codex.windows.map(window => ({
    label: window.durationMinutes === 10080 ? 'Week' : formatLimitWindow(window.durationMinutes),
    length: window.durationMinutes * 60_000,
    window,
  }))
  return rows.length
    ? <LimitGrid rows={rows} now={now} compact={compact} />
    : <div className="provider-unavailable muted">{codex.limitError ?? 'Limits unavailable'}</div>
}

const CodexTotals = ({ codex, now }: { codex: CodexUsage, now: number }) => {
  const today = new Date(now).toISOString().slice(0, 10)
  const from = new Date(now - 6 * 86_400_000).toISOString().slice(0, 10)
  const days = codex.dailyTokens?.filter(({ date }) => date >= from && date <= today) ?? []
  const todayTokens = days.find(({ date }) => date === today)?.tokens
  const weekTokens = days.reduce((sum, { tokens }) => sum + tokens, 0)
  return (
    <div className="totals-row" title="Codex account tokens across devices. Dates use UTC.">
      <span>Codex account</span>
      <span>{days.length ? `Today ${todayTokens === undefined ? '–' : formatTokens(todayTokens)} · 7d ${formatTokens(weekTokens)} tok` : 'Token data unavailable'}</span>
    </div>
  )
}

export const Totals = ({ totals, attention, settings, codex, now }: Pick<ViewProps, 'totals' | 'attention' | 'settings' | 'codex' | 'now'>) => {
  if (!settings.usageProviders.claude && !codex) return null
  return (
    <div className="totals muted num">
      {settings.usageProviders.claude && (
        <div className="totals-row">
          <span>{codex ? 'Claude today' : 'Today'} {formatTokens(tokenValue(totals.today, settings.tokenMetric))} tok</span>
          <span>This week {formatTokens(tokenValue(totals.week, settings.tokenMetric))} tok</span>
        </div>
      )}
      {codex && <CodexTotals codex={codex} now={now} />}
      {settings.usageProviders.claude && settings.features.blockedTime && attention.waits > 0 && (
        <div className="totals-row" title={`${attention.waits} times a session waited for you today`}>
          <span>Waited on you {formatDuration(attention.blockedMs)} today</span>
          <span>longest {formatDuration(attention.longestMs)}</span>
        </div>
      )}
    </div>
  )
}

/** Compact "waited 49m" for strips. */
export const BlockedBadge = ({ attention, settings }: { attention: AttentionStats, settings: Settings }) =>
  settings.usageProviders.claude && settings.features.blockedTime && attention.waits > 0
    ? <span className="muted num nowrap blocked" title={`Sessions waited on you ${formatDuration(attention.blockedMs)} today (longest ${formatDuration(attention.longestMs)})`}>⏳{formatDuration(attention.blockedMs)}</span>
    : null

const tooltip = (s: Session, settings: Settings) => [
  s.title,
  `${sessionStatusText(s)}${s.waitingFor ? `: ${s.waitingFor}` : ''}`,
  ...(settings.features.pendingQuestion && s.pendingPrompt ? [`“${s.pendingPrompt}”`] : []),
  `${s.project} · ${sourceLabel[s.source]}${shortModel(s.model) ? ` · ${shortModel(s.model)}` : ''}`,
  ...(s.tokens && settings.usageProviders.claude
    ? [`${formatTokens(tokenValue(s.tokens, settings.tokenMetric))} tokens (${formatTokens(s.tokens.cacheRead)} cache reads)`]
    : []),
].join('\n')

const SnoozeButton = ({ s, now }: { s: Session, now: number }) => {
  if (s.status !== 'waiting') return null
  const label = s.snoozedUntil ? `Snoozed for ${formatDuration(s.snoozedUntil - now)}, click to wake` : `Snooze ${SNOOZE_MINUTES} min`
  return (
    <button
      className={`icon-btn row-action snooze ${s.snoozedUntil ? 'snooze-on' : ''}`}
      aria-label={label}
      title={label}
      onClick={() => window.pulse.snooze(s.id, s.snoozedUntil ? 0 : SNOOZE_MINUTES)}
    >
      <IconSnooze />
    </button>
  )
}

/** Clears a finished session from the list without opening it. */
const DismissButton = ({ s }: { s: Session }) => s.status === 'finished'
  ? (
      <button className="icon-btn row-action" aria-label="Dismiss" title="Dismiss" onClick={() => window.pulse.markRead(s.id)}>
        <IconClose />
      </button>
    )
  : null

interface RowProps {
  s: Session
  settings: Settings
  now: number
  open: (id: string) => void
}

/** One session in a list. Comfortable rows add project, source and age, plus the pending question. */
export const SessionRow = ({ s, settings, now, open }: RowProps) => {
  const snoozed = !!s.snoozedUntil
  const age = s.status === 'waiting'
    ? (snoozed ? `snoozed · ${formatDuration(s.snoozedUntil! - now)} left` : `waiting ${formatAge(s.statusSince, now)}`)
    : s.background !== undefined
      ? sessionStatusText(s).toLowerCase()
      : s.status === 'busy' ? formatAge(s.startedAt, now) : `${formatAge(s.statusSince, now)} ago`
  const tokens = s.tokens && settings.usageProviders.claude ? formatTokens(tokenValue(s.tokens, settings.tokenMetric)) : '–'
  const sourceTag = s.source === 'codex' ? 'Codex' : s.source === 'vscode' ? 'vsc' : 'tty'
  const ask = settings.features.pendingQuestion && s.status === 'waiting' ? s.pendingPrompt : null
  const action = settings.features.pendingQuestion && s.status === 'waiting' ? <SnoozeButton s={s} now={now} /> : <DismissButton s={s} />
  const classes = `st-row-${s.status} ${snoozed ? 'st-row-snoozed' : ''}`

  if (settings.density === 'compact') {
    return (
      <div className="row-wrap">
        <button className={`row row-compact ${classes}`} onClick={() => open(s.id)} title={tooltip(s, settings)}>
          <StatusIcon status={s.status} theme={settings.theme} size={14} background={s.background !== undefined} />
          <span className="ttl">
            {s.source !== 'desktop' && <span className="muted src-tag">{sourceTag} </span>}
            {s.title}
          </span>
          <span className="muted num right">{formatAge(s.statusSince, now)}</span>
          <span className="muted num right">{tokens}</span>
        </button>
        {action}
      </div>
    )
  }
  return (
    <div className="row-wrap">
      <button className={`row ${classes}`} onClick={() => open(s.id)} title={tooltip(s, settings)}>
        <StatusIcon status={s.status} theme={settings.theme} background={s.background !== undefined} />
        <span className="row-main">
          <span className="ttl">{s.title}</span>
          <span className="sub muted">
            <SourceIcon source={s.source} />
            <span className="ellipsis">{s.project}{s.source === 'desktop' ? '' : ` · ${sourceLabel[s.source]}`} · {age}</span>
          </span>
          {ask && <span className="ask">{ask}</span>}
        </span>
        <span className="muted num right">{tokens}</span>
      </button>
      {action}
    </div>
  )
}

/** Full detail for one session (horizontal drawer). */
export const SessionDetail = ({ s, settings, now, open }: RowProps) => {
  const ask = settings.features.pendingQuestion ? s.pendingPrompt : null
  return (
    <div className="detail">
      <div className={`detail-status st-text-${s.status}`}>
        <StatusIcon status={s.status} theme={settings.theme} size={14} background={s.background !== undefined} />
        {sessionStatusText(s)} · {formatAge(s.statusSince, now)}
        {s.snoozedUntil && <span className="muted"> · snoozed {formatDuration(s.snoozedUntil - now)}</span>}
      </div>
      <div className="detail-title">{s.title}</div>
      <div className="muted detail-meta">
        {s.project} · {sourceLabel[s.source]}{shortModel(s.model) ? ` · ${shortModel(s.model)}` : ''}
        <br />
        {s.tokens && settings.usageProviders.claude && (
          <>
            {formatTokens(tokenValue(s.tokens, settings.tokenMetric))} tokens · {formatTokens(s.tokens.output)} out
            {' · '}{formatTokens(s.tokens.cacheRead)} cache reads ·{' '}
          </>
        )}
        started {formatAge(s.startedAt, now)} ago
      </div>
      {(ask ?? s.waitingFor) && <div className="detail-quote">{ask ?? s.waitingFor}</div>}
      <div className="detail-actions">
        <button className="btn btn-primary" onClick={() => open(s.id)}>Open session</button>
        {s.status === 'finished' && <button className="btn btn-plain" onClick={() => window.pulse.markRead(s.id)}>Dismiss</button>}
        {ask && s.status === 'waiting' && (
          <button className="btn btn-plain" onClick={() => window.pulse.snooze(s.id, s.snoozedUntil ? 0 : SNOOZE_MINUTES)}>
            {s.snoozedUntil ? 'Wake' : `Snooze ${SNOOZE_MINUTES}m`}
          </button>
        )}
      </div>
    </div>
  )
}
