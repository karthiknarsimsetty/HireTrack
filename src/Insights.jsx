import { useState } from 'react'
import {
  BriefcaseBusiness,
  CalendarDays,
  Trophy,
  CircleX,
  ArrowUpRight,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts'
import { statuses, shiftDay } from '../shared'
import { today, dateLabel } from './utils'
import { Select, Badge } from './ui'

const metrics = [
  ['Total applications', BriefcaseBusiness, '#6948ee', -1],
  ['Interviews', CalendarDays, '#357df2', 2],
  ['Offers', Trophy, '#0bb481', 3],
  ['Rejected', CircleX, '#f15b71', 4],
]
function daily(jobs, n) {
  const counts = new Map()
  for (const j of jobs) counts.set(j.applied, (counts.get(j.applied) || 0) + 1)
  return Array.from({ length: n }, (_, i) => {
    const day = shiftDay(today(), i + 1 - n)
    return { date: dateLabel(day), count: counts.get(day) || 0 }
  })
}
function Spark({ jobs, color, index }) {
  const days = daily(jobs, 16)
  const data = days
    .slice(2)
    .map((entry, i) => ({
      count: entry.count + days[i].count + days[i + 1].count,
    }))
  return (
    <div
      className="spark"
      aria-hidden="true"
      title="Rolling three-day application counts over 14 days"
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ left: 2, right: 2, top: 4, bottom: 0 }}
          accessibilityLayer={false}
        >
          <defs>
            <Fade id={'spark' + index} color={color} />
          </defs>
          <Area
            type="monotone"
            dataKey="count"
            strokeWidth={2.1}
            stroke={color}
            fill={'url(#spark' + index + ')'}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
function Fade({ id, color }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor={color} stopOpacity=".22" />
      <stop offset="100%" stopColor={color} stopOpacity=".01" />
    </linearGradient>
  )
}
function Stats({ jobs, filter }) {
  return (
    <div className="stats">
      {metrics.map(([label, Icon, color, index]) => {
        const list =
          index === -1 ? jobs : jobs.filter((j) => j.status === statuses[index])
        const week = list.filter(
          (j) => j.applied >= shiftDay(today(), -6) && j.applied <= today(),
        ).length
        return (
          <button
            className="panel metric"
            key={label}
            style={{ '--tone': color }}
            onClick={() => filter(statuses[index] || '')}
            title={
              'View ' +
              label.toLowerCase() +
              '. Weekly count uses date applied.'
            }
          >
            <div className="flex items-center gap-3">
              <span className="tile">
                <Icon size={19} />
              </span>
              {label}
            </div>
            <strong>{list.length}</strong>
            <small>
              <b>
                {week > 0 && <ArrowUpRight strokeWidth={2.6} size={14} />}
                {week}
              </b>{' '}
              this week
            </small>
            <Spark jobs={list} color={color} index={index} />
          </button>
        )
      })}
    </div>
  )
}

function Activity({ jobs }) {
  const [days, set] = useState(14)
  const data = daily(jobs, days)
  const peak = Math.max(4, ...data.map((d) => d.count))
  const step = Math.ceil(peak / 4)
  return (
    <section className="panel activity">
      <header>
        <h2>Application activity</h2>
        <Select
          aria-label="Activity period"
          value={days}
          onChange={(e) => set(Number(e.target.value))}
        >
          {[7, 14, 30, 90].map((n) => (
            <option key={n} value={n}>
              Last {n} days
            </option>
          ))}
        </Select>
      </header>
      <div
        className="chart"
        role="img"
        aria-label={
          data.reduce((n, v) => n + v.count, 0) +
          ' applications in the last ' +
          days +
          ' days'
        }
      >
        <ResponsiveContainer height="100%" width="100%">
          <AreaChart
            data={data}
            margin={{ top: 10, bottom: 2, left: 0, right: 24 }}
          >
            <defs>
              <Fade id="area" color="#7450fc" />
            </defs>
            <CartesianGrid
              stroke="var(--grid)"
              vertical={false}
              strokeDasharray="4 4"
            />
            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tickMargin={13}
              height={33}
              tick={{ fontSize: 11.5, fill: 'var(--muted)' }}
              interval="preserveStartEnd"
              minTickGap={27}
            />
            <YAxis
              width={31}
              axisLine={false}
              tickLine={false}
              tickMargin={14}
              tick={{ fontSize: 12, fill: 'var(--muted)' }}
              domain={[0, step * 4]}
              ticks={[0, step, step * 2, step * 3, step * 4]}
            />
            <Tooltip
              cursor={{ stroke: 'var(--muted)', strokeDasharray: '3 4' }}
              contentStyle={{
                borderRadius: 10,
                background: 'var(--panel)',
                border: '1px solid var(--line)',
                fontSize: 13,
              }}
            />
            <Area
              type="monotone"
              name="Applications"
              dataKey="count"
              stroke="#704df6"
              strokeWidth={3}
              fill="url(#area)"
              activeDot={{ r: 5 }}
              dot={(p) =>
                p.index === days - 1 ? (
                  <circle
                    key="last"
                    cx={p.cx}
                    cy={p.cy}
                    r={5}
                    stroke="var(--panel)"
                    strokeWidth={2}
                    fill="#704df6"
                  />
                ) : (
                  <g key={p.index} />
                )
              }
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}

function Breakdown({ jobs, filter }) {
  return (
    <section className="panel breakdown">
      <header>
        <h2>Applications by status</h2>
      </header>
      {statuses.map((s, i) => {
        const n = jobs.filter((j) => j.status === s).length
        return (
          <button className={'s' + i} key={s} onClick={() => filter(s)}>
            <Badge status={s} />
            <span className="bar">
              <i
                style={{ width: (n / Math.max(1, jobs.length)) * 100 + '%' }}
              />
            </span>
            <b>{n}</b>
          </button>
        )
      })}
    </section>
  )
}

export default function Insights({ jobs, filter, children }) {
  return (
    <>
      <Stats jobs={jobs} filter={filter} />
      <div className="insights">
        <Activity jobs={jobs} />
        {children || <Breakdown jobs={jobs} filter={filter} />}
      </div>
    </>
  )
}
