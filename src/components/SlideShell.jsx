import React from 'react';
import { motion } from 'framer-motion';

export default function SlideShell({ className = '', children, label }) {
  return (
    <motion.section
      className={`slide ${className}`}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      aria-label={label}
    >
      {children}
    </motion.section>
  );
}

export function Kicker({ children, tone }) {
  return (
    <div className="slide-kicker" style={tone ? { color: tone } : undefined}>
      <span className="kicker-rule" />
      {children}
    </div>
  );
}

export function SourceNote({ children, onClick }) {
  return (
    <button type="button" className="source-note" onClick={onClick}>
      {children} <span aria-hidden="true">↗</span>
    </button>
  );
}
