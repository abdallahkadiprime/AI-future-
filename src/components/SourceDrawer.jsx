import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { SOURCES, PHOTO_CREDITS } from '../data/sources.js';
import { SLIDES, TOTAL_MINUTES } from '../data/deck.js';
import { IconClose, IconSource } from './Icons.jsx';

const KIND_ORDER = [
  'Government data',
  'Research',
  'Research / scenarios',
  'Industry data',
  'Primary',
  'Primary position',
  'Press',
  'Video',
];

export default function SourceDrawer({ open, activeKey, onClose }) {
  useEffect(() => {
    if (!open || !activeKey) return;
    const el = document.getElementById(`source-${activeKey}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [open, activeKey]);

  if (!open) return null;
  const entries = Object.entries(SOURCES).sort((a, b) => {
    const ai = KIND_ORDER.indexOf(a[1].kind);
    const bi = KIND_ORDER.indexOf(b[1].kind);
    return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi) || a[1].label.localeCompare(b[1].label);
  });

  return (
    <motion.aside
      className="sources-drawer"
      initial={{ x: 640, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 640, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 120, damping: 22 }}
      aria-label="Sources and evidence"
    >
      <div className="sources-head">
        <div>
          <div className="eyebrow"><IconSource /> Evidence drawer</div>
          <h2>Every claim, traceable.</h2>
          <p>If a number is a composite or a proxy, it says so in the slide. Links open the original source.</p>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close sources">
          <IconClose />
        </button>
      </div>

      <div className="sources-note">
        <b>Read this before quoting.</b> Exposure is not replacement. BLS projections are not AI forecasts. Wharton’s scenarios are
        tools for bounding uncertainty, not predictions. Composite scores on the labor matrix are explicitly labeled.
      </div>

      <div className="sources-list">
        {entries.map(([key, s]) => (
          <a
            key={key}
            id={`source-${key}`}
            className={`source-item${activeKey === key ? ' is-active' : ''}`}
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="source-kind">{s.kind}</span>
            <b>{s.label}</b>
            <span className="source-meta">{s.date} <span aria-hidden="true">↗</span></span>
          </a>
        ))}
      </div>

      <div className="sources-section">
        <h3>Photo &amp; media credits</h3>
        <div className="credits">
          {PHOTO_CREDITS.map((c) => (
            <a key={c.label} href={c.url} target="_blank" rel="noopener noreferrer">
              <span>{c.label}</span>
              <small>{c.source} ↗</small>
            </a>
          ))}
        </div>
      </div>

      <div className="sources-foot">
        <p>
          Built for the 2026 talk <b>“Will AI Completely Replace Humans?”</b> · {SLIDES.length} slides · {TOTAL_MINUTES.toFixed(1)} minutes.
          All media is stored locally with an inline SVG fallback chain.
        </p>
      </div>
    </motion.aside>
  );
}
