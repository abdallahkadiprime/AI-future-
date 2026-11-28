import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import SceneCanvas from './components/SceneCanvas.jsx';
import HUD from './components/HUD.jsx';
import PresenterMode from './components/PresenterMode.jsx';
import BirdseyeMap from './components/BirdseyeMap.jsx';
import SourceDrawer from './components/SourceDrawer.jsx';
import { SLIDES } from './data/deck.js';

import S00Void from './slides/S00Void.jsx';
import S01Question from './slides/S01Question.jsx';
import S02Constellation from './slides/S02Constellation.jsx';
import S03Voices from './slides/S03Voices.jsx';
import S04Matrix from './slides/S04Matrix.jsx';
import S05Ownership from './slides/S05Ownership.jsx';
import S06Scenarios from './slides/S06Scenarios.jsx';
import S07Surfers from './slides/S07Surfers.jsx';
import S08Builder from './slides/S08Builder.jsx';
import S09Pitch from './slides/S09Pitch.jsx';
import S10Robotics from './slides/S10Robotics.jsx';
import S10Videos from './slides/S10Videos.jsx';
import S11HumanCore from './slides/S11HumanCore.jsx';
import S12Verdict from './slides/S12Verdict.jsx';
import S13IssatGPT from './slides/S13IssatGPT.jsx';

const initialIndex = (() => {
  const param = Number(new URLSearchParams(window.location.search).get('slide'));
  if (Number.isFinite(param) && param >= 1) return Math.min(SLIDES.length - 1, param - 1);
  return 0;
})();

export default function App() {
  const [index, setIndex] = useState(initialIndex);
  const [engine, setEngine] = useState(null);
  const [presenter, setPresenter] = useState(false);
  const [overview, setOverview] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [activeSource, setActiveSource] = useState(null);
  const [sessionStart, setSessionStart] = useState(() => performance.now());
  const [slideStart, setSlideStart] = useState(() => performance.now());
  const [now, setNow] = useState(() => performance.now());
  const indexRef = useRef(initialIndex);

  const onReady = useCallback((sceneEngine) => {
    setEngine(sceneEngine);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setNow(performance.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  const goTo = useCallback((n) => {
    const next = Math.max(0, Math.min(SLIDES.length - 1, Number(n) || 0));
    setIndex(next);
    indexRef.current = next;
    setSlideStart(performance.now());
    setOverview(false);
    setActiveSource(null);
    engine?.setOverview?.(false);
  }, [engine]);

  const resetTimers = useCallback(() => {
    const t = performance.now();
    setSessionStart(t);
    setSlideStart(t);
    setNow(t);
  }, []);

  const togglePresenter = useCallback(() => {
    setPresenter((v) => {
      if (!v) setOverview(false);
      return !v;
    });
    engine?.setOverview?.(false);
  }, [engine]);

  const openMap = useCallback(() => {
    setOverview(true);
    setPresenter(false);
    engine?.setOverview?.(true);
  }, [engine]);

  const closeMap = useCallback(() => {
    setOverview(false);
    engine?.setOverview?.(false);
  }, [engine]);

  const toggleOverview = useCallback(() => {
    if (overview) closeMap();
    else openMap();
  }, [overview, openMap, closeMap]);

  const openSources = useCallback((key = null) => {
    setActiveSource(key);
    setSourcesOpen(true);
  }, []);

  const closeSources = useCallback(() => {
    setSourcesOpen(false);
    setActiveSource(null);
  }, []);

  const toggleSources = useCallback(() => {
    if (sourcesOpen) closeSources();
    else openSources();
  }, [sourcesOpen, closeSources, openSources]);

  const fullscreen = useCallback(() => {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
    } catch (error) {
      console.warn('Fullscreen unavailable', error);
    }
  }, []);

  const replay = useCallback(() => {
    const t = performance.now();
    setIndex(0);
    indexRef.current = 0;
    setSessionStart(t);
    setSlideStart(t);
    setNow(t);
    setPresenter(false);
    setOverview(false);
    setSourcesOpen(false);
    setActiveSource(null);
    engine?.setOverview?.(false);
    engine?.setSlide?.(SLIDES[0], 0);
    engine?.poke?.();
  }, [engine]);

  useEffect(() => {
    if (!engine) return;
    engine.setSlide(SLIDES[index], index);
  }, [engine, index]);

  useEffect(() => {
    const onDeckGo = (e) => goTo(e.detail);
    window.addEventListener('deck:go', onDeckGo);
    return () => window.removeEventListener('deck:go', onDeckGo);
  }, [goTo]);

  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      const key = e.key;
      const lower = key.toLowerCase();

      if (key === 'ArrowRight' || key === 'PageDown' || key === ' ') {
        e.preventDefault();
        goTo(indexRef.current + 1);
      } else if (key === 'ArrowLeft' || key === 'PageUp') {
        e.preventDefault();
        goTo(indexRef.current - 1);
      } else if (lower === 'p') {
        e.preventDefault();
        togglePresenter();
      } else if (lower === 'o') {
        e.preventDefault();
        toggleOverview();
      } else if (lower === 's') {
        e.preventDefault();
        toggleSources();
      } else if (lower === 'f') {
        e.preventDefault();
        fullscreen();
      } else if (lower === 't') {
        e.preventDefault();
        resetTimers();
      } else if (key === 'Escape') {
        if (sourcesOpen) closeSources();
        else if (overview) closeMap();
        else if (presenter) setPresenter(false);
      } else if (/^[1-9]$/.test(key)) {
        e.preventDefault();
        goTo(Number(key) - 1);
      } else if (key === '0') {
        e.preventDefault();
        goTo(9);
      } else if (key === '-') {
        e.preventDefault();
        goTo(10);
      } else if (key === '=') {
        e.preventDefault();
        goTo(11);
      } else if (key === '[') {
        e.preventDefault();
        goTo(12);
      } else if (key === ']') {
        e.preventDefault();
        goTo(13);
      } else if (key === '\\') {
        e.preventDefault();
        goTo(14);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goTo, togglePresenter, toggleOverview, toggleSources, fullscreen, resetTimers, sourcesOpen, overview, presenter, closeSources, closeMap]);

  useEffect(() => {
    indexRef.current = index;
  }, [index]);

  useEffect(() => {
    document.title = `${SLIDES[index].n} · ${SLIDES[index].title} — Future Talk 2026`;
    const url = new URL(window.location.href);
    if (index === 0) url.searchParams.delete('slide');
    else url.searchParams.set('slide', String(index + 1));
    window.history.replaceState(null, '', url);
  }, [index]);

  const slide = SLIDES[index];
  const slideElapsed = now - slideStart;
  const sessionElapsed = now - sessionStart;

  const common = {
    onNext: () => goTo(index + 1),
    onPrev: () => goTo(index - 1),
    onSource: openSources,
    onSources: () => openSources(),
    onMap: openMap,
    onReplay: replay,
  };

  let content = null;
  switch (index) {
    case 0:
      content = <S00Void onFullscreen={fullscreen} onNext={common.onNext} />;
      break;
    case 1:
      content = <S01Question engine={engine} onNext={common.onNext} onSources={common.onSources} />;
      break;
    case 2:
      content = <S02Constellation onGo={goTo} onMap={openMap} onSources={common.onSources} />;
      break;
    case 3:
      content = <S03Voices onSource={openSources} onNext={common.onNext} />;
      break;
    case 4:
      content = <S04Matrix onSource={openSources} onNext={common.onNext} />;
      break;
    case 5:
      content = <S05Ownership onSource={openSources} onNext={common.onNext} />;
      break;
    case 6:
      content = <S06Scenarios engine={engine} onSource={openSources} onNext={common.onNext} />;
      break;
    case 7:
      content = <S07Surfers engine={engine} onSource={openSources} onNext={common.onNext} />;
      break;
    case 8:
      content = <S08Builder engine={engine} onSource={openSources} onNext={common.onNext} />;
      break;
    case 9:
      content = <S09Pitch engine={engine} onSource={openSources} onNext={common.onNext} />;
      break;
    case 10:
      content = <S10Robotics engine={engine} onSource={openSources} onNext={common.onNext} />;
      break;
    case 11:
      content = <S10Videos onSource={openSources} onNext={common.onNext} />;
      break;
    case 12:
      content = <S11HumanCore engine={engine} onSource={openSources} onNext={common.onNext} />;
      break;
    case 13:
      content = <S13IssatGPT />;
      break;
    case 14:
      content = <S12Verdict onReplay={replay} onSource={() => openSources()} />;
      break;
    default:
      content = null;
  }

  return (
    <div className={`app${presenter ? ' presenter-open' : ''}${overview ? ' overview-open' : ''}`}>
      <SceneCanvas onReady={onReady} />
      <div className="vignette" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />
      <div className="scanline" aria-hidden="true" />

      <main className="stage" aria-live="polite">
        {content ? React.cloneElement(content, { key: slide.id }) : null}
      </main>

      {index !== 0 && (
        <HUD
          index={index}
          onPrev={common.onPrev}
          onNext={common.onNext}
          onMap={toggleOverview}
          onPresenter={togglePresenter}
          onSources={toggleSources}
          onFullscreen={fullscreen}
          presenter={presenter}
          overview={overview}
          sources={sourcesOpen}
        />
      )}

      <AnimatePresence>
        {presenter && (
          <PresenterMode
            key="presenter"
            open={presenter}
            slide={slide}
            index={index}
            sessionElapsed={sessionElapsed}
            slideElapsed={slideElapsed}
            onClose={() => setPresenter(false)}
            onReset={resetTimers}
            onSources={() => openSources()}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {overview && (
          <BirdseyeMap
            key="map"
            open={overview}
            index={index}
            onSelect={(i) => { closeMap(); goTo(i); }}
            onClose={closeMap}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {sourcesOpen && (
          <SourceDrawer
            key="sources"
            open={sourcesOpen}
            activeKey={activeSource}
            onClose={closeSources}
          />
        )}
      </AnimatePresence>

      <div className="sr-only">
        Slide {slide.n} of {SLIDES.length}: {slide.title}. {slide.act}.
      </div>
    </div>
  );
}
