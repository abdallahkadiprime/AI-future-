import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import SlideShell, { Kicker, SourceNote } from '../components/SlideShell.jsx';
import { SCENARIOS } from '../data/scenarios.js';
import { IconArrowRight, IconSpark } from '../components/Icons.jsx';

const AIWINTER_MILESTONES = [
  {
    id: 'spring',
    year: 1965,
    value: 50,
    label: 'AI Spring',
    short: 'Symbolic AI funding',
    tone: '#5ee7ff',
    detail: 'DARPA and university labs fund symbolic reasoning. Early demos create outsized expectations.',
  },
  {
    id: 'lighthill',
    year: 1973,
    value: 70,
    label: 'Lighthill Report',
    short: '1973 · credibility shock',
    tone: '#ffc857',
    detail: 'A UK review finds AI cannot scale beyond toy domains. DARPA tightens the purse.',
  },
  {
    id: 'winter1',
    year: 1977,
    value: 12,
    label: 'AI Winter I',
    short: '~1974–1980',
    tone: '#ff8f5c',
    detail: 'The first hype cycle collapses. Grants dry up and public attention drains away.',
  },
  {
    id: 'boom',
    year: 1985,
    value: 74,
    label: 'Expert systems',
    short: '1980s LISP boom',
    tone: '#9dff8a',
    detail: 'Corporate expert systems and LISP machines drive a short, intense commercial boom.',
  },
  {
    id: 'winter2',
    year: 1990,
    value: 16,
    label: 'AI Winter II',
    short: 'late 1980s–1990s',
    tone: '#ff5ccf',
    detail: 'The LISP-machine market collapses. Funding and expectations are cut again.',
  },
  {
    id: 'quiet',
    year: 1996,
    value: 26,
    label: 'Quiet revival',
    short: 'statistical ML',
    tone: '#b69cff',
    detail: 'Statistical machine learning rebuilds quietly before the next, larger boom.',
  },
];

const AIWINTER_SERIES = [
  [1960, 32],
  [1965, 50],
  [1971, 62],
  [1973, 70],
  [1977, 12],
  [1980, 16],
  [1985, 74],
  [1987, 78],
  [1990, 16],
  [1996, 26],
  [2000, 38],
];

const AIW_CHART = { left: 52, right: 740, top: 22, bottom: 146, year0: 1960, year1: 2000 };
const aiwX = (year) =>
  AIW_CHART.left + ((year - AIW_CHART.year0) / (AIW_CHART.year1 - AIW_CHART.year0)) * (AIW_CHART.right - AIW_CHART.left);
const aiwY = (value) => AIW_CHART.bottom - (value / 100) * (AIW_CHART.bottom - AIW_CHART.top);

function AiWinterChart() {
  const [hovered, setHovered] = useState(null);
  const [selected, setSelected] = useState(null);
  const active = AIWINTER_MILESTONES.find((m) => m.id === (hovered || selected));
  const seriesPoints = AIWINTER_SERIES.map(([year, value]) => `${aiwX(year)},${aiwY(value)}`).join(' ');
  const areaPoints = `${AIW_CHART.left},${AIW_CHART.bottom} ${seriesPoints} ${AIW_CHART.right},${AIW_CHART.bottom}`;
  const tipLeft = active ? Math.min(58, Math.max(2, (aiwX(active.year) / 760) * 100 + 2)) : 0;
  const tipTop = active ? Math.min(46, Math.max(2, (aiwY(active.value) / 183) * 100 - 24)) : 0;

  return (
    <div className="aiwinter-chart">
      <div className="aiwinter-head">
        <div>
          <span className="aiwinter-kicker">HISTORICAL CONTEXT · TWO WINTERS</span>
          <h3>AI Winter I &amp; II</h3>
        </div>
        <div className="aiwinter-meta">
          <span>ILLUSTRATIVE FUNDING + ATTENTION INDEX</span>
          <b>HOVER / CLICK A MARKER</b>
        </div>
      </div>

      <div className="aiwinter-plot">
        <svg viewBox="0 0 760 183" role="img" aria-label="Illustrative AI funding and attention index, 1960 to 2000, highlighting AI Winter I and AI Winter II">
          <defs>
            <linearGradient id="aiwinterFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#5ee7ff" stopOpacity="0.24" />
              <stop offset="1" stopColor="#5ee7ff" stopOpacity="0" />
            </linearGradient>
            <filter id="aiwinterGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          <rect x={aiwX(1974)} y={AIW_CHART.top} width={aiwX(1980) - aiwX(1974)} height={AIW_CHART.bottom - AIW_CHART.top} fill="#ff8f5c" opacity="0.075" />
          <rect x={aiwX(1987)} y={AIW_CHART.top} width={aiwX(1993) - aiwX(1987)} height={AIW_CHART.bottom - AIW_CHART.top} fill="#ff5ccf" opacity="0.075" />
          <text x={aiwX(1974) + 7} y={AIW_CHART.top + 13} fill="#ffb37d" fontSize="15.5" fontWeight="700" letterSpacing="1.1">AI WINTER I</text>
          <text x={aiwX(1987) + 7} y={AIW_CHART.top + 13} fill="#ff9adf" fontSize="15.5" fontWeight="700" letterSpacing="1.1">AI WINTER II</text>

          {[0, 25, 50, 75, 100].map((value) => (
            <g key={value}>
              <line x1={AIW_CHART.left} y1={aiwY(value)} x2={AIW_CHART.right} y2={aiwY(value)} stroke="#93a6c9" strokeOpacity="0.12" />
              <text x={AIW_CHART.left - 8} y={aiwY(value) + 4} fill="#93a6c9" fontSize="13.5" textAnchor="end">{value}</text>
            </g>
          ))}
          {[1960, 1970, 1980, 1990, 2000].map((year) => (
            <g key={year}>
              <line x1={aiwX(year)} y1={AIW_CHART.top} x2={aiwX(year)} y2={AIW_CHART.bottom} stroke="#93a6c9" strokeOpacity="0.07" />
              <text x={aiwX(year)} y={AIW_CHART.bottom + 20} fill="#93a6c9" fontSize="14.5" textAnchor="middle">{year}</text>
            </g>
          ))}

          <polygon points={areaPoints} fill="url(#aiwinterFill)" />
          <polyline points={seriesPoints} fill="none" stroke="#bcecff" strokeWidth="1.8" strokeLinejoin="round" filter="url(#aiwinterGlow)" />
          <text x={AIW_CHART.left} y={AIW_CHART.top - 6} fill="#93a6c9" fontSize="11.5" letterSpacing="1.1">INDEX</text>

          {AIWINTER_MILESTONES.map((milestone) => {
            const x = aiwX(milestone.year);
            const y = aiwY(milestone.value);
            const isActive = active?.id === milestone.id;
            return (
              <g
                key={milestone.id}
                className="aiwinter-marker"
                tabIndex={0}
                role="button"
                aria-label={`${milestone.label}, ${milestone.year}: ${milestone.detail}`}
                onMouseEnter={() => setHovered(milestone.id)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(milestone.id)}
                onBlur={() => setHovered(null)}
                onClick={() => setSelected(milestone.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    setSelected(milestone.id);
                  }
                }}
              >
                <circle cx={x} cy={y} r={isActive ? 11 : 7.5} fill="none" stroke={milestone.tone} strokeOpacity={isActive ? 0.95 : 0.4} />
                <circle cx={x} cy={y} r={isActive ? 5.5 : 4} fill={milestone.tone} />
                <circle cx={x} cy={y} r="17" fill="transparent" />
              </g>
            );
          })}
        </svg>

        {active && (
          <div className="aiwinter-tip" style={{ left: `${tipLeft}%`, top: `${tipTop}%`, '--winter-tone': active.tone }}>
            <span>{active.year} · {active.short}</span>
            <b>{active.label}</b>
            <p>{active.detail}</p>
            <em>INDEX {active.value} / 100</em>
          </div>
        )}
      </div>
    </div>
  );
}

export default function S06Scenarios({ engine, onSource, onNext }) {
  const [selectedId, setSelectedId] = useState('symbiotic');
  const selected = SCENARIOS.find((s) => s.id === selectedId) || SCENARIOS[1];

  useEffect(() => {
    engine?.setScenario?.(selectedId);
  }, [engine, selectedId]);

  return (
    <SlideShell className="s-scenarios" label="Four scenarios for AI in 2030: an interactive strategic simulator">
      <div className="scenarios-head">
        <div>
          <Kicker>ACT III · 2030 SCENARIOS</Kicker>
          <h2>2030 is not a forecast.<br /><em>It’s a portfolio.</em></h2>
        </div>
        <div className="scenarios-lede">
          <p>
            Wharton’s scenario matrix crosses <b>AI progress</b> with <b>societal trust</b>.
            Click a world. The 3D environment, the economics and the builder move all shift.
          </p>
          <span className="scenarios-attribution">Wharton · Scott Snyder · 24 Nov 2026</span>
        </div>
      </div>

      <div className="scenario-grid">
        <div className="scenario-left">
          <div className="scenario-matrix">
            <span className="scenario-axis scenario-axis-y">AI PROGRESS →</span>
            <span className="scenario-axis scenario-axis-x">SOCIETAL TRUST →</span>
            <div className="scenario-matrix-inner">
              {SCENARIOS.map((s, i) => (
                <button
                  type="button"
                  key={s.id}
                  className={`scenario-cell${s.id === selectedId ? ' is-active' : ''}`}
                  style={{ '--tone': s.tone, '--tone2': s.tone2 }}
                  onClick={() => setSelectedId(s.id)}
                  aria-pressed={s.id === selectedId}
                >
                  <span className="scenario-cell-num">0{i + 1}</span>
                  <span className="scenario-cell-quadrant">{s.quadrant}</span>
                  <strong>{s.title}</strong>
                  <span className="scenario-cell-alias">{s.alias}</span>
                  <span className="scenario-cell-blurb">{s.thesis.split('. ')[0]}.</span>
                  <span className="scenario-cell-line" />
                  <span className="scenario-cell-open">{s.id === selectedId ? 'SELECTED' : 'ENTER WORLD'} <IconArrowRight /></span>
                </button>
              ))}
              <div className="scenario-cross" aria-hidden="true">
                <span className="cross-h" />
                <span className="cross-v" />
                <span className="cross-label">2030</span>
              </div>
            </div>
            <div className="scenario-axis-note">
              <span>Low trust</span>
              <span>High trust</span>
            </div>
          </div>

          <AiWinterChart />
        </div>

        <AnimatePresence mode="wait">
          <motion.article
            key={selected.id}
            className="scenario-detail"
            initial={{ opacity: 0, x: 24, filter: 'blur(8px)' }}
            animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, x: -18, filter: 'blur(8px)' }}
            transition={{ duration: 0.35 }}
            style={{ '--tone': selected.tone, '--tone2': selected.tone2 }}
          >
            <div className="scenario-detail-top">
              <span className="scenario-tag">{selected.quadrant}</span>
              <span className="scenario-tag">{selected.alias}</span>
            </div>
            <h3>{selected.title}</h3>
            <p className="scenario-thesis">{selected.thesis}</p>

            <div className="scenario-reads">
              <div>
                <span>ECONOMY</span>
                <p>{selected.economy}</p>
              </div>
              <div>
                <span>SOCIETY</span>
                <p>{selected.society}</p>
              </div>
            </div>

            <div className="scenario-builder">
              <span><IconSpark /> BUILDER MOVE</span>
              <p>{selected.builder}</p>
            </div>

            <div className="scenario-signals">
              <span>SIGNALS TO WATCH</span>
              <ul>{selected.signals.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>

            <blockquote className="scenario-quote">
              “More AI capability does not automatically produce more trust, broader access or better business results.”
            </blockquote>

            <div className="scenario-posture">
              <span>SCENARIO POSTURE</span>
              <div>{selected.posture.map((p) => <b key={p}>{p}</b>)}</div>
            </div>

            <div className="scenario-detail-foot">
              <SourceNote onClick={() => onSource('wharton')}>Knowledge at Wharton, Nov 2026</SourceNote>
              <span className="scenario-scene">3D WORLD · {selected.scene.cluster.toUpperCase()}</span>
            </div>
          </motion.article>
        </AnimatePresence>
      </div>

      <div className="scenarios-foot">
        <p>
          <b>The strategic move:</b> build capabilities that pay off in more than one world — trust,
          distribution, proprietary context, and the ability to fall back to a human.
        </p>
        <button type="button" className="text-link" onClick={onNext}>
          The mindset shift <IconArrowRight />
        </button>
      </div>
    </SlideShell>
  );
}
