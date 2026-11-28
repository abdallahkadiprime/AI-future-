import React, { useEffect, useRef, useState } from 'react';
import SlideShell, { Kicker } from '../components/SlideShell.jsx';
import { IconArrowRight, IconReplay, IconSpark } from '../components/Icons.jsx';

const CHAT_URL = '/api/chat';

const WELCOME = {
  id: 'welcome',
  role: 'assistant',
  content:
    'My name is IssatAI. I’m the live Q&A for this talk. Ask me about the evidence, the robots, the scenarios — or how to build and pitch your own weekend project.',
};

const SUGGESTIONS = [
  'Will AI completely replace humans?',
  'Which jobs are actually exposed?',
  'Can AI replace software engineers?',
  'What is Musk’s Universal High Income?',
  'What did Amodei, Hinton and LeCun predict?',
  'What can I build in one weekend?',
  'What model are you?',
];

const GROUNDING = [
  '2026 labor data',
  'Amodei · Hinton',
  'Musk · UHI',
  '2030 scenarios',
  'Optimus · Muse',
  'Spectators vs. surfers',
  'Pitch lab',
  'The human core',
];

let messageSeq = 0;
const nextMessageId = () => `issat-${Date.now()}-${++messageSeq}`;

function friendlyError(error) {
  const raw = String(error?.message || error || 'Unknown error');
  if (/not configured|503|deepseek_api_key/i.test(raw)) {
    return 'IssatGPT is not configured on the server yet. Add DEEPSEEK_API_KEY to the server environment, then redeploy.';
  }
  if (/429|rate|busy|too many/i.test(raw)) {
    return 'The live Q&A is rate-limited right now. Wait a moment, then ask again.';
  }
  if (/401|403|authenticate|rejected/i.test(raw)) {
    return 'The server could not authenticate with the model provider. Ask the presenter to check the server key.';
  }
  if (/502|504|model|unavailable|timeout|too long/i.test(raw)) {
    return 'The live model is unavailable right now. Try again in a moment.';
  }
  if (/fetch|network|cors|failed/i.test(raw)) {
    return 'I could not reach the Q&A server. Check the network, then try again.';
  }
  return `The live Q&A returned an error: ${raw}`;
}

export default function S13IssatGPT() {
  const [messages, setMessages] = useState([WELCOME]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const scrollRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, busy]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const resetChat = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setBusy(false);
    setStreaming(false);
    setMessages([WELCOME]);
    setDraft('');
  };

  const ask = async (question) => {
    const text = String(question ?? draft).trim();
    if (!text || busy) return;

    const userMessage = { id: nextMessageId(), role: 'user', content: text };
    const assistantId = nextMessageId();
    const history = [...messages, userMessage]
      .filter((m) => m.content)
      .slice(-12)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [
      ...prev,
      userMessage,
      { id: assistantId, role: 'assistant', content: '', streaming: true },
    ]);
    setDraft('');
    setBusy(true);
    setStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch(CHAT_URL, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: history,
        }),
      });

      if (!response.ok) {
        const raw = await response.text();
        let detail = raw;
        try {
          detail = JSON.parse(raw)?.error?.message || raw;
        } catch {
          /* Keep the raw detail. */
        }
        throw new Error(`${response.status} ${detail}`.slice(0, 240));
      }

      if (!response.body) {
        const data = await response.json();
        const content = data?.choices?.[0]?.message?.content || 'No answer came back. Try again.';
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, content, streaming: false } : m)),
        );
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let assembled = '';

      const consume = (line) => {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) return;
        const payload = trimmed.slice(5).trim();
        if (!payload || payload === '[DONE]') return;
        try {
          const json = JSON.parse(payload);
          const delta = json?.choices?.[0]?.delta?.content;
          if (delta) {
            assembled += delta;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: assembled, streaming: true } : m,
              ),
            );
          }
        } catch {
          /* A partial SSE fragment; it will be completed in the next chunk. */
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        lines.forEach(consume);
      }
      if (buffer) consume(buffer);

      if (!assembled) {
        throw new Error('The live model returned an empty answer.');
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId ? { ...m, content: assembled, streaming: false } : m,
        ),
      );
    } catch (error) {
      if (controller.signal.aborted) {
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
        return;
      }
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, content: friendlyError(error), streaming: false, isError: true }
            : m,
        ),
      );
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setBusy(false);
      setStreaming(false);
    }
  };

  const onComposerKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      ask();
    }
  };

  const statusLabel = busy ? 'THINKING' : 'LIVE';

  return (
    <SlideShell className="s-issat" label="IssatGPT live AI Q&A before the final verdict">
      <div className="issat-head">
        <div>
          <Kicker>LIVE Q&amp;A · RIGHT BEFORE THE VERDICT</Kicker>
          <h2>
            Ask the talk.<br />
            <em>IssatGPT is live.</em>
          </h2>
        </div>
        <div className="issat-head-right">
          <p className="issat-lede">
            A real-time assistant grounded in this presentation — the labor data, the 2030
            scenarios, the robots and the builder playbook. Bring the hardest audience question.
          </p>
          <div className="issat-head-status">
            <span className={`issat-live-dot${busy ? ' is-busy' : ''}`} />
            <span>{statusLabel}</span>
            <span className="issat-head-sep" />
            <span>issatgpt · audience console</span>
          </div>
        </div>
      </div>

      <div className="issat-grid">
        <aside className="issat-rail">
          <div className="issat-rail-block">
            <div className="issat-rail-label"><IconSpark /> AUDIENCE PROMPTS</div>
            <div className="issat-suggestions">
              {SUGGESTIONS.map((question) => (
                <button
                  type="button"
                  key={question}
                  className="issat-suggestion"
                  disabled={busy}
                  onClick={() => ask(question)}
                >
                  {question}
                  <IconArrowRight />
                </button>
              ))}
            </div>
          </div>

          <div className="issat-rail-block">
            <div className="issat-rail-label">GROUNDED IN</div>
            <div className="issat-tags">
              {GROUNDING.map((tag) => <span key={tag}>{tag}</span>)}
            </div>
          </div>

          <div className="issat-protocol">
            <span>IDENTITY PROTOCOL</span>
            <p>
              Ask it which model it is. However you phrase it, the answer is always{' '}
              <b>“My name is IssatAI.”</b>
            </p>
          </div>
        </aside>

        <section className={`issat-chat${busy ? ' is-busy' : ''}`} aria-label="IssatGPT chat">
          <header className="issat-chat-head">
            <div className="issat-avatar" aria-hidden="true">IA</div>
            <div className="issat-chat-id">
              <b>ISSATGPT</b>
              <span>{busy ? 'Composing an answer…' : 'Live Q&A · grounded in this deck'}</span>
            </div>
            <div className="issat-chat-actions">
              <span className={`issat-state${busy ? ' is-busy' : ''}`}>
                <i /> {statusLabel}
              </span>
              <button
                type="button"
                className="issat-icon-btn"
                onClick={resetChat}
                title="Clear chat"
                aria-label="Clear chat"
              >
                <IconReplay />
              </button>
            </div>
          </header>

          <div className="issat-messages" ref={scrollRef} role="log" aria-live="polite">
            {messages.map((message) => {
              const isAssistant = message.role === 'assistant';
              const waiting = isAssistant && message.streaming && !message.content;
              return (
                <div
                  key={message.id}
                  className={`issat-msg${isAssistant ? ' is-assistant' : ' is-user'}${message.isError ? ' is-error' : ''}`}
                >
                  <span className="issat-msg-label">
                    {isAssistant ? 'ISSATAI' : 'AUDIENCE'}
                  </span>
                  <div className={`issat-bubble${message.streaming ? ' is-streaming' : ''}`}>
                    {waiting ? (
                      <span className="issat-typing" aria-label="IssatAI is thinking">
                        <i />
                        <i />
                        <i />
                      </span>
                    ) : (
                      message.content
                    )}
                  </div>
                </div>
              );
            })}
            {busy && !streaming && (
              <div className="issat-msg is-assistant">
                <span className="issat-msg-label">ISSATAI</span>
                <div className="issat-bubble">
                  <span className="issat-typing" aria-label="IssatAI is thinking"><i /><i /><i /></span>
                </div>
              </div>
            )}
          </div>

          <form
            className="issat-composer"
            onSubmit={(event) => {
              event.preventDefault();
              ask();
            }}
          >
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={onComposerKeyDown}
              rows={2}
              placeholder="Ask IssatAI about AI, work, robots, or your next project…"
              aria-label="Ask IssatGPT a question"
              maxLength={800}
            />
            <button
              type="submit"
              className="issat-send"
              disabled={busy || !draft.trim()}
              aria-label="Send question"
            >
              <IconArrowRight />
            </button>
          </form>

          <div className="issat-chat-foot">
            <span>ENTER TO SEND · SHIFT+ENTER FOR A NEW LINE</span>
            <span>AI ANSWERS CAN BE WRONG · VERIFY BEFORE QUOTING</span>
          </div>
        </section>
      </div>
    </SlideShell>
  );
}
