import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import SlideShell, { Kicker, SourceNote } from '../components/SlideShell.jsx';
import { ROBOTS } from '../data/robotics.js';
import { SOURCES } from '../data/sources.js';
import { IconArrowRight, IconSpark } from '../components/Icons.jsx';

function RobotSchematic() {
  return (
    <svg className="robot-schematic" viewBox="0 0 800 400" aria-hidden="true">
      <g fill="none" stroke="#5ee7ff" strokeOpacity=".35" strokeWidth="1.2">
        <path d="M130 330V245M190 330V245M130 245h60v-72h-60zM142 173v-32h36v32M160 141v-22M160 119a16 16 0 1 0 0-32 16 16 0 0 0 0 32M130 196l-28 55M190 196l28 55" />
        <path d="M320 330V250M380 330V250M320 250h60v-78h-60zM332 172v-34h36v34M350 138v-24M350 114a16 16 0 1 0 0-32 16 16 0 0 0 0 32M320 198l-28 48M380 198l28 48" />
        <path d="M560 330h120M620 330V210l60-45 44 30-50 75M600 330a20 20 0 1 0 40 0 20 20 0 0 0-40 0M660 160l-20-35M700 190l35-10M700 190a18 18 0 1 0 0 36 18 18 0 0 0 0-36" />
      </g>
      <g fill="#ffc857" fillOpacity=".45">
        <circle cx="710" cy="208" r="3" />
        <circle cx="722" cy="200" r="2" />
        <circle cx="700" cy="198" r="2" />
      </g>
    </svg>
  );
}

export default function S10Robotics({ engine, onSource, onNext }) {
  const [active, setActive] = useState(0);
  const robot = ROBOTS[active];

  useEffect(() => {
    const onRobot = (e) => setActive(Math.max(0, Math.min(2, e.detail.index)));
    window.addEventListener('scene:robot', onRobot);
    return () => window.removeEventListener('scene:robot', onRobot);
  }, []);

  useEffect(() => {
    engine?.setRobotFocus?.(active);
  }, [engine, active]);

  return (
    <SlideShell className="s-robotics" label="The robot economy: humanoids, industrial automation and universal high income">
      <div className="robotics-head">
        <div>
          <Kicker>ACT V · THE PHYSICAL FRONTIER</Kicker>
          <h2>AI is getting a body.<br /><em>Work is the first thing it changes.</em></h2>
        </div>
        <p className="robotics-lede">
          Humanoids are moving from stage demos to supervised pilots. Industrial arms are already
          doing the dangerous work. The gap between the vision and the deployment is the actual
          investment thesis.
        </p>
      </div>

      <div className="robotics-grid">
        <div className="robot-bay">
          <div className="robot-bay-top">
            <span><IconSpark /> Custom 3D robot bay · live schematic</span>
            <span>Click a machine</span>
          </div>
          <div className="robot-bay-space">
            <RobotSchematic />
            <div className="robot-bay-caption">
              <span>CLICK THE 3D MACHINES</span>
              <b>Humanoids + industrial finishing</b>
            </div>
          </div>
          <div className="robot-labels" role="tablist" aria-label="Robot systems">
            {ROBOTS.slice(0, 3).map((r, i) => (
              <button
                type="button"
                key={r.id}
                role="tab"
                aria-selected={active === i}
                className={`robot-label${active === i ? ' is-active' : ''}`}
                style={{ '--tone': r.tone }}
                onClick={() => setActive(i)}
              >
                <span>0{i + 1}</span>
                <b>{r.short}</b>
                <small>{r.status}</small>
              </button>
            ))}
          </div>
        </div>

        <article className="robot-dossier">
          <div className="robot-tabs" role="tablist" aria-label="Robotics dossier">
            {ROBOTS.map((r, i) => (
              <button
                type="button"
                key={r.id}
                role="tab"
                aria-selected={active === i}
                className={active === i ? 'is-active' : ''}
                style={{ '--tone': r.tone }}
                onClick={() => setActive(i)}
              >
                <span>0{i + 1}</span>
                {r.short}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={robot.id}
              className="robot-detail"
              initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -8, filter: 'blur(6px)' }}
              transition={{ duration: 0.28 }}
              style={{ '--tone': robot.tone }}
            >
              <div className="robot-detail-top">
                <span>{robot.tab}</span>
                <span className="robot-status">{robot.status}</span>
              </div>
              <h3>{robot.title}</h3>
              <p className="robot-deck">{robot.deck}</p>
              <p className="robot-body">{robot.body}</p>

              <div className="robot-facts">
                {robot.facts.map(([label, value]) => (
                  <div key={label}>
                    <span>{label}</span>
                    <p>{value}</p>
                  </div>
                ))}
              </div>

              <blockquote className="robot-reality">“{robot.reality}”</blockquote>

              <div className="robot-sources">
                {robot.sourceKeys.map((key) => SOURCES[key] && (
                  <SourceNote key={key} onClick={() => onSource(key)}>{SOURCES[key].short}</SourceNote>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="robot-dossier-foot">
            <span>THE PHYSICAL AI STACK</span>
            <b>Perception · force control · supervision · accountability</b>
          </div>
        </article>
      </div>

      <div className="robotics-foot">
        <p><b>UHI is a distribution argument, not a robot.</b> Who owns the machines — and who funds the transition?</p>
        <button type="button" className="text-link" onClick={onNext}>
          See the footage <IconArrowRight />
        </button>
      </div>
    </SlideShell>
  );
}
