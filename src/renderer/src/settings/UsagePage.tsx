import { useState } from 'react'
import { forecastLimit, formatReset, SESSION_WINDOW_MS, WEEK_WINDOW_MS } from '../../../core/forecast'
import { localDay as localDayKey } from '../../../core/days'
import type { LimitWindow, Snapshot } from '../../../core/types'
import type { Settings, UsageHistory } from '../../../shared/types'
import { formatLimitWindow } from '../../../shared/usageDisplay'
import { formatClock, formatDuration, formatTokens, tokenValue } from '../format'
import { api, Group, icons, PageHeader, Row, save, Segmented, Select, Switch, Tile } from './ui'

const DAY = 86_400_000

type Provider = 'claude' | 'codex'

interface Day {
  date: string
  /** null: no figure for that day (Codex reports a day only once it is over). */
  claude: number | null
  codex: number | null
}

/** Daily totals for the last `count` days, oldest first; today's Claude figure is the live one. */
const daysOf = (count: number, settings: Settings, snapshot: Snapshot, history: UsageHistory | null, now: number): Day[] => {
  const claude = new Map(history?.claude.map(d => [d.date, tokenValue(d.tokens, settings.tokenMetric)]))
  const codex = new Map(snapshot.codex?.dailyTokens?.map(d => [d.date, d.tokens]))
  const today = localDayKey(now)
  claude.set(today, tokenValue(snapshot.totals.today, settings.tokenMetric))
  return Array.from({ length: count }, (_, i) => {
    const date = localDayKey(now - (count - 1 - i) * DAY)
    return {
      date,
      claude: history || date === today ? claude.get(date) ?? 0 : null,
      // Codex days before its first report count as zero; only the days after its latest one are unknown.
      codex: codex.has(date) ? codex.get(date)! : snapshot.codex?.dailyTokens?.some(d => d.date > date) ? 0 : null,
    }
  })
}

/** Sum of the known days; null when none is known. */
const total = (days: Day[], provider: Provider): number | null => {
  const known = days.map(d => d[provider]).filter((n): n is number => n !== null)
  return known.length ? known.reduce((a, n) => a + n, 0) : null
}

const tokensText = (n: number | null) => (n === null ? '–' : formatTokens(n))

/** A round top for the axis: 1, 2 or 5 times a power of ten. */
const niceMax = (n: number) => {
  if (n <= 0) return 1
  const p = 10 ** Math.floor(Math.log10(n))
  return ([1, 2, 5, 10].find(m => m * p >= n) ?? 10) * p
}

const resetText = (w: LimitWindow, now: number) => {
  const reset = formatReset(w, now)
  if (!reset) return ''
  return w.resetsAt !== null && w.resetsAt - now < DAY ? `resets in ${reset}` : `resets ${reset}`
}

const paceText = (w: LimitWindow, lengthMs: number, now: number) => {
  const f = forecastLimit(w, lengthMs, now)
  if (!f) return null
  return f.exhaustsAt ? `At this pace it runs out ${formatClock(f.exhaustsAt, now)}` : `At this pace: about ${f.projectedPercent}% at the reset`
}

const LimitRow = ({ label, window, lengthMs, color, pace, now }: {
  label: string
  window: LimitWindow
  lengthMs: number
  color: string
  pace: boolean
  now: number
}) => {
  const forecast = pace ? paceText(window, lengthMs, now) : null
  return (
    <div className="s-limit-row">
      <div className="s-limit-text"><span>{label} · {window.percent}%</span><span>{resetText(window, now)}</span></div>
      <div className="s-bar"><i style={{ width: `${Math.min(100, window.percent)}%`, background: color }} /></div>
      {forecast && <div className="s-row-hint">{forecast}</div>}
    </div>
  )
}

const LimitCards = ({ settings, snapshot, now }: { settings: Settings, snapshot: Snapshot, now: number }) => {
  const pace = settings.features.paceForecast
  const limits = snapshot.limits
  const codex = snapshot.codex
  return (
    <div className="s-limits">
      <div className="s-group-body s-limit-card">
        <div className="s-limit-head"><span className="s-dot" style={{ background: 'var(--claude)' }} />Claude</div>
        {!settings.usageProviders.claude && <div className="s-row-hint">Turned off. Limits and tokens are not read.</div>}
        {settings.usageProviders.claude && limits?.signedOut && (
          <div className="s-signed-out">
            <div className="s-row-hint">Claude Code is signed out, so its limits can't be read. Sign in again in Terminal; the limits come back once it's done.</div>
            <button type="button" className="s-button primary" onClick={() => api.signInClaude()}>Open Terminal to sign in…</button>
          </div>
        )}
        {settings.usageProviders.claude && !limits?.signedOut && !limits?.session && !limits?.week && <div className="s-row-hint">{limits?.error ?? 'Reading the limits…'}</div>}
        {settings.usageProviders.claude && limits?.session && <LimitRow label="5-hour limit" window={limits.session} lengthMs={SESSION_WINDOW_MS} color="var(--claude)" pace={pace} now={now} />}
        {settings.usageProviders.claude && limits?.week && <LimitRow label="Weekly limit" window={limits.week} lengthMs={WEEK_WINDOW_MS} color="var(--claude)" pace={pace} now={now} />}
      </div>
      <div className="s-group-body s-limit-card">
        <div className="s-limit-head"><span className="s-dot" style={{ background: 'var(--codex)' }} />Codex</div>
        {!settings.usageProviders.codex && <div className="s-row-hint">Turned off. Limits and tokens are not read.</div>}
        {settings.usageProviders.codex && !codex?.windows.length && <div className="s-row-hint">{codex?.limitError ?? 'Reading the limits…'}</div>}
        {settings.usageProviders.codex && codex?.windows.map(w => (
          <LimitRow
            key={w.durationMinutes}
            label={w.durationMinutes === 10_080 ? 'Weekly limit' : `${formatLimitWindow(w.durationMinutes)} limit`}
            window={w}
            lengthMs={w.durationMinutes * 60_000}
            color="var(--codex)"
            pace={pace}
            now={now}
          />
        ))}
      </div>
    </div>
  )
}

const PROVIDERS: Record<Provider, { label: string, color: string }> = {
  claude: { label: 'Claude', color: 'var(--claude)' },
  codex: { label: 'Codex', color: 'var(--codex)' },
}

const Chart = ({ days, provider, now }: { days: Day[], provider: Provider, now: number }) => {
  const { label, color } = PROVIDERS[provider]
  const values = days.map(d => d[provider])
  const top = niceMax(Math.max(0, ...values.map(n => n ?? 0)))
  const columns = { gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`, gap: days.length > 10 ? 3 : 18 }
  const dayLabel = (date: string, i: number) => {
    if (date === localDayKey(now)) return 'Today'
    if (days.length > 10 && i % 5 !== (days.length - 1) % 5) return ''
    return new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  }
  return (
    <div className="s-group-body s-chart">
      <div className="s-chart-head">
        <span><strong>{tokensText(total(days, provider))}</strong> <span className="s-row-hint" style={{ display: 'inline' }}>in {days.length} days</span></span>
        <span className="s-legend"><span><b style={{ background: color }} />{label}</span></span>
      </div>
      <div className="s-plot">
        <div className="s-axis" aria-hidden="true"><span>{formatTokens(top)}</span><span>{formatTokens(top / 2)}</span><span>0</span></div>
        <div className="s-bars" style={columns} role="img" aria-label={`${label} tokens per day for the last ${days.length} days`}>
          {days.map((d, i) => (
            <div className="s-col" key={d.date} title={`${d.date}: ${tokensText(values[i]!)}`}>
              {values[i]! > 0 && <i style={{ height: `${(values[i]! / top) * 100}%`, background: color }} />}
            </div>
          ))}
        </div>
      </div>
      <div className="s-xaxis" style={columns} aria-hidden="true">
        {days.map((d, i) => <span key={d.date}>{dayLabel(d.date, i)}</span>)}
      </div>
    </div>
  )
}

/** A total per provider, never added together: the two count tokens differently. */
const TotalCard = ({ title, days, shown }: { title: string, days: Day[], shown: Provider[] }) => (
  <div className="s-card">
    <div className="s-card-key">{title}</div>
    {shown.map(p => (
      <div className="s-card-line" key={p}>
        <span className="s-dot" style={{ background: PROVIDERS[p].color }} />
        <span className="s-card-value">{tokensText(total(days, p))}</span>
        <span className="s-card-sub">{PROVIDERS[p].label}</span>
      </div>
    ))}
  </div>
)

const REFRESH_OPTIONS = [
  { value: 0, label: 'Automatically' },
  { value: 2, label: 'Every 2 minutes' },
  { value: 5, label: 'Every 5 minutes' },
  { value: 15, label: 'Every 15 minutes' },
  { value: 30, label: 'Every 30 minutes' },
]

export const UsagePage = ({ settings, snapshot, history, now }: {
  settings: Settings
  snapshot: Snapshot
  history: UsageHistory | null
  now: number
}) => {
  const [range, setRange] = useState<7 | 30>(7)
  const month = daysOf(30, settings, snapshot, history, now)
  const week = month.slice(-7)
  const shown = range === 7 ? week : month
  const on = (['claude', 'codex'] as const).filter(p => settings.usageProviders[p])
  const providers = (patch: Partial<Settings['usageProviders']>) => save({ usageProviders: { ...settings.usageProviders, ...patch } })
  const checked = Math.max(snapshot.limits?.fetchedAt ?? 0, 0)
  const refreshOptions = REFRESH_OPTIONS.some(o => o.value === settings.limitsCheckMinutes)
    ? REFRESH_OPTIONS
    : [...REFRESH_OPTIONS, { value: settings.limitsCheckMinutes, label: `Every ${settings.limitsCheckMinutes} minutes` }]

  return (
    <>
      <PageHeader tile={<Tile color="#f08c00">{icons.usage}</Tile>} title="Usage" subtitle="Plan limits and tokens from Claude Code and Codex, read on this Mac." />

      <LimitCards settings={settings} snapshot={snapshot} now={now} />

      {on.length > 0 && (
        <div className="s-cards">
          <TotalCard title="Today" days={month.slice(-1)} shown={on} />
          <TotalCard title="7 days" days={week} shown={on} />
          <TotalCard title="30 days" days={month} shown={on} />
          <div className="s-card"><div className="s-card-key">Waited on you</div><div className="s-card-value">{formatDuration(snapshot.attention.blockedMs)}</div><div className="s-card-sub">today</div></div>
        </div>
      )}

      {on.length > 0 && (
        <section>
          <div className="s-chart-head" style={{ margin: '0 0 7px 12px' }}>
            <h3 className="s-group-title" style={{ margin: 0 }}>Tokens per day</h3>
            <Segmented label="Days shown" options={[{ value: 7, label: '7 days' }, { value: 30, label: '30 days' }]} value={range} onChange={setRange} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {on.map(p => <Chart key={p} days={shown} provider={p} now={now} />)}
          </div>
          <p className="s-group-footer">
            {settings.usageProviders.claude && (settings.tokenMetric === 'all'
              ? 'Claude: every token, cache reads included. '
              : 'Claude: input, output and cache writes; cache reads re-read the same context on every turn, so they are left out. ')}
            {settings.usageProviders.codex && 'Codex: the Codex app’s own daily totals, which include cached input and appear once a day is over.'}
          </p>
        </section>
      )}

      <Group title="Limit warnings" footer="Quiet hours apply to these too.">
        <Row label="Warn when a limit passes" hint="One notification per limit and reset">
          <Segmented
            label="Warn when a limit passes"
            options={[{ value: 80, label: '80%' }, { value: 90, label: '90%' }, { value: 95, label: '95%' }, { value: 0, label: 'Never' }]}
            value={settings.limitWarnPercent}
            onChange={limitWarnPercent => save({ limitWarnPercent })}
          />
        </Row>
        <Row label="Warn if it will run out before the reset" hint="Uses the pace forecast, once a limit is 30% used">
          <Switch label="Warn if a limit will run out before the reset" checked={settings.warnRunOut} onChange={warnRunOut => save({ warnRunOut })} />
        </Row>
      </Group>

      <Group title="Settings" footer="Turned off, a provider’s limits and tokens are hidden and never fetched. The session list always shows every session.">
        <Row label="Claude" hint="Limits from /usage, tokens from transcripts">
          <Switch label="Claude usage" checked={settings.usageProviders.claude} onChange={claude => providers({ claude })} />
        </Row>
        <Row label="Codex" hint="Limits and daily totals from the Codex CLI">
          <Switch label="Codex usage" checked={settings.usageProviders.codex} onChange={codex => providers({ codex })} />
        </Row>
        <Row label="Count tokens">
          <Segmented
            label="Count tokens"
            options={[{ value: 'noCacheRead', label: 'Input, output, cache writes' }, { value: 'all', label: 'Also cache reads' }]}
            value={settings.tokenMetric}
            onChange={tokenMetric => save({ tokenMetric })}
          />
        </Row>
        <Row label="Limit pace forecast" hint="Like “runs out Thu 11:40” or “about 84% at the reset”">
          <Switch label="Limit pace forecast" checked={settings.features.paceForecast} onChange={paceForecast => save({ features: { ...settings.features, paceForecast } })} />
        </Row>
        <Row label="Check limits" hint={checked ? `Last checked ${formatClock(checked, now)}` : undefined}>
          <Select label="How often to check limits" options={refreshOptions} value={settings.limitsCheckMinutes} onChange={limitsCheckMinutes => save({ limitsCheckMinutes })} />
          <button type="button" className="s-button" disabled={!settings.usageProviders.claude && !settings.usageProviders.codex} onClick={() => api.refreshLimits()}>Check now</button>
        </Row>
      </Group>
    </>
  )
}
