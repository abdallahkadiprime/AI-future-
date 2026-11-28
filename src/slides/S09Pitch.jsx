import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import SlideShell, { Kicker, SourceNote } from '../components/SlideShell.jsx';
import SmartImage from '../components/SmartImage.jsx';
import { IconArrowRight, IconPlay, IconReplay } from '../components/Icons.jsx';

const STEPS = [
  {
    id: 'hook',
    label: 'Hook',
    seconds: 5,
    weak: 'Hello, today I will present my project.',
    win: 'Raise your hand if you’ve missed a deadline you knew about.',
    note: 'Open with a moment the audience recognises. Earn the next 55 seconds.',
  },
  {
    id: 'pain',
    label: 'Quantified Pain',
    seconds: 10,
    weak: 'The project solves a problem in time management.',
    win: 'Deadlines live in five apps and three group chats. Nobody checks all eight.',
    note: 'Name the pain in the audience’s words. Quantify the cost if you can.',
  },
  {
    id: 'demo',
    label: 'Live Demo',
    seconds: 20,
    weak: 'Here is the architecture diagram.',
    win: 'Watch: I forward a syllabus. In ten seconds it lists every due date and pings me the night before.',
    note: 'Show it working. Diagrams come after. The demo is the argument.',
  },
  {
    id: 'proof',
    label: 'Real Traction',
    seconds: 15,
    weak: 'It has many features.',
    win: '[Your real number] classmates used it this term. Here is what one of them said.',
    note: 'Evidence beats adjectives. Use only real numbers. Never invent proof.',
  },
  {
    id: 'ask',
    label: 'Clear Ask',
    seconds: 10,
    weak: 'Thank you, any questions?',
    win: 'I need two more classes to test it next week. Who’s in?',
    note: 'End with a specific request. “Any questions?” is not an ask.',
  },
];

const startAt = [0, 5, 15, 35, 50];

export default function S09Pitch({ engine, onNext, onSource }) {
  const [mode, setMode] = useState('winning');
  const [focus, setFocus] = useState(0);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const started = useRef(0);
  const timer = useRef(null);

  useEffect(() => {
    engine?.setPitchMode?.(mode);
  }, [engine, mode]);

  useEffect(() => {
    if (!running) return;
    started.current = performance.now();
    timer.current = window.setInterval(() => {
      const secs = Math.min(60, (performance.now() - started.current) / 1000);
      setElapsed(secs);
      if (secs >= 60) {
        window.clearInterval(timer.current);
        setRunning(false);
      }
    }, 80);
    return () => window.clearInterval(timer.current);
  }, [running]);

  const activeIndex = useMemo(() => {
    if (!running && elapsed === 0) return focus;
    let idx = 0;
    for (let i = 0; i < startAt.length; i++) if (elapsed >= startAt[i]) idx = i;
    return idx;
  }, [elapsed, running, focus]);

  const displayIndex = running || elapsed > 0 ? activeIndex : focus;
  const step = STEPS[displayIndex];
  const pct = Math.min(1, elapsed / 60);

  const run = () => {
    setElapsed(0);
    setFocus(0);
    setRunning(true);
  };

  const reset = () => {
    window.clearInterval(timer.current);
    setRunning(false);
    setElapsed(0);
    setFocus(0);
  };

  return (
    <SlideShell className="s-pitch" label="The 60-second pitch lab">
      <div className="pitch-head">
        <div>
          <Kicker>ACT IV · BUILDER MINDSET</Kicker>
          <h2>A pitch is a demo<br /><em>with a point of view.</em></h2>
        </div>
        <p className="pitch-lede">
          Five beats, sixty seconds. The weak version describes the technology. The winning
          version describes a person who is no longer annoyed.
        </p>
      </div>

      <div className="pitch-grid">
        <div className="pitch-rail">
          <div className="pitch-rail-label">THE 5-BEAT ARC</div>
          {STEPS.map((s, i) => (
            <button
              type="button"
              key={s.id}
              className={`pitch-step${i === displayIndex ? ' is-active' : ''}${elapsed >= startAt[i] && elapsed > 0 ? ' is-past' : ''}`}
              onClick={() => { setRunning(false); setElapsed(0); setFocus(i); }}
            >
              <span className="pitch-step-num">{String(i + 1).padStart(2, '0')}</span>
              <span className="pitch-step-copy">
                <b>{s.label}</b>
                <small>{s.seconds}s</small>
              </span>
              <span className="pitch-step-bar"><i style={{ width: i === displayIndex ? '100%' : elapsed >= startAt[i] && elapsed > 0 ? '100%' : '0%' }} /></span>
            </button>
          ))}

          <div className="pitch-rail-cue">
            <span>THE ONE THING</span>
            <p>Make the audience see the person who is no longer annoyed.</p>
          </div>

          <div className="pitch-timer">
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <circle className="pitch-timer-bg" cx="60" cy="60" r="50" />
              <circle className="pitch-timer-fg" cx="60" cy="60" r="50" strokeDasharray="314" strokeDashoffset={314 - pct * 314} />
            </svg>
            <div>
              <strong>{String(Math.max(0, Math.ceil(60 - elapsed))).padStart(2, '0')}</strong>
              <span>SECONDS</span>
            </div>
          </div>
          <div className="pitch-timer-actions">
            <button type="button" className="btn btn-primary" onClick={run}>
              <IconPlay /> Run the 60s
            </button>
            <button type="button" className="btn btn-quiet" onClick={reset} aria-label="Reset pitch timer">
              <IconReplay />
            </button>
          </div>
        </div>

        <div className="pitch-stage">
          <div className="pitch-watermark" aria-hidden="true">60</div>
          <SmartImage
            src="/media/conference.jpg"
            alt="Founder pitching on a conference stage"
            label="The pitch stage"
            accent="#5ee7ff"
            className="pitch-bg"
            imgClassName="pitch-bg-img"
          />
          <div className="pitch-shade" />

          <div className="pitch-stage-top">
            <span>BEAT {String(displayIndex + 1).padStart(2, '0')} / 05 · {step.seconds} SECONDS</span>
            <div className="segmented" role="group" aria-label="Pitch quality">
              <button type="button" className={mode === 'weak' ? 'is-active is-weak' : ''} onClick={() => setMode('weak')}>Weak technical</button>
              <button type="button" className={mode === 'winning' ? 'is-active' : ''} onClick={() => setMode('winning')}>Winning outcome</button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${step.id}-${mode}`}
              className={`pitch-script ${mode}`}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3 }}
            >
              <span className="pitch-script-label">{mode === 'weak' ? 'WEAK · WHAT NOT TO SAY' : 'WINNING · WHAT TO SAY'}</span>
              <blockquote>{mode === 'weak' ? `“${step.weak}”` : `“${step.win}”`}</blockquote>
              <p>{step.note}</p>
            </motion.div>
          </AnimatePresence>

          <div className="pitch-audience">
            <span>WHAT THEY SHOULD FEEL</span>
            <p>Recognition → tension → relief → belief → a reason to act.</p>
          </div>

          <div className={`pitch-phone${step.id === 'demo' ? ' is-visible' : ''}`} aria-hidden={step.id !== 'demo'}>
            <div className="phone-notch" />
            <div className="phone-screen">
              <span className="phone-time">MON 09:41</span>
              <div className="phone-notification">
                <b>Deadline bot</b>
                <span>{mode === 'winning' ? '7 deadlines found. Next: CS essay, Thu 23:59.' : 'TODO: read the architecture diagram.'}</span>
              </div>
              <div className="phone-row" />
              <div className="phone-row short" />
              <div className="phone-row" />
            </div>
          </div>

          <div className="pitch-runbar" aria-hidden="true">
            {STEPS.map((s, i) => (
              <div key={s.id} className={`pitch-runstep${i <= displayIndex ? ' is-on' : ''}`} style={{ flex: s.seconds }}>
                <i />
                <span>{s.label}</span>
              </div>
            ))}
          </div>

          <div className="pitch-stage-foot">
            <span><b>Rule:</b> demo before diagram · proof before adjectives · a specific ask before “any questions?”</span>
            <SourceNote onClick={() => onSource('video')}>Lattice reference</SourceNote>
          </div>
        </div>
      </div>

      <div className="pitch-foot">
        <p><b>Never invent proof.</b> “[Your real number]” is a placeholder. Replace it or leave it out.</p>
        <button type="button" className="text-link" onClick={onNext}>
          The human core <IconArrowRight />
        </button>
      </div>
    </SlideShell>
  );
}
