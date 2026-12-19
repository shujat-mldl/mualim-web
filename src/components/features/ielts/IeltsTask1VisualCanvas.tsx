'use client';

import { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CheckSquare,
  GitBranch,
  MapPin,
  Square,
  Table2,
} from 'lucide-react';
import type {
  IeltsTask1SecondaryChart,
  IeltsTask1VisualDataset,
} from '@/types/ielts';

interface IeltsTask1VisualCanvasProps {
  track: 'academic' | 'general_training';
  visualDataset?: IeltsTask1VisualDataset;
  letterBullets?: readonly [string, string, string];
}

const CHART_PALETTE = [
  '#065F46',
  '#0F766E',
  '#D97706',
  '#9F1239',
  '#475569',
] as const;

type BasicChartData = Pick<
  IeltsTask1SecondaryChart,
  'visualKind' | 'chartTitle' | 'unitLabel' | 'categories' | 'series'
>;

function getSeriesColor(index: number): string {
  return CHART_PALETTE[index % CHART_PALETTE.length] ?? '#065F46';
}

function getNiceMax(values: number[]): number {
  const rawMax = Math.max(10, ...values);
  if (rawMax <= 20) return Math.ceil(rawMax / 5) * 5;
  if (rawMax <= 100) return Math.ceil(rawMax / 10) * 10;
  return Math.ceil(rawMax / 25) * 25;
}

function ScreenReaderDataTable({ chart }: { chart: BasicChartData }) {
  return (
    <table className="sr-only">
      <caption>
        {chart.chartTitle} ({chart.unitLabel})
      </caption>
      <thead>
        <tr>
          <th scope="col">Series</th>
          {chart.categories.map((cat) => (
            <th key={cat} scope="col">
              {cat}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {chart.series.map((s) => (
          <tr key={s.name}>
            <th scope="row">{s.name}</th>
            {s.values.map((val, idx) => (
              <td key={idx}>
                {val} {chart.unitLabel}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function LineChartSvg({ chart }: { chart: BasicChartData }) {
  const W = 600;
  const H = 290;
  const padL = 52;
  const padR = 24;
  const padT = 22;
  const padB = 42;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const allValues = chart.series.flatMap((s) => s.values);
  const yMax = getNiceMax(allValues);
  const yTicks = 5;

  const xPos = (idx: number) => {
    if (chart.categories.length <= 1) return padL + plotW / 2;
    return padL + (idx / (chart.categories.length - 1)) * plotW;
  };
  const yPos = (val: number) => padT + plotH - (val / yMax) * plotH;

  return (
    <div className="ielts-chart-svg-wrap">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${chart.chartTitle} line graph`}
        className="ielts-chart-svg"
      >
        {/* Horizontal grid lines & Y axis labels */}
        {Array.from({ length: yTicks + 1 }, (_, i) => {
          const val = Math.round((yMax / yTicks) * i);
          const y = yPos(val);
          return (
            <g key={i}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke="#E2E8F0"
                strokeWidth="1"
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fontWeight="700"
                fill="#475569"
              >
                {val}
              </text>
            </g>
          );
        })}

        {/* Axes */}
        <line
          x1={padL}
          y1={padT}
          x2={padL}
          y2={H - padB}
          stroke="#94A3B8"
          strokeWidth="1.5"
        />
        <line
          x1={padL}
          y1={H - padB}
          x2={W - padR}
          y2={H - padB}
          stroke="#94A3B8"
          strokeWidth="1.5"
        />

        {/* X axis category labels */}
        {chart.categories.map((cat, idx) => (
          <text
            key={cat}
            x={xPos(idx)}
            y={H - padB + 20}
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="700"
            fill="#0F172A"
          >
            {cat}
          </text>
        ))}

        {/* Series polylines & data points */}
        {chart.series.map((s, sIdx) => {
          const color = getSeriesColor(sIdx);
          const points = s.values
            .map((v, idx) => `${xPos(idx).toFixed(1)},${yPos(v).toFixed(1)}`)
            .join(' ');
          return (
            <g key={s.name}>
              <polyline
                fill="none"
                stroke={color}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={points}
              />
              {s.values.map((v, idx) => (
                <g key={`${s.name}-${idx}`}>
                  <circle
                    cx={xPos(idx)}
                    cy={yPos(v)}
                    r="4.5"
                    fill="#FFFFFF"
                    stroke={color}
                    strokeWidth="2.5"
                  />
                  <text
                    x={xPos(idx)}
                    y={yPos(v) - 9}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="800"
                    fill={color}
                  >
                    {v}
                  </text>
                </g>
              ))}
            </g>
          );
        })}
      </svg>

      <div className="ielts-chart-legend" aria-label="Chart series legend">
        {chart.series.map((s, idx) => (
          <span key={s.name} className="ielts-chart-legend-item">
            <span
              className="ielts-chart-legend-swatch"
              style={{ backgroundColor: getSeriesColor(idx) }}
              aria-hidden="true"
            />
            <span>{s.name}</span>
          </span>
        ))}
      </div>
      <ScreenReaderDataTable chart={chart} />
    </div>
  );
}

function BarChartSvg({ chart }: { chart: BasicChartData }) {
  const W = 600;
  const H = 290;
  const padL = 52;
  const padR = 20;
  const padT = 22;
  const padB = 42;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const allValues = chart.series.flatMap((s) => s.values);
  const yMax = getNiceMax(allValues);
  const yTicks = 5;
  const catCount = Math.max(1, chart.categories.length);
  const groupW = plotW / catCount;
  const seriesCount = Math.max(1, chart.series.length);
  const barW = Math.min(34, (groupW * 0.72) / seriesCount);

  const yPos = (val: number) => padT + plotH - (val / yMax) * plotH;

  return (
    <div className="ielts-chart-svg-wrap">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${chart.chartTitle} bar chart`}
        className="ielts-chart-svg"
      >
        {Array.from({ length: yTicks + 1 }, (_, i) => {
          const val = Math.round((yMax / yTicks) * i);
          const y = yPos(val);
          return (
            <g key={i}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke="#E2E8F0"
                strokeWidth="1"
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fontWeight="700"
                fill="#475569"
              >
                {val}
              </text>
            </g>
          );
        })}

        <line
          x1={padL}
          y1={H - padB}
          x2={W - padR}
          y2={H - padB}
          stroke="#94A3B8"
          strokeWidth="1.5"
        />

        {chart.categories.map((cat, cIdx) => {
          const groupCenter = padL + cIdx * groupW + groupW / 2;
          const totalBarsW = barW * seriesCount + (seriesCount - 1) * 4;
          const startX = groupCenter - totalBarsW / 2;

          return (
            <g key={cat}>
              {chart.series.map((s, sIdx) => {
                const v = s.values[cIdx] ?? 0;
                const y = yPos(v);
                const h = Math.max(2, H - padB - y);
                const x = startX + sIdx * (barW + 4);
                const color = getSeriesColor(sIdx);
                return (
                  <g key={`${s.name}-${cIdx}`}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={h}
                      rx="3"
                      fill={color}
                    />
                    <text
                      x={x + barW / 2}
                      y={y - 5}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="800"
                      fill={color}
                    >
                      {v}
                    </text>
                  </g>
                );
              })}
              <text
                x={groupCenter}
                y={H - padB + 20}
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill="#0F172A"
              >
                {cat}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="ielts-chart-legend" aria-label="Chart series legend">
        {chart.series.map((s, idx) => (
          <span key={s.name} className="ielts-chart-legend-item">
            <span
              className="ielts-chart-legend-swatch"
              style={{ backgroundColor: getSeriesColor(idx) }}
              aria-hidden="true"
            />
            <span>{s.name}</span>
          </span>
        ))}
      </div>
      <ScreenReaderDataTable chart={chart} />
    </div>
  );
}

function PieChartSvg({ chart }: { chart: BasicChartData }) {
  const firstSeries = chart.series[0];
  const slices = chart.categories.map((cat, idx) => ({
    label: cat,
    value: Math.max(0, firstSeries?.values[idx] ?? 0),
    color: getSeriesColor(idx),
  }));
  const total = slices.reduce((sum, s) => sum + s.value, 0) || 1;
  const cx = 110;
  const cy = 110;
  const r = 88;

  const slicePaths = slices.reduce<{
    angle: number;
    paths: Array<{ label: string; value: number; color: string; d: string; pct: number }>;
  }>(
    (acc, slice) => {
      const sweep = (slice.value / total) * Math.PI * 2;
      const startAngle = acc.angle;
      const endAngle = startAngle + sweep;
      const x1 = cx + r * Math.cos(startAngle);
      const y1 = cy + r * Math.sin(startAngle);
      const x2 = cx + r * Math.cos(endAngle);
      const y2 = cy + r * Math.sin(endAngle);
      const largeArc = sweep > Math.PI ? 1 : 0;
      const d = `M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
      acc.paths.push({
        ...slice,
        d,
        pct: Math.round((slice.value / total) * 100),
      });
      return { angle: endAngle, paths: acc.paths };
    },
    { angle: -Math.PI / 2, paths: [] }
  ).paths;

  return (
    <div className="ielts-chart-pie-layout">
      <svg
        viewBox="0 0 220 220"
        role="img"
        aria-label={`${chart.chartTitle} pie chart`}
        className="ielts-chart-pie-svg"
      >
        {slicePaths.map((p) => (
          <path
            key={p.label}
            d={p.d}
            fill={p.color}
            stroke="#FFFFFF"
            strokeWidth="2"
          />
        ))}
      </svg>

      <div className="ielts-chart-pie-legend">
        {slicePaths.map((p) => (
          <div key={p.label} className="ielts-chart-legend-item">
            <span
              className="ielts-chart-legend-swatch"
              style={{ backgroundColor: p.color }}
              aria-hidden="true"
            />
            <span>
              <strong>{p.label}:</strong> {p.value} ({p.pct}%)
            </span>
          </div>
        ))}
      </div>
      <ScreenReaderDataTable chart={chart} />
    </div>
  );
}

function DataTableView({ chart }: { chart: BasicChartData }) {
  return (
    <div className="ielts-chart-table-scroll">
      <table className="ielts-chart-data-table">
        <thead>
          <tr>
            <th scope="col">Category / Series</th>
            {chart.categories.map((cat) => (
              <th key={cat} scope="col" className="mono">
                {cat}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {chart.series.map((s) => (
            <tr key={s.name}>
              <th scope="row">{s.name}</th>
              {s.values.map((v, idx) => (
                <td key={idx} className="mono">
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function renderBasicChart(chart: BasicChartData) {
  switch (chart.visualKind) {
    case 'line':
      return <LineChartSvg chart={chart} />;
    case 'bar':
      return <BarChartSvg chart={chart} />;
    case 'pie':
      return <PieChartSvg chart={chart} />;
    case 'table':
      return <DataTableView chart={chart} />;
  }
}

export function IeltsTask1VisualCanvas({
  track,
  visualDataset,
  letterBullets,
}: IeltsTask1VisualCanvasProps) {
  const [checkedBullets, setCheckedBullets] = useState<Record<number, boolean>>(
    {}
  );

  // General Training 3-Bullet Letter Coverage Checklist
  if (track === 'general_training' && letterBullets) {
    return (
      <div className="ielts-chart-card">
        <div className="ielts-chart-head">
          <span className="badge badge-amber">
            General Training Letter · 3 Mandatory Bullets
          </span>
          <span className="ielts-chart-unit">
            Check off each bullet as you cover it in your letter
          </span>
        </div>

        <ul className="ielts-gt-bullet-list">
          {letterBullets.map((bullet, idx) => {
            const done = Boolean(checkedBullets[idx]);
            return (
              <li key={idx}>
                <button
                  type="button"
                  aria-pressed={done}
                  onClick={() =>
                    setCheckedBullets((prev) => ({
                      ...prev,
                      [idx]: !prev[idx],
                    }))
                  }
                  className={`ielts-gt-bullet-btn ${done ? 'is-checked' : ''}`}
                >
                  {done ? (
                    <CheckSquare size={18} aria-hidden="true" />
                  ) : (
                    <Square size={18} aria-hidden="true" />
                  )}
                  <span>
                    <strong>Bullet {idx + 1}:</strong> {bullet}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  if (!visualDataset) {
    return null;
  }

  return (
    <div className="ielts-chart-stack">
      <div className="ielts-chart-card">
        <div className="ielts-chart-head">
          <div className="ielts-chart-title-row">
            {visualDataset.visualKind === 'process' ? (
              <GitBranch size={16} aria-hidden="true" />
            ) : visualDataset.visualKind === 'map' ? (
              <MapPin size={16} aria-hidden="true" />
            ) : visualDataset.visualKind === 'table' ? (
              <Table2 size={16} aria-hidden="true" />
            ) : (
              <BarChart3 size={16} aria-hidden="true" />
            )}
            <h3 className="ielts-chart-title">{visualDataset.chartTitle}</h3>
          </div>
          <span className="ielts-chart-unit mono">
            Unit: {visualDataset.unitLabel}
          </span>
        </div>

        {visualDataset.visualKind === 'process' && visualDataset.processStages ? (
          <ol className="ielts-process-flow">
            {visualDataset.processStages.map((stage, idx) => (
              <li key={idx} className="ielts-process-node">
                <span className="ielts-process-step-num mono">
                  Stage {idx + 1}
                </span>
                <span className="ielts-process-step-text">{stage}</span>
                {idx < visualDataset.processStages!.length - 1 ? (
                  <ArrowRight
                    size={16}
                    className="ielts-process-arrow"
                    aria-hidden="true"
                  />
                ) : null}
              </li>
            ))}
          </ol>
        ) : visualDataset.visualKind === 'map' &&
          visualDataset.mapBeforeAfterNotes ? (
          <div className="ielts-map-compare-grid">
            <div className="ielts-map-panel">
              <span className="badge badge-neutral">Before Transformation</span>
              <ul className="ielts-map-notes-list">
                {visualDataset.mapBeforeAfterNotes.before.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </div>
            <div className="ielts-map-panel is-after">
              <span className="badge badge-emerald">After Transformation</span>
              <ul className="ielts-map-notes-list">
                {visualDataset.mapBeforeAfterNotes.after.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </div>
          </div>
        ) : visualDataset.visualKind === 'line' ||
          visualDataset.visualKind === 'bar' ||
          visualDataset.visualKind === 'pie' ||
          visualDataset.visualKind === 'table' ? (
          renderBasicChart({
            visualKind: visualDataset.visualKind,
            chartTitle: visualDataset.chartTitle,
            unitLabel: visualDataset.unitLabel,
            categories: visualDataset.categories,
            series: visualDataset.series,
          })
        ) : null}
      </div>

      {visualDataset.secondaryChart ? (
        <div className="ielts-chart-card">
          <div className="ielts-chart-head">
            <div className="ielts-chart-title-row">
              <BarChart3 size={16} aria-hidden="true" />
              <h3 className="ielts-chart-title">
                {visualDataset.secondaryChart.chartTitle}
              </h3>
            </div>
            <span className="ielts-chart-unit mono">
              Unit: {visualDataset.secondaryChart.unitLabel}
            </span>
          </div>
          {renderBasicChart(visualDataset.secondaryChart)}
        </div>
      ) : null}
    </div>
  );
}
