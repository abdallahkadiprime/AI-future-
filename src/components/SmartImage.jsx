import React, { useEffect, useMemo, useState } from 'react';

const escapeXml = (s = '') =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export function svgFallback(label = 'Future Talk', accent = '#5ee7ff', initials = '') {
  const safe = escapeXml(label);
  const tag = escapeXml(initials || label.slice(0, 2).toUpperCase());
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#071022"/>
          <stop offset=".55" stop-color="${accent}" stop-opacity=".32"/>
          <stop offset="1" stop-color="#03050c"/>
        </linearGradient>
        <radialGradient id="r" cx="68%" cy="24%" r="76%">
          <stop offset="0" stop-color="${accent}" stop-opacity=".35"/>
          <stop offset="1" stop-color="${accent}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="800" height="1000" fill="#050912"/>
      <rect width="800" height="1000" fill="url(#g)"/>
      <rect width="800" height="1000" fill="url(#r)"/>
      <g stroke="${accent}" stroke-opacity=".22" fill="none">
        <circle cx="400" cy="390" r="210"/>
        <circle cx="400" cy="390" r="150"/>
        <path d="M60 760 Q220 640 400 720 T740 690"/>
        <path d="M60 820 Q220 700 400 780 T740 750"/>
      </g>
      <text x="400" y="415" text-anchor="middle" fill="#f4f0e6" font-family="Inter, sans-serif" font-size="150" font-weight="700" opacity=".92">${tag}</text>
      <text x="400" y="930" text-anchor="middle" fill="#93a6c9" font-family="Inter, sans-serif" font-size="28" letter-spacing="6">${safe.toUpperCase()}</text>
    </svg>
  `)}`;
}

export default function SmartImage({
  src,
  fallbacks = [],
  alt = '',
  label,
  accent = '#5ee7ff',
  initials = '',
  className = '',
  imgClassName = '',
  loading = 'lazy',
  ...rest
}) {
  const sources = useMemo(() => [src, ...fallbacks].filter(Boolean), [src, fallbacks]);
  const [cursor, setCursor] = useState(0);
  const [dead, setDead] = useState(false);
  const fallback = useMemo(() => svgFallback(label || alt, accent, initials), [label, alt, accent, initials]);

  useEffect(() => {
    setCursor(0);
    setDead(false);
  }, [src]);

  const active = dead || !sources[cursor] ? fallback : sources[cursor];
  return (
    <span className={`smart-image ${className}`}>
      <img
        src={active}
        alt={alt}
        className={imgClassName}
        loading={loading}
        draggable={false}
        onError={() => {
          if (cursor < sources.length - 1) setCursor((c) => c + 1);
          else setDead(true);
        }}
        {...rest}
      />
    </span>
  );
}
