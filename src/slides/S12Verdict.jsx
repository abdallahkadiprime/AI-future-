import React, { useState } from 'react';
import { motion } from 'framer-motion';
import SlideShell, { Kicker } from '../components/SlideShell.jsx';
import { SLIDES, TOTAL_LABEL } from '../data/deck.js';
import SmartImage from '../components/SmartImage.jsx';
import { IconArrowRight, IconReplay, IconSource } from '../components/Icons.jsx';

const VIDEO_URL = 'https://www.youtube.com/watch?v=4MAupwjl3pc';

const MOVES = [
  { n: '01', title: 'Own one outcome', body: 'Not a ticket. A result with a user, a metric and your name on it.' },
  { n: '02', title: 'Ship one public artifact', body: 'A repo, a demo, a write-up. Evidence compounds faster than certificates.' },
  { n: '03', title: 'Earn one human trust', body: 'A client, a teammate, a community. Trust is the part no model can sign for you.' },
];

export default function S12Verdict({ onReplay, onSource }) {
  const [replayed, setReplayed] = useState(false);

  const replay = () => {
    setReplayed(true);
    onReplay?.();
  };

  return (
    <SlideShell className="s-verdict" label="The strategic verdict and reference finale">
      <div className="verdict-grid">
        <div className="verdict-copy">
          <Kicker>THE STRATEGIC VERDICT</Kicker>
          <div className="verdict-answer">THE ANSWER</div>
          <h2 className="verdict-title">
            <span>Not</span>
            <span className="verdict-em">completely.</span>
          </h2>
          <p className="verdict-lede">
            AI replaces <b>tasks</b>. It does not replace accountability, taste or trust —
            unless we let it. The people at risk are not those who use AI. They are those who
            only do what AI can already specify.
          </p>

          <div className="verdict-moves">
            {MOVES.map((m) => (
              <div key={m.n} className="verdict-move">
                <span>{m.n}</span>
                <div>
                  <b>{m.title}</b>
                  <p>{m.body}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="verdict-actions">
            <button type="button" className={`btn btn-primary btn-lg verdict-replay${replayed ? ' is-done' : ''}`} onClick={replay}>
              <IconReplay /> {replayed ? 'Replaying…' : 'Replay presentation'}
            </button>
            <button type="button" className="btn btn-quiet" onClick={onSource}>
              <IconSource /> Sources <kbd>S</kbd>
            </button>
          </div>
        </div>

        <motion.aside
          className="verdict-aside"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.6 }}
        >
          <a
            className="verdict-photo"
            href={VIDEO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Watch The Art Of Winning In Tech on YouTube"
          >
            <SmartImage
              src="https://i.ytimg.com/vi/4MAupwjl3pc/maxresdefault.jpg"
              fallbacks={[
                'https://i.ytimg.com/vi/4MAupwjl3pc/hqdefault.jpg',
                '/media/lattice-thumb.jpg',
                '/media/lattice-thumb-fallback.jpg',
              ]}
              alt="The Art Of Winning In Tech — Lattice video thumbnail"
              label="The Art Of Winning In Tech"
              accent="#5ee7ff"
              loading="eager"
              imgClassName="verdict-photo-img"
            />
            <span className="verdict-photo-tag">REFERENCE · WATCH NEXT</span>
          </a>

          <a className="video-link" href={VIDEO_URL} target="_blank" rel="noopener noreferrer">
            <span className="video-link-kicker">YOUTUBE · LATTICE</span>
            <b>The Art Of Winning In Tech</b>
            <span className="video-link-url">youtube.com/watch?v=4MAupwjl3pc <IconArrowRight /></span>
          </a>

          <div className="verdict-quote">
            <span>THE ONE-LINE CLOSE</span>
            <p>“So, will AI replace you? Only if you ask it to apply for your job.”</p>
          </div>

          <div className="verdict-foot">
            <span>{TOTAL_LABEL} · {SLIDES.length} SLIDES · 2026 EVIDENCE</span>
            <span>THANK YOU · Q&amp;A</span>
          </div>
        </motion.aside>
      </div>
    </SlideShell>
  );
}
