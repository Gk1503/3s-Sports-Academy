import { useState } from 'react';
import { ResponsiveContainer, LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { EmptyState } from '../ui/Feedback';
import { BarChart3, Table2 } from 'lucide-react';

// Validated with the dataviz palette checker (adjacent CVD ΔE ≥ 9.1). Slots 3–4 are below 3:1 contrast,
// so multi-series charts always ship a legend and a table view.
export const SERIES = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100'];
export const SINGLE = '#154679';
const GRID = '#eef1f5';
const AXIS = { fontSize: 11, fill: '#667085' };

function Tip({ active, payload, label, format = (v) => v, labelFormat = (l) => l }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <p className="muted">{labelFormat(label)}</p>
      {payload.map((p) => (
        <p key={p.dataKey}>
          {payload.length > 1 && <i style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 2, background: p.color, marginRight: 6 }} />}
          {p.name}: <strong>{format(p.value)}</strong>
        </p>
      ))}
    </div>
  );
}

function Frame({ data, height, emptyTitle, table, children }) {
  const [view, setView] = useState('chart');
  if (!data?.length) return <EmptyState icon={BarChart3} title={emptyTitle || 'No data yet'} message="This chart fills in as records are added." />;
  return (
    <div>
      {table && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 4 }} className="no-print">
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setView(view === 'chart' ? 'table' : 'chart')} aria-pressed={view === 'table'}>
            {view === 'chart' ? <><Table2 size={14} /> Table</> : <><BarChart3 size={14} /> Chart</>}
          </button>
        </div>
      )}
      {view === 'table' && table ? (
        <div className="table-wrap" style={{ maxHeight: height, overflowY: 'auto' }}>
          <table className="table">
            <thead><tr>{table.columns.map((c) => <th key={c.key} className={c.num ? 'num' : ''}>{c.label}</th>)}</tr></thead>
            <tbody>{data.map((row, i) => <tr key={i}>{table.columns.map((c) => <td key={c.key} className={c.num ? 'num' : ''}>{c.format ? c.format(row[c.key]) : row[c.key] ?? '—'}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ) : (
        <div style={{ width: '100%', height }}>{children}</div>
      )}
    </div>
  );
}

/** Single-series trend over time: 2px line with a 10% area wash. */
export function TrendChart({ data, x, y, name, height = 260, format, xFormat = (v) => v, yDomain, emptyTitle }) {
  return (
    <Frame data={data} height={height} emptyTitle={emptyTitle} table={{ columns: [{ key: x, label: 'Period', format: xFormat }, { key: y, label: name, num: true, format }] }}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey={x} tick={AXIS} tickLine={false} axisLine={{ stroke: GRID }} tickFormatter={xFormat} minTickGap={24} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} domain={yDomain} tickFormatter={format} width={56} />
          <Tooltip content={<Tip format={format} labelFormat={xFormat} />} cursor={{ stroke: '#98a2b3', strokeWidth: 1 }} />
          <Area type="linear" dataKey={y} name={name} stroke={SINGLE} strokeWidth={2} fill={SINGLE} fillOpacity={0.1} dot={false} activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} />
        </AreaChart>
      </ResponsiveContainer>
    </Frame>
  );
}

/** Single-series columns (or horizontal bars) — capped thickness, rounded data end. */
export function BarsChart({ data, x, y, name, height = 260, format, axisFormat, xFormat = (v) => v, horizontal, emptyTitle }) {
  return (
    <Frame data={data} height={height} emptyTitle={emptyTitle} table={{ columns: [{ key: x, label: 'Category', format: xFormat }, { key: y, label: name, num: true, format }] }}>
      <ResponsiveContainer>
        <BarChart data={data} layout={horizontal ? 'vertical' : 'horizontal'} margin={{ top: 8, right: 16, bottom: 0, left: horizontal ? 8 : -12 }} barCategoryGap="25%">
          <CartesianGrid stroke={GRID} vertical={horizontal} horizontal={!horizontal} />
          {horizontal ? (
            <>
              <XAxis type="number" tick={AXIS} tickLine={false} axisLine={false} tickFormatter={axisFormat || format} allowDecimals={false} />
              <YAxis type="category" dataKey={x} tick={AXIS} tickLine={false} axisLine={false} width={130} tickFormatter={xFormat} />
            </>
          ) : (
            <>
              <XAxis dataKey={x} tick={AXIS} tickLine={false} axisLine={{ stroke: GRID }} tickFormatter={xFormat} />
              <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={axisFormat || format} allowDecimals={false} width={56} />
            </>
          )}
          <Tooltip content={<Tip format={format} labelFormat={xFormat} />} cursor={{ fill: 'rgba(6,38,74,0.05)' }} />
          <Bar dataKey={y} name={name} fill={SINGLE} maxBarSize={24} radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </Frame>
  );
}

/** Multi-series: stacked columns with 2px surface gaps, legend always shown, table view available. */
export function StackedChart({ data, x, series, height = 260, xFormat = (v) => v, emptyTitle }) {
  return (
    <>
      <div className="chart-legend" aria-hidden>
        {series.map((s, i) => <span key={s.key}><i style={{ background: SERIES[i] }} />{s.label}</span>)}
      </div>
      <Frame data={data} height={height} emptyTitle={emptyTitle} table={{ columns: [{ key: x, label: 'Period', format: xFormat }, ...series.map((s) => ({ key: s.key, label: s.label, num: true }))] }}>
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }} barCategoryGap="25%">
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis dataKey={x} tick={AXIS} tickLine={false} axisLine={{ stroke: GRID }} tickFormatter={xFormat} />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} width={56} />
            <Tooltip content={<Tip labelFormat={xFormat} />} cursor={{ fill: 'rgba(6,38,74,0.05)' }} />
            {series.map((s, i) => (
              <Bar key={s.key} dataKey={s.key} name={s.label} stackId="a" fill={SERIES[i]} maxBarSize={24} stroke="#fff" strokeWidth={2} radius={i === series.length - 1 ? [4, 4, 0, 0] : 0} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </Frame>
    </>
  );
}

/** Up to 4 metric lines on one axis (only for metrics sharing a unit). */
export function MultiLineChart({ data, x, series, height = 260, xFormat = (v) => v, emptyTitle }) {
  return (
    <>
      {series.length > 1 && (
        <div className="chart-legend" aria-hidden>
          {series.map((s, i) => <span key={s.key}><i style={{ background: SERIES[i] }} />{s.label}</span>)}
        </div>
      )}
      <Frame data={data} height={height} emptyTitle={emptyTitle} table={{ columns: [{ key: x, label: 'Date', format: xFormat }, ...series.map((s) => ({ key: s.key, label: s.label, num: true }))] }}>
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis dataKey={x} tick={AXIS} tickLine={false} axisLine={{ stroke: GRID }} tickFormatter={xFormat} minTickGap={24} />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} width={56} />
            <Tooltip content={<Tip labelFormat={xFormat} />} cursor={{ stroke: '#98a2b3', strokeWidth: 1 }} />
            {series.map((s, i) => (
              <Line key={s.key} type="linear" dataKey={s.key} name={s.label} stroke={series.length === 1 ? SINGLE : SERIES[i]} strokeWidth={2} dot={{ r: 4, strokeWidth: 2, stroke: '#fff', fill: series.length === 1 ? SINGLE : SERIES[i] }} activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }} connectNulls />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </Frame>
    </>
  );
}

export const monthLabel = (m) => {
  if (!m) return '';
  const [y, mo] = String(m).split('-').map(Number);
  return new Date(Date.UTC(y, mo - 1, 1)).toLocaleDateString('en-IN', { month: 'short', year: '2-digit', timeZone: 'UTC' });
};
export const dayLabel = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : '');

/** Compact rupee axis labels from paise: ₹60K, ₹1.2L. */
export const compactRupees = (paise) => {
  const r = paise / 100;
  if (Math.abs(r) >= 100000) return `₹${+(r / 100000).toFixed(1)}L`;
  if (Math.abs(r) >= 1000) return `₹${+(r / 1000).toFixed(1)}K`;
  return `₹${r}`;
};
