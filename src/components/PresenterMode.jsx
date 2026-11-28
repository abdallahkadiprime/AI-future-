import React from 'react';
import { motion } from 'framer-motion';
import { SLIDES, TOTAL_MINUTES, plannedStart } from '../data/deck.js';
import { sourceList } from '../data/sources.js';
import {
  IconClock,
  IconClose,
  IconPresenter,
  IconReplay,
  IconSource,
} from './Icons.jsx';

const fmt = (ms) => {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const fmtOver = (ms) => {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `+${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export default function PresenterMode({
  open,
  slide,
  index,
  sessionElapsed,
  slideElapsed,
  onClose,
  onReset,
  onSources,
}) {
  if (!open) return null;
  const target = slide.dur * 60_000;
  const remaining = target - slideElapsed;
  const over = remaining < 0;
  const pct = Math.max(0, Math.min(1, slideElapsed / target));
  const next = SLIDES[index + 1];
  const sources = sourceList(slide.sources);

  return (
    <motion.aside
      className="presenter"
      initial={{ x: 560, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 560, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 120, damping: 22 }}
      aria-label="Presenter mode"
    >
      <div className="presenter-head">
        <div>
          <div className="eyebrow"><IconPresenter /> Presenter mode</div>
          <div className="presenter-slide-no">SLIDE {slide.n} / {String(SLIDES.length).padStart(2, '0')}</div>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close presenter mode">
          <IconClose />
        </button>
      </div>

      <div className="presenter-act">{slide.act}</div>
      <h2 className="presenter-title">{slide.title}</h2>
      <p className="presenter-plan">
        This slide <b>{slide.dur.toFixed(1)} min</b> · whole talk <b>{TOTAL_MINUTES.toFixed(1)} min</b> ·
        planned start <b>{plannedStart(index).toFixed(1)} min</b>
      </p>

      <div className="presenter-timers">
        <div className="presenter-timer">
          <span>Session</span>
          <strong>{fmt(sessionElapsed)}</strong>
        </div>
        <div className={`presenter-timer${over ? ' is-over' : ''}`}>
          <span>{over ? 'Over by' : 'Slide left'}</span>
          <strong>{over ? fmtOver(-remaining) : fmt(remaining)}</strong>
        </div>
      </div>

      <div className="presenter-progress">
        <span style={{ width: `${pct * 100}%` }} />
      </div>

      <div className="presenter-section">
        <h3>Talking points</h3>
        <ul>{slide.notes.map((n) => <li key={n}>{n}</li>)}</ul>
      </div>

      <div className="presenter-section">
        <h3>Say it like this</h3>
        <p className="presenter-say">{slide.say}</p>
      </div>

      <div className="presenter-section">
        <h3>Joke / story</h3>
        <p className="presenter-joke">{slide.joke}</p>
      </div>

      <div className="presenter-section">
        <h3>Cues</h3>
        <div className="presenter-cues">
          {slide.cues.map((c) => <span key={c}>{c}</span>)}
        </div>
      </div>

      <div className="presenter-foot">
        <div className="presenter-next">
          <span>Next</span>
          <b>{next ? next.title : 'Q&A'}</b>
        </div>
        <div className="presenter-actions">
          <button type="button" className="btn btn-ghost" onClick={onReset}>
            <IconReplay /> Reset timers <kbd>T</kbd>
          </button>
          <button type="button" className="btn btn-ghost" onClick={onSources}>
            <IconSource /> {sources.length} sources
          </button>
        </div>
        <p className="presenter-hint"><IconClock /> Session timer runs from the first slide. Slide countdown resets on every change.</p>
      </div>
    </motion.aside>
  );
}
