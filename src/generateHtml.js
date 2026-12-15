/**
 * generateHtml.js
 * Large-chart, minimal-text KPI dashboard. Light, soft, feminine.
 */

// Owner/location cards (bands set by Morgan 2026-10-27):
// Sales: trend vs prior month's full sales (±1% band = amber).
// Retention: trend vs prior month in pp (±1pp band = amber).
// Memberships: active count vs prior month's paid count (±1% band = amber).
// Utilization: absolute booked % thresholds (green ≥55%, amber 45-54%, red <45%).
// Manager pages keep the defaults below (±3%, ±2pp) when not on bonus-goal colors.
const OWNER_PCT_BAND = 0.01;
const OWNER_PP_BAND  = 1;

function trendHealthSales(projected, priorFull, band = 0.03) {
  if (projected == null || priorFull == null || priorFull === 0) return 'neutral';
  const ratio = (projected - priorFull) / priorFull;
  if (ratio >  band) return 'green';
  if (ratio < -band) return 'red';
  return 'amber';
}

function trendHealthPp(current, prior, threshold = 2) {
  if (current === null || prior === null) return 'neutral';
  const delta = current - prior;
  if (delta >  threshold) return 'green';
  if (delta < -threshold) return 'red';
  return 'amber';
}

// Utilization: absolute booked % thresholds, not trend vs prior month.
function utilizationHealth(current) {
  if (current === null || current === undefined) return 'neutral';
  if (current >= 55) return 'green';
  if (current >= 45) return 'amber';
  return 'red';
}

// Panel pill (Morgan 2026-10-27): Needs Love = 2+ red cards or no green cards,
// Watch = anything else not all green, Thriving = all green. Uncolored (neutral)
// cards are skipped.
function overallHealth(cardHealths) {
  const signals = cardHealths.filter(h => h !== 'neutral');
  if (!signals.length) return 'neutral';
  if (signals.filter(h => h === 'red').length >= 2 || !signals.includes('green')) return 'red';
  return signals.every(h => h === 'green') ? 'green' : 'amber';
}

function fmt$(n) {
  if (n === null || n === undefined) return '—';
  return '$' + Math.round(n).toLocaleString('en-US');
}

function fmtPct(n) {
  if (n === null || n === undefined) return '—';
  return n.toFixed(1) + '%';
}

function fmtDate(iso) {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles',
  }) + ' PT';
}

const MONTH_NAMES = ['January','February','March','April','May','June',
                     'July','August','September','October','November','December'];
const MONTH_ABBR  = ['Jan','Feb','Mar','Apr','May','Jun',
                     'Jul','Aug','Sep','Oct','Nov','Dec'];

function monthAbbrev(label) {
  if (!label) return '?';
  for (let i = 0; i < MONTH_NAMES.length; i++) {
    if (label.startsWith(MONTH_NAMES[i])) return MONTH_ABBR[i];
  }
  return label.slice(0, 3);
}

const HEALTH_FILL = {
  green: '#5a8a6e', amber: '#c07848', red: '#c2546b', neutral: '#d4c0bc',
};

// Full-width 3-bar chart. Oldest month left, current month right.
// projectedTop: extra height to stack on the current bar (projected - actual sales).
// minSlots: lay out at least this many bar slots (bars centered) so a chart with
// only one or two bars isn't stretched to giant bars by width:100%.
function bigChart(values, labels, health, fmtBar, projectedTop = null, minSlots = 0) {
  const n = values.length;
  const slots = Math.max(n, minSlots);
  const pad = 8;
  const barW = 46, gap = 12;
  const W = slots * barW + (slots - 1) * gap + pad * 2, H = 100;
  const maxBarH = 64;
  const botY = 80;
  const labY = 95;

  // Include projected total in scale so stacked bar doesn't overflow
  const allVals = values.filter(v => v !== null && v > 0);
  if (projectedTop !== null && values[0] !== null && values[0] > 0) {
    allVals.push(values[0] + projectedTop);
  }
  const maxVal = Math.max(...allVals, 1);

  const startX = pad + (slots - n) * (barW + gap) / 2;
  const curFill = HEALTH_FILL[health] || HEALTH_FILL.neutral;

  const els = values.map((v, i) => {
    // Reverse: i=0 (newest/current) → rightmost position
    const pos = (values.length - 1) - i;
    const x = startX + pos * (barW + gap);
    const cx = (x + barW / 2).toFixed(1);
    const isCurrent = i === 0;

    const actualH = (v !== null && v > 0) ? Math.max(6, Math.round((v / maxVal) * maxBarH)) : 5;
    const actualY = botY - actualH;
    const fill = isCurrent ? curFill : '#e8ddd9';

    let out = '';

    if (isCurrent && projectedTop !== null && projectedTop > 0) {
      // Draw projected shell first (full stacked height, semi-transparent)
      const totalH = Math.max(actualH, Math.round(((v + projectedTop) / maxVal) * maxBarH));
      const projY = botY - totalH;
      out += `<rect x="${x.toFixed(1)}" y="${projY}" width="${barW}" height="${totalH}" rx="5" fill="${curFill}" opacity="0.25"/>`;
      // Draw solid actual on top of it
      out += `<rect x="${x.toFixed(1)}" y="${actualY}" width="${barW}" height="${actualH}" rx="5" fill="${curFill}"/>`;
      // Projected total label above full stack
      const projLabel = fmtBar(v + projectedTop);
      out += `<text x="${cx}" y="${projY - 6}" text-anchor="middle" font-size="10" fill="${curFill}" font-weight="500">${projLabel}</text>`;
    } else {
      out += `<rect x="${x.toFixed(1)}" y="${actualY}" width="${barW}" height="${actualH}" rx="5" fill="${fill}"/>`;
      // Value label above bar
      const hasVal = v !== null && v > 0;
      const valStr = hasVal ? fmtBar(v) : '';
      const textCol = isCurrent ? '#3c2f2a' : '#b09088';
      const fw = isCurrent ? '600' : '400';
      if (valStr) out += `<text x="${cx}" y="${actualY - 6}" text-anchor="middle" font-size="10" fill="${textCol}" font-weight="${fw}">${valStr}</text>`;
    }

    out += `<text x="${cx}" y="${labY}" text-anchor="middle" font-size="10" fill="#b09088">${monthAbbrev(labels[i] || '')}</text>`;
    return out;
  }).join('');

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;overflow:visible">${els}</svg>`;
}

// Sales bars with rental-membership $ stacked on top (BabaLouise, 2026-12-14).
// Bottom = Sales Summary adjusted total (health color on the current bar),
// top = Membership Payments $ (rentals) in RENT_FILL. Current month also gets the
// faint projected shell for the projected combined total, like bigChart.
const RENT_FILL = '#8f7fb0', RENT_FILL_PAST = '#d6cfe4';
function salesRentChart(periods, health, fmtBar) {
  const n = periods.length;
  const pad = 8, barW = 46, gap = 12;
  const W = n * barW + (n - 1) * gap + pad * 2, H = 100;
  const maxBarH = 64, botY = 80, labY = 95;
  const curFill = HEALTH_FILL[health] || HEALTH_FILL.neutral;

  const rows = periods.map(p => {
    const s = p?.sales ?? 0, r = p?.rentalSales ?? 0;
    const proj = p?.isCurrent ? (p.projectedSales ?? s) + (p.projectedRentalSales ?? r) : null;
    return { s, r, tot: s + r, proj, has: p?.sales != null || p?.rentalSales != null };
  });
  const maxVal = Math.max(...rows.map(x => Math.max(x.tot, x.proj || 0)), 1);
  const h = v => (v > 0 ? Math.max(3, Math.round((v / maxVal) * maxBarH)) : 0);

  const els = rows.map((x, i) => {
    const pos = (n - 1) - i;  // i=0 (current) → rightmost
    const bx = pad + pos * (barW + gap);
    const cx = (bx + barW / 2).toFixed(1);
    const isCurrent = i === 0;
    let out = '';
    const sH = h(x.s), rH = h(x.r);
    const stackH = x.tot > 0 ? Math.max(6, sH + rH) : 5;
    let top = botY - stackH;
    if (isCurrent && x.proj && x.proj > x.tot) {
      const pH = Math.max(stackH, Math.round((x.proj / maxVal) * maxBarH));
      out += `<rect x="${bx.toFixed(1)}" y="${botY - pH}" width="${barW}" height="${pH}" rx="5" fill="${curFill}" opacity="0.25"/>`;
      top = botY - pH;
    }
    if (x.tot <= 0) {
      out += `<rect x="${bx.toFixed(1)}" y="${botY - 5}" width="${barW}" height="5" rx="5" fill="#e8ddd9"/>`;
    } else {
      // Rental segment first (full stack height, rounded), then sales over its lower part.
      if (rH > 0) out += `<rect x="${bx.toFixed(1)}" y="${botY - stackH}" width="${barW}" height="${stackH}" rx="5" fill="${isCurrent ? RENT_FILL : RENT_FILL_PAST}"/>`;
      if (sH > 0) out += `<rect x="${bx.toFixed(1)}" y="${botY - (rH > 0 ? Math.min(sH, stackH) : stackH)}" width="${barW}" height="${rH > 0 ? Math.min(sH, stackH) : stackH}" rx="5" fill="${isCurrent ? curFill : '#e8ddd9'}"/>`;
    }
    const labelVal = isCurrent && x.proj && x.proj > x.tot ? x.proj : x.tot;
    if (x.has && labelVal > 0) {
      const col = isCurrent ? (x.proj && x.proj > x.tot ? curFill : '#3c2f2a') : '#b09088';
      out += `<text x="${cx}" y="${top - 6}" text-anchor="middle" font-size="10" fill="${col}" font-weight="${isCurrent ? 600 : 400}">${fmtBar(labelVal)}</text>`;
    }
    out += `<text x="${cx}" y="${labY}" text-anchor="middle" font-size="10" fill="#b09088">${monthAbbrev(periods[i]?.label || '')}</text>`;
    return out;
  }).join('');

  const legend = `<div class="stack-legend"><span><i style="background:${curFill}"></i>Services &amp; products</span><span><i style="background:${RENT_FILL}"></i>Rental memberships</span></div>`;
  return `<div style="width:100%"><svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;overflow:visible">${els}</svg>${legend}</div>`;
}

// Utilization bars (booked %) with available-hours dot + label below the dot.
// Dot Y axis uses 55% of bar height max so dots sit in the lower bar area,
// clear of the booked-% label at the top.
function utilizationChart(periods, health) {
  const n = periods.length;
  const pad = 8;
  const legendW = 68;
  const barW = 46, gap = 12;
  const W = legendW + n * barW + (n - 1) * gap + pad * 2, H = 108;
  const maxBarH = 62;
  const dotMaxH = Math.round(maxBarH * 0.5);
  const botY = 82;
  const labY = 97;

  const allUtil  = periods.map(p => p?.utilization).filter(v => v !== null && v > 0);
  const maxUtil  = Math.max(...allUtil, 1);
  const allHours = periods.map(p => p?.availableHours).filter(v => v !== null && v > 0);
  const maxHours = Math.max(...allHours, 1);
  const hasHours = allHours.length > 0;

  const startX = legendW + pad;
  const curFill = HEALTH_FILL[health] || HEALTH_FILL.neutral;

  const els = periods.map((p, i) => {
    const pos = (periods.length - 1) - i;
    const x  = startX + pos * (barW + gap);
    const cx = (x + barW / 2).toFixed(1);
    const isCur = i === 0;

    const util  = p?.utilization    ?? null;
    const avail = p?.availableHours ?? null;

    const fill = isCur ? curFill : '#e8ddd9';
    const barH = (util !== null && util > 0)
      ? Math.max(6, Math.round((util / maxUtil) * maxBarH)) : 5;
    const barY = botY - barH;

    let out = '';
    out += `<rect x="${x.toFixed(1)}" y="${barY}" width="${barW}" height="${barH}" rx="5" fill="${fill}"/>`;

    if (util !== null && util > 0) {
      const col = isCur ? '#3c2f2a' : '#b09088';
      const fw  = isCur ? '600' : '400';
      out += `<text x="${cx}" y="${barY - 6}" text-anchor="middle" font-size="10" fill="${col}" font-weight="${fw}">${util.toFixed(1)}%</text>`;
    }

    if (avail !== null && avail > 0) {
      const dotH = Math.max(4, Math.round((avail / maxHours) * dotMaxH));
      const dotY = botY - dotH;
      const lblY = Math.min(dotY + 12, botY - 3);
      out += `<circle cx="${cx}" cy="${dotY}" r="3" fill="#3c2f2a" opacity="0.55"/>`;
      out += `<text x="${cx}" y="${lblY}" text-anchor="middle" font-size="8" fill="#6b5951">${Math.round(avail)}h</text>`;
    }

    out += `<text x="${cx}" y="${labY}" text-anchor="middle" font-size="10" fill="#b09088">${monthAbbrev(p?.label || '')}</text>`;
    return out;
  }).join('');

  const legend = hasHours
    ? `<rect x="4" y="36" width="8" height="8" rx="2" fill="${curFill}"/>` +
      `<text x="16" y="44" font-size="8.5" fill="#b09088">Booked %</text>` +
      `<circle cx="8" cy="56" r="3" fill="#3c2f2a" opacity="0.55"/>` +
      `<text x="16" y="60" font-size="8.5" fill="#b09088">Avail hrs</text>`
    : '';

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;overflow:visible">${legend}${els}</svg>`;
}

// Retention bars (combined%) with new-client-% dot + label below the dot.
// Dot Y axis uses 55% of bar height max so dots sit in lower bar area,
// clear of the combined-% label at the top.
function retentionChart(periods, health, minSlots = 0) {
  const n = periods.length;
  const slots = Math.max(n, minSlots);
  const pad = 8;
  const legendW = 68;
  const barW = 46, gap = 12;
  const W = legendW + slots * barW + (slots - 1) * gap + pad * 2, H = 108;
  const maxBarH = 62;
  const dotMaxH = Math.round(maxBarH * 0.5);
  const botY = 82;
  const labY = 97;

  const allVals  = periods.map(p => p?.retention).filter(v => v !== null && v > 0);
  const maxVal   = Math.max(...allVals, 1);
  const allNew   = periods.map(p => p?.newRetPct).filter(v => v !== null && v > 0);
  const maxNew   = Math.max(...allNew, 1);

  const startX = legendW + pad + (slots - n) * (barW + gap) / 2;
  const curFill = HEALTH_FILL[health] || HEALTH_FILL.neutral;

  const els = periods.map((p, i) => {
    const pos = (periods.length - 1) - i;
    const x = startX + pos * (barW + gap);
    const cx = (x + barW / 2).toFixed(1);
    const isCur = i === 0;

    const combined = p?.retention ?? null;
    const newPct   = p?.newRetPct ?? null;

    const fill = isCur ? curFill : '#e8ddd9';
    const barH = (combined !== null && combined > 0)
      ? Math.max(6, Math.round((combined / maxVal) * maxBarH)) : 5;
    const barY = botY - barH;

    let out = '';
    out += `<rect x="${x.toFixed(1)}" y="${barY}" width="${barW}" height="${barH}" rx="5" fill="${fill}"/>`;

    if (combined !== null && combined > 0) {
      const col = isCur ? '#3c2f2a' : '#b09088';
      const fw  = isCur ? '600' : '400';
      out += `<text x="${cx}" y="${barY - 6}" text-anchor="middle" font-size="10" fill="${col}" font-weight="${fw}">${Math.round(combined)}%</text>`;
    }

    if (newPct !== null && newPct > 0) {
      const dotH = Math.max(4, Math.round((newPct / maxNew) * dotMaxH));
      const dotY = botY - dotH;
      const lblY = Math.min(dotY + 12, botY - 3);
      out += `<circle cx="${cx}" cy="${dotY}" r="3" fill="#3c2f2a" opacity="0.55"/>`;
      out += `<text x="${cx}" y="${lblY}" text-anchor="middle" font-size="8" fill="#6b5951">${Math.round(newPct)}%</text>`;
    }

    out += `<text x="${cx}" y="${labY}" text-anchor="middle" font-size="10" fill="#b09088">${monthAbbrev(p?.label || '')}</text>`;
    return out;
  }).join('');

  const legend =
    `<rect x="4" y="36" width="8" height="8" rx="2" fill="${curFill}"/>` +
    `<text x="16" y="44" font-size="8.5" fill="#b09088">Combined</text>` +
    `<circle cx="8" cy="56" r="3" fill="#3c2f2a" opacity="0.55"/>` +
    `<text x="16" y="60" font-size="8.5" fill="#b09088">New clients</text>`;

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;overflow:visible">${legend}${els}</svg>`;
}

// Membership bars (active memberships = payments that month) with new-memberships
// dot + label below the dot. Same layout as retentionChart.
function membershipChart(periods, health) {
  const n = periods.length;
  const pad = 8;
  const legendW = 68;
  const barW = 46, gap = 12;
  const W = legendW + n * barW + (n - 1) * gap + pad * 2, H = 108;
  const maxBarH = 62;
  const dotMaxH = Math.round(maxBarH * 0.5);
  const botY = 82;
  const labY = 97;

  const allVals = periods.map(p => p?.memberships?.total).filter(v => v != null && v > 0);
  const maxVal  = Math.max(...allVals, 1);
  const allNew  = periods.map(p => p?.memberships?.new).filter(v => v != null && v > 0);
  const maxNew  = Math.max(...allNew, 1);

  const startX = legendW + pad;
  const curFill = HEALTH_FILL[health] || HEALTH_FILL.neutral;

  const els = periods.map((p, i) => {
    const pos = (periods.length - 1) - i;
    const x = startX + pos * (barW + gap);
    const cx = (x + barW / 2).toFixed(1);
    const isCur = i === 0;

    const total  = p?.memberships?.total ?? null;
    const newCnt = p?.memberships?.new ?? null;

    const fill = isCur ? curFill : '#e8ddd9';
    const barH = (total !== null && total > 0)
      ? Math.max(6, Math.round((total / maxVal) * maxBarH)) : 5;
    const barY = botY - barH;

    let out = '';
    out += `<rect x="${x.toFixed(1)}" y="${barY}" width="${barW}" height="${barH}" rx="5" fill="${fill}"/>`;

    if (total !== null && total > 0) {
      const col = isCur ? '#3c2f2a' : '#b09088';
      const fw  = isCur ? '600' : '400';
      out += `<text x="${cx}" y="${barY - 6}" text-anchor="middle" font-size="10" fill="${col}" font-weight="${fw}">${total}</text>`;
    }

    if (newCnt !== null && newCnt > 0) {
      const dotH = Math.max(4, Math.round((newCnt / maxNew) * dotMaxH));
      const dotY = botY - dotH;
      const lblY = Math.min(dotY + 12, botY - 3);
      out += `<circle cx="${cx}" cy="${dotY}" r="3" fill="#3c2f2a" opacity="0.55"/>`;
      out += `<text x="${cx}" y="${lblY}" text-anchor="middle" font-size="8" fill="#6b5951">${newCnt}</text>`;
    }

    out += `<text x="${cx}" y="${labY}" text-anchor="middle" font-size="10" fill="#b09088">${monthAbbrev(p?.label || '')}</text>`;
    return out;
  }).join('');

  const legend =
    `<rect x="4" y="36" width="8" height="8" rx="2" fill="${curFill}"/>` +
    `<text x="16" y="44" font-size="8.5" fill="#b09088">Active</text>` +
    `<circle cx="8" cy="56" r="3" fill="#3c2f2a" opacity="0.55"/>` +
    `<text x="16" y="60" font-size="8.5" fill="#b09088">New</text>`;

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;overflow:visible">${legend}${els}</svg>`;
}

function kpiCard({ label, currentDisplay, health, chart, projRow, mtd = false, tag = mtd ? 'mtd' : '', trend = '' }) {
  const mtdTag = (tag ? `<span class="mtd-tag">${tag}</span>` : '') + trend;
  return `
    <div class="kpi-card ${health}">
      <div class="kpi-card-top">
        <span class="kpi-label">${label}</span>
        <span class="kpi-value">${currentDisplay}${mtdTag}</span>
      </div>
      <div class="kpi-chart">${chart}</div>
      ${projRow ? `<div class="proj-row">${projRow}</div>` : ''}
    </div>`;
}

// Tiny colored triangle after a headline: direction = raw change, color = health
// band (so a supply-cost ▼ is green). '' when either side is missing.
function trendTriangle(health, cur, prior, title) {
  if (!known(cur) || !known(prior) || health === 'neutral') return '';
  const dir = cur > prior ? '▲' : cur < prior ? '▼' : '▶';
  return `<span class="trend-tri ${health}" title="${title}">${dir}</span>`;
}

const OWNER_ERROR_TEXT = 'Cookies expired — refresh the GitHub secret to restore data.';

function businessPanel(biz, errorText = OWNER_ERROR_TEXT) {
  const { label, periods, error } = biz;

  if (error) {
    const text = biz.notConnected
      ? `Not connected yet — add the ${biz.notConnected} secret in GitHub to show data.`
      : errorText;
    return `
      <div class="biz-panel error-panel">
        <div class="biz-header">
          <div class="biz-name">${label}</div>
        </div>
        <div class="error-body">${text}</div>
      </div>`;
  }

  const [cur, m1] = periods;
  const pLabels = periods.map(p => p?.label);

  // Rental memberships (BabaLouise): Sales card = services/products + rentals,
  // stacked; health = projected combined total vs last month's combined total.
  const hasRent = periods.some(p => p && 'rentalSales' in p);
  const plus = (a, b) => (a == null && b == null) ? null : (a ?? 0) + (b ?? 0);
  const salesFmt = v => '$' + (v >= 1000 ? Math.round(v / 1000) + 'k' : Math.round(v));
  const sh = hasRent
    ? trendHealthSales(plus(cur?.projectedSales ?? cur?.sales, cur?.projectedRentalSales ?? cur?.rentalSales), plus(m1?.sales, m1?.rentalSales), OWNER_PCT_BAND)
    : trendHealthSales(cur?.projectedSales, m1?.sales, OWNER_PCT_BAND);
  const projectedTop = (cur?.projectedSales && cur?.sales && cur.projectedSales > cur.sales)
    ? cur.projectedSales - cur.sales
    : null;
  const salesCard = kpiCard({
    label: 'Sales',
    health: sh,
    currentDisplay: fmt$(hasRent ? plus(cur?.sales, cur?.rentalSales) : cur?.sales),
    chart: hasRent
      ? salesRentChart(periods, sh, salesFmt)
      : bigChart(periods.map(p => p?.sales ?? null), pLabels, sh, salesFmt, projectedTop),
    projRow: '',
    mtd: true,
  });

  const uh = utilizationHealth(cur?.utilization);
  const utilCard = kpiCard({
    label: 'Utilization',
    health: uh,
    currentDisplay: fmtPct(cur?.utilization),
    chart: utilizationChart(periods, uh),
    projRow: '',
    mtd: true,
  });

  const rh = trendHealthPp(cur?.retention, m1?.retention, OWNER_PP_BAND);
  const retCard = kpiCard({
    label: 'Retention',
    health: rh,
    currentDisplay: fmtPct(cur?.retention),
    chart: retentionChart(periods, rh),
    projRow: '',
    mtd: true,
  });

  // Products per Sale = Mangomint BI Sales "Avg Product Total Per Sale", same
  // number as the manager pages' Product Sales / Service card (2026-12-14).
  const ph = periods.some(p => p && 'productPerSale' in p)
    ? trendHealthSales(cur?.productPerSale ?? null, m1?.productPerSale ?? null, OWNER_PCT_BAND)
    : 'neutral';
  const ppsCard = periods.some(p => p && 'productPerSale' in p) ? kpiCard({
    label: 'Products per Sale',
    health: ph,
    currentDisplay: cur?.productPerSale == null ? '—' : dollars2(cur.productPerSale),
    chart: bigChart(periods.map(p => p?.productPerSale ?? null), pLabels, ph, dollars2),
    projRow: '',
    mtd: true,
  }) : '';

  // Only colored when the current month is the live active count (live set) —
  // the billed-so-far fallback would read as a drop for most of the month.
  const mh = cur?.memberships?.live
    ? trendHealthSales(cur.memberships.total, m1?.memberships?.total, OWNER_PCT_BAND)
    : 'neutral';
  const memCard = periods.some(p => p?.memberships) ? kpiCard({
    label: 'Memberships',
    health: mh,
    currentDisplay: cur?.memberships ? String(cur.memberships.total) : '—',
    chart: membershipChart(periods, mh),
    projRow: '',
    mtd: true,
  }) : '';

  const overall = overallHealth([sh, uh, rh, ph, mh]);

  const pill = { green: 'Thriving', amber: 'Watch', red: 'Needs Love', neutral: 'No Data' };

  return `
    <div class="biz-panel">
      <div class="biz-header">
        <div class="biz-name">${label}</div>
        <div class="health-pill ${overall}">${pill[overall]}</div>
      </div>
      <div class="cards">
        ${salesCard}
        ${utilCard}
        ${retCard}
        ${ppsCard}
        ${memCard}
      </div>
    </div>`;
}

function locationPanel(loc, errorText = OWNER_ERROR_TEXT) {
  if (loc.error) {
    return `
      <div class="loc-panel error-panel">
        <div class="biz-header"><div class="biz-name">${loc.label}</div></div>
        <div class="error-body">${errorText}</div>
      </div>`;
  }

  const [cur, m1, m2] = loc.periods;
  const pLabels = [cur?.label, m1?.label, m2?.label];

  const sh = trendHealthSales(cur?.projectedSales, m1?.sales, OWNER_PCT_BAND);
  const projectedTop = (cur?.projectedSales && cur?.sales && cur.projectedSales > cur.sales)
    ? cur.projectedSales - cur.sales : null;
  const salesCard = kpiCard({
    label: 'Sales', health: sh, currentDisplay: fmt$(cur?.sales),
    chart: bigChart([cur?.sales, m1?.sales, m2?.sales].map(v => v ?? null), pLabels, sh,
      v => '$' + (v >= 1000 ? Math.round(v / 1000) + 'k' : Math.round(v)), projectedTop),
    mtd: true,
  });

  const uh = utilizationHealth(cur?.utilization);
  const utilCard = kpiCard({
    label: 'Utilization', health: uh, currentDisplay: fmtPct(cur?.utilization),
    chart: utilizationChart([cur, m1, m2], uh), mtd: true,
  });

  const rh = trendHealthPp(cur?.retention, m1?.retention, OWNER_PP_BAND);
  const retCard = kpiCard({
    label: 'Retention', health: rh, currentDisplay: fmtPct(cur?.retention),
    chart: retentionChart([cur, m1, m2], rh),
    mtd: true,
  });

  const mh = cur?.memberships?.live
    ? trendHealthSales(cur.memberships.total, m1?.memberships?.total, OWNER_PCT_BAND)
    : 'neutral';
  const memCard = [cur, m1, m2].some(p => p?.memberships) ? kpiCard({
    label: 'Memberships', health: mh,
    currentDisplay: cur?.memberships ? String(cur.memberships.total) : '—',
    chart: membershipChart([cur, m1, m2], mh),
    mtd: true,
  }) : '';

  const overall = overallHealth([sh, uh, rh, mh]);
  const pill = { green: 'Thriving', amber: 'Watch', red: 'Needs Love', neutral: 'No Data' };

  return `
    <div class="loc-panel">
      <div class="biz-header">
        <div class="biz-name">${loc.label}</div>
        <div class="health-pill ${overall}">${pill[overall]}</div>
      </div>
      <div class="cards">
        ${salesCard}
        ${utilCard}
        ${retCard}
        ${memCard}
      </div>
    </div>`;
}

function locationsSection(locations) {
  const byKey = Object.fromEntries(locations.map(l => [l.key, l]));
  const columns = [
    { key: 'skinsage_ravenna',   render: () => locationPanel(byKey['skinsage_ravenna']   || { label: 'S&S Ravenna',    error: 'No data' }) },
    { key: 'skinsage_queenanne', render: () => locationPanel(byKey['skinsage_queenanne'] || { label: 'S&S Queen Anne', error: 'No data' }) },
    { key: 'waxon_belltown',     render: () => locationPanel(byKey['waxon_belltown']     || { label: 'WAXON Belltown',   error: 'No data' }) },
    { key: 'waxon_capitol_hill', render: () => locationPanel(byKey['waxon_capitol_hill'] || { label: 'WAXON Capitol Hill', error: 'No data' }) },
  ];
  return `
<div class="section-divider"><h2>By Location</h2></div>
<div class="locations-grid">
${columns.map(c => c.render()).join('\n')}
</div>`;
}

// Owner dashboard: full-width row of overdue Asana counts per assignee
// (all assignees, incl. Unassigned). Any count > 0 is red (Morgan 2026-11-05).
function overdueSection(overdue) {
  if (!overdue) return '';
  const esc = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const total = overdue.connected ? overdue.total : null;
  const body = !overdue.connected
    ? '<div class="overdue-empty">Asana not connected</div>'
    : overdue.byAssignee.length === 0
      ? '<div class="overdue-empty ok">No overdue tasks</div>'
      : overdue.byAssignee.map(a => `
    <div class="overdue-chip red"><span class="overdue-name">${esc(a.name)}</span><span class="overdue-count">${a.count}</span></div>`).join('');
  const totalCls = total == null ? 'neutral' : total > 0 ? 'red' : 'green';
  return `
<div class="section-divider"><h2>Overdue Asana Tasks</h2></div>
<div class="biz-panel overdue-panel">
  <div class="overdue-total ${totalCls}"><span class="overdue-total-num">${total == null ? '—' : total}</span><span class="overdue-total-label">overdue now</span></div>
  <div class="overdue-chips">${body}</div>
</div>`;
}

const STYLES = `*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

:root {
  --bg:      #fff9f7;
  --surface: #ffffff;
  --border:  #f0e8e4;
  --text:    #3c2f2a;
  --muted:   #b09088;
  --faint:   #f7efec;
  --green:   #5a8a6e;  --green-bg: #edf5f0;
  --amber:   #c07848;  --amber-bg: #fdf3ec;
  --rose:    #c2546b;  --rose-bg:  #fdf0f3;
  --r: 14px;
  --serif: 'Fraunces', Georgia, serif;
  --sans:  'Inter', system-ui, sans-serif;
}

html, body { height: 100%; }

body {
  font-family: var(--sans);
  background: var(--bg);
  color: var(--text);
  font-size: 12px;
  line-height: 1.4;
  padding: 14px 18px 14px;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  overflow-y: auto;
}

header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  flex-shrink: 0;
}
header h1 {
  font-family: var(--serif);
  font-style: italic;
  font-weight: 300;
  font-size: 20px;
}
.header-right {
  display: flex;
  align-items: center;
  gap: 10px;
}
.gen-time { font-size: 11px; color: var(--muted); }
.refresh-btn {
  font-size: 11px;
  font-weight: 600;
  color: var(--rose);
  background: var(--rose-bg);
  border: 1px solid #f0c0cc;
  border-radius: 8px;
  padding: 4px 11px;
  letter-spacing: .03em;
  cursor: pointer;
  transition: opacity .15s;
  font-family: inherit;
}
.refresh-btn:hover:not(:disabled) { opacity: .75; }
.refresh-btn:disabled { opacity: .5; cursor: default; }

.error-banner {
  margin-bottom: 8px;
  padding: 7px 12px;
  background: var(--rose-bg);
  border: 1px solid #f0c0cc;
  border-radius: 8px;
  font-size: 11px;
  color: var(--rose);
  flex-shrink: 0;
}

.dashboard {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr)); /* Skin & Sage · WAXON · BabaLouise */
  gap: 14px;
}

.section-divider {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 18px;
  margin-bottom: 12px;
  flex-shrink: 0;
}
.section-divider h2 {
  font-family: var(--serif);
  font-style: italic;
  font-weight: 300;
  font-size: 15px;
  color: var(--muted);
  white-space: nowrap;
}
.section-divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--border);
}

.biz-panel.overdue-panel { flex-direction: row; flex-shrink: 0; overflow: visible; display: flex; align-items: center; gap: 18px; padding: 14px 16px; margin-bottom: 14px; flex-wrap: wrap; }
.overdue-total { display: flex; flex-direction: column; align-items: center; min-width: 84px; padding-right: 18px; border-right: 1px solid var(--border); }
.overdue-total-num { font-family: var(--serif); font-size: 30px; line-height: 1; }
.overdue-total.red .overdue-total-num { color: var(--rose); }
.overdue-total.green .overdue-total-num { color: var(--green); }
.overdue-total.neutral .overdue-total-num { color: var(--muted); }
.overdue-total-label { font-size: 10px; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); margin-top: 4px; }
.overdue-chips { display: flex; flex-wrap: wrap; gap: 8px; flex: 1; min-width: 0; }
.overdue-chip { display: inline-flex; align-items: center; gap: 8px; padding: 5px 6px 5px 12px; border-radius: 999px; background: var(--faint); max-width: 100%; }
.overdue-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.overdue-count { min-width: 22px; padding: 1px 7px; border-radius: 999px; text-align: center; font-weight: 600; }
.overdue-chip.red .overdue-count { background: var(--rose-bg); color: var(--rose); }
.overdue-empty { color: var(--muted); }
.overdue-empty.ok { color: var(--green); }
@media (max-width: 600px) { .overdue-total { border-right: none; padding-right: 0; } }

.kpi-chart.overdue-big { align-items: center; min-height: 90px; padding: 6px 0; }
.overdue-big-num { font-family: var(--serif); font-size: 64px; line-height: 1; font-weight: 300; }
.overdue-card.red .overdue-big-num { color: var(--rose); }
.overdue-card.green .overdue-big-num { color: var(--green); }
.overdue-card.neutral .overdue-big-num { color: var(--muted); }
.stack-legend { display: flex; gap: 12px; justify-content: center; margin-top: 4px; font-size: 10px; color: var(--muted); }
.stack-legend i { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 4px; vertical-align: 0; }
.locations-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;
  margin-bottom: 14px;
  flex-shrink: 0;
}

.loc-panel {
  background: var(--surface);
  border-radius: var(--r);
  box-shadow: 0 1px 8px rgba(60,30,24,.07), 0 0 0 1px var(--border);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.loc-panel .biz-name { font-size: 13px; }
.loc-panel .kpi-value { font-size: 19px; }
.loc-panel .kpi-chart { min-height: 52px; }

.placeholder-body {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--muted);
  font-size: 11px;
  font-style: italic;
  text-align: center;
  padding: 24px 16px;
  line-height: 1.7;
}

.biz-panel {
  background: var(--surface);
  border-radius: var(--r);
  box-shadow: 0 1px 8px rgba(60,30,24,.07), 0 0 0 1px var(--border);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-height: 0;
}

.biz-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}
.biz-name {
  font-family: var(--serif);
  font-style: italic;
  font-weight: 300;
  font-size: 17px;
}
.health-pill {
  font-size: 10px;
  font-weight: 600;
  letter-spacing: .04em;
  padding: 3px 9px;
  border-radius: 20px;
}
.health-pill.green  { background: var(--green-bg); color: var(--green); }
.health-pill.amber  { background: var(--amber-bg); color: var(--amber); }
.health-pill.red    { background: var(--rose-bg);  color: var(--rose);  }
.health-pill.neutral{ background: var(--faint);    color: var(--muted); }

.error-panel .biz-header { border-bottom: none; }
.error-body { padding: 20px 16px; color: var(--rose); }

.cards {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}

.kpi-card {
  flex: 1;
  min-height: 128px;
  padding: 8px 16px 6px;
  border-bottom: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  position: relative;
}
.kpi-card:last-child { border-bottom: none; }

.kpi-card::before {
  content: '';
  position: absolute;
  left: 0; top: 0; bottom: 0;
  width: 3px;
  border-radius: 0 2px 2px 0;
}
.kpi-card.green::before  { background: #5a8a6e; }
.kpi-card.amber::before  { background: #c07848; }
.kpi-card.red::before    { background: #c2546b; }
.kpi-card.neutral::before{ background: var(--border); }

.kpi-card-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-shrink: 0;
}
.kpi-label {
  font-size: 10px;
  font-weight: 600;
  letter-spacing: .07em;
  text-transform: uppercase;
  color: var(--muted);
}
.kpi-value {
  font-family: var(--serif);
  font-weight: 300;
  font-size: 20px;
  line-height: 1;
  letter-spacing: -.02em;
}

.kpi-chart {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  overflow: visible;
  padding-top: 6px;
}
.kpi-chart svg { width: 100%; max-width: 380px; height: 100%; min-height: 90px; }

.mtd-tag {
  font-family: var(--sans);
  font-size: 10px;
  font-weight: 500;
  color: var(--muted);
  letter-spacing: .04em;
  margin-left: 5px;
  vertical-align: middle;
}

.trend-tri {
  font-size: 9px;
  margin-left: 4px;
  vertical-align: middle;
  cursor: default;
}
.trend-tri.green { color: var(--green); }
.trend-tri.amber { color: var(--amber); }
.trend-tri.red   { color: var(--rose); }

.proj-row {
  font-size: 10.5px;
  color: var(--muted);
  flex-shrink: 0;
  padding-top: 2px;
}
.proj-row strong { color: var(--text); font-weight: 500; }



footer {
  margin-top: 8px;
  font-size: 10px;
  color: var(--muted);
  flex-shrink: 0;
}
`;

// Extra rules for the employee pages only (owner page never uses these classes).
const TEAM_STYLES = `
.team-notice { margin: 10px 0 0; }
.team-grid {
  display: grid;
  grid-template-columns: repeat(var(--cols, 2), minmax(0, 1fr));
  gap: 14px;
}
.tracker-head { display: flex; flex-direction: column; }
.tracker-kicker { font-size: 10px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: var(--rose); }
.tracker-head h1 { font-size: 24px; }
.team-grid.single {
  max-width: 640px;
  margin: 0 auto;
}
.team-note {
  margin-top: 4px;
}
.team-col { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
.bonus {
  background: var(--surface);
  border-radius: var(--r);
  box-shadow: 0 1px 8px rgba(60,30,24,.07), 0 0 0 1px var(--border);
  padding: 12px 16px;
}
.bonus-top { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.bonus-label { font-size: 15px; font-weight: 600; letter-spacing: .05em; text-transform: uppercase; color: var(--text); }
.bonus-amount { font-family: var(--serif); font-weight: 300; font-size: 26px; line-height: 1; }
.bonus-amount small { font-family: var(--sans); font-size: 11px; color: var(--muted); margin-left: 4px; }
.bonus-goals { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin-top: 10px; }
.goal { border-radius: 8px; padding: 6px 8px; font-size: 11px; line-height: 1.35; }
.goal b { display: block; font-weight: 600; }
.goal.met     { background: var(--green-bg); color: var(--green); }
.goal.missed  { background: var(--rose-bg);  color: var(--rose); }
.goal.pending { background: var(--faint);    color: var(--muted); }
.bonus-note { margin-top: 8px; font-size: 10px; color: var(--muted); }
.payouts { margin: 20px auto 0; display: flex; flex-direction: column; gap: 4px; align-items: center; font-size: 11px; color: var(--muted); text-align: center; }
.payout b { color: var(--text); font-weight: 600; }
@media (max-width: 760px) {
  body { padding: 12px 16px; }
  .bonus-goals { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .team-grid { grid-template-columns: minmax(0, 1fr); }
  header { flex-wrap: wrap; gap: 4px; }
}
`;

function generateHtml({ businesses, locations = [], generatedAt, errors, notices = [], overdue = null }) {
  const panels = businesses.map(businessPanel).join('\n');

  const errorBanner = errors.length > 0
    ? `<div class="error-banner">${errors.map(e => `<b>${e.account}</b> unavailable — cookies need refresh`).join(' · ')}</div>`
    : '';
  const noticeBanner = notices.map(n => `<div class="error-banner">${n}</div>`).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Business Dashboard</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=Fraunces:ital,opsz,wght@0,9..144,300;1,9..144,300&display=swap" rel="stylesheet">
<style>
${STYLES}</style>
</head>
<body>

<header>
  <h1>Business Dashboard</h1>
  <div class="header-right">
    <span class="gen-time">Updated ${fmtDate(generatedAt)}</span>
    <button class="refresh-btn" onclick="triggerRefresh(this)">↻ Refresh</button>
  </div>
</header>

${errorBanner}
${noticeBanner}

<div class="dashboard">
${panels}
</div>

${locationsSection(locations)}

${overdueSection(overdue)}

<footer>
  Sales = adjusted total (BabaLouise: plus rental memberships from Membership Payments, stacked) &nbsp;·&nbsp; Utilization = booked ÷ available hrs (MTD) &nbsp;·&nbsp; Retention = retained within 180 days &nbsp;·&nbsp; Products per Sale = Mangomint’s “Avg Product Total Per Sale” (top row; trend colors like Sales) &nbsp;·&nbsp; Memberships = active (membership payments that month; current month = memberships Active today in Apps &rarr; Memberships, paused/scheduled not counted; internal and room-rent plans excluded), dot = new memberships &nbsp;·&nbsp; Sales/Memberships colors = trend vs prior month: green &gt;+1% · amber ±1% · red &lt;−1% &nbsp;·&nbsp; Retention colors = green &gt;+1pt · amber ±1pt · red &lt;−1pt &nbsp;·&nbsp; Utilization colors = booked %: green ≥55% · amber 45–54% · red &lt;45% &nbsp;·&nbsp; Panel label: Thriving = all green · Watch = not all green, ≤1 red, ≥1 green · Needs Love = 2+ red or no green &nbsp;·&nbsp; Overdue Asana Tasks = incomplete tasks past their due date as of this update, all projects, by assignee
</footer>

<script>
const REPO = 'SkinAndSageSpa/kpi-dashboard';

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function triggerRefresh(btn) {
  let token = localStorage.getItem('gh_pat');
  if (!token) {
    token = prompt('Enter a GitHub Personal Access Token with Actions read/write scope.\\nIt will be saved locally for future refreshes.');
    if (!token) return;
    token = token.trim();
    localStorage.setItem('gh_pat', token);
  }

  const headers = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' };
  const orig = btn.textContent;
  btn.disabled = true;

  const setLabel = t => { btn.textContent = t; };

  try {
    setLabel('↻ Starting…');
    const triggerTime = Date.now();

    const trigRes = await fetch('https://api.github.com/repos/' + REPO + '/actions/workflows/scrape.yml/dispatches', {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ref: 'master' })
    });
    if (!trigRes.ok) {
      if (trigRes.status === 401) { localStorage.removeItem('gh_pat'); alert('Invalid token — please try again.'); }
      else alert('Could not trigger run: HTTP ' + trigRes.status);
      return;
    }

    // Wait a moment then locate the new run
    await sleep(6000);
    let runId = null;
    for (let i = 0; i < 20 && !runId; i++) {
      const r = await fetch('https://api.github.com/repos/' + REPO + '/actions/runs?event=workflow_dispatch&per_page=10', { headers });
      const runs = (await r.json()).workflow_runs || [];
      const hit = runs.find(r => new Date(r.created_at).getTime() >= triggerTime - 15000);
      if (hit) runId = hit.id;
      else await sleep(4000);
    }
    if (!runId) { alert('Could not locate the triggered run. Check GitHub Actions.'); return; }

    // Poll until complete
    let elapsed = 0;
    for (;;) {
      const m = Math.floor(elapsed / 60), s = elapsed % 60;
      setLabel('↻ Running… ' + m + 'm ' + String(s).padStart(2, '0') + 's');
      await sleep(30000);
      elapsed += 30;
      const r = await fetch('https://api.github.com/repos/' + REPO + '/actions/runs/' + runId, { headers });
      const run = await r.json();
      if (run.status === 'completed') {
        if (run.conclusion !== 'success') { alert('Run ended: ' + run.conclusion + '. Check GitHub Actions.'); return; }
        break;
      }
    }

    setLabel('↻ Downloading…');

    // Fetch index.html directly from the dist branch (no zip/redirect issues)
    const rawUrl = 'https://raw.githubusercontent.com/' + REPO + '/dist/index.html?t=' + Date.now();
    const rawRes = await fetch(rawUrl);
    if (!rawRes.ok) { alert('Could not fetch dashboard: HTTP ' + rawRes.status); return; }
    let html = await rawRes.text();

    // Inject the saved token so it survives navigation to the blob URL
    const savedToken = localStorage.getItem('gh_pat');
    if (savedToken) {
      const injection = \`<script>try{localStorage.setItem('gh_pat',\${JSON.stringify(savedToken)})}catch(e){}<\\/script>\`;
      html = html.replace('<' + '/head>', injection + '\\n<' + '/head>');
    }

    const blob = new Blob([html], { type: 'text/html; charset=utf-8' });
    window.location.replace(URL.createObjectURL(blob));

  } catch(e) {
    alert('Refresh failed: ' + e.message);
    btn.textContent = orig;
    btn.disabled = false;
  }
}
</script>

</body>
</html>`;
}

const TEAM_ERROR_TEXT = 'Numbers unavailable right now — check back after the next nightly update.';

// ── Manager pages ────────────────────────────────────────────────────────────
// KPIs: Client Retention, Product Sales per Service (avg product $ per sale),
// Supply Cost % (accountant's sheet; lower is better), Bookable Hours (available hrs).
//
// Monthly view (WAXON): one bar per month, headline = current month to date.
// Quarterly view (Skin & Sage): one bar for last quarter, then one bar per month of
// this quarter; headline = quarter to date. Quarter figures:
//   retention      → average of the quarter's discrete monthly figures (each month
//                    is its own rolling 60-day report — never one report over the quarter)
//   product/sale   → average of the months' report values ("Selected Staff Total"
//                    row, taken as-is — never recomputed from # sales)
//   bookable hours → monthly average
//   supply cost %  → average of the months in the sheet

function quarterOfLabel(label) {
  const i = MONTH_NAMES.findIndex(m => (label || '').startsWith(m));
  const year = parseInt((label || '').slice(-4), 10);
  return i < 0 ? null : { q: Math.floor(i / 3) + 1, year };
}

const mean = xs => { const v = xs.filter(x => x !== null && x !== undefined); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };

// Aggregate a set of months (newest first) into one quarter-level point.
function quarterPoint(months, label) {
  return {
    label,
    retention:      mean(months.map(m => m.retention)),
    newRetPct:      mean(months.map(m => m.newRetPct)),
    productPerSale: mean(months.map(m => m.productPerSale)),
    availableHours: mean(months.map(m => m.availableHours)),
    supplyPct:      mean(months.map(m => m.supplyPct)),
  };
}

// Returns { series (newest first, for the charts), head (headline point), prior (comparison point), tag }.
function viewSeries(periods, view) {
  if (view !== 'quarterly') {
    return { series: periods, head: periods[0] || {}, prior: periods[1] || {}, tag: 'mtd',
             closed: periods[1] || null, closedPrior: periods[2] || {} };
  }
  const cur = quarterOfLabel(periods[0]?.label);
  if (!cur) return { series: periods, head: periods[0] || {}, prior: periods[1] || {}, tag: 'mtd' };
  const prevQ = cur.q === 1 ? { q: 4, year: cur.year - 1 } : { q: cur.q - 1, year: cur.year };
  const inQ = (p, q) => { const x = quarterOfLabel(p.label); return x && x.q === q.q && x.year === q.year; };
  const thisMonths = periods.filter(p => inQ(p, cur));
  const lastMonths = periods.filter(p => inQ(p, prevQ));
  const lastPoint  = quarterPoint(lastMonths, `Q${prevQ.q}`);
  const prev2Q = prevQ.q === 1 ? { q: 4, year: prevQ.year - 1 } : { q: prevQ.q - 1, year: prevQ.year };
  const prev2Months = periods.filter(p => inQ(p, prev2Q));
  return {
    closed:      lastMonths.length ? lastPoint : null,
    closedPrior: quarterPoint(prev2Months, `Q${prev2Q.q}`),
    series: [...thisMonths, lastPoint],
    head:   quarterPoint(thisMonths, `Q${cur.q}`),
    prior:  lastPoint,
    tag:    `Q${cur.q}`, // headline tag names the current quarter, e.g. "Q4"
  };
}

const dollars2 = v => '$' + v.toFixed(2);
const CHART_SLOTS = 4; // max bars on either view (4 months, or last quarter + 3 months)

// Bonus goal rules (WAXON studio manager, Morgan 2026-10-07): met = cur vs prior.
// Used by the bonus banner and, on pages with a bonus, by the card colors too, so a
// card is green exactly when its bonus goal is met.
const GOAL_RULES = {
  retention:      (c, p) => c >  p,  // increase over prior month
  productPerSale: (c, p) => c >  p,  // increase over prior month
  supplyPct:      (c, p) => c <  p,  // reduction from prior month
  availableHours: (c, p) => c >= p,  // maintain or increase
};
const known = v => v !== null && v !== undefined;
function goalHealth(k, cur, prior) {
  if (!known(cur) || !known(prior)) return 'neutral';
  return GOAL_RULES[k](cur, prior) ? 'green' : 'red';
}

// colors: 'goal'  = bonus goal met/missed (green/red), any red → Needs Love
//         'owner' = same bands + panel label as the owner dashboard (±1% / ±1pp amber,
//                   Needs Love = 2+ red or no green) — Skin & Sage page, Morgan 2026-11-02
//         'trend' = older default bands (±3% / ±2pp)
function managerPanel({ data, supply = false, overdue = null }, view, colors = 'trend') {
  const goalColors = colors === 'goal', owner = colors === 'owner';
  if (!data || data.error) {
    return `
      <div class="biz-panel error-panel">
        <div class="biz-header"><div class="biz-name">${data?.label || ''}</div></div>
        <div class="error-body">${TEAM_ERROR_TEXT}</div>
      </div>`;
  }
  const { series, head, prior, tag } = viewSeries(data.periods || [], view);
  const labels = series.map(p => p?.label);
  // Owner colors compare this month vs last month, like the owner dashboard, even
  // on the quarterly view (headline/bars stay quarterly; bonus banner stays QTD vs last quarter).
  const cH = owner ? (data.periods?.[0] || {}) : head;
  const cP = owner ? (data.periods?.[1] || {}) : prior;
  const val = k => series.map(p => p?.[k] ?? null);
  // Quarterly owner view: triangle on the QTD headline vs last quarter, same bands
  // as the month-over-month card colors (Morgan 2026-11-02).
  const qtri = (owner && view === 'quarterly')
    ? (k, healthFn, fmt) => trendTriangle(healthFn(head[k] ?? null, prior[k] ?? null), head[k], prior[k],
        known(head[k]) && known(prior[k]) ? `${head.label} to date ${fmt(head[k])} vs ${prior.label} ${fmt(prior[k])}` : '')
    : () => '';

  const rh = goalColors ? goalHealth('retention', head.retention, prior.retention)
    : trendHealthPp(cH.retention ?? null, cP.retention ?? null, owner ? OWNER_PP_BAND : 2);
  const retCard = kpiCard({
    label: 'Client Retention', health: rh, tag,
    trend: qtri('retention', (c, p) => trendHealthPp(c, p, OWNER_PP_BAND), v => Math.round(v) + '%'),
    currentDisplay: head.retention === null || head.retention === undefined ? '—' : Math.round(head.retention) + '%',
    chart: retentionChart(series, rh, CHART_SLOTS),
    projRow: view === 'quarterly'
      ? 'Each month uses a rolling 60-day window · quarter = average of its months'
      : 'Each month uses a rolling 60-day window',
  });

  const ph = goalColors ? goalHealth('productPerSale', head.productPerSale, prior.productPerSale)
    : trendHealthSales(cH.productPerSale ?? null, cP.productPerSale ?? null, owner ? OWNER_PCT_BAND : 0.03);
  const ppsCard = kpiCard({
    label: 'Product Sales / Service', health: ph, tag,
    trend: qtri('productPerSale', (c, p) => trendHealthSales(c, p, OWNER_PCT_BAND), dollars2),
    currentDisplay: head.productPerSale === null || head.productPerSale === undefined ? '—' : dollars2(head.productPerSale),
    chart: bigChart(val('productPerSale'), labels, ph, dollars2, null, CHART_SLOTS),
  });

  // Lower supply cost is better: green when it drops by more than 1pp.
  const sh = goalColors ? goalHealth('supplyPct', head.supplyPct, prior.supplyPct)
    : trendHealthPp(cP.supplyPct ?? null, cH.supplyPct ?? null, owner ? OWNER_PP_BAND : 1);
  const supplyCard = supply ? kpiCard({
    label: 'Supply Costs (% of sales)', health: sh, tag,
    trend: qtri('supplyPct', (c, p) => trendHealthPp(p, c, OWNER_PP_BAND), v => v.toFixed(1) + '%'),
    currentDisplay: head.supplyPct === null || head.supplyPct === undefined ? '—' : head.supplyPct.toFixed(1) + '%',
    chart: bigChart(val('supplyPct'), labels, sh, v => (Number.isInteger(v) ? v : v.toFixed(1)) + '%', null, CHART_SLOTS),
  }) : '';

  const hh = goalColors ? goalHealth('availableHours', head.availableHours, prior.availableHours)
    : trendHealthSales(cH.availableHours ?? null, cP.availableHours ?? null, owner ? OWNER_PCT_BAND : 0.03);
  const hoursCard = kpiCard({
    label: 'Bookable Hours', health: hh, tag,
    trend: qtri('availableHours', (c, p) => trendHealthSales(c, p, OWNER_PCT_BAND), v => Math.round(v).toLocaleString('en-US') + 'h'),
    currentDisplay: head.availableHours === null || head.availableHours === undefined ? '—' : Math.round(head.availableHours).toLocaleString('en-US') + 'h',
    chart: bigChart(val('availableHours'), labels, hh, v => Math.round(v) + 'h', null, CHART_SLOTS),
  });

  // Overdue Asana tasks for this panel's manager: current state only, no chart;
  // 0 = green, anything over 0 = red (Morgan 2026-11-05). Not part of the health
  // pill or the bonus.
  const oc = overdue?.count;
  const overdueCard = overdue ? `
    <div class="kpi-card overdue-card ${oc == null ? 'neutral' : oc > 0 ? 'red' : 'green'}">
      <div class="kpi-card-top">
        <span class="kpi-label">Overdue Asana Tasks</span>
        <span class="mtd-tag">now</span>
      </div>
      <div class="kpi-chart overdue-big"><span class="overdue-big-num">${oc == null ? '—' : oc}</span></div>
      <div class="proj-row">${oc == null ? 'Asana not connected' : 'Incomplete tasks assigned to this team’s manager, past due'}</div>
    </div>` : '';

  const cardHealths = [rh, ph, supply ? sh : 'neutral', hh];
  const signals = cardHealths.filter(h => h !== 'neutral');
  const overall = owner ? overallHealth(cardHealths)
    : signals.includes('red') ? 'red' : signals.includes('amber') ? 'amber'
    : signals.length > 0 ? 'green' : 'neutral';
  const pill = { green: 'Thriving', amber: 'Watch', red: 'Needs Love', neutral: 'No Data' };

  return `
    <div class="biz-panel">
      <div class="biz-header">
        <div class="biz-name">${data.label}</div>
        <div class="health-pill ${overall}">${pill[overall]}</div>
      </div>
      <div class="cards">
        ${retCard}
        ${ppsCard}
        ${supplyCard}
        ${hoursCard}
        ${overdueCard}
      </div>
    </div>`;
}

// Manager bonus: perGoal $ for each goal met vs the prior period, using exactly the
// values the cards show (viewSeries head vs prior).
//   WAXON (monthly):      one studio-manager banner, this month to date vs last month
//   Skin & Sage (quarterly): one banner per column (Esti team, LMT team), up to $500
//                         per quarter each, this quarter to date vs last quarter
// Goal rules (Morgan, 2026-10-07):
//   retention      — increase over prior month          (cur >  prior)
//   product/sale   — increase over prior month          (cur >  prior)
//   supply cost %  — reduction from prior month         (cur <  prior)
//   bookable hours — maintain or increase               (cur >= prior)
// A goal with a missing figure (e.g. this month's supply cost not in the sheet
// yet) is "pending" — neither counted nor treated as missed.
function bonusGoals(cur, prior) {
  const pct0 = v => Math.round(v) + '%';
  return [
    { name: 'Client retention',    k: 'retention',      fmt: pct0 },
    { name: 'Product / service',   k: 'productPerSale', fmt: dollars2 },
    { name: 'Supply costs',        k: 'supplyPct',      fmt: v => v.toFixed(1) + '%' },
    { name: 'Bookable hours',      k: 'availableHours', fmt: v => Math.round(v).toLocaleString('en-US') + 'h' },
  ].map(g => {
    const c = cur[g.k], p = prior[g.k];
    const health = goalHealth(g.k, c, p);
    const status = health === 'neutral' ? 'pending' : health === 'green' ? 'met' : 'missed';
    const detail = status !== 'pending' ? `${g.fmt(c)} vs ${g.fmt(p)}` : (!known(c) ? 'not entered for this period' : 'none for prior period');
    return { ...g, status, detail };
  });
}

function bonusBanner(cur, prior, perGoal, { title, basis }) {
  const goals = bonusGoals(cur, prior);
  const earned  = goals.filter(g => g.status === 'met').length * perGoal;
  const pending = goals.filter(g => g.status === 'pending').length * perGoal;
  const max     = goals.length * perGoal;
  const label   = { met: '✓ Met', missed: '✗ Missed', pending: '— No data' };
  return `
<div class="bonus">
  <div class="bonus-top">
    <span class="bonus-label">${title}</span>
    <span class="bonus-amount">$${earned}${pending ? '+' : ''}<small>of $${max}</small></span>
  </div>
  <div class="bonus-goals">
    ${goals.map(g => `<div class="goal ${g.status}"><b>${g.name}</b>${label[g.status]} · ${g.detail}</div>`).join('\n    ')}
  </div>
  <div class="bonus-note">$${perGoal} per goal · ${basis} · retention, product/service: increase · supply costs: reduction · bookable hours: maintain or increase${pending ? ` · + = up to $${pending} more once missing data is in` : ''}</div>
</div>`;
}

// Short team names for the Skin & Sage bonus titles.
const bonusWho = label => ({ Estheticians: 'Esti', 'Massage Therapists': 'LMT' })[label] || label;

// Final payout for the period that just closed (last month / last quarter vs the one
// before it), shown small at the bottom of the page. Same rules as the banner; a
// goal with no data counts as $0.
function payoutLine(closed, closedPrior, perGoal, title) {
  if (!closed) return '';
  const goals  = bonusGoals(closed, closedPrior);
  const earned = goals.filter(g => g.status === 'met').length * perGoal;
  const mark   = { met: '✓', missed: '✗', pending: '—' };
  return `<div class="payout"><b>${title}: $${earned}${goals.some(g => g.status === 'pending') ? '+' : ''}</b> of $${goals.length * perGoal} &nbsp;·&nbsp; ${goals.map(g => `<span title="${g.detail}">${g.name} ${mark[g.status]}</span>`).join(' · ')}</div>`;
}

// Manager-facing page: one business's panels side by side, no refresh button
// (that needs a GitHub token) and no cross-business data.
//   panels: [{ data, supply }]   view: 'monthly' | 'quarterly'
function generateTeamHtml({ title, columns, panels, view = 'monthly', note = '', generatedAt, bonusPerGoal = null, notices = [], colors = bonusPerGoal ? 'goal' : 'trend' }) {
  const payouts = [];
  const rendered = panels.map(pnl => {
    let banner = '';
    if (bonusPerGoal && pnl.data && !pnl.data.error && pnl.data.periods?.length) {
      const { head, prior } = viewSeries(pnl.data.periods, view);
      banner = view === 'quarterly'
        ? bonusBanner(head, prior, bonusPerGoal, { title: `Projected ${head.label} ${bonusWho(pnl.data.label)} Manager Bonus`, basis: 'quarter to date vs last quarter' })
        : bonusBanner(head, prior, bonusPerGoal, { title: `Projected ${monthAbbrev(head.label || '')} manager bonus`, basis: 'month to date vs last month' });
      const { closed, closedPrior } = viewSeries(pnl.data.periods, view);
      if (closed) payouts.push(payoutLine(closed, closedPrior, bonusPerGoal, view === 'quarterly'
        ? `${closed.label} ${bonusWho(pnl.data.label)} Manager Bonus payout`
        : `${monthAbbrev(closed.label || '')} manager bonus payout`));
    }
    return `<div class="team-col">${banner}${managerPanel(pnl, view, colors)}</div>`;
  }).join('\n');
  const period = view === 'quarterly' ? 'quarter' : 'month';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title} — Performance &amp; Bonus Tracker</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=Fraunces:ital,opsz,wght@0,9..144,300;1,9..144,300&display=swap" rel="stylesheet">
<style>
${STYLES}
${TEAM_STYLES}
</style>
</head>
<body>

<header>
  <div class="tracker-head">
    <span class="tracker-kicker">${title}</span>
    <h1>Performance &amp; Bonus Tracker</h1>
  </div>
  <span class="gen-time">Updated ${fmtDate(generatedAt)}</span>
</header>

<div class="team-grid${columns === 1 ? ' single' : ''}" style="--cols:${columns}">
${rendered}
</div>

${payouts.length ? `<div class="payouts">${payouts.join('\n')}</div>` : ''}

<footer>
  ${note ? `<div class="team-note">${note}</div>` : ''}
  Client Retention = clients from a rolling 60-day window retained within 180 days${view === 'quarterly' ? ' (quarter = average of its months)' : ''} &nbsp;·&nbsp; Product Sales / Service = Mangomint’s “Avg Product Total Per Sale”${view === 'quarterly' ? ' (quarter = average of its months)' : ''} &nbsp;·&nbsp; Supply Costs = % of sales, from the accountant’s sheet &nbsp;·&nbsp; Bookable Hours = available hours per month, incl. scheduled${view === 'quarterly' ? ' (quarter = monthly average)' : ''} &nbsp;·&nbsp; Overdue Asana Tasks = incomplete tasks assigned to the manager with a past due date, as of this update (red if any; not part of the label or bonus) &nbsp;·&nbsp; ${colors === 'owner'
    ? `Colors = this month vs last month${view === 'quarterly' ? ' (▲▼ next to the quarter-to-date number = same bands vs last quarter)' : ''}: green &gt;+1% · amber ±1% · red &lt;−1% (retention & supply costs: ±1pt; lower supply cost = better) &nbsp;·&nbsp; Panel label: Thriving = all green · Watch = not all green, ≤1 red, ≥1 green · Needs Love = 2+ red or no green`
    : colors === 'goal'
    ? `Colors = bonus goal vs last ${period}: green met · red missed · grey no data (retention & product/service: increase · supply costs: reduction · bookable hours: maintain or increase)`
    : `Colors = trend vs prior ${period}: green better · amber ≈ · red worse (lower supply cost = better)`}
</footer>

${notices.map(n => `<div class="error-banner team-notice">${n}</div>`).join('\n')}

</body>
</html>`;
}

module.exports = { generateHtml, generateTeamHtml };
