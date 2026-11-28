import React from 'react';
import { motion } from 'framer-motion';
import { SLIDES, TOTAL_MINUTES, TOTAL_LABEL } from '../data/deck.js';
import { IconClose, IconMap } from './Icons.jsx';

const SEGMENTS = [
  { label: 'PROLOGUE', color: '#93a6c9', from: 0, to: 3 },
  { label: 'I', sub: 'FORECAST', color: '#ffc857', from: 3, to: 4 },
  { label: 'II · LABOR', color: '#ff5ccf', from: 4, to: 6 },
  { label: 'III', sub: 'SCENARIOS', color: '#b69cff', from: 6, to: 7 },
  { label: 'IV · BUILDER', color: '#5ee7ff', from: 7, to: 10 },
  { label: 'V · HUMAN', color: '#9dff8a', from: 10, to: 13 },
  { label: 'LIVE Q&A', color: '#ff8f5c', from: 13, to: 14 },
  { label: 'VERDICT', color: '#f4f0e6', from: 14, to: 15 },
];

const X = [4.8, 11.257, 17.714, 24.171, 30.629, 37.086, 43.543, 50, 56.457, 62.914, 69.371, 75.829, 82.286, 88.743, 95.2];
const Y = [78, 68, 71, 60, 63, 52, 55, 44, 47, 36, 39, 30, 32, 24, 18];

export default function BirdseyeMap({ open, index, onSelect, onClose }) {
  if (!open) return null;
  const points = X.map((x, i) => `${x * 10},${Y[i] * 5.6}`).join(' ');

  return (
    <motion.div
      className="birdseye"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      role="dialog"
      aria-modal="true"
      aria-label="Bird's-eye map of the talk"
    >
      <div className="birdseye-head">
        <div>
          <div className="eyebrow"><IconMap /> Bird’s-eye · the whole talk</div>
          <h2>One argument. {SLIDES.length} stars.</h2>
        </div>
        <div className="birdseye-meta">
          <span>{TOTAL_MINUTES.toFixed(1)} min</span>
          <span>{SLIDES.length} slides</span>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close map">
            <IconClose />
          </button>
        </div>
      </div>

      <div className="birdseye-canvas">
        <svg viewBox="0 0 1000 560" className="birdseye-svg" aria-hidden="true">
          <defs>
            <linearGradient id="mapLine" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#93a6c9" stopOpacity=".2" />
              <stop offset=".35" stopColor="#ffc857" stopOpacity=".7" />
              <stop offset=".62" stopColor="#b69cff" stopOpacity=".7" />
              <stop offset=".82" stopColor="#5ee7ff" stopOpacity=".7" />
              <stop offset="1" stopColor="#9dff8a" stopOpacity=".7" />
            </linearGradient>
          </defs>
          {SEGMENTS.map((seg, i) => {
            const x = (seg.from / SLIDES.length) * 1000;
            const w = ((seg.to - seg.from) / SLIDES.length) * 1000;
            return (
              <g key={seg.label}>
                <rect x={x + 4} y="18" width={w - 8} height="500" fill={seg.color} opacity=".025" />
                <line x1={x} y1="18" x2={x} y2="518" stroke={seg.color} strokeOpacity=".12" />
                <text x={x + 14} y="44" fill={seg.color} fontSize="10" fontWeight="700" letterSpacing="1.5">{seg.label}</text>
                {seg.sub && <text x={x + 14} y="58" fill={seg.color} fillOpacity=".7" fontSize="7" fontWeight="700" letterSpacing="1.2">{seg.sub}</text>}
              </g>
            );
          })}
          <polyline points={points} fill="none" stroke="url(#mapLine)" strokeWidth="1.3" strokeDasharray="5 7" />
          {X.map((x, i) => (
            <line key={i} x1={x * 10} y1={Y[i] * 5.6} x2={x * 10} y2="500" stroke="#93a6c9" strokeOpacity=".08" />
          ))}
          <line x1="20" y1="500" x2="980" y2="500" stroke="#93a6c9" strokeOpacity=".18" />
          <text x="20" y="526" fill="#93a6c9" opacity=".55" fontSize="12" letterSpacing="2">START · {TOTAL_LABEL}</text>
          <text x="980" y="526" fill="#93a6c9" opacity=".55" fontSize="12" textAnchor="end" letterSpacing="2">VERDICT · Q&amp;A</text>
        </svg>

        {SLIDES.map((slide, i) => (
          <button
            key={slide.id}
            type="button"
            className={`map-star${i === index ? ' is-active' : ''}`}
            style={{ left: `${X[i]}%`, top: `${Y[i]}%` }}
            onClick={() => onSelect(i)}
            title={`${slide.n} · ${slide.title} · ${slide.dur.toFixed(1)} min`}
            aria-label={`Go to slide ${slide.n}: ${slide.title}`}
          >
            <span className="map-star-number">{slide.n}</span>
            <span className="map-star-label">{slide.actShort}</span>
            <span className="map-star-time">{slide.dur.toFixed(1)}m</span>
          </button>
        ))}
      </div>

      <div className="birdseye-foot">
        <p>
          Click any star to jump. The line is the argument: <b>void → question → forecast → labor → scenarios → builder → physical AI → human core → IssatGPT → verdict.</b>
        </p>
        <span className="hud-kbd">O / ESC TO CLOSE</span>
      </div>
    </motion.div>
  );
}
