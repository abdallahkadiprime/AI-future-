import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import SlideShell, { Kicker, SourceNote } from '../components/SlideShell.jsx';
import SmartImage from '../components/SmartImage.jsx';
import { SPEAKERS } from '../data/speakers.js';
import { SOURCES } from '../data/sources.js';
import { IconArrowRight } from '../components/Icons.jsx';

const HORIZON_START = 2026;
const HORIZON_END = 2040;

const pinX = (speaker) =>
  10 + ((speaker.horizon - HORIZON_START) / (HORIZON_END - HORIZON_START)) * 80 + (speaker.pin?.dx || 0);
const pinY = (speaker) =>
  12 + ((100 - speaker.displacement) / 100) * 76 + (speaker.pin?.dy || 0);

export default function S03Voices({ onSource, onNext }) {
  const [activeId, setActiveId] = useState('amodei');
  const active = SPEAKERS.find((s) => s.id === activeId) || SPEAKERS[0];
  const source = SOURCES[active.sourceKey];
  const secondary = SOURCES[active.secondarySourceKey];

  return (
    <SlideShell className="s-voices" label="Voices at the frontier: timeline and stance spectrum">
      <div className="voices-head">
        <div>
          <Kicker>ACT I · EXECUTIVE FORECAST</Kicker>
          <h2>Seven people.<br /><em>Seven different futures.</em></h2>
        </div>
        <p className="voices-lede">
          The disagreement is not whether AI changes work. It is <b>where the ladder breaks</b>,
          how fast diffusion reaches the economy, and whether new tasks absorb the displaced.
          Click a portrait to inspect the evidence.
        </p>
      </div>

      <div className="voices-grid">
        <div className="spectrum-wrap">
          <div className="spectrum">
            <div className="spectrum-y-label">REPLACEMENT EMPHASIS →</div>
            <div className="spectrum-grid">
              <div className="spectrum-band" style={{ left: '28%', width: '30%' }}>
                <span>2028–32 · THE FRAGILE WINDOW</span>
              </div>
              <div className="spectrum-hline" style={{ top: '33%' }} />
              <div className="spectrum-hline" style={{ top: '66%' }} />
              <div className="spectrum-vline" style={{ left: '50%' }} />
              <span className="spectrum-quarter q1">AGENTS AT WORK</span>
              <span className="spectrum-quarter q2">SYSTEMS SHIFT</span>
              <span className="spectrum-quarter q3">SLOW DIFFUSION</span>
              <span className="spectrum-quarter q4">CIVILIZATIONAL RISK</span>

              {SPEAKERS.map((s) => (
                <button
                  type="button"
                  key={s.id}
                  className={`speaker-pin${s.id === activeId ? ' is-active' : ''}`}
                  data-speaker={s.id}
                  style={{ left: `${pinX(s)}%`, top: `${pinY(s)}%`, '--pin': s.accent }}
                  onClick={() => setActiveId(s.id)}
                  aria-label={`Inspect ${s.name}`}
                >
                  <span className="speaker-pin-dot" />
                  <span className="speaker-pin-portrait">
                    <SmartImage
                      src={s.portrait}
                      alt={s.name}
                      label={s.short}
                      initials={s.name.split(' ').map((x) => x[0]).join('')}
                      accent={s.accent}
                      loading="eager"
                    />
                  </span>
                  <span className="speaker-pin-name">{s.short}</span>
                  <span className="speaker-pin-horizon">{s.horizonLabel}</span>
                </button>
              ))}
            </div>
            <div className="spectrum-x-label">PREDICTED HORIZON → 2026 — 2040</div>
            <div className="spectrum-axis-note">Vertical axis is emphasis, not a point forecast.</div>
          </div>

          <div className="spectrum-key">
            <span><i className="key-dot" /> Click a portrait</span>
            <span>Portrait placement = stated horizon × replacement emphasis</span>
            <span>Sources in the evidence drawer</span>
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.article
            key={active.id}
            className="voice-dossier"
            initial={{ opacity: 0, x: 22, filter: 'blur(8px)' }}
            animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, x: -14, filter: 'blur(8px)' }}
            transition={{ duration: 0.35 }}
            style={{ '--dossier': active.accent }}
          >
            <div className="dossier-top">
              <SmartImage
                src={active.portrait}
                alt={active.name}
                label={active.short}
                initials={active.name.split(' ').map((x) => x[0]).join('')}
                accent={active.accent}
                loading="eager"
                imgClassName="dossier-img"
              />
              <div>
                <span className="dossier-role">{active.role}</span>
                <h3>{active.name}</h3>
                <span className="dossier-org">{active.org}</span>
              </div>
            </div>

            <blockquote className="dossier-quote">“{active.quote}”</blockquote>
            <p className="dossier-context">{active.quoteContext}</p>

            <div className="dossier-metrics">
              <div>
                <span>Horizon</span>
                <b>{active.horizonLabel}</b>
                <i style={{ width: `${((active.horizon - 2026) / 14) * 100}%` }} />
              </div>
              <div>
                <span>Replacement emphasis</span>
                <b>{active.displacement} / 100</b>
                <i style={{ width: `${active.displacement}%` }} />
              </div>
            </div>

            <div className="dossier-readable">
              <div>
                <span className="readable-label">GETS RIGHT</span>
                <p>{active.getsRight}</p>
              </div>
              <div>
                <span className="readable-label">MISSES</span>
                <p>{active.getsWrong}</p>
              </div>
            </div>

            <div className="dossier-builder">
              <span>BUILDER READ</span>
              <p>{active.builderRead}</p>
            </div>

            <div className="dossier-sources">
              {source && (
                <SourceNote onClick={() => onSource(active.sourceKey)}>
                  {source.short}
                </SourceNote>
              )}
              {secondary && (
                <SourceNote onClick={() => onSource(active.secondarySourceKey)}>
                  {secondary.short}
                </SourceNote>
              )}
            </div>
          </motion.article>
        </AnimatePresence>
      </div>

      <div className="voices-consensus">
        <div>
          <span className="consensus-label">CONSENSUS</span>
          <p>All seven agree the task bundle is changing. None of them says “nothing happens.”</p>
        </div>
        <div>
          <span className="consensus-label">DIVERGENCE</span>
          <p>Speed of diffusion, the shape of new tasks, and whether institutions can absorb the shock.</p>
        </div>
        <button type="button" className="text-link" onClick={onNext}>
          Next: the labor matrix <IconArrowRight />
        </button>
      </div>
    </SlideShell>
  );
}
