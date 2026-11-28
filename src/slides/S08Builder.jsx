import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import SlideShell, { Kicker, SourceNote } from '../components/SlideShell.jsx';
import SmartImage from '../components/SmartImage.jsx';
import { IconArrowRight, IconCheck, IconPlay, IconReplay } from '../components/Icons.jsx';

const STAGES = [
  { id: 'friction', label: 'Spot Friction', short: 'Friction', color: '#ffc857' },
  { id: 'prototype', label: '48-Hour AI Prototype', short: 'Prototype', color: '#ff5ccf' },
  { id: 'validate', label: 'Real User Validation', short: 'Validate', color: '#5ee7ff' },
  { id: 'proof', label: 'Public Proof of Work', short: 'Proof', color: '#9dff8a' },
];

const PROJECTS = {
  'Deadline bot': {
    tone: '#5ee7ff',
    pitch: 'A Telegram bot that reads a syllabus and reminds you before each deadline.',
    friction: 'Every semester, deadlines live in five apps, three group chats and one PDF nobody opens.',
    weekend: 'Weekend build with Claude/Cursor: parse dates, store tasks, send Telegram reminders.',
    proof: 'Five classmates use it for one week; record where they get confused.',
    artifact: 'A 60-second demo, a public repo, and a one-page “what broke” write-up.',
    stack: ['Telegram Bot API', 'SQLite', 'one cron job'],
  },
  'Log tidy CLI': {
    tone: '#ffc857',
    pitch: 'A command-line tool that turns ugly production logs into something a human can read.',
    friction: 'Debugging starts with 40,000 lines of noise and a prayer.',
    weekend: 'AI drafts the parser; you write the rules, edge cases and failure modes.',
    proof: 'Three developers run it on their own logs and tell you which line mattered.',
    artifact: 'Package registry release, README with before/after, and a benchmark on real logs.',
    stack: ['Bun', 'TypeScript', 'regex + eval set'],
  },
  'Invoice nudger': {
    tone: '#9dff8a',
    pitch: 'A tiny app that politely nags clients about unpaid invoices. $5–$50/month.',
    friction: 'Freelancers lose hours and sleep chasing money they already earned.',
    weekend: 'AI scaffolds the UI and email templates; you decide the tone, rules and escalation.',
    proof: 'Three freelancers use it on one real invoice each. Watch what they edit.',
    artifact: 'Landing page, pricing page, testimonial, and a changelog of what changed after feedback.',
    stack: ['Stripe Payment Links', 'Resend', 'Supabase'],
  },
};

const CHECKS = [
  { label: 'Public repo or live URL', stage: 1 },
  { label: '60-second demo video', stage: 2 },
  { label: 'One real user quote', stage: 2 },
  { label: 'Write-up: what broke', stage: 3 },
];

export default function S08Builder({ engine, onNext, onSource }) {
  const [project, setProject] = useState('Deadline bot');
  const [stage, setStage] = useState(0);
  const [running, setRunning] = useState(false);
  const [clock, setClock] = useState(0);

  const data = PROJECTS[project];
  const current = STAGES[stage];

  useEffect(() => {
    engine?.setPipelineStage?.(stage);
  }, [engine, stage]);

  useEffect(() => {
    if (!running) return;
    const start = performance.now();
    const id = window.setInterval(() => {
      const elapsed = performance.now() - start;
      setClock(Math.min(48, (elapsed / 2100) * 48));
      const nextStage = Math.min(3, Math.floor(elapsed / 520));
      setStage((s) => (s === nextStage ? s : nextStage));
      if (elapsed > 2150) {
        window.clearInterval(id);
        setRunning(false);
        setClock(48);
      }
    }, 50);
    return () => window.clearInterval(id);
  }, [running]);

  const run = () => {
    setStage(0);
    setClock(0);
    setRunning(true);
  };

  const pickProject = (name) => {
    setProject(name);
    setStage(0);
    setClock(0);
    setRunning(false);
  };

  return (
    <SlideShell className="s-builder" label="From idea to real product: the four-stage builder pipeline">
      <div className="builder-head">
        <div>
          <Kicker>ACT IV · BUILDER MINDSET</Kicker>
          <h2>From idea to proof<br /><em>in one weekend.</em></h2>
        </div>
        <p className="builder-lede">
          AI collapses the distance from idea to prototype. It does not collapse the distance
          from prototype to trust. The weekend is the unit of change.
        </p>
      </div>

      <div className="builder-grid">
        <div className="builder-pipeline">
          <div className="builder-pipeline-label">THE 4-STAGE LAUNCH</div>
          <div className="builder-line" aria-hidden="true">
            <i style={{ height: `${(stage / 3) * 100}%` }} />
          </div>
          {STAGES.map((s, i) => (
            <button
              type="button"
              key={s.id}
              className={`builder-node${i === stage ? ' is-active' : ''}${i < stage ? ' is-done' : ''}`}
              style={{ '--stage': s.color }}
              onClick={() => { setRunning(false); setStage(i); setClock((i / 3) * 48); }}
            >
              <span className="builder-node-num">{i + 1}</span>
              <span className="builder-node-copy">
                <b>{s.label}</b>
                <small>{i === 0 ? 'Observe before you ideate' : i === 1 ? 'Hours, not weeks' : i === 2 ? 'Where most people stop' : 'Make it legible to opportunity'}</small>
              </span>
              <span className="builder-node-state">{i < stage ? 'DONE' : i === stage ? 'NOW' : 'LOCKED'}</span>
            </button>
          ))}
          <div className="builder-constraints">
            <span>CONSTRAINTS</span>
            <p><b>1</b> user · <b>1</b> workflow · <b>1</b> proof</p>
          </div>

          <button type="button" className={`btn btn-primary builder-run${running ? ' is-running' : ''}`} onClick={run}>
            {running ? <IconReplay /> : <IconPlay />} {running ? 'Running the weekend…' : 'Run the weekend'}
          </button>
          <div className="builder-run-note">2 seconds on stage = 48 hours in the story.</div>
        </div>

        <div className="builder-detail">
          <div className="builder-project-tabs" role="tablist" aria-label="Project blueprint">
            {Object.keys(PROJECTS).map((name) => (
              <button
                type="button"
                key={name}
                role="tab"
                aria-selected={project === name}
                className={project === name ? 'is-active' : ''}
                onClick={() => pickProject(name)}
              >
                {name}
              </button>
            ))}
          </div>

          <div className="builder-detail-hero" style={{ '--project': data.tone }}>
            <SmartImage
              src="/media/whiteboard.jpg"
              fallbacks={['/media/team.jpg']}
              alt="Team working through a product blueprint"
              label="Builder blueprint"
              accent={data.tone}
              className="builder-photo"
              imgClassName="builder-photo-img"
            />
            <div className="builder-photo-shade" />
            <div className="builder-project-copy">
              <span className="builder-project-label">BLUEPRINT · {project.toUpperCase()}</span>
              <h3>{data.pitch}</h3>
              <div className="builder-stack">{data.stack.map((s) => <span key={s}>{s}</span>)}</div>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${project}-${stage}`}
              className="builder-stage-detail"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <div className="builder-stage-head">
                <span style={{ color: current.color }}>STAGE {stage + 1} · {current.label.toUpperCase()}</span>
                <span>{clock.toFixed(0)}h / 48h</span>
              </div>
              <div className="builder-stage-rows">
                <div>
                  <span>WHAT YOU DO</span>
                  <p>{[data.friction, data.weekend, data.proof, data.artifact][stage]}</p>
                </div>
                <div>
                  <span>WHAT AI DOES</span>
                  <p>{[
                    'Nothing yet. You watch, ask and write the problem statement in plain language.',
                    'Drafts the first 80%: UI, routes, parser, tests. You keep the rules and edge cases.',
                    'Summarizes feedback, clusters complaints and drafts the next experiment. You decide what matters.',
                    'Helps polish the demo and write-up. You show your face, your numbers and your mistakes.',
                  ][stage]}</p>
                </div>
                <div>
                  <span>WHAT ONLY YOU CAN DO</span>
                  <p>{[
                    'Choose a problem you personally have. Pick a user you can actually reach.',
                    'Decide what not to build. Own the data model and the failure modes.',
                    'Talk to a real human, hear the discomfort, and resist defending the prototype.',
                    'Put your name on it. Answer the questions. Ask for the next thing.',
                  ][stage]}</p>
                </div>
              </div>

              <div className="builder-timeline" aria-label="48-hour build timeline">
                <div className="builder-timeline-line" />
                {[
                  ['FRI 18:00', 'Scope'],
                  ['SAT 12:00', 'Build'],
                  ['SUN 10:00', 'Test'],
                  ['SUN 20:00', 'Publish'],
                ].map(([time, label], i) => (
                  <div key={time} className={`builder-timeline-step${stage >= i ? ' is-done' : ''}`}>
                    <i />
                    <span>{time}</span>
                    <b>{label}</b>
                  </div>
                ))}
              </div>

              <div className="builder-feedback">
                <span>USER SIGNAL · REPLACE WITH A REAL QUOTE</span>
                <p>“I’d use this every week if it reminded me two days early.”</p>
              </div>

              <div className="builder-log">
                <span>WEEKEND LOG</span>
                <p><b>FRI 22:14</b> spec.md written</p>
                <p><b>SAT 09:02</b> v0 deployed</p>
                <p><b>SUN 11:40</b> three users tested</p>
                <p><b>SUN 19:30</b> demo published</p>
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="builder-artifact">
            <span className="artifact-label">PROOF ARTIFACT</span>
            <p>{data.artifact}</p>
            <SourceNote onClick={() => onSource(stage === 3 ? 'signalfire' : 'video')}>
              {stage === 3 ? 'SignalFire: proof beats permission' : 'Lattice: the art of winning in tech'}
            </SourceNote>
          </div>
        </div>

        <aside className="builder-clock">
          <div className="clock-ring">
            <svg viewBox="0 0 120 120">
              <circle className="clock-bg" cx="60" cy="60" r="50" />
              <circle
                className="clock-fg"
                cx="60"
                cy="60"
                r="50"
                strokeDasharray="314"
                strokeDashoffset={314 - (clock / 48) * 314}
              />
            </svg>
            <div>
              <strong>{clock.toFixed(0)}</strong>
              <span>HOURS</span>
            </div>
          </div>
          <div className="clock-label">THE 48-HOUR CLOCK</div>
          <p className="clock-copy">
            {clock < 12 ? 'Scope ruthlessly. One user, one workflow, one proof.' : clock < 30 ? 'Ship the thin version. Ugly is allowed; broken is not.' : clock < 44 ? 'Put it in front of a human. Watch, do not defend.' : 'Publish the evidence. Ask for one specific next step.'}
          </p>

          <div className="builder-checks">
            <span className="artifact-label">SHIP CHECKLIST</span>
            {CHECKS.map((c) => (
              <div key={c.label} className={`builder-check${stage >= c.stage ? ' is-done' : ''}`}>
                <i>{stage >= c.stage && <IconCheck />}</i>
                <span>{c.label}</span>
              </div>
            ))}
          </div>

          <div className="builder-clock-quote">
            <span>WEEKEND RULE</span>
            <p>“The artifact is the argument.”</p>
          </div>

          <div className="builder-challenge">
            <span>TONIGHT</span>
            <p>Pick one project. Write the one-paragraph spec. Message one real user.</p>
          </div>
        </aside>
      </div>

      <div className="builder-foot">
        <p><b>AI gets you to a prototype in a weekend.</b> Only users and public proof get you a career.</p>
        <button type="button" className="text-link" onClick={onNext}>
          The 60-second pitch <IconArrowRight />
        </button>
      </div>
    </SlideShell>
  );
}
