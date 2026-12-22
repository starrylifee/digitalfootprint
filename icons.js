(function () {
  'use strict';
  const paths = {
    sound: 'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
    quiet: 'M3 9h4l5-5v16l-5-5H3ZM16 10l5 5m0-5-5 5',
    question: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 5 2l-2 2v.7M12 17h.01',
    back: 'M4 12H20M11 5l-7 7 7 7',
    next: 'M4 12H20M13 5l7 7-7 7',
    chevron: 'M9 5l7 7-7 7',
    check: 'M4 12l5 5L20 6',
    crown: 'M4 16 2 6l6 4 4-7 4 7 6-4-2 10H4ZM5 20h14',
    close: 'M5 5l14 14M5 19 19 5',
    home: 'M3 10 12 3l9 7v10H15v-6H9v6H3Z',
    retry: 'M3 4v6h6M3.3 10a9 9 0 1 1 2 8',
    dice: 'M2.5 6a3.5 3.5 0 0 1 3.5-3.5h12A3.5 3.5 0 0 1 21.5 6v12a3.5 3.5 0 0 1-3.5 3.5H6a3.5 3.5 0 0 1-3.5-3.5ZM7.5 7.5h.1m-.1 9h.1M12 12h.1m4.4-4.5h.1m-.1 9h.1',
    star: 'm12 2 3 6.5 7 1-5.2 5.1L18 22l-6-3.6L6 22l1.2-7.4L2 9.5l7-1Z',
    bolt: 'M14 2 4 14h7l-1 8 10-12h-7Z',
    down: 'M12 2v13M6 9l6 6 6-6M3 16v4h18v-4',
    shield: 'm12 2 9 3v6q0 6-9 11-9-5-9-11V5ZM8 12l3 3 5-6',
    clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2',
    eye: 'M1.5 12Q12-4 22.5 12q-10.5 16-21 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    lock: 'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3M12 15v2',
    globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2C6 7 6 17 12 22 18 17 18 7 12 2Z',
    heart: 'M12 21 3.5 12a5.3 5.3 0 1 1 8.5-6 5.3 5.3 0 1 1 8.5 6Z',
    phone: 'M5 3 9 2l2 6-3 2q1 4 6 6l2-3 6 2-1 4q-1 5-8 1Q5 16 3 9q-2-5 2-6Z',
    pin: 'M20 10q0 5-8 12-8-7-8-12a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    music: 'M8 17V6l12-3v12M8 10l12-3M8 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM20 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    cake: 'M3 21V11q0-2 2-2h14q2 0 2 2v10ZM7 9V5m5 4V3m5 6V5M3 14q3 4 6 0 3 4 6 0 3 4 6 0',
    smile: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM8 14q4 6 8 0M8 9v1m8-1v1',
    chat: 'M2 6q0-3 3-3h14q3 0 3 3v9q0 3-3 3h-9l-6 4v-4q-2-.5-2-3ZM7 9h10M7 13h6',
    pencil: 'M4 15 16 3q2-2 5 1 2 2 0 4L9 20l-7 2Zm10-9 5 5',
    eraser: 'M2 12l7-8h12v16H9ZM11 9l6 6m-6 0 6-6',
    grid: 'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',
    keyboard: 'M2 5h20v14H2ZM6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8',
    list: 'M4 5h.1M4 12h.1M4 19h.1M9 5h11M9 12h11M9 19h11',
    light: 'M9 17c0-3-4-4-4-8a7 7 0 1 1 14 0c0 4-4 5-4 8ZM10 21h4'
  };
  window.heroIcon = name => `<svg class="ico i-${name}" aria-hidden="true" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
  window.heroPrint = (sign = '', label = '') => `<svg class="sole" viewBox="0 0 48 80" aria-hidden="true">
    <g fill="currentColor" stroke="var(--edge, currentColor)" stroke-width="2">
      <path d="M7 42C3 31 2 18 9 9Q19-4 34 4C44 10 45 27 39 36L32 47Z"/>
      <path d="M9 49 31 54 33 64Q31 78 20 78 10 77 8 68Z"/>
    </g>
    <g fill="none" stroke="var(--tread, #151f36)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <path d="m9 11 12-5 14 6M8 37l13-3 13 4M10 60l11-3 10 5M14 69l6-2 9 4"/>
      ${sign === 'yes' ? '<path stroke-width="5" d="m13 24 6 6 12-13"/>' :
        sign === 'retry' ? '<path stroke-width="4" d="M14 16v8h8m-8 0a9 9 0 1 1 4 7"/>' : ''}
    </g>${label ? `<text x="23" y="31" text-anchor="middle" font-size="22" font-weight="950" fill="var(--tread, #151f36)">${label}</text>` : ''}</svg>`;
})();
