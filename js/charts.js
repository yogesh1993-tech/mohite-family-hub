/*
 * Small dependency-free charts (SVG / CSS), built to the dataviz rules:
 *  one axis only, thin marks (<=24px bars, 4px rounded data-end, 2px lines, >=8px dots),
 *  2px gaps between touching marks, hairline recessive grid, text in text tokens (never series colour),
 *  legend for >=2 series, hover/focus tooltips on every mark, and a table view for the grouped chart.
 *  Series colours come from CSS variables --series-1..3 (validated blue / orange / aqua).
 */
(function () {
  'use strict';
  const M = window.MFV;
  const { html, raw, esc } = M;

  const r1 = (n) => Math.round(n * 10) / 10;

  function niceStep(span, ticks) {
    if (!(span > 0)) return 1;
    const rough = span / ticks;
    const mag = Math.pow(10, Math.floor(Math.log10(rough)));
    const n = rough / mag;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
  }

  /* bar with 4px rounded top (data end), square at the baseline */
  function colPath(x, y0, w, h) {
    const r = Math.min(4, h, w / 2);
    return `M${r1(x)},${r1(y0)}V${r1(y0 - h + r)}Q${r1(x)},${r1(y0 - h)} ${r1(x + r)},${r1(y0 - h)}H${r1(x + w - r)}Q${r1(x + w)},${r1(y0 - h)} ${r1(x + w)},${r1(y0 - h + r)}V${r1(y0)}Z`;
  }

  /**
   * groupedColumns({ labels, series:[{key,label,values}], fmt, title })
   * series order is fixed (slot 1,2,3) - colour follows the series, never its rank.
   */
  function groupedColumns(o) {
    const W = 640, H = 250, L = 46, R = 8, T = 12, B = 28;
    const pw = W - L - R, ph = H - T - B;
    const n = o.labels.length, ns = o.series.length;
    const max = Math.max(1, ...o.series.flatMap((s) => s.values));
    const step = niceStep(max, 4);
    const top = step * Math.ceil(max / step);
    const y = (v) => T + ph - (v / top) * ph;
    const gw = pw / n;
    const bw = Math.min(24, (gw * 0.72 - 2 * (ns - 1)) / ns);
    const ticks = [];
    for (let v = 0; v <= top + 1e-9; v += step) ticks.push(v);

    const grid = ticks.map((v) => `<line class="${v === 0 ? 'ch-axis' : 'ch-grid'}" x1="${L}" x2="${W - R}" y1="${r1(y(v))}" y2="${r1(y(v))}"/><text class="ch-tick" x="${L - 8}" y="${r1(y(v)) + 4}" text-anchor="end">${esc(M.fmtCompact(v))}</text>`).join('');
    const groups = o.labels.map((lab, i) => {
      const cx = L + gw * i + gw / 2;
      const total = ns * bw + (ns - 1) * 2;
      const tipText = [lab, ...o.series.map((s) => `${s.label}: ${o.fmt(s.values[i])}`)].join('\n');
      const bars = o.series.map((s, k) => {
        const h = (s.values[i] / top) * ph;
        if (!(h > 0.5)) return '';
        return `<path class="ch-bar" style="fill:var(--series-${k + 1})" d="${colPath(cx - total / 2 + k * (bw + 2), T + ph, bw, h)}"/>`;
      }).join('');
      return `<g><rect class="ch-hit" x="${r1(L + gw * i)}" y="${T}" width="${r1(gw)}" height="${ph}" tabindex="0" data-tip="${esc(tipText)}" aria-label="${esc(tipText.replace(/\n/g, ', '))}"/>${bars}<text class="ch-tick" x="${r1(cx)}" y="${H - 8}" text-anchor="middle">${esc(lab)}</text></g>`;
    }).join('');

    const legend = html`<ul class="legend">${o.series.map((s, k) => html`<li><span class="swatch" style="background:var(--series-${k + 1})"></span>${s.label}</li>`)}</ul>`;
    const svg = raw(`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.title || 'Chart')}" preserveAspectRatio="xMidYMid meet">${grid}${groups}</svg>`);
    const table = html`<div class="table-wrap"><table class="data-table"><thead><tr><th>Month</th>${o.series.map((s) => html`<th class="num">${s.label}</th>`)}</tr></thead><tbody>${o.labels.map((lab, i) => html`<tr><td>${lab}</td>${o.series.map((s) => html`<td class="num">${o.fmt(s.values[i])}</td>`)}</tr>`)}</tbody></table></div>`;
    return { legend, svg, table };
  }

  /** lineChart({ points:[{t(ms), v, label}], unit, title }) - single series */
  function lineChart(o) {
    const pts = o.points.filter((p) => Number.isFinite(p.v)).sort((a, b) => a.t - b.t);
    if (pts.length < 2) return null;
    const W = 640, H = 220, L = 46, R = 28, T = 20, B = 28;
    const pw = W - L - R, ph = H - T - B;
    let lo = Math.min(...pts.map((p) => p.v)), hi = Math.max(...pts.map((p) => p.v));
    if (hi === lo) { hi += 1; lo -= 1; }
    const step = niceStep(hi - lo, 4);
    lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
    const t0 = pts[0].t, t1 = pts[pts.length - 1].t || 1;
    const x = (t) => L + (t1 === t0 ? 0 : ((t - t0) / (t1 - t0)) * pw);
    const y = (v) => T + ph - ((v - lo) / (hi - lo)) * ph;
    let grid = '';
    for (let v = lo; v <= hi + 1e-9; v += step) {
      grid += `<line class="${v === lo ? 'ch-axis' : 'ch-grid'}" x1="${L}" x2="${W - R}" y1="${r1(y(v))}" y2="${r1(y(v))}"/><text class="ch-tick" x="${L - 8}" y="${r1(y(v)) + 4}" text-anchor="end">${esc(r1(v))}</text>`;
    }
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${r1(x(p.t))},${r1(y(p.v))}`).join('');
    const area = `${line}L${r1(x(t1))},${r1(T + ph)}L${r1(x(t0))},${r1(T + ph)}Z`;
    const dots = pts.map((p) => {
      const tipText = `${p.label}\n${r1(p.v)} ${o.unit || ''}`;
      return `<g><circle class="ch-hit" cx="${r1(x(p.t))}" cy="${r1(y(p.v))}" r="14" tabindex="0" data-tip="${esc(tipText)}" aria-label="${esc(tipText.replace(/\n/g, ', '))}"/><circle class="ch-dot" cx="${r1(x(p.t))}" cy="${r1(y(p.v))}" r="4.5"/></g>`;
    }).join('');
    const last = pts[pts.length - 1];
    const lastLabel = `<text class="ch-end" x="${r1(x(last.t))}" y="${r1(y(last.v)) - 12}" text-anchor="end">${esc(r1(last.v))} ${esc(o.unit || '')}</text>`;
    const first = pts[0];
    const xl = `<text class="ch-tick" x="${L}" y="${H - 8}" text-anchor="start">${esc(first.label)}</text><text class="ch-tick" x="${W - R}" y="${H - 8}" text-anchor="end">${esc(last.label)}</text>`;
    return raw(`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.title || 'Line chart')}">${grid}<path class="ch-area" d="${area}"/><path class="ch-line" d="${line}"/>${dots}${lastLabel}${xl}</svg>`);
  }

  /** barList([{label, icon, value}], fmt) - ranked horizontal bars, one hue (magnitude by category). */
  function barList(items, fmt) {
    const max = Math.max(1, ...items.map((i) => i.value));
    return html`<ul class="bar-list">${items.map((i) => {
      const pct = Math.max(2, Math.round((i.value / max) * 100));
      const tipText = `${i.label}: ${fmt(i.value)}${i.share != null ? ` (${i.share}%)` : ''}`;
      return html`<li data-tip="${tipText}" tabindex="0"><span class="bl-label"><span class="bl-ic">${i.icon || ''}</span>${i.label}</span><span class="bl-track"><span class="bl-fill" style="width:${pct}%"></span></span><span class="bl-val">${fmt(i.value)}</span></li>`;
    })}</ul>`;
  }

  /** meter(pct, mode) - fill carries severity; track is a lighter step of the same ramp. */
  function meter(pct, mode) {
    const p = Math.max(0, Math.min(100, Number(pct) || 0));
    const sev = mode === 'spend' ? (pct >= 100 ? 'bad' : pct >= 80 ? 'warn' : 'ok') : 'ok';
    return html`<div class="meter meter-${sev}" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p)}"><span style="width:${p}%"></span></div>`;
  }

  M.charts = { groupedColumns, lineChart, barList, meter };
})();
