import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import SlideShell, { Kicker } from '../components/SlideShell.jsx';
import { SLIDES, TOTAL_MINUTES } from '../data/deck.js';
import { IconArrowRight, IconSpark } from '../components/Icons.jsx';

const LINES = [
  { text: 'WILL AI', cls: 'l0' },
  { text: 'COMPLETELY', cls: 'l1' },
  { text: 'REPLACE', cls: 'l2' },
  { text: 'HUMANS?', cls: 'l3' },
];

export default function S01Question({ engine, onNext, onSources }) {
  const [poked, setPoked] = useState(false);

  const poke = () => {
    engine?.poke?.();
    setPoked(true);
  };

  return (
    <SlideShell className="s-question" label="Will AI completely replace humans?">
      <div className="q-grid">
        <div className="q-copy">
          <Kicker>PROLOGUE · THE CENTRAL QUESTION</Kicker>
          <h1 className="q-title" aria-label="Will AI completely replace humans?">
            {LINES.map((line, li) => (
              <span className={`q-line ${line.cls}`} key={line.text} aria-hidden="true">
                {[...line.text].map((ch, i) => (
                  <motion.span
                    key={`${li}-${i}`}
                    initial={{ y: '110%', rotateX: -70, opacity: 0 }}
                    animate={{ y: 0, rotateX: 0, opacity: 1 }}
                    transition={{
                      delay: 0.12 + li * 0.13 + i * 0.018,
                      duration: 0.85,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                  >
                    {ch === ' ' ? '\u00A0' : ch}
                  </motion.span>
                ))}
              </span>
            ))}
          </h1>
          <motion.p
            className="q-deck"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9, duration: 0.7 }}
          >
            Not a hot take. A structural read of the 2026 evidence — and a playbook for the
            people who intend to stay useful.
          </motion.p>

          <motion.div
            className="q-actions"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.05, duration: 0.6 }}
          >
            <button type="button" className="btn btn-primary btn-lg" onClick={poke}>
              <IconSpark /> Poke the singularity
            </button>
            <button type="button" className="btn btn-quiet" onClick={onNext}>
              Begin <IconArrowRight />
            </button>
          </motion.div>

          <AnimatePresence>
            {poked && (
              <motion.div
                className="q-signal"
                initial={{ opacity: 0, y: 8, filter: 'blur(8px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0 }}
              >
                Signal received. The answer is not a binary — it is a redistribution of tasks,
                leverage and accountability.
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="q-aside">
          <div className="q-readout">
            <span className="q-readout-label">CORE / STABLE</span>
            <strong>{SLIDES.length}</strong>
            <span>slides · {TOTAL_MINUTES.toFixed(1)} minutes · 2026 data</span>
          </div>
          <div className="q-tension">
            <span className="q-tension-label">THE TENSION</span>
            <div className="q-tension-row">
              <span>APOCALYPSE</span>
              <span className="q-tension-track"><i /></span>
              <span>STRUCTURAL SHIFT</span>
            </div>
            <p>Both headlines and labor data can be true at once. The useful question is where the task boundary moves.</p>
          </div>
          <button type="button" className="q-source" onClick={onSources}>
            Evidence drawer · <b>S</b>
          </button>
        </div>
      </div>

      <div className="q-ticker" aria-hidden="true">
        <div>
          <span>50% of entry-level white-collar roles at risk — Amodei</span>
          <span>~5% of tasks over 10 years — Acemoglu</span>
          <span>Software developers +10% · 2025–35 — BLS</span>
          <span>Entry-level tech hiring −65% — SignalFire</span>
          <span>Four scenarios for 2030 — Wharton</span>
          <span>50% of entry-level white-collar roles at risk — Amodei</span>
          <span>~5% of tasks over 10 years — Acemoglu</span>
          <span>Software developers +10% · 2025–35 — BLS</span>
          <span>Entry-level tech hiring −65% — SignalFire</span>
          <span>Four scenarios for 2030 — Wharton</span>
        </div>
      </div>
      <div className="q-hint">CLICK THE CORE · <b>→</b> TO BEGIN · <b>S</b> FOR SOURCES</div>
    </SlideShell>
  );
}
