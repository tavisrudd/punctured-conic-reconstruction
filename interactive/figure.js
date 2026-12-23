'use strict';
// Native interactive scenes for "Reconstructing a Conic from Two Punctured Cubes".
function createPlateControls($, element) {
  const scenes = {
    cube:
      '<p>Switch chart, block direction, and model on the seven-point arc over <i>𝔽</i><sub>8</sub>.</p>' +
      '<div class="figure-controls">' +
      '<div id="model-pick" role="group" aria-label="Arc model">' +
      '<button data-model="conic">Conic [1 : t : t²]</button>' +
      '<button data-model="trace">Trace L(t) = t + α Tr(t)</button>' +
      '</div>' +
      '<div id="chart-pick" role="group" aria-label="Coordinate chart">' +
      '<button data-chart="1">Chart 1 (x = t)</button>' +
      '<button data-chart="2">Chart 2 (x = t⁻¹)</button>' +
      '</div>' +
      '</div>' +
      '<div id="dir-pick" class="pcr-row" role="group" aria-label="Block direction"></div>' +
      '<svg id="cube-svg" class="cube-svg" viewBox="0 0 460 190" role="img"></svg>' +
      '<p id="result" class="figure-result" role="status"></p>' +
      '<details><summary>Show chords and centres in 𝔽<sub>8</sub></summary>' +
      '<table><thead><tr><th>Chart pair</th><th>Labels t</th><th>Chord equation</th></tr></thead>' +
      '<tbody id="chord-rows"></tbody></table>' +
      '</details>',
    runs:
      '<p>Inspect cyclic-run exponents 2<sup>j</sup> − 2<sup>i</sup> mod (q − 1) and the Vandermonde zero-gap q/4 &lt; m &lt; 3q/8.</p>' +
      '<div class="figure-controls">' +
      '<div id="deg-pick" role="group" aria-label="Field degree d">' +
      '<button data-d="3">d = 3 (q = 8)</button>' +
      '<button data-d="4">d = 4 (q = 16)</button>' +
      '<button data-d="5">d = 5 (q = 32)</button>' +
      '</div>' +
      '<button id="gap-btn">Inspect zero-gap</button>' +
      '</div>' +
      '<div id="j-pick" class="pcr-row" role="group" aria-label="Exponent index j"></div>' +
      '<div id="i-pick" class="pcr-row" role="group" aria-label="Exponent index i"></div>' +
      '<svg id="spectrum-svg" class="spectrum-svg" viewBox="0 0 460 92" role="img"></svg>' +
      '<p id="bits" class="pcr-bits"></p>' +
      '<p id="result" class="figure-result" role="status"></p>' +
      '<details><summary>Adaptive vs. fixed pair cost at e = q/8 − 1</summary>' +
      '<table><thead><tr><th>Metric</th><th>Formula</th><th>Value</th></tr></thead>' +
      '<tbody id="cost-rows"></tbody></table>' +
      '</details>',
  };

  let current;

  // Exact F_8 = F_2[α] / (α^3 + α + 1) arithmetic.
  // Bit triple b0 b1 b2 -> integer (b0<<2) | (b1<<1) | b2 represents b0 + b1*α + b2*α^2.
  const F8_NAME = ['0', 'α²', 'α', 'α+α²', '1', '1+α²', '1+α', '1+α+α²'];
  const F8_BITS = ['000', '001', '010', '011', '100', '101', '110', '111'];
  // Powers of α: α^0=100(4), α^1=010(2), α^2=001(1), α^3=110(6), α^4=011(3), α^5=111(7), α^6=101(5)
  const POW_A = [4, 2, 1, 6, 3, 7, 5];
  const LOG_A = new Array(8).fill(-1);
  POW_A.forEach((v, k) => { LOG_A[v] = k; });

  function f8Mul(a, b) {
    if (!a || !b) return 0;
    return POW_A[(LOG_A[a] + LOG_A[b]) % 7];
  }
  function f8Inv(a) {
    return a ? POW_A[(7 - LOG_A[a]) % 7] : 0;
  }
  function f8Det(m) {
    // Characteristic 2 determinant of 3x3 matrix over F_8.
    const a = m[0][0], b = m[0][1], c = m[0][2];
    const d = m[1][0], e = m[1][1], f = m[1][2];
    const g = m[2][0], h = m[2][1], k = m[2][2];
    return f8Mul(a, f8Mul(e, k) ^ f8Mul(f, h))
      ^ f8Mul(b, f8Mul(d, k) ^ f8Mul(f, g))
      ^ f8Mul(c, f8Mul(d, h) ^ f8Mul(e, g));
  }
  function f8Intersect(l1, l2) {
    // Cross product in char 2.
    const x = f8Mul(l1[1], l2[2]) ^ f8Mul(l1[2], l2[1]);
    const y = f8Mul(l1[2], l2[0]) ^ f8Mul(l1[0], l2[2]);
    const z = f8Mul(l1[0], l2[1]) ^ f8Mul(l1[1], l2[0]);
    const first = x || y || z;
    if (!first) return [0, 0, 0];
    const inv = f8Inv(first);
    return [f8Mul(x, inv), f8Mul(y, inv), f8Mul(z, inv)];
  }
  function fmtPt(p) {
    return '[' + p.map(v => F8_NAME[v]).join(' : ') + ']';
  }
  function traceMap(t) {
    // L(t) = t + α * Tr(t), where Tr(b0 + b1*α + b2*α^2) = b0.
    return (t & 4) ? (t ^ 2) : t;
  }

  function show(scene) {
    if (!scene || !scenes[scene]) { current = null; return; }
    const model = $('model');
    const box = element('div', '', 'figure-body pcr');
    box.innerHTML = scenes[scene] || scenes.cube;
    model.replaceChildren(box);
    $('caption').textContent = scene === 'runs'
      ? 'Zero-gap \\(q/4 < m < 3q/8\\) eliminates up to \\(q/8 - 1\\) erasures by a Vandermonde system.'
      : 'Two punctured binary cubes over \\(\\mathbb{F}_8\\) force the conic \\([1:\\sigma(t):\\sigma(t)^2]\\).';

    const el = id => box.querySelector('#' + id);
    const result = el('result');

    function cube() {
      let arcModel = 'conic'; // 'conic' | 'trace'
      let chart = 1;          // 1 | 2
      let dir = 4;            // 4 (100), 2 (010), 1 (001), 6 (110)

      const DIRS_C1 = [
        { v: 4, label: 'e₁ (100)' },
        { v: 2, label: 'e₂ (010)' },
        { v: 1, label: 'e₃ (001)' },
        { v: 6, label: 'e₁+e₂ (110)' },
      ];
      const DIRS_C2 = [
        { v: 4, label: 'e₁ (100)' },
        { v: 2, label: 'e₂ (010)' },
        { v: 1, label: 'e₃ (001)' },
      ];

      // 3D cube projection matching fig:block in main.tex
      const POS = {
        0: [34, 152],   // 000 missing
        4: [122, 152],  // 100
        2: [34, 72],    // 010
        1: [84, 114],   // 001
        6: [122, 72],   // 110
        5: [172, 114],  // 101
        3: [84, 34],    // 011
        7: [172, 34],   // 111
      };
      const LBL_OFF = {
        0: [-4, 16], 4: [0, 16], 2: [-22, 4], 1: [0, 16],
        6: [-10, -10], 5: [18, 4], 3: [0, -10], 7: [14, -10],
      };
      const CUBE_EDGES = [
        [2, 3], [3, 7], [7, 5], [5, 4], [4, 6], [6, 7], [3, 1], [2, 6], [1, 5],
      ];
      const MISSING_EDGES = [[0, 4], [0, 2], [0, 1]];

      let dirChart = 0;
      function renderDirs() {
        const list = chart === 1 ? DIRS_C1 : DIRS_C2;
        if (!list.some(d => d.v === dir)) dir = 4;
        const box = el('dir-pick');
        if (dirChart !== chart) {
          dirChart = chart;
          box.replaceChildren(...list.map(d => {
            const b = element('button', d.label);
            b.dataset.dir = String(d.v);
            b.onclick = () => { dir = d.v; draw(); };
            return b;
          }));
        }
        for (const b of box.querySelectorAll('button')) {
          b.setAttribute('aria-pressed', String(Number(b.dataset.dir) === dir));
        }
      }

      function draw() {
        for (const b of el('model-pick').querySelectorAll('button')) {
          b.setAttribute('aria-pressed', String(b.dataset.model === arcModel));
        }
        for (const b of el('chart-pick').querySelectorAll('button')) {
          b.setAttribute('aria-pressed', String(Number(b.dataset.chart) === chart));
        }
        renderDirs();

        // Build the 3 chart pairs {x, x ^ dir} for nonzero x != dir.
        const seen = new Set();
        const pairs = [];
        for (let x = 1; x < 8; x++) {
          if (x === dir || seen.has(x)) continue;
          const y = x ^ dir;
          seen.add(x);
          seen.add(y);
          pairs.push([x, y]);
        }

        // Compute exact chord lines in PG(2, F_8).
        const chords = pairs.map(([x1, x2]) => {
          const t1 = chart === 1 ? x1 : f8Inv(x1);
          const t2 = chart === 1 ? x2 : f8Inv(x2);
          const u = arcModel === 'conic' ? t1 : traceMap(t1);
          const v = arcModel === 'conic' ? t2 : traceMap(t2);
          // Line joining [1:u:u^2] and [1:v:v^2] is (uv) X + (u+v) Y + Z = 0.
          const line = [f8Mul(u, v), u ^ v, 1];
          return { x1, x2, t1, t2, u, v, line };
        });

        const det = f8Det(chords.map(c => c.line));
        const concurs = det === 0;
        const p01 = f8Intersect(chords[0].line, chords[1].line);
        const p12 = f8Intersect(chords[1].line, chords[2].line);
        const p02 = f8Intersect(chords[0].line, chords[2].line);

        // Draw SVG: left = punctured cube, right = chord diagram.
        const out = [];
        for (const [a, b] of MISSING_EDGES) {
          out.push('<line class="edge-missing" x1="' + POS[a][0] + '" y1="' + POS[a][1] +
            '" x2="' + POS[b][0] + '" y2="' + POS[b][1] + '"/>');
        }
        for (const [a, b] of CUBE_EDGES) {
          out.push('<line class="edge" x1="' + POS[a][0] + '" y1="' + POS[a][1] +
            '" x2="' + POS[b][0] + '" y2="' + POS[b][1] + '"/>');
        }
        for (const [a, b] of pairs) {
          out.push('<line class="edge-active" x1="' + POS[a][0] + '" y1="' + POS[a][1] +
            '" x2="' + POS[b][0] + '" y2="' + POS[b][1] + '"/>');
        }
        for (let v = 0; v < 8; v++) {
          const [cx, cy] = POS[v];
          const [dx, dy] = LBL_OFF[v];
          const cls = v === 0 ? 'pt-missing' : (v === dir ? 'pt-unpaired' : 'pt');
          const r = v === 0 ? 4.2 : (v === dir ? 4.4 : 3.4);
          out.push('<circle class="' + cls + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>');
          const tcls = v === 0 ? 'lbl-muted' : (v === dir ? 'lbl-cool' : '');
          out.push('<text class="' + tcls + '" x="' + (cx + dx) + '" y="' + (cy + dy) +
            '" text-anchor="middle">' + F8_BITS[v] + '</text>');
        }

        // Arrow from cube to chord diagram
        out.push('<line class="edge" x1="205" y1="95" x2="232" y2="95"/>');
        out.push('<path class="edge" d="M227 90 L234 95 L227 100"/>');

        if (concurs) {
          const cx = 278, cy = 95;
          const slopes = [-0.42, 0, 0.42];
          chords.forEach((c, idx) => {
            const m = slopes[idx];
            const xEnd = 420, yEnd = cy + m * (xEnd - cx);
            const xMid = 344, yMid = cy + m * (xMid - cx);
            out.push('<line class="chord-ok" x1="' + cx + '" y1="' + cy + '" x2="' + xEnd + '" y2="' + yEnd + '"/>');
            out.push('<circle class="pt" cx="' + xMid + '" cy="' + yMid + '" r="3.4"/>');
            out.push('<circle class="pt" cx="' + xEnd + '" cy="' + yEnd + '" r="3.4"/>');
            out.push('<text x="' + xMid + '" y="' + (yMid - 8) + '" text-anchor="middle">' + F8_BITS[c.x1] + '</text>');
            out.push('<text x="' + (xEnd + 4) + '" y="' + (yEnd + 4) + '" text-anchor="start">' + F8_BITS[c.x2] + '</text>');
          });
          out.push('<circle class="pt-centre" cx="' + cx + '" cy="' + cy + '" r="4.6"/>');
          out.push('<text class="lbl-cool" x="' + cx + '" y="' + (cy + 22) + '" text-anchor="middle">' + fmtPt(p01) + '</text>');
        } else {
          // Non-concurrent: 3 lines forming a clear triangle of 3 distinct intersections.
          const segs = [
            [258, 128, 424, 52],
            [264, 58, 424, 134],
            [292, 160, 396, 30],
          ];
          const meets = [[341, 95], [372, 60], [326, 118]];
          chords.forEach((c, idx) => {
            const [x1, y1, x2, y2] = segs[idx];
            out.push('<line class="chord-fail" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"/>');
            const mx = x1 + 0.22 * (x2 - x1), my = y1 + 0.22 * (y2 - y1);
            const ex = x1 + 0.88 * (x2 - x1), ey = y1 + 0.88 * (y2 - y1);
            out.push('<circle class="pt" cx="' + mx + '" cy="' + my + '" r="3.2"/>');
            out.push('<circle class="pt" cx="' + ex + '" cy="' + ey + '" r="3.2"/>');
            out.push('<text x="' + (mx - 6) + '" y="' + (my - 7) + '" text-anchor="end">' + F8_BITS[c.x1] + '</text>');
            out.push('<text x="' + (ex + 5) + '" y="' + (ey + 4) + '" text-anchor="start">' + F8_BITS[c.x2] + '</text>');
          });
          meets.forEach(([mx, my]) => {
            out.push('<circle class="pt-miss" cx="' + mx + '" cy="' + my + '" r="4"/>');
          });
          out.push('<text class="lbl-warm" x="348" y="176" text-anchor="middle">3 distinct intersections (det ≠ 0)</text>');
        }

        const svg = el('cube-svg');
        svg.innerHTML = out.join('');
        svg.setAttribute('aria-label',
          (arcModel === 'conic' ? 'Conic model' : 'Trace counterexample') + ', chart ' + chart +
          ', direction ' + F8_BITS[dir] + ': ' +
          (concurs ? 'three chords concur at ' + fmtPt(p01) : 'three chords fail to concur') +
          ', leaving ' + F8_BITS[dir] + ' unpaired.');

        el('chord-rows').innerHTML = chords.map(c =>
          '<tr><td>{' + F8_BITS[c.x1] + ', ' + F8_BITS[c.x2] + '}</td>' +
          '<td>{' + F8_BITS[c.t1] + ', ' + F8_BITS[c.t2] + '}</td>' +
          '<td>(' + F8_NAME[c.line[0]] + ')X + (' + F8_NAME[c.line[1]] + ')Y + Z = 0</td></tr>'
        ).join('');

        result.classList.toggle('figure-warm', !concurs);
        result.classList.toggle('figure-cool', concurs);
        result.textContent = concurs
          ? 'Concurs at ' + fmtPt(p01) + '. Unpaired vertex: ' + F8_BITS[dir] +
            (arcModel === 'trace' ? ' (chart 1 still passes all four blocks).' : '.')
          : 'Fails to concur: pairwise intersections ' + fmtPt(p01) + ', ' + fmtPt(p12) + ', ' + fmtPt(p02) +
            ' are distinct. Chart 2 catches the trace distortion.';
      }

      for (const b of el('model-pick').querySelectorAll('button')) {
        b.onclick = () => { arcModel = b.dataset.model; draw(); };
      }
      for (const b of el('chart-pick').querySelectorAll('button')) {
        b.onclick = () => { chart = Number(b.dataset.chart); draw(); };
      }

      current = {
        save: () => ({ scene, arcModel, chart, dir }),
        restore: s => { arcModel = s.arcModel; chart = s.chart; dir = s.dir; draw(); },
      };
      draw();
    }

    function runs() {
      let d = 4;
      let jIdx = 2;
      let iIdx = 0;
      let mode = 'pair'; // 'pair' | 'gap'

      function toBits(m, width) {
        return m.toString(2).padStart(width, '0');
      }
      function isSingleCyclicRun(m, width) {
        if (m === 0) return false;
        const s = toBits(m, width);
        let transitions = 0;
        for (let k = 0; k < width; k++) {
          if (s[k] !== s[(k + 1) % width]) transitions++;
        }
        return transitions === 2;
      }

      let builtD = 0;
      function renderControls() {
        for (const b of el('deg-pick').querySelectorAll('button')) {
          b.setAttribute('aria-pressed', String(Number(b.dataset.d) === d));
        }
        el('gap-btn').setAttribute('aria-pressed', String(mode === 'gap'));
        if (jIdx >= d) jIdx = d - 1;
        if (iIdx >= d) iIdx = 0;

        const syncRow = (containerId, prefix, activeVal, onPick) => {
          const row = el(containerId);
          if (builtD !== d) {
            const lbl = element('span', prefix + ':');
            const btns = Array.from({ length: d }, (_, k) => {
              const b = element('button', String(k));
              b.dataset.idx = String(k);
              b.onclick = () => { mode = 'pair'; onPick(k); draw(); };
              return b;
            });
            row.replaceChildren(lbl, ...btns);
          }
          for (const b of row.querySelectorAll('button')) {
            b.setAttribute('aria-pressed', String(mode === 'pair' && Number(b.dataset.idx) === activeVal));
          }
        };
        syncRow('j-pick', 'j (chart 1)', jIdx, k => { jIdx = k; });
        syncRow('i-pick', 'i (chart 2)', iIdx, k => { iIdx = k; });
        builtD = d;
      }

      function draw() {
        renderControls();
        const q = 1 << d;
        const mod = q - 1;
        const gapLo = (q >> 2) + 1;
        const gapHi = (3 * q >> 3) - 1;
        const gapCount = (q >> 3) - 1;
        const expVal = (((1 << jIdx) - (1 << iIdx)) % mod + mod) % mod;

        // Draw spectrum of exponents 0 .. q-2.
        const W = 440, x0 = 10, cellW = W / mod;
        const out = [];
        for (let m = 0; m < mod; m++) {
          const inGap = m >= gapLo && m <= gapHi;
          const isRun = m === 0 || isSingleCyclicRun(m, d);
          const isSel = mode === 'pair' ? (m === expVal) : inGap;
          let cls = inGap ? 'cell-gap' : (isRun ? 'cell-run' : 'cell-zero');
          if (isSel) cls += ' cell-sel';
          const x = x0 + m * cellW;
          out.push('<rect class="' + cls + '" x="' + x.toFixed(2) + '" y="14" width="' +
            (cellW - 1).toFixed(2) + '" height="34" rx="2"/>');
          if (mod <= 15 || m % 2 === 0 || isSel) {
            out.push('<text x="' + (x + cellW / 2).toFixed(2) + '" y="64">' + m + '</text>');
          }
        }
        if (gapCount > 0) {
          const gx1 = x0 + gapLo * cellW;
          const gx2 = x0 + (gapHi + 1) * cellW - 1;
          out.push('<text x="' + ((gx1 + gx2) / 2).toFixed(2) + '" y="84">zero-gap (' + gapCount + ')</text>');
        } else {
          out.push('<text x="230" y="84">q = 8: no erasures permitted (gap size 0)</text>');
        }
        const svg = el('spectrum-svg');
        svg.innerHTML = out.join('');
        svg.setAttribute('aria-label', 'Exponent spectrum modulo ' + mod +
          ', zero-gap contains ' + gapCount + ' consecutive exponents.');

        const bitsEl = el('bits');
        if (mode === 'gap') {
          if (gapCount === 0) {
            bitsEl.textContent = 'At q = 8, 7q/8 = 7 = q − 1, so no erasures are allowed and the gap q/4 < m < 3q/8 is empty.';
            result.classList.remove('figure-warm');
            result.classList.add('figure-cool');
            result.textContent = 'q = 8: full cube (21 occurrences), 0 erasures.';
          } else {
            const list = [];
            for (let m = gapLo; m <= gapHi; m++) list.push(m + ' = ' + toBits(m, d) + '₂');
            bitsEl.innerHTML = 'Gap exponents: <span class="bit-gap">' + list.join(', ') + '</span> (each starts 010… with another 1).';
            result.classList.add('figure-warm');
            result.classList.remove('figure-cool');
            result.textContent = gapCount + ' consecutive zero coefficients kill up to e = ' + gapCount +
              ' erasures via an invertible ' + gapCount + '×' + gapCount + ' Vandermonde system.';
          }
        } else {
          const bits = toBits(expVal, d);
          const diff = ((jIdx - iIdx) % d + d) % d;
          bitsEl.innerHTML = '2<sup>' + jIdx + '</sup> − 2<sup>' + iIdx + '</sup> ≡ ' + expVal +
            ' mod ' + mod + ' = <span class="bit-one">' + bits + '₂</span> (run length ' + diff + ')';
          result.classList.remove('figure-warm');
          result.classList.add('figure-cool');
          if (diff === 0) {
            result.textContent = 'Diagonal pair (j = i): constant exponent 0 (not needed in Lemma 4).';
          } else if (diff === 1) {
            result.textContent = 'Adjacent (j = i + 1): collides with B_' + iIdx + ' ∧ E, giving B_' + iIdx + ' ∧ E = B_' + jIdx + ' ∧ F_' + iIdx + '.';
          } else if (diff === d - 1) {
            result.textContent = 'Reverse-adjacent (j = i − 1): collides with A ∧ F_' + jIdx + ', giving A ∧ F_' + jIdx + ' = B_' + jIdx + ' ∧ F_' + iIdx + '.';
          } else {
            result.textContent = 'Isolated cyclic run (j ∉ {i−1, i, i+1}): forces B_' + jIdx + ' ∧ F_' + iIdx + ' = 0.';
          }
        }

        const M = (7 * q) >> 3;
        const e = (q >> 3) - 1;
        const cubeCost = 4 * q - 5 - 2 * d;
        const adaptCost = 8 * (M - 1) - 6 * d + 12;
        const fixedMin = Math.ceil((q - 1) * (e + 2) / 2);
        el('cost-rows').innerHTML =
          '<tr><td>No erasures (Thm 1)</td><td>4q − 5 − 2d</td><td>' + cubeCost + '</td></tr>' +
          '<tr><td>Adaptive, M = ' + M + ' (Thm 6)</td><td>8(M − 1) − 6d + 12</td><td>' + adaptCost + '</td></tr>' +
          '<tr><td>Fixed, e = ' + e + ' (Prop 8)</td><td>⌈(q − 1)(e + 2)/2⌉</td><td>≥ ' + fixedMin + '</td></tr>';
      }

      for (const b of el('deg-pick').querySelectorAll('button')) {
        b.onclick = () => { d = Number(b.dataset.d); draw(); };
      }
      el('gap-btn').onclick = () => { mode = mode === 'gap' ? 'pair' : 'gap'; draw(); };

      current = {
        save: () => ({ scene, d, jIdx, iIdx, mode }),
        restore: s => { d = s.d; jIdx = s.jIdx; iIdx = s.iIdx; mode = s.mode; draw(); },
      };
      draw();
    }

    if (scene === 'runs') runs();
    else cube();
  }

  return {
    show,
    save: () => current?.save(),
    restore(scene, s) { if (s && s.scene === scene) current?.restore(s); },
  };
}
