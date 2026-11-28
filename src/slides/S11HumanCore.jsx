import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import SlideShell, { Kicker, SourceNote } from '../components/SlideShell.jsx';
import SmartImage from '../components/SmartImage.jsx';
import { IconArrowRight } from '../components/Icons.jsx';

const PILLARS = [
  {
    id: 'accountability',
    title: 'Moral & Legal Accountability',
    short: 'Accountability',
    color: '#5ee7ff',
    ai: 'Draft the policy, summarize the risk, generate the incident report, propose the rollback.',
    but: 'It cannot sign the risk acceptance, testify under oath, or carry the consequence.',
    contract: 'A named human owns the outcome — and can be held to it.',
    market: 'Information security analysts +21% by 2035 (BLS). Someone must defend the system and answer for it.',
    sourceKey: 'blsSecurity',
  },
  {
    id: 'empathy',
    title: 'High-Trust Empathy & Negotiation',
    short: 'Empathy',
    color: '#ff5ccf',
    ai: 'Simulate a conversation, draft an apology, translate tone, summarize the room.',
    but: 'It cannot genuinely be trusted, build a relationship over years, or feel the stakes.',
    contract: 'Trust is earned by a person who shows up again tomorrow.',
    market: 'Tier-1 support is highly exposed (~70%). Complex escalation, negotiation and relationship ownership are not.',
    sourceKey: 'anthropicLabor',
  },
  {
    id: 'taste',
    title: 'Taste & Problem Selection',
    short: 'Taste',
    color: '#ffc857',
    ai: 'Generate 100 options, summarize feedback, optimize a metric, imitate a style.',
    but: 'It cannot choose what matters, what to refuse, or what the product should be.',
    contract: 'Taste is the scarce input when code and content become cheap.',
    market: 'Product ownership is a mixed hiring market, but the premium on judgment and domain context remains.',
    sourceKey: 'signalfire',
  },
  {
    id: 'execution',
    title: 'Real-World Execution',
    short: 'Execution',
    color: '#9dff8a',
    ai: 'Plan, simulate, coordinate, write the checklist, monitor the dashboard.',
    but: 'It cannot shake the hand, run the pilot, or be on site when the system fails.',
    contract: 'The last mile is physical, political and human.',
    market: 'Software developers +10% (BLS); systems architecture carries lower exposure and higher leverage.',
    sourceKey: 'blsDevelopers',
  },
];

export default function S11HumanCore({ engine, onNext, onSource }) {
  const [selected, setSelected] = useState(0);
  const [orbit, setOrbit] = useState(1);
  const pillar = PILLARS[selected];

  useEffect(() => {
    const onPlanet = (e) => setSelected(e.detail.index);
    window.addEventListener('scene:planet', onPlanet);
    return () => window.removeEventListener('scene:planet', onPlanet);
  }, []);

  useEffect(() => {
    engine?.setOrbitFocus?.(selected);
  }, [engine, selected]);

  useEffect(() => {
    engine?.setOrbitSpeed?.(orbit);
  }, [engine, orbit]);

  return (
    <SlideShell className="s-human" label="The unreplaceable human core: four orbital advantages">
      <div className="human-head">
        <div>
          <Kicker>ACT V · HUMAN–AI SYMBIOSIS</Kicker>
          <h2>AI can be brilliant.<br /><em>It cannot be accountable.</em></h2>
        </div>
        <p className="human-lede">
          Four advantages orbit the model. They are not soft skills. They are the parts of the
          work that require a person to sign, trust, choose and execute.
        </p>
      </div>

      <div className="human-grid">
        <div className="human-rail">
          <div className="human-rail-label">CLICK A PLANET</div>
          {PILLARS.map((p, i) => (
            <button
              type="button"
              key={p.id}
              className={`human-pillar${i === selected ? ' is-active' : ''}`}
              style={{ '--pillar': p.color }}
              onClick={() => setSelected(i)}
            >
              <span className="human-pillar-num">0{i + 1}</span>
              <span className="human-pillar-copy">
                <b>{p.title}</b>
                <small>{p.contract}</small>
              </span>
              <span className="human-pillar-dot" />
            </button>
          ))}

          <div className="human-rail-note">
            <span>THE PATTERN</span>
            <p>Each advantage is a place where a model can assist, but a person must remain in the loop.</p>
          </div>

          <div className="human-rail-equation">
            <span>TRUST =</span>
            <p>competence × honesty × time</p>
          </div>

          <div className="human-orbit-control">
            <label>
              <span>Orbit speed <b>{orbit.toFixed(1)}×</b></span>
              <input type="range" min="0" max="2.5" step="0.1" value={orbit} onChange={(e) => setOrbit(e.target.value === '0' ? 0.02 : +e.target.value)} />
            </label>
            <span className="human-orbit-hint">Slow it down to read. Speed it up for drama.</span>
          </div>
        </div>

        <div className="human-space" aria-hidden="true">
          <div className="human-space-ring r1" />
          <div className="human-space-ring r2" />
          <div className="human-space-ring r3" />
          <div className="human-space-ring r4" />
          <div className="human-space-core">HUMAN</div>
          <span className="human-space-hint">FOUR ADVANTAGES · ONE ORBIT</span>
        </div>

        <AnimatePresence mode="wait">
          <motion.article
            key={pillar.id}
            className="human-dossier"
            initial={{ opacity: 0, x: 26, filter: 'blur(8px)' }}
            animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, x: -18, filter: 'blur(8px)' }}
            transition={{ duration: 0.35 }}
            style={{ '--pillar': pillar.color }}
          >
            <div className="human-dossier-photo">
              <SmartImage
                src="/media/handshake.jpg"
                alt="A handshake in a high-trust negotiation"
                label={pillar.short}
                accent={pillar.color}
                imgClassName="human-dossier-img"
              />
              <span>{pillar.title}</span>
            </div>

            <div className="human-dossier-body">
              <span className="human-dossier-label">THE HUMAN CONTRACT</span>
              <h3>{pillar.title}</h3>
              <p className="human-contract">{pillar.contract}</p>

              <div className="human-ai-can">
                <span>AI CAN</span>
                <p>{pillar.ai}</p>
              </div>
              <div className="human-ai-but">
                <span>BUT</span>
                <p>{pillar.but}</p>
              </div>

              <div className="human-market">
                <span>MARKET SIGNAL</span>
                <p>{pillar.market}</p>
              </div>

              <SourceNote onClick={() => onSource(pillar.sourceKey)}>
                Evidence
              </SourceNote>

              <p className="human-dossier-note">The market pays for accountability, not for confidence.</p>

              <div className="human-dossier-stamp">
                <span>THE CONTRACT</span>
                <strong>0{selected + 1} / 04</strong>
                <p>If no human can sign it, it is not a product yet.</p>
              </div>
            </div>
          </motion.article>
        </AnimatePresence>
      </div>

      <div className="human-foot">
        <p><b>The moat is not typing faster.</b> It is owning outcomes that require a person.</p>
        <button type="button" className="text-link" onClick={onNext}>
          The verdict <IconArrowRight />
        </button>
      </div>
    </SlideShell>
  );
}
