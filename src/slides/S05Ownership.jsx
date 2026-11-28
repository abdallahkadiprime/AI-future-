import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import SlideShell, { Kicker, SourceNote } from '../components/SlideShell.jsx';
import SmartImage from '../components/SmartImage.jsx';
import { IconArrowRight, IconCheck, IconClock, IconPlay } from '../components/Icons.jsx';

const SNIPPETS = {
  Route: {
    time: '~8 sec',
    code: `app.post('/todos', auth, async (req, res) => {
  const todo = await db.todo.create({
    data: { ...req.body, userId: req.user.id }
  });
  res.status(201).json(todo);
});

app.get('/todos', auth, async (req, res) => {
  res.json(await db.todo.findMany({
    where: { userId: req.user.id }
  }));
});`,
  },
  UI: {
    time: '~11 sec',
    code: `export function TodoList({ items }) {
  return (
    <ul className="todo-list">
      {items.map((todo) => (
        <li key={todo.id}>
          <input type="checkbox" checked={todo.done} readOnly />
          <span>{todo.title}</span>
        </li>
      ))}
    </ul>
  );
}`,
  },
  Tests: {
    time: '~6 sec',
    code: `test('POST /todos creates a todo', async () => {
  const res = await api.post('/todos', { title: 'ship it' });
  expect(res.status).toBe(201);
  expect(res.body.title).toBe('ship it');
});

test('GET /todos is scoped to the user', async () => {
  const res = await api.get('/todos');
  expect(res.body.every((t) => t.userId === me.id)).toBe(true);
});`,
  },
  Migration: {
    time: '~14 sec',
    code: `-- add the column without taking the app down
ALTER TABLE "Todo"
  ADD COLUMN "priority" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX "Todo_user_priority_idx"
  ON "Todo" ("userId", "priority" DESC);`,
  },
};

const HUMAN = {
  Tradeoffs: {
    label: 'Distributed trade-offs',
    line: 'The model can write either option. It cannot choose the bet.',
    items: [
      'Consistency vs. availability: what happens to orders when a region is down?',
      'Cost vs. latency: a cache saves money but can show stale prices.',
      'Build vs. buy: who maintains this in two years, and who gets paged?',
    ],
  },
  Security: {
    label: 'Security & blast radius',
    line: 'The AI wrote it. You ship it. Your name is on the incident report.',
    items: [
      'Who can read this row, and how would we know if someone did?',
      'Secrets, dependencies and prompt injection are now part of the code review.',
      'Compliance: a human signs the risk acceptance, not a model.',
    ],
  },
  Accountability: {
    label: 'Accountability',
    line: 'The model suggests both options. It does not own the consequence.',
    items: [
      'Who decides to roll back when revenue is on fire?',
      'Who writes the post-mortem and talks to the customer?',
      'Who carries the pager when the agent’s change reaches production?',
    ],
  },
  Taste: {
    label: 'Taste & problem selection',
    line: 'Code is cheap now. Knowing what not to build is the scarce input.',
    items: [
      'Which problem is worth solving, for whom, and why now?',
      'What should the product refuse to do?',
      'Where does a human need to be in the loop for trust to exist?',
    ],
  },
};

function SystemMap() {
  return (
    <div className="system-map" aria-hidden="true">
      <svg viewBox="0 0 440 168">
        <defs>
          <marker id="sysArrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0 L8 4 L0 8 z" fill="rgba(147,166,201,.55)" />
          </marker>
        </defs>
        <rect className="sys-zone-ai" x="8" y="24" width="252" height="128" rx="10" />
        <rect className="sys-zone-own" x="270" y="24" width="160" height="128" rx="10" />
        <text className="sys-zone-label ai" x="18" y="15">AI CAN DRAFT</text>
        <text className="sys-zone-label own" x="280" y="15">YOU OWN</text>

        <g className="sys-line">
          <path d="M58 74 H92" markerEnd="url(#sysArrow)" />
          <path d="M130 64 V44 H205" markerEnd="url(#sysArrow)" />
          <path d="M130 84 V118 H205" markerEnd="url(#sysArrow)" />
          <path d="M225 54 H290" markerEnd="url(#sysArrow)" />
          <path d="M225 118 H290" markerEnd="url(#sysArrow)" />
          <path d="M300 108 H323" markerEnd="url(#sysArrow)" />
        </g>

        <g className="sys-node ai">
          <rect x="32" y="64" width="36" height="20" rx="4" />
          <text x="50" y="77">CLIENT</text>
        </g>
        <g className="sys-node ai">
          <rect x="100" y="64" width="34" height="20" rx="4" />
          <text x="117" y="77">API</text>
        </g>
        <g className="sys-node ai">
          <rect x="100" y="118" width="34" height="20" rx="4" />
          <text x="117" y="131">AUTH</text>
        </g>
        <g className="sys-node own">
          <rect x="205" y="44" width="30" height="20" rx="4" />
          <text x="220" y="57">DB</text>
        </g>
        <g className="sys-node own">
          <rect x="205" y="108" width="42" height="20" rx="4" />
          <text x="226" y="121">QUEUE</text>
        </g>
        <g className="sys-node own">
          <rect x="323" y="98" width="36" height="20" rx="4" />
          <text x="341" y="111">INFRA</text>
        </g>

        <circle className="sys-risk" cx="341" cy="108" r="29" />
        <text className="sys-risk-label" x="341" y="148">BLAST RADIUS</text>
      </svg>
    </div>
  );
}

function RoutePreview() {
  const [title, setTitle] = useState('Ship the demo');
  const initialTodos = [
    { id: 1, title: 'Write the spec', done: true, userId: 'user_42' },
    { id: 2, title: 'Cut the demo', done: false, userId: 'user_42' },
  ];
  const [todos, setTodos] = useState(initialTodos);
  const [response, setResponse] = useState({ status: 0, label: 'READY · MOCK DATA', data: { todos: initialTodos } });
  const [busy, setBusy] = useState(false);
  const nextId = useRef(3);

  const createTodo = () => {
    if (busy || !title.trim()) return;
    setBusy(true);
    setResponse({ status: 0, label: 'PENDING', data: { todo: { title: title.trim() } } });
    window.setTimeout(() => {
      const todo = { id: nextId.current++, title: title.trim(), done: false, userId: 'user_42' };
      setTodos((current) => [...current, todo]);
      setResponse({ status: 201, label: '201 CREATED · 38 ms', data: { todo } });
      setBusy(false);
    }, 420);
  };

  const fetchTodos = () => {
    setBusy(true);
    setResponse({ status: 0, label: 'PENDING', data: { todos: [] } });
    window.setTimeout(() => {
      setResponse({ status: 200, label: '200 OK · 21 ms', data: { todos } });
      setBusy(false);
    }, 320);
  };

  return (
    <div className="preview-route">
      <div className="preview-route-top">
        <div className="preview-endpoint">
          <span className="preview-method">POST</span>
          <code>/todos</code>
          <span className="preview-auth">auth · bearer</span>
        </div>
        <span className={`preview-response-state${busy ? ' is-pending' : response.status === 201 ? ' is-created' : ''}`}>
          {response.label}
        </span>
      </div>

      <div className="preview-route-grid">
        <div className="preview-request">
          <span className="preview-eyebrow">REQUEST BODY</span>
          <label className="preview-field">
            <span>title</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') createTodo();
              }}
              aria-label="Todo title"
            />
          </label>
          <div className="preview-route-actions">
            <button type="button" className="preview-action" onClick={createTodo} disabled={busy}>
              {busy ? 'Sending…' : 'Send POST'}
            </button>
            <button type="button" className="preview-ghost" onClick={fetchTodos} disabled={busy}>
              GET list
            </button>
          </div>
          <div className="preview-store">
            <span>MOCK STORE</span>
            <b>{todos.length} rows</b>
            <i style={{ width: `${Math.min(100, 18 + todos.length * 18)}%` }} />
          </div>
        </div>

        <div className="preview-response">
          <div className="preview-response-bar">
            <span>RESPONSE</span>
            <b>application/json</b>
          </div>
          <pre>{JSON.stringify(response.data, null, 2)}</pre>
        </div>
      </div>

      <p className="preview-hint">Type a title and send it. The route is mocked in the browser; the 201 is real UI state.</p>
    </div>
  );
}

function UiPreview() {
  const [items, setItems] = useState([
    { id: 1, title: 'Write the spec', done: true },
    { id: 2, title: 'Cut the demo', done: true },
    { id: 3, title: 'Record the 60-second pitch', done: false },
    { id: 4, title: 'Ask five classmates for feedback', done: false },
  ]);
  const [filter, setFilter] = useState('all');
  const [text, setText] = useState('');
  const done = items.filter((item) => item.done).length;
  const shown = items.filter((item) => (filter === 'all' ? true : filter === 'done' ? item.done : !item.done));

  const toggle = (id) => setItems((current) => current.map((item) => (item.id === id ? { ...item, done: !item.done } : item)));
  const add = (event) => {
    event.preventDefault();
    if (!text.trim()) return;
    setItems((current) => [...current, { id: Date.now(), title: text.trim(), done: false }]);
    setText('');
  };

  return (
    <div className="preview-ui">
      <div className="preview-browser">
        <div className="preview-browser-bar">
          <span className="preview-dots"><i /><i /><i /></span>
          <span className="preview-url">localhost:5173/todos</span>
          <span className="preview-live">LIVE</span>
        </div>
        <div className="preview-ui-window">
          <div className="preview-ui-head">
            <div>
              <h4>Today</h4>
              <span>{done} of {items.length} complete</span>
            </div>
            <div className="preview-filters">
              {['all', 'open', 'done'].map((key) => (
                <button type="button" key={key} className={filter === key ? 'is-active' : ''} onClick={() => setFilter(key)}>
                  {key}
                </button>
              ))}
            </div>
          </div>
          <div className="preview-progress"><i style={{ width: `${(done / items.length) * 100}%` }} /></div>
          <ul className="preview-todos">
            {shown.map((item) => (
              <li key={item.id} className={item.done ? 'is-done' : ''}>
                <button type="button" className="preview-check" onClick={() => toggle(item.id)} aria-label={`Toggle ${item.title}`}>
                  {item.done && <IconCheck />}
                </button>
                <span>{item.title}</span>
                <small>{item.done ? 'done' : 'open'}</small>
              </li>
            ))}
            {!shown.length && <li className="preview-empty">Nothing here. Switch the filter or add a todo.</li>}
          </ul>
          <form className="preview-add" onSubmit={add}>
            <input value={text} onChange={(event) => setText(event.target.value)} placeholder="Add a real todo…" aria-label="New todo" />
            <button type="submit">Add</button>
          </form>
        </div>
      </div>
      <p className="preview-hint">This is the component, not a screenshot. Click a checkbox, switch a filter, or add an item.</p>
    </div>
  );
}

const TEST_DEFS = [
  { name: 'POST /todos creates a todo', ms: 12 },
  { name: 'GET /todos is scoped to the user', ms: 9 },
  { name: 'Rejects unauthenticated requests', ms: 7 },
];

function TestsPreview() {
  const [bug, setBug] = useState(false);
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState('running');
  const [results, setResults] = useState([]);

  useEffect(() => {
    setPhase('running');
    setResults([]);
    const timers = TEST_DEFS.map((test, index) => window.setTimeout(() => {
      const ok = !(bug && index === 1);
      setResults((current) => [...current, { ...test, ok, index }]);
      if (index === TEST_DEFS.length - 1) setPhase('done');
    }, 360 + index * 430));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [bug, round]);

  const passed = results.filter((result) => result.ok).length;
  const failed = results.filter((result) => !result.ok).length;

  return (
    <div className="preview-tests">
      <div className="preview-tests-head">
        <div className="preview-test-file">
          <span className="preview-file-dot" />
          <b>todo.api.test.js</b>
          <span>integration</span>
        </div>
        <label className="preview-bug-toggle">
          <input type="checkbox" checked={bug} onChange={(event) => setBug(event.target.checked)} />
          Introduce auth bug
        </label>
      </div>

      <div className="preview-terminal">
        <div className="preview-term-line"><span>$</span> bun test todo.api.test.js</div>
        {TEST_DEFS.map((test, index) => {
          const result = results.find((item) => item.index === index);
          return (
            <div key={test.name} className={`preview-test-line${result ? (result.ok ? ' is-pass' : ' is-fail') : ''}`}>
              <span className="preview-test-icon">
                {!result ? <i className="preview-spinner" /> : result.ok ? '✓' : '✕'}
              </span>
              <b>{test.name}</b>
              <small>{result ? (result.ok ? `${test.ms} ms · passed` : `${test.ms} ms · failed`) : 'running…'}</small>
            </div>
          );
        })}
      </div>

      <div className={`preview-test-summary${failed ? ' is-fail' : phase === 'done' ? ' is-pass' : ''}`}>
        <div>
          <b>{phase === 'running' ? 'RUNNING SUITE' : failed ? `${passed} passed · ${failed} failed` : `${passed} passed · 0 failed`}</b>
          <span>{phase === 'running' ? 'streaming assertions…' : `${(1.1 + failed * 0.2).toFixed(1)}s · branch: presentation`}</span>
        </div>
        <button type="button" onClick={() => setRound((value) => value + 1)}>Run again</button>
      </div>

      <p className="preview-hint">Tests are simulated in the slide. Toggle the auth bug, then run again to watch the suite catch it.</p>
    </div>
  );
}

function MigrationPreview() {
  const [applied, setApplied] = useState(false);
  const [priorities, setPriorities] = useState([1, 0, 2]);
  const rows = [
    { title: 'Write the spec', user: 'u_42' },
    { title: 'Cut the demo', user: 'u_42' },
    { title: 'Ask for feedback', user: 'u_17' },
  ];
  const cycle = (index) => setPriorities((current) => current.map((value, i) => (i === index ? (value + 1) % 3 : value)));

  return (
    <div className="preview-migration">
      <div className="preview-mig-top">
        <span className={`preview-mig-state${applied ? ' is-applied' : ''}`}>{applied ? 'APPLIED · ONLINE' : 'PENDING · SAFE'}</span>
        <span>2 statements · 0 downtime</span>
      </div>

      <div className="preview-mig-grid">
        <div className="preview-schema">
          <span className="preview-eyebrow">SCHEMA DIFF</span>
          <div className="preview-schema-row is-new"><b>+</b><code>priority</code><span>INTEGER · default 0</span></div>
          <div className="preview-schema-row is-new"><b>+</b><code>Todo_user_priority_idx</code><span>concurrent index</span></div>
          <div className="preview-schema-row"><b>·</b><code>userId</code><span>existing key</span></div>
          <div className="preview-schema-row"><b>·</b><code>title</code><span>TEXT</span></div>
        </div>

        <div className="preview-table-wrap">
          <div className="preview-table-head">
            <span>Todo</span><span>user</span><span>priority</span>
          </div>
          {rows.map((row, index) => (
            <div key={row.title} className={`preview-table-row${applied ? ' is-applied' : ''}`}>
              <span>{row.title}</span>
              <span>{row.user}</span>
              {applied ? (
                <button type="button" className="preview-priority" onClick={() => cycle(index)}>P{priorities[index]}</button>
              ) : (
                <span className="preview-null">—</span>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="preview-mig-actions">
        <button type="button" className="preview-action" onClick={() => setApplied((value) => !value)}>
          {applied ? 'Roll back migration' : 'Apply migration'}
        </button>
        <span>{applied ? 'Column live · 3 rows backfilled · click a priority to edit.' : 'Reversible · runs while the app stays up.'}</span>
      </div>

      <p className="preview-hint">Apply it, then click the P0 / P1 / P2 chips. This is a safe visual simulation of a live migration.</p>
    </div>
  );
}


function useTypewriter(text, runKey, staticMode) {
  const [out, setOut] = useState(staticMode ? text : '');
  useEffect(() => {
    if (staticMode) {
      setOut(text);
      return undefined;
    }
    setOut('');
    let i = 0;
    const id = window.setInterval(() => {
      i += 4;
      setOut(text.slice(0, i));
      if (i >= text.length) window.clearInterval(id);
    }, 13);
    return () => window.clearInterval(id);
  }, [text, runKey, staticMode]);
  return out;
}

export default function S05Ownership({ onSource, onNext }) {
  const [codeTab, setCodeTab] = useState('Route');
  const [humanTab, setHumanTab] = useState('Tradeoffs');
  const [runKey, setRunKey] = useState(0);
  const [view, setView] = useState('code');
  const [running, setRunning] = useState(false);
  const [incident, setIncident] = useState('idle');
  const [outcome, setOutcome] = useState(null);
  const runTimer = useRef(null);
  const staticMode = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('static');

  const snippet = SNIPPETS[codeTab];
  const typed = useTypewriter(snippet.code, runKey, staticMode);
  const human = HUMAN[humanTab];
  const sourceKeys = useMemo(() => ['anthropicLabor', 'blsDevelopers', 'signalfire'], []);

  useEffect(() => () => window.clearTimeout(runTimer.current), []);

  const runArtifact = () => {
    window.clearTimeout(runTimer.current);
    setRunKey((key) => key + 1);
    setView('live');
    setRunning(true);
    runTimer.current = window.setTimeout(() => setRunning(false), 680);
  };

  const changeCodeTab = (key) => {
    setCodeTab(key);
    setView('code');
    setRunning(false);
    window.clearTimeout(runTimer.current);
  };

  const runIncident = () => {
    setIncident('choice');
    setOutcome(null);
  };

  const previewKey = `${codeTab}-${runKey}`;
  const livePreview = codeTab === 'Route'
    ? <RoutePreview key={previewKey} />
    : codeTab === 'UI'
      ? <UiPreview key={previewKey} />
      : codeTab === 'Tests'
        ? <TestsPreview key={previewKey} />
        : <MigrationPreview key={previewKey} />;

  return (
    <SlideShell className="s-ownership" label="Inside software engineering: code typing versus system ownership">
      <div className="ownership-head">
        <div>
          <Kicker>ACT II · LABOR REALITY</Kicker>
          <h2>AI types the code.<br /><em>You own the blast radius.</em></h2>
        </div>
        <p className="ownership-lede">
          The specified layer is collapsing into seconds. The ambiguous layer — boundaries,
          trade-offs, security, accountability — is where the career compounds.
        </p>
      </div>

      <div className="ownership-split">
        <section className="ownership-panel ai-panel">
          <SmartImage
            src="/media/code.jpg"
            alt="Code on a developer workstation"
            label="AI executes"
            accent="#ff5ccf"
            className="panel-photo"
            imgClassName="panel-photo-img"
          />
          <div className="panel-tint ai-tint" />
          <div className="panel-content">
            <div className="panel-top">
              <span className="panel-label">AI · SECONDS</span>
              <div className="exec-switch" role="group" aria-label="Code or live result">
                <button type="button" className={view === 'code' ? 'is-active' : ''} onClick={() => setView('code')}>Code</button>
                <button type="button" className={view === 'live' ? 'is-active' : ''} onClick={() => setView('live')}>
                  Live result <i className={running ? 'is-running' : ''} />
                </button>
              </div>
              <span className="panel-time"><IconClock /> {snippet.time}</span>
            </div>
            <h3>What the agent executes</h3>
            <div className="code-tabs" role="tablist" aria-label="AI-generated artifacts">
              {Object.keys(SNIPPETS).map((key) => (
                <button
                  type="button"
                  key={key}
                  role="tab"
                  aria-selected={codeTab === key}
                  className={codeTab === key ? 'is-active' : ''}
                  onClick={() => changeCodeTab(key)}
                >
                  {key}
                </button>
              ))}
              <button type="button" className="generate-btn" onClick={runArtifact}>
                <IconPlay /> {running ? 'Running…' : 'Run & preview'}
              </button>
            </div>
            <div className={`exec-surface${running ? ' is-running' : ''}`}>
              <pre className={`code-window${view === 'live' ? ' is-hidden' : ''}`}><code>{typed}<span className="caret" /></code></pre>
              <div className={`exec-preview${view === 'live' ? ' is-active' : ''}`} aria-hidden={view !== 'live'}>
                <div className="exec-preview-bar">
                  <span><i className={running ? 'is-running' : ''} /> LIVE · {codeTab.toUpperCase()}</span>
                  <span>{running ? 'EXECUTING…' : 'CLICK AROUND'}</span>
                </div>
                <div className="exec-preview-body">{livePreview}</div>
              </div>
            </div>
            <div className="panel-foot">
              <span>Boilerplate UI · REST routes · unit tests · migrations</span>
              <span className={`panel-status${view === 'live' ? ' is-live' : ''}`}>
                {running ? 'RUNNING…' : view === 'live' ? 'LIVE RESULT' : 'GENERATED'}
              </span>
            </div>
          </div>
        </section>

        <div className="ownership-divider" aria-hidden="true">
          <span>THE CONTRACT</span>
          <i />
        </div>

        <section className="ownership-panel human-panel">
          <div className="panel-content">
            <div className="panel-top">
              <span className="panel-label">HUMAN · YOUR CAREER</span>
              <span className="panel-time"><IconClock /> years</span>
            </div>
            <h3>What you must own</h3>
            <div className="human-tabs" role="tablist" aria-label="Human ownership layers">
              {Object.keys(HUMAN).map((key) => (
                <button
                  type="button"
                  key={key}
                  role="tab"
                  aria-selected={humanTab === key}
                  className={humanTab === key ? 'is-active' : ''}
                  onClick={() => setHumanTab(key)}
                >
                  {HUMAN[key].label}
                </button>
              ))}
            </div>
            <AnimatePresence mode="wait">
              <motion.div
                key={humanTab}
                className="human-detail"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
              >
                <p className="human-line">{human.line}</p>
                <ul>
                  {human.items.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </motion.div>
            </AnimatePresence>

            <div className="human-principles">
              <span>OWNERSHIP CHECKLIST</span>
              <p>Who can read this row? Who rolls back at 2 a.m.? Who tells the customer? Who signs the risk?</p>
            </div>

            <SystemMap />

            <div className={`incident${incident !== 'idle' ? ' is-live' : ''}`}>
              <div className="incident-head">
                <span><i className="live-dot" /> 02:03 · PROD ALERT</span>
                <button type="button" className="btn btn-small" onClick={runIncident}>
                  {incident === 'idle' ? 'Page me at 2 a.m.' : 'Run it again'}
                </button>
              </div>
              {incident !== 'idle' && (
                <motion.div className="incident-body" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <p>Checkout error rate spikes four minutes after an AI-assisted deploy.</p>
                  <div className="incident-log">
                    <span>02:07 · Dashboards confirm the correlation.</span>
                    <span>02:09 · Roll back now, or hotfix and risk more downtime?</span>
                  </div>
                  {!outcome ? (
                    <div className="incident-choice">
                      <button type="button" className="btn btn-small" onClick={() => setOutcome('rollback')}>Roll back</button>
                      <button type="button" className="btn btn-small btn-outline" onClick={() => setOutcome('hotfix')}>Hotfix</button>
                    </div>
                  ) : (
                    <motion.div className="incident-outcome" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                      <b>{outcome === 'rollback' ? 'Rolled back in minutes.' : 'Hotfix shipped — faster, if it works.'}</b>
                      <span>
                        {outcome === 'rollback'
                          ? 'Then: write the post-mortem, tell the customer, fix the process.'
                          : 'Worse if it does not. Someone owns that bet — and signs the incident review.'}
                      </span>
                    </motion.div>
                  )}
                </motion.div>
              )}
            </div>
          </div>
        </section>
      </div>

      <div className="ownership-foot">
        <p><b>AI writes code.</b> You own the system it runs in.</p>
        <div className="ownership-sources">
          {sourceKeys.map((key) => (
            <SourceNote key={key} onClick={() => onSource(key)}>{key === 'anthropicLabor' ? 'Anthropic exposure' : key === 'blsDevelopers' ? 'BLS developers' : 'SignalFire 2026'}</SourceNote>
          ))}
        </div>
        <button type="button" className="text-link" onClick={onNext}>
          The 2030 scenarios <IconArrowRight />
        </button>
      </div>
    </SlideShell>
  );
}
