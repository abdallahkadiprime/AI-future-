import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import SlideShell, { Kicker, SourceNote } from '../components/SlideShell.jsx';
import SmartImage from '../components/SmartImage.jsx';
import { OCCUPATIONS, QUADRANTS, MATRIX_NOTES } from '../data/labor.js';
import { SOURCES } from '../data/sources.js';
import { IconArrowRight, IconCheck } from '../components/Icons.jsx';

const xPos = (exposure) => 6 + exposure * 0.88;
const yPos = (growth) => 8 + ((40 - growth) / 70) * 80;
const TICKS = [-30, -20, -10, 0, 10, 20, 30, 40];

export default function S04Matrix({ onSource, onNext }) {
  const [selectedId, setSelectedId] = useState('code-spec');
  const [mode, setMode] = useState('2d');
  const [measuredOnly, setMeasuredOnly] = useState(false);

  const visible = useMemo(
    () => OCCUPATIONS.filter((o) => (measuredOnly ? o.measured : true)),
    [measuredOnly]
  );
  const selected = OCCUPATIONS.find((o) => o.id === selectedId) || OCCUPATIONS[0];
  const measuredCount = OCCUPATIONS.filter((o) => o.measured).length;

  useEffect(() => {
    if (!measuredOnly || selected.measured) return;
    const firstMeasured = OCCUPATIONS.find((o) => o.measured);
    if (firstMeasured) setSelectedId(firstMeasured.id);
  }, [measuredOnly, selected.measured]);

  return (
    <SlideShell className="s-matrix" label="The 2026 labor and AI exposure matrix">
      <div className="matrix-head">
        <div>
          <Kicker>ACT II · LABOR REALITY</Kicker>
          <h2>Exposed does not<br /><em>mean gone.</em></h2>
        </div>
        <div className="matrix-lede">
          <p>
            Two axes: how much of the work AI is <b>actually observed doing</b>, and what the
            U.S. Bureau of Labor Statistics projects for the occupation through 2035.
          </p>
          <div className="matrix-controls">
            <div className="segmented" role="group" aria-label="Chart view">
              <button type="button" className={mode === '2d' ? 'is-active' : ''} onClick={() => setMode('2d')}>2D map</button>
              <button type="button" className={mode === '3d' ? 'is-active' : ''} onClick={() => setMode('3d')}>3D field</button>
            </div>
            <button
              type="button"
              className={`measured-toggle${measuredOnly ? ' is-active' : ''}`}
              onClick={() => setMeasuredOnly((v) => !v)}
              aria-pressed={measuredOnly}
            >
              <span className="toggle-box">{measuredOnly && <IconCheck />}</span>
              Measured only
              <small>{measuredCount} measured · {OCCUPATIONS.length - measuredCount} composite</small>
            </button>
          </div>
        </div>
      </div>

      <div className="matrix-grid">
        <div className={`matrix-plot${mode === '3d' ? ' is-3d' : ''}`}>
          <div className="matrix-y-title">2025–35 PROJECTED GROWTH →</div>
          <div className="matrix-plot-inner">
            {TICKS.map((tick) => (
              <div key={tick} className="matrix-hgrid" style={{ top: `${yPos(tick)}%` }}>
                <span>{tick > 0 ? `+${tick}%` : `${tick}%`}</span>
              </div>
            ))}
            {[0, 20, 40, 60, 80, 100].map((tick) => (
              <div key={tick} className="matrix-vgrid" style={{ left: `${xPos(tick)}%` }}>
                <span>{tick}%</span>
              </div>
            ))}
            <div className="matrix-split-h" style={{ top: `${yPos(0)}%` }} />
            <div className="matrix-split-v" style={{ left: `${xPos(55)}%` }} />

            <span className="matrix-quad q-insulated">INSULATED &amp; GROWING</span>
            <span className="matrix-quad q-augmented">AUGMENTED &amp; GROWING</span>
            <span className="matrix-quad q-niche">NICHE / DECLINING</span>
            <span className="matrix-quad q-automated">AUTOMATED &amp; SHRINKING</span>

            {visible.map((occ) => {
              const selectedNow = occ.id === selectedId;
              return (
                <button
                  type="button"
                  key={occ.id}
                  className={`matrix-dot${selectedNow ? ' is-active' : ''}${occ.measured ? ' is-measured' : ''}`}
                  style={{
                    left: `${xPos(occ.exposure)}%`,
                    top: `${yPos(occ.growth)}%`,
                    '--dot': occ.tone,
                    '--z': `${Math.round(occ.exposure * 0.55)}px`,
                  }}
                  onClick={() => setSelectedId(occ.id)}
                  aria-label={`${occ.label}: ${occ.exposure}% exposure, ${occ.growth}% growth`}
                >
                  <span className="matrix-dot-core" />
                  <span className={`matrix-dot-label${['data-entry', 'systems'].includes(occ.id) ? ' is-left' : ''}`}>
                    {occ.short}
                    {occ.measured && <i aria-label="measured">●</i>}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="matrix-x-title">AI TASK EXPOSURE →</div>
          <div className="matrix-axis-note">Hover or click a dot. Composite scores are labeled; measured scores come from Anthropic’s observed-exposure study.</div>
        </div>

        <AnimatePresence mode="wait">
          <motion.aside
            key={selected.id}
            className="matrix-detail"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3 }}
            style={{ '--dot': selected.tone }}
          >
            <div className="matrix-photo">
              <SmartImage
                src="/media/meeting.jpg"
                fallbacks={['/media/team.jpg']}
                alt="A small product team working through a system design"
                label="The ladder is breaking"
                accent={selected.tone}
                imgClassName="matrix-photo-img"
              />
              <span className="matrix-photo-caption">THE LADDER, NOT THE PROFESSION, IS WHAT’S BREAKING.</span>
            </div>

            <div className="matrix-detail-body">
              <div className="matrix-detail-top">
                <span className={`evidence-badge${selected.measured ? ' is-measured' : ''}`}>
                  {selected.measured ? 'MEASURED' : 'COMPOSITE'}
                </span>
                <span className="matrix-detail-count">{visible.length} roles shown</span>
              </div>
              <h3>{selected.label}</h3>
              <div className="matrix-stats">
                <div>
                  <span>AI exposure</span>
                  <b>{selected.exposure}%</b>
                  <i style={{ width: `${selected.exposure}%` }} />
                </div>
                <div>
                  <span>2025–35 growth</span>
                  <b className={selected.growth < 0 ? 'is-neg' : 'is-pos'}>
                    {selected.growth > 0 ? '+' : ''}{selected.growth}%
                  </b>
                  <i style={{ width: `${Math.min(100, Math.abs(selected.growth) * 3)}%` }} />
                </div>
              </div>
              <p className="matrix-evidence">{selected.evidence}</p>
              <p className="matrix-detail-copy">{selected.detail}</p>
              <div className="matrix-detail-sources">
                {selected.sourceKeys.map((key) => SOURCES[key] && (
                  <SourceNote key={key} onClick={() => onSource(key)}>
                    {SOURCES[key].short}
                  </SourceNote>
                ))}
              </div>

              <p className="matrix-move">
                <b>The move:</b> shift from writing the specified layer to owning the ambiguous layer.
              </p>
            </div>
          </motion.aside>
        </AnimatePresence>
      </div>

      <div className="matrix-caution">
        <div>
          <span className="caution-label">THE CAUTION</span>
          <p>{MATRIX_NOTES.caution}</p>
        </div>
        <div className="matrix-legend">
          <span><i className="legend-dot is-measured" /> Measured exposure</span>
          <span><i className="legend-dot" /> Composite estimate</span>
          <span><i className="legend-line" /> Quadrant split at 55% exposure / 0% growth</span>
        </div>
        <button type="button" className="text-link" onClick={onNext}>
          What AI actually executes <IconArrowRight />
        </button>
      </div>
    </SlideShell>
  );
}
