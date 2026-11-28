import React from 'react';
import { motion } from 'framer-motion';
import SlideShell, { Kicker, SourceNote } from '../components/SlideShell.jsx';
import { IconArrowRight, IconPlay } from '../components/Icons.jsx';

const TESLA_EMBED = 'https://www.youtube.com/embed/0PzIgrBOxjg';
const MUSE_EMBED = 'https://www.youtube.com/embed/xYT6qQD-k4E';

const rise = {
  hidden: { opacity: 0, y: 26 },
  show: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.12 + i * 0.12, duration: 0.7, ease: [0.22, 1, 0.36, 1] },
  }),
};

export default function S10Videos({ onNext, onSource }) {
  return (
    <SlideShell
      className="s-footage"
      label="Field footage: Tesla's humanoid robot and Mark Zuckerberg's Muse agent getting a body"
    >
      <div className="footage-head">
        <div>
          <Kicker>ACT V · THE PHYSICAL FRONTIER · FIELD FOOTAGE</Kicker>
          <h2>
            Two clips. One question.<br />
            <em>What is left for the human?</em>
          </h2>
        </div>
        <p className="footage-lede">
          Play both. The first clip sells a household future; the second shows an agent getting a
          body. Watch for the cuts, the hands and the supervision — then ask what the human is
          still accountable for.
        </p>
      </div>

      <div className="footage-stage">
        <div className="footage-aura" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>

        <div className="footage-grid">
          <motion.article
            className="footage-card footage-card--tesla"
            variants={rise}
            initial="hidden"
            animate="show"
            custom={0}
          >
            <div className="footage-chrome">
              <span><IconPlay /> 01 · TESLA ROBOT</span>
              <span>HUMANOID AT HOME</span>
            </div>
            <div className="footage-screen footage-screen--wide">
              <iframe
                src={TESLA_EMBED}
                title="Tesla humanoid robot at home — field footage"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                loading="lazy"
              />
              <span className="footage-scan" aria-hidden="true" />
            </div>
            <div className="footage-copy">
              <div className="footage-copy-main">
                <span className="footage-tag">DEMO → DEPLOYMENT</span>
                <h3>The household demo</h3>
                <p>
                  Everyday humanoid clips look inevitable. The deployment question is unglamorous:
                  battery, dexterity, cost, privacy, safety — and how much of the clip is autonomy
                  versus a polished stage.
                </p>
              </div>
              <div className="footage-watch">
                <span>WATCH FOR</span>
                <ul>
                  <li>The hands, the speed and the cuts.</li>
                  <li>What would break outside a controlled room.</li>
                </ul>
              </div>
            </div>
            <a
              className="footage-link"
              href="https://youtu.be/0PzIgrBOxjg"
              target="_blank"
              rel="noopener noreferrer"
            >
              Open the Tesla clip on YouTube <IconArrowRight />
            </a>
          </motion.article>

          <motion.article
            className="footage-card footage-card--muse"
            variants={rise}
            initial="hidden"
            animate="show"
            custom={1}
          >
            <div className="footage-chrome">
              <span><IconPlay /> 02 · ZUCKERBERG × MUSE</span>
              <span>AGENT MEETS BODY</span>
            </div>
            <div className="footage-body">
              <div className="footage-screen footage-screen--short">
                <iframe
                  src={MUSE_EMBED}
                  title="Mark Zuckerberg and Meta Muse — vertical field footage"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  loading="lazy"
                />
                <span className="footage-scan" aria-hidden="true" />
              </div>
              <div className="footage-copy footage-copy--rail">
                <div className="footage-copy-main">
                  <span className="footage-tag">AGENT → EMBODIMENT</span>
                  <h3>The assistant gets a body</h3>
                  <p>
                    Muse is the brain. A humanoid is one more interface. When an assistant can
                    act on the physical world, permissions, oversight and liability become the
                    real design constraints.
                  </p>
                </div>
                <div className="footage-watch">
                  <span>WATCH FOR</span>
                  <ul>
                    <li>Which tasks the agent coordinates.</li>
                    <li>Who can stop it, audit it, or say no.</li>
                  </ul>
                </div>
                <a
                  className="footage-link"
                  href="https://youtube.com/shorts/xYT6qQD-k4E"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open the Muse clip <IconArrowRight />
                </a>
              </div>
            </div>
          </motion.article>
        </div>

        <div className="footage-bridge" aria-hidden="true">
          <span />
          <b>AGENTIC AI × EMBODIMENT</b>
          <span />
        </div>
      </div>

      <div className="footage-foot">
        <p>
          <b>The contrast that matters:</b> a perfect demo is a video; a real robot is an
          operations contract. The visible task gets automated first. Judgment, supervision and
          accountability are the last things to move.
        </p>
        <div className="footage-foot-actions">
          <SourceNote onClick={() => onSource?.('optimus')}>Optimus dossier</SourceNote>
          <SourceNote onClick={() => onSource?.('metaMax')}>Meta Muse dossier</SourceNote>
          <button type="button" className="text-link" onClick={onNext}>
            The human core <IconArrowRight />
          </button>
        </div>
      </div>
    </SlideShell>
  );
}
