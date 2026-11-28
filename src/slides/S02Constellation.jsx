import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import SlideShell, { Kicker } from '../components/SlideShell.jsx';
import { ACTS, SLIDES } from '../data/deck.js';
import { IconArrowRight, IconMap } from '../components/Icons.jsx';

export default function S02Constellation({ onGo, onMap, onSources }) {
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    const onNode = (e) => setSelected(e.detail.index);
    window.addEventListener('scene:node', onNode);
    return () => window.removeEventListener('scene:node', onNode);
  }, []);

  const act = ACTS[selected];
  const slide = SLIDES[act.slide];

  return (
    <SlideShell className="s-constellation" label="Five acts: the executive roadmap">
      <div className="constellation-grid">
        <div className="constellation-copy">
          <Kicker>PROLOGUE · THE EXECUTIVE ROADMAP</Kicker>
          <h2>Five acts.<br /><em>One question.</em></h2>
          <p className="slide-lede">
            This is not a tour of tools. It is a sequence of lenses: what the frontier says,
            what the labor data shows, which futures are plausible, how builders act, and what
            remains irreducibly human.
          </p>

          <div className="act-rail" role="tablist" aria-label="Acts of the talk">
            {ACTS.map((a, i) => (
              <button
                key={a.id}
                type="button"
                role="tab"
                aria-selected={i === selected}
                className={`act-rail-item${i === selected ? ' is-active' : ''}`}
                style={{ '--act-color': a.color }}
                onClick={() => setSelected(i)}
              >
                <span className="act-rail-index">{String(i + 1).padStart(2, '0')}</span>
                <span className="act-rail-label">{a.label}</span>
                <span className="act-rail-line" />
              </button>
            ))}
          </div>

          <div className="constellation-actions">
            <button type="button" className="btn btn-primary" onClick={() => onGo(act.slide)}>
              Jump to {act.short} <IconArrowRight />
            </button>
            <button type="button" className="btn btn-quiet" onClick={onMap}>
              <IconMap /> Bird’s-eye <kbd>O</kbd>
            </button>
          </div>
        </div>

        <div className="constellation-aside">
          <div className="constellation-hint">
            <span className="pulse-dot" /> CLICK A STAR · DRAG TO ROTATE
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={act.id}
              className="act-inspector"
              initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -12, filter: 'blur(6px)' }}
              transition={{ duration: 0.35 }}
              style={{ '--act-color': act.color }}
            >
              <div className="act-inspector-top">
                <span>{act.label}</span>
                <span>{slide.n} / {String(SLIDES.length).padStart(2, '0')}</span>
              </div>
              <h3>{slide.title}</h3>
              <p>{act.blurb}</p>
              <div className="act-inspector-meta">
                <span>{slide.dur.toFixed(1)} min</span>
                <span>{slide.actShort}</span>
              </div>
              <button type="button" className="text-link" onClick={() => onGo(act.slide)}>
                Open this act <IconArrowRight />
              </button>
            </motion.div>
          </AnimatePresence>

          <div className="constellation-note">
            <b>The through-line</b>
            <span>Not “will AI replace humans?” but “which tasks are being repriced, and who owns the outcome?”</span>
          </div>

          <button type="button" className="source-note constellation-source" onClick={onSources}>
            Sources &amp; credits <span aria-hidden="true">↗</span>
          </button>
        </div>
      </div>
    </SlideShell>
  );
}
