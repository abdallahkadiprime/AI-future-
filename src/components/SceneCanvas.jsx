import React, { useEffect, useRef, useState } from 'react';
import { SceneEngine } from '../three/SceneEngine.js';

export default function SceneCanvas({ onReady }) {
  const canvasRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let engine;
    try {
      engine = new SceneEngine(canvasRef.current);
      onReady?.(engine);
    } catch (error) {
      console.error('WebGL scene failed:', error);
      setFailed(true);
    }
    return () => {
      engine?.dispose();
    };
  }, [onReady]);

  return (
    <>
      {!failed && <canvas ref={canvasRef} id="gl" className="scene-canvas" aria-hidden="true" />}
      {failed && <div className="webgl-fallback" aria-hidden="true" />}
    </>
  );
}
