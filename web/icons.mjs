const icons = {
  down: 'M6 9l6 6 6-6',
  right: 'M4 12h16m-6-6 6 6-6 6',
  reset: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  route:
    'M5 15V9a5 5 0 0 1 10 0v6a4 4 0 0 0 4 4 M2 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M16 6a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  path: 'M7 18h10a4 4 0 1 0 0-8H8a3 3 0 1 1 0-6h8 M2 18a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0 M16 4a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
  x: 'M6 6l12 12M6 18 18 6',
  check: 'M4.5 12.5 10 18l10-12',
  checkList:
    'M9 5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3M9 3h6v4H9z M8 14l3 3 5-6',
  upload: 'M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  export: 'M12 3v12m-5-5 5 5 5-5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4',
  lock: 'M5 10h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1M8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
  link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7L12 5m2 6a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7L12 19',
  external: 'M13 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M10 14 21 3m-7 0h7v7',
  copy: 'M9 8h10q2 0 2 2v9q0 2-2 2H9q-2 0-2-2v-9q0-2 2-2M16 5V4q0-2-2-2H5Q3 2 3 4v10q0 2 2 2',
  book: 'M12 6c-3-2-6-2-10-2v15c4 0 7 0 10 2 3-2 6-2 10-2V4c-4 0-7 0-10 2v15',
  globe: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M2 12h20M12 2c-6 6-6 14 0 20 6-6 6-14 0-20',
  moon: 'M21 14a9.5 9.5 0 0 1-11-11 9.5 9.5 0 1 0 11 11Z',
  sun: 'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  stop: 'M12 3 1.8 21h20.4L12 3zM12 9v5m0 3v.2',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h6',
  settings:
    'M3 6h6m4 0h8M3 18h8m4 0h6M3 12h2m4 0h12M9 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M5 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M11 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  info: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M12 11v5m0-9v.2',
  flag: 'M5 21V4c6-5 9 4 15 0v10c-6 4-10-5-15 0',
  code: 'M6 6 1 12l5 6m12-12 5 6-5 6M14 4l-4 16',
  print: 'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6z',
  sticky: 'M6 3H4a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1H6m2 5h8m-8 4h8m-8 4h4',
}
export function icon(name, s = 18) {
  return (
    '<svg viewBox="0 0 24 24" width="' +
    s +
    '" height="' +
    s +
    '" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    icons[name] +
    '"/></svg>'
  )
}
export function projectIcon(id) {
  const glyphs = {
    immich: ['#ff4a4f', '#ffb805', '#1bc494', '#189ef3', '#7047e8']
      .map(
        (color, i) =>
          '<path fill="' +
          color +
          '" transform="rotate(' +
          i * 72 +
          ' 16 16)" d="M16.4 13.9C14.1 7 6.5 4.5 12.7 1.8c3.7-1.6 9.1.3 10.6 3.3-3.8 1.2-5.3 4.8-6.9 8.8Z"/>',
      )
      .join(''),
    gitlab:
      '<path fill="#e34429" d="M16 30 1 18 5 3 10 12h12l5-9 4 15Z"/><path fill="#fcad35" d="M1 18 10 12 16 30 22 12 31 18 16 30Z"/>',
    nextcloud:
      '<g fill="none" stroke-width="3.5" stroke="#069bde"><circle cx="16" cy="16" r="7.5"/><circle cx="4" cy="16" r="2.8"/><circle cx="28" cy="16" r="2.8"/></g>',
  }
  return '<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">' + (glyphs[id] || '') + '</svg>'
}

export function waves() {
  // Two families of contour lines sit behind the release rail.
  let lines = ''
  for (let n = 0; n < 34; n++) {
    lines +=
      '<path d="M -10 ' +
      (108 + n * 5) +
      ' C 90 ' +
      (60 + n * 5) +
      ' 145 ' +
      (270 - n * 4) +
      ' 382 ' +
      (257 + n * 3) +
      ' S 880 ' +
      (7 + n * 9) +
      ' 1160 ' +
      (n * 4 - 10) +
      '"/>'
  }
  return (
    '<svg width="100%" height="100%" viewBox="0 0 1120 224" preserveAspectRatio="none" fill="none" stroke="#638cff" stroke-opacity=".22" stroke-width=".75" aria-hidden="true">' +
    lines +
    '</svg>'
  )
}
