import React, { useEffect, useState } from 'react';
import { IconArrowRight, IconFullscreen } from '../components/Icons.jsx';

/**
 * Slide 1 is intentionally wordless: the Three.js void, anomaly, drones and
 * particle field are the entire stage. Everything interactive happens on the
 * canvas, except for the small advance and fullscreen controls in the corner.
 */
export default function S00Void({ onFullscreen, onNext }) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const sync = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', sync);
    sync();
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  return (
    <section className="slide s-void" aria-label="Opening remarks in the void">
      <button
        type="button"
        className="void-next"
        onClick={() => onNext?.()}
        title="Next slide"
        aria-label="Next slide"
      >
        <span>Next</span>
        <IconArrowRight />
      </button>
      <button
        type="button"
        className={`void-fs${isFullscreen ? ' is-on' : ''}`}
        onClick={() => onFullscreen?.()}
        title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
        aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
      >
        <IconFullscreen />
      </button>
    </section>
  );
}
