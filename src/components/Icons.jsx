import React from 'react';

const base = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

export const IconArrowLeft = (p) => (
  <svg {...base} {...p}>
    <path d="M19 12H5" />
    <path d="m11 18-6-6 6-6" />
  </svg>
);

export const IconArrowRight = (p) => (
  <svg {...base} {...p}>
    <path d="M5 12h14" />
    <path d="m13 6 6 6-6 6" />
  </svg>
);

export const IconMap = (p) => (
  <svg {...base} {...p}>
    <circle cx="6" cy="18" r="1.6" />
    <circle cx="12" cy="7" r="1.6" />
    <circle cx="19" cy="15" r="1.6" />
    <path d="M7.2 16.8 10.8 8.6M13.4 8.2l4.2 5.4M7.6 18h9.8" />
  </svg>
);

export const IconPresenter = (p) => (
  <svg {...base} {...p}>
    <rect x="3" y="4" width="18" height="12" rx="2" />
    <path d="M8 20h8M12 16v4M7 8h6M7 11h10" />
  </svg>
);

export const IconSource = (p) => (
  <svg {...base} {...p}>
    <path d="M5 4h9l5 5v11H5z" />
    <path d="M14 4v5h5M8 12h8M8 15h6" />
  </svg>
);

export const IconFullscreen = (p) => (
  <svg {...base} {...p}>
    <path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" />
  </svg>
);

export const IconClose = (p) => (
  <svg {...base} {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

export const IconReplay = (p) => (
  <svg {...base} {...p}>
    <path d="M4 12a8 8 0 1 0 2.35-5.65L4 8.7" />
    <path d="M4 4v4.7h4.7" />
  </svg>
);

export const IconPlay = (p) => (
  <svg {...base} {...p}>
    <path d="M7 4.5v15l12-7.5z" />
  </svg>
);

export const IconPause = (p) => (
  <svg {...base} {...p}>
    <path d="M8 5v14M16 5v14" />
  </svg>
);

export const IconSpark = (p) => (
  <svg {...base} {...p}>
    <path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.8 2.8M16.2 16.2 19 19M19 5l-2.8 2.8M7.8 16.2 5 19" />
    <circle cx="12" cy="12" r="3.2" />
  </svg>
);

export const IconClock = (p) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3.2 2" />
  </svg>
);

export const IconCheck = (p) => (
  <svg {...base} {...p}>
    <path d="m4 12.5 5 5L20 6.5" />
  </svg>
);

export const IconKey = (p) => (
  <svg {...base} {...p}>
    <circle cx="8" cy="15" r="4" />
    <path d="m11 12 8-8M16 7l3 3M14 9l3 3" />
  </svg>
);
