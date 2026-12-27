/* Christmas Crayon Game Vault: inline SVG artwork. Defines window.ART.
   Put ART.defs in the page once, before any other art: every drawing uses its filters and patterns.
   Vault wheel centre in ART.scene: (400, 345) in viewBox units; transform-origin is already set on g.wheel. */
(function () {
  var K = '#2b2430', PAPER = '#fffdf7';
  var COL = { red: '#e0262f', green: '#1f9d4d', dark: '#12703a', yellow: '#ffc814', blue: '#2f9be6', orange: '#ff8a1f', pink: '#ff7fae', brown: '#8a4b25', purple: '#7b4bc4', black: K, snow: '#cfe4f5', skin: '#ffb98c' };

  /* ---------- helpers ---------- */
  function n(v) { return Math.round(v * 10) / 10; }
  function mix(a, b, t) {
    var o = '#';
    for (var i = 1; i < 7; i += 2) {
      var x = parseInt(a.substr(i, 2), 16), y = parseInt(b.substr(i, 2), 16);
      o += ('0' + Math.round(x + (y - x) * t).toString(16)).slice(-2);
    }
    return o;
  }
  function rng(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  // scribbled fill nudged off its outline, then the wax outline on top
  function f(el, c, w, dx, dy) {
    w = w === undefined ? 3.6 : w;
    return '<' + el + ' fill="url(#h-' + c + ')" stroke="' + (c === 'snow' ? '#fff' : COL[c]) + '" stroke-width="' + n(w * 0.7) + '" transform="translate(' + (dx === undefined ? 1.3 : dx) + ' ' + (dy === undefined ? -1.1 : dy) + ')"/>' +
      '<' + el + ' fill="none" stroke="' + K + '" stroke-width="' + w + '"/>';
  }
  function P(d, c, w, dx, dy) { return f('path d="' + d + '"', c, w, dx, dy); }
  function C(x, y, r, c, w, dx, dy) { return f('circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + r + '"', c, w, dx, dy); }
  function E(x, y, rx, ry, c, w) { return f('ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '"', c, w); }
  function R(x, y, w, h, r, c, sw) { return f('rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '"', c, sw); }
  function L(d, c, w, x) { return '<path d="' + d + '" fill="none" stroke="' + (COL[c] || c) + '" stroke-width="' + w + '"' + (x || '') + '/>'; }
  function D(x, y, r, c) { return '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + r + '" fill="' + (COL[c] || c || K) + '"/>'; }
  function T(t, s) { return '<g transform="' + t + '">' + s + '</g>'; }
  function star(x, y, r, c, w, rot) {
    var d = '';
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5 + (rot || 0), q = i % 2 ? r * 0.48 : r;
      d += (i ? 'L' : 'M') + n(x + q * Math.cos(a)) + ' ' + n(y + q * Math.sin(a));
    }
    return P(d + 'Z', c, w);
  }
  function bumps(cx, cy, r, k, b) {
    var d = '';
    for (var i = 0; i <= k; i++) {
      var a = i * 2 * Math.PI / k, m = a - Math.PI / k;
      var p = n(cx + r * Math.cos(a)) + ' ' + n(cy + r * Math.sin(a));
      d += i ? 'Q' + n(cx + (r + b) * Math.cos(m)) + ' ' + n(cy + (r + b) * Math.sin(m)) + ' ' + p : 'M' + p;
    }
    return d + 'Z';
  }
  function flake(x, y, r, w) {
    var d = '';
    for (var i = 0; i < 3; i++) {
      var a = i * Math.PI / 3 + 0.2, c = r * Math.cos(a), s = r * Math.sin(a);
      d += 'M' + n(x - c) + ' ' + n(y - s) + 'L' + n(x + c) + ' ' + n(y + s);
    }
    return L(d, '#fff', w || 4);
  }
  function holly(x, y, s, rot) {
    var leaf = 'M0 0Q-5 -9 -11 -6Q-13 -14 -20 -11Q-23 -17 -31 -12Q-28 -4 -21 -3Q-19 4 -12 1Q-7 6 0 0Z';
    return T('translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ') scale(' + s + ')',
      P(leaf, 'green', 3) + T('scale(-1 1)', P(leaf, 'green', 3)) + C(-4, 1, 5, 'red', 2.6) + C(5, 0, 5, 'red', 2.6) + C(0, -7, 5, 'red', 2.6));
  }
  function gift(x, y, w, h, c, r) {
    var m = x + w / 2, k = Math.max(5, w * 0.16);
    return R(x, y, w, h, 2, c, 4.5) +
      L('M' + m + ' ' + (y + 3) + 'V' + (y + h - 3) + 'M' + (x + 3) + ' ' + (y + h * 0.42) + 'H' + (x + w - 3), r, k) +
      P('M' + m + ' ' + y + 'q' + (-w * 0.42) + ' ' + (-w * 0.02) + ' ' + (-w * 0.3) + ' ' + (-w * 0.25) + 'q' + w * 0.2 + ' ' + (-w * 0.08) + ' ' + w * 0.3 + ' ' + w * 0.25 +
        'q' + w * 0.12 + ' ' + (-w * 0.34) + ' ' + w * 0.32 + ' ' + (-w * 0.24) + 'q' + w * 0.08 + ' ' + w * 0.22 + ' ' + (-w * 0.32) + ' ' + w * 0.24 + 'Z', r, 4);
  }
  // spoked vault wheel
  function wheel(cx, cy, r, k, u) {
    var a, i, s = '', kn = '';
    for (i = 0; i < k; i++) {
      a = i * 2 * Math.PI / k - Math.PI / 2;
      s += 'M' + cx + ' ' + cy + 'L' + n(cx + r * 1.26 * Math.cos(a)) + ' ' + n(cy + r * 1.26 * Math.sin(a));
      kn += C(cx + r * 1.34 * Math.cos(a), cy + r * 1.34 * Math.sin(a), n(r * 0.17), i % 2 ? 'green' : 'blue', u * 0.8);
    }
    var ring = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke=';
    return L(s, K, u * 3.2) + ring + '"' + K + '" stroke-width="' + n(u * 4.4) + '"/>' +
      L(s, '#ffc814', u * 1.5) + ring + '"url(#h-yellow)" stroke-width="' + n(u * 2.6) + '"/>' + kn + C(cx, cy, n(r * 0.33), 'orange', u);
  }
  var OPEN = ' stroke-linecap="round" stroke-linejoin="round"';
  function icon(s) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><g filter="url(#wax)" fill="none"' + OPEN + '>' + s + '</g></svg>';
  }

  /* ---------- defs ---------- */
  function hatch(id, base, a, b, deg) {
    var r = rng(id.length * 977 + id.charCodeAt(0) * 131 + id.charCodeAt(1)), s = '', i;
    // each stroke leaves the tile where it entered, so tiles join with no seam
    for (i = 0; i < 7; i++) {
      var x = n(3 + i * 6 + (r() - 0.5) * 2), w = n(3.4 + r() * 2);
      s += '<path d="M' + x + ' -2V0C' + n(x + (r() - 0.5) * 5) + ' 15 ' + n(x + (r() - 0.5) * 5) + ' 31 ' + x + ' 46V48" stroke="' + (i % 3 === 1 ? b : a) + '" stroke-width="' + w + '"/>';
    }
    return '<pattern id="h-' + id + '" width="42" height="46" patternUnits="userSpaceOnUse" patternTransform="rotate(' + deg + ')"><rect width="42" height="46" fill="' + base + '"/><g fill="none">' + s + '</g></pattern>';
  }
  function wax(id, f1, s1, f2) {
    return '<filter id="' + id + '" x="-12%" y="-12%" width="124%" height="124%" color-interpolation-filters="sRGB">' +
      '<feTurbulence type="fractalNoise" baseFrequency="' + f1 + '" numOctaves="2" seed="4" result="n"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="n" scale="' + s1 + '" xChannelSelector="R" yChannelSelector="G" result="d"/>' +
      '<feTurbulence type="fractalNoise" baseFrequency="' + f2 + '" numOctaves="2" seed="9" result="g"/>' +
      '<feColorMatrix in="g" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -7 5.2" result="t"/>' +
      '<feComposite in="d" in2="t" operator="in"/></filter>';
  }
  var pats = '';
  ['red', 'green', 'yellow', 'blue', 'orange', 'pink', 'brown', 'purple', 'dark'].forEach(function (k, i) {
    pats += hatch(k, mix(COL[k], PAPER, 0.38), COL[k], mix(COL[k], k === 'yellow' ? '#ff8a1f' : K, k === 'yellow' ? 0.3 : 0.16), 32 + (i % 4) * 7);
  });
  pats += hatch('snow', '#ffffff', '#f3f9fe', '#dcecf8', 60) + hatch('skin', '#ffe0c8', '#ffcfae', '#ffc39c', 40) + hatch('black', '#5a5163', K, '#1d1822', 38);

  var defs = '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute"><defs>' +
    wax('wax', 0.045, 5, 0.42) + wax('wax-lg', 0.022, 9, 0.3) +
    '<filter id="wobble" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G"/></filter>' +
    pats + '</defs></svg>';

  /* ---------- icons ---------- */
  var I = {};
  function tape() { return R(20, 41, 60, 15, 2, 'snow', 3.4) + L('M31 44L27 53M44 44L40 53M57 44L53 53M70 44L66 53', 'red', 5.5); }
  I.taboo = icon(
    P('M5 47C16 25 34 10 43 17Q50 23 57 17C66 10 84 25 95 47C84 74 68 84 50 84S16 74 5 47Z', 'red') +
    P('M16 47Q34 32 50 37Q66 32 84 47Q70 68 50 68T16 47Z', 'black', 3) +
    '<path d="M23 44Q36 35 50 40Q64 35 77 44L72 51Q50 56 28 51Z" fill="#fff"/>' + L('M37 40V52M50 41V53M63 40V52', K, 2) +
    T('rotate(38 50 49)', tape()) + T('rotate(-38 50 49)', tape()));
  I.headsup = icon(
    P('M24 32Q30 6 57 6Q74 7 84 21Q77 19 71 19Q76 26 76 33Z', 'red') + C(86, 23, 6.5, 'snow', 3) +
    P('M22 52Q20 95 50 95T78 52Z', 'skin') +
    R(9, 27, 82, 36, 6, 'black') + '<rect x="20" y="33" width="60" height="24" rx="2" fill="#fffdf7"/>' + D(14.5, 45, 2.2, '#fff') +
    star(33, 45, 8.5, 'yellow', 2.4) + L('M48 41H73M48 49H65', 'red', 5) +
    P('M4 58Q4 50 12 51L20 53Q23 57 18 59L15 60Q17 71 9 71Q3 69 4 58Z', 'skin', 3) + T('translate(100 0) scale(-1 1)', P('M4 58Q4 50 12 51L20 53Q23 57 18 59L15 60Q17 71 9 71Q3 69 4 58Z', 'skin', 3)) +
    D(39, 71, 3.4) + D(61, 71, 3.4) + '<path d="M37 78Q50 82 63 78Q60 90 50 90T37 78Z" fill="#e0262f" stroke="#2b2430" stroke-width="3"/>' + D(31, 77, 3.6, 'pink') + D(69, 77, 3.6, 'pink'));
  I.cah = icon(
    T('rotate(-13 35 55)', R(13, 14, 45, 68, 6, 'black') + L('M22 28H48M22 39H42', '#fff', 5) + L('M22 57H48', '#ffc814', 5)) +
    T('rotate(13 66 56)', R(43, 22, 45, 68, 6, 'snow') + L('M52 37H78M52 48H78M52 59H68', K, 4.6)) + holly(72, 82, 0.55, 12));
  I.codenames = icon(
    P('M14 95Q16 74 36 70H64Q84 74 86 95Z', 'brown') + C(50, 53, 24, 'snow') +
    P('M36 72L50 84L64 72L74 82L58 95L50 86L42 95L26 82Z', 'skin', 3) +
    P('M30 27Q30 4 43 5Q50 10 57 5Q70 4 70 27Z', 'purple') + L('M31 21Q50 26 69 21', 'yellow', 6) +
    P('M8 29Q50 19 92 29Q88 37 50 35T8 29Z', 'purple') +
    P('M29 45H47Q46 57 38 57T29 45ZM53 45H71Q70 57 62 57T53 45Z', 'black', 3) + L('M46 46H54', K, 3.5) + L('M34 48L38 53M58 48L62 53', '#fff', 2.6) +
    P('M48 55Q62 56 78 63Q62 66 49 65Q44 60 48 55Z', 'orange', 3) + D(38, 69, 1.8) + D(43, 72, 1.8) + D(49, 73, 1.8));
  I.wavelength = icon((function () {
    var cols = ['blue', 'green', 'yellow', 'red', 'yellow', 'orange', 'pink'], s = '', i;
    function pt(a) { return n(50 + 42 * Math.cos(a)) + ' ' + n(66 + 42 * Math.sin(a)); }
    for (i = 0; i < 7; i++) s += P('M50 66L' + pt(-Math.PI + i * Math.PI / 7) + 'A42 42 0 0 1 ' + pt(-Math.PI + (i + 1) * Math.PI / 7) + 'Z', cols[i], 2.8);
    return s + R(7, 66, 86, 17, 6, 'purple') + L('M50 66L69 24', K, 9) + L('M50 66L69 24', '#fffdf7', 3.6) + C(50, 66, 9, 'red') + L('M20 75H31M69 75H80', '#fff', 4);
  })());
  I.pictionary = icon(
    R(5, 13, 64, 78, 3, 'snow') + star(33, 25, 8, 'yellow', 2.6) +
    P('M33 32L46 48H40L52 63H44L57 79H10L22 63H15L27 48H21Z', 'green') + D(30, 55, 3.4, 'red') + D(39, 68, 3.4, 'yellow') + D(24, 72, 3.4, 'red') +
    T('translate(57 79) rotate(38)', P('M0 0L-8 -15H8Z', 'red', 3) + R(-10, -62, 20, 47, 2, 'red') + L('M-9 -23H9M-9 -53H9', K, 3) + L('M0 -29V-46', '#fffdf7', 5)));
  I.charades = icon(
    T('rotate(14 70 60)', P('M48 36Q70 44 92 36Q96 82 70 90Q46 82 48 36Z', 'blue') + L('M74 56Q79 51 85 56M67 78Q74 69 82 78', K, 3.6)) +
    T('rotate(-6 38 60)', P('M11 40Q38 48 65 40Q70 86 38 94Q6 86 11 40Z', 'yellow') +
      L('M20 59Q26 50 32 59M44 59Q50 50 56 59', K, 4) + '<path d="M20 69Q38 77 56 69Q52 86 38 86T20 69Z" fill="#e0262f" stroke="#2b2430" stroke-width="3.2"/>' +
      P('M12 37Q17 7 48 7Q62 9 70 25Q62 23 57 22Q62 30 63 38Z', 'red') + R(7, 35, 62, 11, 5.5, 'snow', 3.2) + C(72, 27, 6, 'snow', 3)));
  I.fishbowl = icon(
    T('rotate(-14 38 14)', R(28, 4, 21, 17, 1, 'snow', 3) + L('M33 12H44', 'red', 3)) +
    P('M27 28Q6 40 8 62Q12 90 34 92H66Q88 90 92 62Q94 40 73 28Z', 'snow') +
    '<path d="M11 53Q22 47 32 53T53 53T73 53T90 53Q92 86 66 89H34Q9 86 11 53Z" fill="url(#h-blue)"/>' +
    T('rotate(18 32 63)', R(21, 56, 22, 16, 1, 'snow', 3) + L('M26 64H38', 'green', 3)) +
    T('rotate(-20 48 80)', R(38, 72, 21, 14, 1, 'snow', 3) + L('M43 79H54', 'purple', 3)) +
    T('rotate(9 57 42)', R(47, 35, 22, 16, 1, 'snow', 3) + L('M52 43H64', 'red', 3)) +
    P('M79 63L90 55V75L79 68Q70 77 60 66Q70 55 79 63Z', 'orange', 3) + D(66, 64, 2) +
    R(22, 23, 56, 9, 4.5, 'blue', 3.4));
  I.catchphrase = icon(
    L('M46 26Q48 8 62 11T76 20', K, 7) + L('M46 26Q48 8 62 11T76 20', 'brown', 3) +
    C(44, 60, 34, 'black') + L('M12 52L22 60L32 50L43 60L54 50L65 60L76 51', '#ffc814', 5.5) + L('M15 73Q44 84 73 73', '#e0262f', 6.5) +
    L('M24 42Q29 35 36 33', '#fff', 5) + T('rotate(3 46 26)', R(35, 21, 22, 11, 2, 'yellow')) +
    star(81, 24, 14, 'orange', 3, 0.3) + D(81, 24, 4.5, '#fff3b0') + L('M81 4V7M95 12L93 14M97 30L95 29', 'red', 3.6));
  I.five = icon(
    R(42, 5, 16, 11, 2, 'orange', 3.2) + T('rotate(40 50 56)', R(45, 9, 10, 9, 2, 'orange', 3)) + C(50, 57, 36, 'red') + C(50, 57, 27.5, 'snow', 3.2) +
    L('M50 33V36M74 57H71M50 81V78M26 57H29', K, 3.6) + L('M61 43H44L42 55Q59 50 60 61Q58 73 41 69', K, 8.5) + L('M61 43H44L42 55Q59 50 60 61Q58 73 41 69', '#1f9d4d', 4.4));
  I.feud = icon(
    P('M30 36Q31 14 50 14T70 36Z', 'red') + L('M39 28Q41 21 47 20', '#fff', 4) + L('M50 3V7M25 9L29 13M75 9L71 13M15 24L20 26M85 24L80 26', 'orange', 4.4) +
    R(24, 34, 52, 9, 3, 'black', 3) + P('M10 44H90L83 95H17Z', 'blue') + R(23, 52, 54, 34, 3, 'yellow', 3.2) +
    L('M39 60H69M39 69H61M39 78H52', K, 5.4) + D(30.5, 60, 3, 'red') + D(30.5, 69, 3, 'red') + D(30.5, 78, 3, 'red'));
  I.trivia = icon((function () {
    var ant = 'M36 45Q28 34 27 12M28 28Q18 27 13 17M31 36Q17 38 9 31', q = 'M41 14Q42 5 51 5T60 14Q60 20 51 24V29';
    var mir = 'translate(100 0) scale(-1 1)';
    var A = L(ant, K, 8.5) + L(ant, '#b5733f', 4);
    var ear = P('M27 53Q12 41 7 51Q12 64 28 62Z', 'brown', 3.2);
    return A + T(mir, A) + ear + T(mir, ear) + P('M50 39Q73 39 73 60Q73 90 50 94Q27 90 27 60Q27 39 50 39Z', 'brown') +
      '<ellipse cx="50" cy="78" rx="18" ry="12.500" fill="#f0c79a"/>' + '<circle cx="40" cy="56" r="6" fill="#fff"/><circle cx="60" cy="56" r="6" fill="#fff"/>' + D(41, 57, 3.2) + D(59, 57, 3.2) +
      C(50, 72, 8.5, 'red', 3) + D(47, 69, 2.2, '#fff') + L('M41 84Q50 90 59 84', K, 3) + L(q, K, 9.5) + D(51, 36, 5) + L(q, '#ffc814', 5) + D(51, 36, 2.8, 'yellow');
  })());
  I.sync = icon((function () {
    var b = 'M-7 -8Q-21 -9 -21 -1T-10 5L-14 25Q-14 33 -7 32L0 19L7 32Q14 33 14 25L10 5Q21 7 21 -1T7 -8Z';
    function man(c) { return P(b, 'brown') + C(0, -19, 13, 'brown') + D(-4.5, -21, 2.2, '#fff') + D(4.5, -21, 2.2, '#fff') + L('M-5 -14Q0 -10 5 -14', '#fff', 2.6) + L('M-17 -3L-14 1M17 -3L14 1M-10 25L-7 27M10 25L7 27', '#fff', 2.8) + D(0, -1, 2.6, c) + D(0, 7, 2.6, c); }
    return T('translate(27 62) rotate(-5)', man('red')) + T('translate(73 62) rotate(5)', man('green')) +
      P('M50 35Q30 22 35 11Q43 2 50 13Q57 2 65 11Q70 22 50 35Z', 'red');
  })());
  I.lie = icon(
    P('M11 50Q3 78 20 88Q34 99 48 88Q64 82 60 56Q50 66 36 64T11 50Z', 'snow') +
    P('M13 38Q10 62 22 68Q36 74 48 68Q60 60 57 38Z', 'skin', 3.2) +
    P('M12 34Q14 9 42 6Q24 14 57 35Z', 'red') + P('M12 34Q12 6 40 5Q58 8 57 35Z', 'red') + R(7, 31, 56, 11, 5.5, 'snow', 3.2) +
    P('M40 6Q20 2 9 16', 'red', 3.4) + C(8, 19, 6, 'snow', 3) +
    P('M12 60Q6 86 24 90Q36 98 48 89Q64 82 58 60Q52 68 44 66Q35 60 27 67Q18 70 12 60Z', 'snow') + '<path d="M29 74Q36 81 44 74Q42 80 36 80T29 74Z" fill="#e0262f" stroke="#2b2430" stroke-width="2.600"/>' +
    D(27, 49, 3.2) + D(48, 49, 3.2) + D(20, 57, 4, 'pink') +
    P('M37 51Q64 46 90 42Q98 43 96 49Q95 54 89 54Q64 58 38 63Q32 58 37 51Z', 'pink', 3.4) + L('M80 41Q78 32 82 25', 'dark', 3.6) + P('M82 27Q82 14 94 14Q95 26 82 27Z', 'green', 2.8));

  /* ---------- vault icon ---------- */
  function door(cx, cy, s) { // door body without its wheel; s = 1 in the scene
    var i, a, b = '', needles = '', be = '';
    for (i = 0; i < 12; i++) { a = (i + 0.5) * Math.PI / 6; b += C(cx + 93 * Math.cos(a), cy + 93 * Math.sin(a), 6, 'orange', 3); }
    for (i = 0; i < 40; i++) {
      a = i * Math.PI / 20; var r0 = i % 2 ? 110 : 118, r1 = r0 + 15, t = a + 0.09;
      needles += 'M' + n(cx + r0 * Math.cos(a)) + ' ' + n(cy + r0 * Math.sin(a)) + 'L' + n(cx + r1 * Math.cos(t)) + ' ' + n(cy + r1 * Math.sin(t));
    }
    for (i = 0; i < 10; i++) {
      a = (i + 0.5) * Math.PI / 5; if (i === 2 || i === 7) continue;
      be += C(cx + 121 * Math.cos(a), cy + 121 * Math.sin(a), 8.5, ['red', 'yellow', 'blue', 'red', 'pink'][i % 5], 3.5);
    }
    return P(bumps(cx, cy, 127, 20, 17), 'dark', 6, 3, -3) + L(needles, '#5fc96f', 4) + be +
      C(cx, cy, 105, 'yellow', 6, 2, -2) + b + C(cx, cy, 80, 'red', 6, 2, -2) ;
  }
  var vault = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><g filter="url(#wax)" fill="none"' + OPEN + '>' +
    L('M43 11Q43 3 50 3T57 11', K, 4) + P(bumps(50, 54, 38, 14, 7), 'dark') + R(41, 9, 18, 10, 2, 'yellow', 3.2) + C(50, 54, 32, 'yellow', 3.2) +
    C(50, 54, 26, 'red', 3) + wheel(50, 54, 15.5, 6, 1.5) + D(18, 36, 3.6, 'red') + D(82, 36, 3.6, 'red') + D(18, 74, 3.6, 'yellow') + D(82, 74, 3.6, 'yellow') + D(50, 92, 3.6, 'red') + '</g></svg>';

  /* ---------- scene ---------- */
  function sky() {
    var r = rng(77), s = '<rect x="-20" y="-20" width="840" height="560" fill="#4a93dc"/>', b, x, d;
    for (b = 0; b < 5; b++) {
      d = 'M-30 ' + (b * 92 + 90);
      for (x = -30; x < 840; x += 13) d += 'L' + n(x + 34 + r() * 8) + ' ' + n(b * 92 - 22 + r() * 22) + 'L' + n(x + r() * 6) + ' ' + n(b * 92 + 82 + r() * 26);
      s += L(d, b % 2 ? '#2465bd' : '#1d56aa', 9.5);
    }
    d = 'M-20 60';
    for (x = -20; x < 830; x += 47) d += 'L' + n(x + 50) + ' ' + n(10 + r() * 60) + 'L' + n(x + 10) + ' ' + n(170 + r() * 130);
    return s + L(d, '#2f9be6', 7, ' opacity=".6"');
  }
  function pine(x, y, s, c) {
    return T('translate(' + x + ' ' + y + ') scale(' + s + ')', R(-7, -8, 14, 20, 1, 'brown', 4) + P('M0 -92L22 -58H13L32 -32H20L40 -4H-40L-20 -32H-32L-13 -58H-22Z', c, 5) + L('M-9 -64Q0 -58 9 -64M-16 -38Q0 -30 16 -38', '#fff', 6));
  }
  function house() {
    return R(608, 128, 24, 46, 1, 'orange', 5) + L('M604 128H636', '#fff', 10) +
      R(510, 196, 122, 92, 2, 'red', 5.5) + P('M490 202L571 128L652 202Z', 'brown', 5.5) +
      '<path d="M484 206L571 124L658 206Q650 220 641 208Q632 222 623 207L571 160L519 207Q510 222 501 208Q492 220 484 206Z" fill="#fff" stroke="#2b2430" stroke-width="5"/>' +
      R(521, 218, 32, 30, 2, 'yellow', 4.5) + L('M537 220V247M522 233H552', K, 3.5) + R(594, 218, 28, 30, 2, 'yellow', 4.5) + L('M608 220V247M595 233H621', K, 3.5) +
      P('M560 288V240Q573 226 586 240V288Z', 'green', 4.5) + D(580, 264, 3, 'yellow') + C(571, 186, 9, 'yellow', 4);
  }
  function tree() {
    return R(208, 398, 34, 46, 2, 'brown', 6) +
      P('M225 128L262 190H246L284 252H264L304 322H280L324 402Q225 420 126 402L170 322H146L186 252H166L204 190H188Z', 'green', 6.5, 3, -3) +
      L('M200 190Q228 206 256 184M180 254Q226 276 276 246M160 326Q226 350 296 318', '#ffc814', 7) + L('M150 380Q226 402 306 374', '#e0262f', 7) +
      C(214, 226, 10, 'red', 4) + C(246, 232, 9, 'blue', 4) + C(196, 294, 11, 'orange', 4) + C(236, 300, 11, 'pink', 4) + C(270, 290, 10, 'red', 4) +
      C(172, 362, 12, 'purple', 4) + C(214, 372, 12, 'red', 4) + C(258, 364, 12, 'yellow', 4) + star(225, 116, 27, 'yellow', 5);
  }
  function snowman() {
    return L('M536 372L506 340M514 349L503 354M512 346L514 332M624 372L654 338M645 348L659 350M647 345L643 331', K, 9) + L('M536 372L508 342M624 372L652 340', 'brown', 4) +
      C(580, 434, 52, 'snow', 6) + C(580, 358, 38, 'snow', 6) + C(580, 298, 31, 'snow', 6) +
      P('M556 274V236Q580 230 604 236V274Z', 'black', 5) + L('M558 262Q580 267 603 262', '#e0262f', 9) + P('M540 276Q580 266 620 276Q616 286 580 284T540 276Z', 'black', 5) +
      D(568, 295, 4.5) + D(591, 295, 4.5) + P('M580 301L614 309L580 312Z', 'orange', 4) + L('M564 313Q575 324 592 318', K, 4) + D(558, 307, 5, 'pink') +
      P('M548 322Q580 338 612 322L617 336Q606 343 594 345L603 392L580 396L574 347Q556 346 543 337Z', 'green', 5) +
      L('M560 329L556 342M597 330L603 341M577 356L595 353M579 370L598 367M581 384L600 381', '#ffc814', 6) +
      D(566, 366, 4.6) + D(566, 412, 5) + D(570, 436, 5) + D(566, 460, 5);
  }
  function g(s, filter) { return '<g filter="url(#' + (filter || 'wax-lg') + ')">' + s + '</g>'; }
  var CX = 400, CY = 345;
  var flakes = [[40, 60], [105, 130], [160, 48], [262, 60], [318, 130], [345, 30], [470, 150], [505, 50], [560, 92], [690, 60], [742, 130], [772, 40], [62, 210], [128, 236], [700, 210], [768, 232], [470, 22], [214, 20]];
  var scene = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false"><g fill="none"' + OPEN + '>' +
    g(sky()) +
    g(flakes.map(function (p, i) { return flake(p[0], p[1], 8 + (i % 3) * 3); }).join('') +
      L('M400 36V24M343 56L333 48M457 56L467 48M332 108L320 111M468 108L480 111M358 148L350 157M442 148L450 157', '#ffc814', 7) + star(400, 98, 50, 'yellow', 6) +
      L('M620 116C596 104 612 78 634 88C652 98 630 112 622 98C612 70 640 50 660 62C678 74 656 92 646 76C640 50 668 28 692 38', '#fff', 7) +
      P('M-20 318Q90 232 230 282Q380 306 500 280Q640 246 820 300V540H-20Z', 'snow', 5) + pine(60, 300, 0.85, 'dark') + pine(118, 290, 0.62, 'green') + pine(690, 296, 0.72, 'green') + pine(752, 312, 1, 'dark') + house()) +
    g(P('M-20 412Q120 368 270 402Q420 424 560 398Q700 372 820 416V540H-20Z', 'snow', 5) + L('M40 470Q90 458 130 468M660 474Q700 462 748 472M330 504Q390 512 470 502M690 432Q716 426 738 432', '#a9cfee', 6) +
      tree() + gift(36, 402, 74, 62, 'purple', 'yellow') + gift(96, 432, 62, 52, 'red', 'green') + gift(24, 456, 56, 42, 'blue', 'pink') + T('translate(128 97.200) scale(.8)', snowman()) + gift(676, 430, 66, 58, 'orange', 'red') + gift(728, 456, 48, 40, 'green', 'yellow')) +
    /* VAULT DOOR: g.vaultdoor holds the body and, separately filtered, g.wheel centred on (400, 345) */
    '<g class="vaultdoor" style="transform-origin:400px 345px">' +
    g(L('M384 206Q380 180 400 180T416 206', K, 7) + door(CX, CY) + R(376, 200, 48, 24, 4, 'yellow', 5.5) + L('M390 204V220M401 204V220M412 204V220', 'orange', 4) +
      holly(354, 226, 1.15, -22) + holly(446, 226, 1.15, 22) +
      P('M396 474L372 508L390 504L398 514L404 478Z', 'red', 5) + P('M404 474L428 508L410 504L402 514L396 478Z', 'red', 5) +
      P('M400 470Q356 438 346 460Q340 490 400 474Q460 490 454 460Q444 438 400 470Z', 'red', 5.5) + C(400, 471, 11, 'yellow', 5)) +
    '<!-- wheel centre: 400,345 --><g class="wheel" style="transform-origin:400px 345px">' + g(wheel(CX, CY, 47, 6, 3.7)) + '</g></g>' +
    g(gift(236, 446, 62, 52, 'yellow', 'red') + gift(500, 468, 44, 38, 'pink', 'blue')) +
    '</g></svg>';

  window.ART = { defs: defs, scene: scene, icons: I, vault: vault };
})();
