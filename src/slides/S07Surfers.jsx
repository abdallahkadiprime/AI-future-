import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import SlideShell, { Kicker, SourceNote } from '../components/SlideShell.jsx';
import SmartImage from '../components/SmartImage.jsx';
import { IconArrowRight, IconPlay, IconPause } from '../components/Icons.jsx';

const CHARACTERS = [
  {
    id: 'internships',
    color: '#2f6bff',
    mouth: 'M48 50 Q60 60 72 50',
    quote: 'Five internships. I forget which one had Kubernetes.',
    name: 'The classmate with 5 internships',
    tag: 'Visible reps compound.',
  },
  {
    id: 'indie',
    color: '#ff4fd8',
    mouth: 'M48 50 Q60 62 72 50',
    quote: 'Built it Saturday. A few strangers pay $50 a month.',
    name: 'The weekend $50/mo indie builder',
    tag: 'Shipping beats perfecting.',
  },
  {
    id: 'syntax',
    color: '#27e1ff',
    mouth: 'M50 52 L70 52',
    quote: 'That’s a tab, not two spaces.',
    name: 'The syntax perfectionist',
    tag: 'AI writes syntax. Taste and ownership stay.',
  },
];

function Guy({ color, mouth }) {
  return (
    <svg viewBox="0 0 120 140" aria-hidden="true">
      <circle cx="60" cy="40" r="26" fill="#ffd7b0" />
      <rect x="30" y="68" width="60" height="62" rx="22" fill={color} />
      <circle cx="50" cy="38" r="3" fill="#10162b" />
      <circle cx="70" cy="38" r="3" fill="#10162b" />
      <path d={mouth} stroke="#10162b" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M44 28 Q50 22 56 26" stroke="#10162b" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M64 26 Q70 22 76 28" stroke="#10162b" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export default function S07Surfers({ engine, onNext, onSource }) {
  const [mode, setMode] = useState('spectator');
  const [speed, setSpeed] = useState(1);
  const [energy, setEnergy] = useState(1);
  const [skill, setSkill] = useState(12);
  const [watching, setWatching] = useState(10);
  const [activeChar, setActiveChar] = useState('indie');
  const timerRef = useRef(null);

  useEffect(() => {
    engine?.setWave?.(mode);
    engine?.setWaveParams?.({ speed, energy });
  }, [engine, mode, speed, energy]);

  useEffect(() => {
    window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      if (mode === 'surfer') {
        setSkill((v) => Math.min(100, v + 1.4 * energy * speed));
        setWatching((v) => Math.max(0, v - 0.2));
      } else {
        setWatching((v) => Math.min(100, v + 1.3));
        setSkill((v) => Math.max(0, v - 0.12));
      }
    }, 240);
    return () => window.clearInterval(timerRef.current);
  }, [mode, speed, energy]);

  return (
    <SlideShell className="s-surfers" label="Spectators versus surfers: the mindset shift">
      <div className="surfers-head">
        <div>
          <Kicker>ACT IV · BUILDER MINDSET</Kicker>
          <h2>The wave doesn’t care<br /><em>about your planning doc.</em></h2>
        </div>
        <p className="surfers-lede">
          The difference is not talent. It is relationship to the wave. One group waits for
          permission; the other builds a board, paddles out, and learns in public.
        </p>
      </div>

      <div className="surfers-grid">
        <div className="comic-strip">
          <SmartImage
            src="/media/surf.jpg"
            alt="Ocean wave breaking"
            label="The wave"
            accent="#5ee7ff"
            className="comic-bg"
            imgClassName="comic-bg-img"
          />
          <div className="comic-shade" />
          <div className="comic-label">REFERENCE · LATTICE · “THE ART OF WINNING IN TECH”</div>
          {CHARACTERS.map((c, i) => (
            <button
              type="button"
              key={c.id}
              className={`character${activeChar === c.id ? ' is-active' : ''}${i === 1 ? ' is-offset' : ''}`}
              style={{ '--char': c.color }}
              onClick={() => setActiveChar(c.id)}
              aria-pressed={activeChar === c.id}
            >
              <Guy color={c.color} mouth={c.mouth} />
              <div className="character-copy">
                <div className="bubble">{c.quote}</div>
                <b>{c.name}</b>
                <span className="character-tag">{c.tag}</span>
              </div>
            </button>
          ))}
          <div className="comic-caption">Three relationships to the same wave. Only one of them compounds.</div>
        </div>

        <div className="wave-console">
          <div className="console-top">
            <span className="console-label">LIVE WAVE SIMULATOR</span>
            <span className={`console-status ${mode}`}>{mode}</span>
          </div>

          <div className="mode-switch" role="group" aria-label="Wave mode">
            <button
              type="button"
              className={mode === 'spectator' ? 'is-active' : ''}
              onClick={() => setMode('spectator')}
            >
              <IconPause /> Spectator
            </button>
            <button
              type="button"
              className={mode === 'surfer' ? 'is-active' : ''}
              onClick={() => setMode('surfer')}
            >
              <IconPlay /> Surfer
            </button>
          </div>

          <p className="console-copy">
            {mode === 'spectator'
              ? 'Frozen wave. Calm camera. Great snacks. This is what most of us do while we plan.'
              : 'The ocean moves, the camera speeds up, and the skill meter climbs. The board is a weekend project.'}
          </p>

          <div className="console-sliders">
            <label>
              <span>Wave speed <b>{speed.toFixed(1)}×</b></span>
              <input type="range" min="0.5" max="2.5" step="0.1" value={speed} onChange={(e) => setSpeed(+e.target.value)} />
            </label>
            <label>
              <span>Energy <b>{energy.toFixed(1)}×</b></span>
              <input type="range" min="0.5" max="2.5" step="0.1" value={energy} onChange={(e) => setEnergy(+e.target.value)} />
            </label>
          </div>

          <div className="meter-block">
            <div className="meter-row"><span>Skill gained</span><b>{Math.round(skill)}%</b></div>
            <div className="meter"><i style={{ width: `${skill}%` }} /></div>
            <div className="meter-row"><span>Just watched</span><b>{Math.round(watching)}%</b></div>
            <div className="meter meter-pink"><i style={{ width: `${watching}%` }} /></div>
          </div>

          <div className="wave-mini" aria-hidden="true">
            <svg viewBox="0 0 320 90">
              <path className="mini-grid" d="M0 45h320M80 0v90M160 0v90M240 0v90" />
              <motion.path
                className={`mini-wave ${mode}`}
                d="M0 54 C 40 10, 70 10, 100 48 S 150 86, 190 46 S 250 12, 320 46"
                animate={{
                  d: mode === 'surfer'
                    ? [
                        'M0 54 C 40 10, 70 10, 100 48 S 150 86, 190 46 S 250 12, 320 46',
                        'M0 48 C 40 82, 70 14, 100 52 S 150 8, 190 54 S 250 86, 320 42',
                        'M0 54 C 40 10, 70 10, 100 48 S 150 86, 190 46 S 250 12, 320 46',
                      ]
                    : 'M0 54 C 40 10, 70 10, 100 48 S 150 86, 190 46 S 250 12, 320 46',
                }}
                transition={{ duration: mode === 'surfer' ? 2.2 : 0.4, repeat: mode === 'surfer' ? Infinity : 0, ease: 'easeInOut' }}
              />
              <circle className={`mini-surfer ${mode}`} cx={mode === 'surfer' ? 252 : 26} cy={mode === 'surfer' ? 30 : 57} r="4" />
            </svg>
          </div>

          <div className="console-foot">
            <span>“You cannot learn to surf from the beach.”</span>
            <SourceNote onClick={() => onSource('video')}>Lattice reference</SourceNote>
          </div>
        </div>
      </div>

      <div className="surfers-foot">
        <p><b>Spectator mode has great snacks.</b> That’s the only upside.</p>
        <button type="button" className="text-link" onClick={onNext}>
          Build the weekend <IconArrowRight />
        </button>
      </div>
    </SlideShell>
  );
}
