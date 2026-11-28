import React from 'react';
import { motion } from 'framer-motion';
import { SLIDES, TOTAL_LABEL } from '../data/deck.js';
import {
  IconArrowLeft,
  IconArrowRight,
  IconFullscreen,
  IconMap,
  IconPresenter,
  IconSource,
} from './Icons.jsx';

function ControlButton({ label, onClick, active, children }) {
  return (
    <button
      type="button"
      className={`hud-btn${active ? ' is-active' : ''}`}
      onClick={onClick}
      aria-label={label}
      title={label}
    >
      {children}
    </button>
  );
}

export default function HUD({
  index,
  onPrev,
  onNext,
  onMap,
  onPresenter,
  onSources,
  onFullscreen,
  presenter,
  overview,
  sources,
}) {
  const slide = SLIDES[index];
  return (
    <div className="hud" aria-label="Presentation controls">
      <div className="hud-top">
        <div className="hud-act">
          <span className="hud-live" />
          <span>{slide.act}</span>
        </div>
        <div className="hud-brand">
          <span className="hud-brand-mark">FT</span>
          <span className="hud-brand-text">FUTURE TALK <em>2026</em></span>
          <span className="hud-slide-count">{slide.n} / {String(SLIDES.length).padStart(2, '0')}</span>
        </div>
      </div>

      <div className="hud-bottom">
        <div className="hud-progress">
          <div className="hud-dots" role="tablist" aria-label="Slides">
            {SLIDES.map((s, i) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`${s.n} — ${s.title}`}
                title={`${s.n} · ${s.title} · ${s.dur.toFixed(1)} min`}
                className={`hud-dot${i === index ? ' is-active' : ''}${i < index ? ' is-past' : ''}`}
                onClick={() => window.dispatchEvent(new CustomEvent('deck:go', { detail: i }))}
              >
                <span>{s.n}</span>
              </button>
            ))}
          </div>
          <div className="hud-meta">
            <span className="hud-time">{TOTAL_LABEL}</span>
            <span className="hud-divider" />
            <span>{slide.actShort}</span>
            <span className="hud-kbd">← →</span>
          </div>
        </div>

        <div className="hud-controls">
          <ControlButton label="Previous slide (←)" onClick={onPrev}>
            <IconArrowLeft />
          </ControlButton>
          <ControlButton label="Next slide (→ or Space)" onClick={onNext}>
            <IconArrowRight />
          </ControlButton>
          <span className="hud-control-divider" />
          <ControlButton label="Bird's-eye map (O)" onClick={onMap} active={overview}>
            <IconMap />
          </ControlButton>
          <ControlButton label="Presenter mode (P)" onClick={onPresenter} active={presenter}>
            <IconPresenter />
          </ControlButton>
          <ControlButton label="Sources (S)" onClick={onSources} active={sources}>
            <IconSource />
          </ControlButton>
          <ControlButton label="Fullscreen (F)" onClick={onFullscreen}>
            <IconFullscreen />
          </ControlButton>
        </div>
      </div>

      <motion.div
        className="hud-progress-line"
        initial={false}
        animate={{ width: `${((index + 1) / SLIDES.length) * 100}%` }}
        transition={{ type: 'spring', stiffness: 90, damping: 20 }}
      />
    </div>
  );
}
