import {
  calculateErgonomicProfile,
  evaluateDeskCatalog,
  inchesToCm,
  parseDeskParams,
  serializeDeskParams,
} from './lib/calculator.mjs';
import { buildAmazonUrl } from './lib/affiliate.mjs';
import { AMAZON_AFFILIATE_TAG } from './runtime-config.js';

const els = {
  ft: document.getElementById('in-height-ft'),
  inches: document.getElementById('in-height-in'),
  heightCmBadge: document.getElementById('height-cm-badge'),
  shoeMat: document.getElementById('in-shoe-mat'),
  desktopThick: document.getElementById('in-desktop-thick'),
  gearWeight: document.getElementById('in-gear-weight'),
  totalLoadBadge: document.getElementById('total-load-badge'),
  stability: document.getElementById('in-stability'),
  outChair: document.getElementById('out-chair'),
  outChairSub: document.getElementById('out-chair-sub'),
  outSeatedDesk: document.getElementById('out-seated-desk'),
  outSeatedSub: document.getElementById('out-seated-sub'),
  outStandingDesk: document.getElementById('out-standing-desk'),
  outStandingSub: document.getElementById('out-standing-sub'),
  outEyeLine: document.getElementById('out-eye-line'),
  outEyeSub: document.getElementById('out-eye-sub'),
  svgWrap: document.getElementById('posture-svg-wrap'),
  footrestAdvisory: document.getElementById('footrest-advisory'),
  stabilityNote: document.getElementById('stability-note'),
  specsTbody: document.getElementById('specs-tbody'),
  reviewCards: document.getElementById('review-cards'),
  printBtn: document.getElementById('print-btn'),
  copyLinkBtn: document.getElementById('copy-link-btn'),
};

let catalog = [];

function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function populateInchSelect() {
  for (let i = 0; i < 12; i++) {
    const opt = document.createElement('option');
    opt.value = String(i);
    opt.textContent = `${i} in`;
    if (i === 9) opt.selected = true;
    els.inches.appendChild(opt);
  }
}

function verdictMeta(verdict) {
  if (verdict === 'fit') return { cls: 'tag-fit', label: 'BEST FIT', boxCls: 'fit-ok' };
  if (verdict === 'warn') return { cls: 'tag-warn', label: 'CHECK NOTE', boxCls: 'fit-warn' };
  return { cls: 'tag-fail', label: 'MISMATCH', boxCls: 'fit-fail' };
}

function renderPostureSvg(p) {
  const W = 560;
  const H = 315;
  const floorY = 278;

  // Map ergonomic inches onto visual blueprint scale (0" -> floorY, 74" -> 38px)
  const scale = (inches) => Math.max(36, Math.round(floorY - inches * 3.15));

  const seatY = scale(p.chairSeatHeightIn);
  const seatedDeskY = scale(p.seatedDeskHeightIn);
  const seatedEyeY = scale(p.seatedEyeLineIn);
  const standingDeskY = scale(p.standingDeskHeightIn);
  const standingEyeY = scale(p.standingEyeLineIn);
  const matPx = Math.max(0, Math.round(p.shoeMatIn * 5));

  const footrestMarkup = p.footrestAdvisory.needed
    ? `
      <polygon points="108,${floorY} 138,${floorY} 138,${floorY - 11} 114,${floorY - 5}" fill="#fef3e2" stroke="#b45309" stroke-width="1.8" />
      <text x="108" y="${floorY + 18}" font-size="10.5" font-weight="700" font-family="monospace" fill="#b45309">FOOTREST IF FIXED 28.5" DESK</text>
    `
    : `<text x="26" y="${floorY + 18}" font-size="10.5" font-family="monospace" fill="#5c493c">FEET FLAT ON FLOOR · 90° KNEES</text>`;

  return `
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Side-by-side seated and standing ergonomic desk blueprint showing chair height ${p.chairSeatHeightIn} inches, seated desk ${p.seatedDeskHeightIn} inches, standing desk ${p.standingDeskHeightIn} inches, and monitor eye lines">
      <!-- Architectural blueprint backdrop -->
      <rect x="0" y="0" width="${W}" height="${H}" fill="#faf7f2" />
      <line x1="280" y1="16" x2="280" y2="${floorY}" stroke="#e6dccf" stroke-width="1.5" stroke-dasharray="4 4" />
      <line x1="20" y1="${floorY}" x2="${W - 20}" y2="${floorY}" stroke="#332014" stroke-width="3" />

      <!-- Panel Titles -->
      <text x="24" y="26" font-size="12" font-weight="800" font-family="sans-serif" fill="#59351e" letter-spacing="0.06em">SEATED PROFILE (${p.heightLabel})</text>
      <text x="298" y="26" font-size="12" font-weight="800" font-family="sans-serif" fill="#b45309" letter-spacing="0.06em">STANDING PROFILE (+${p.shoeMatIn}" MAT)</text>

      <!-- LEFT: SEATED WORKSTATION -->
      <!-- Chair -->
      <line x1="68" y1="${seatY - 46}" x2="68" y2="${seatY}" stroke="#784828" stroke-width="6" stroke-linecap="round" />
      <line x1="66" y1="${seatY}" x2="112" y2="${seatY}" stroke="#59351e" stroke-width="7" stroke-linecap="round" />
      <line x1="89" y1="${seatY + 3}" x2="89" y2="${floorY - 3}" stroke="#59351e" stroke-width="4" />
      <line x1="68" y1="${floorY - 3}" x2="110" y2="${floorY - 3}" stroke="#59351e" stroke-width="3.5" stroke-linecap="round" />

      <!-- Seated Person -->
      <circle cx="88" cy="${seatedEyeY}" r="13" fill="#231710" />
      <line x1="88" y1="${seatedEyeY + 14}" x2="88" y2="${seatY - 4}" stroke="#231710" stroke-width="8" stroke-linecap="round" />
      <polyline points="88,${seatY - 4} 122,${seatY - 2} 124,${floorY - 6}" fill="none" stroke="#231710" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" />
      <polyline points="88,${seatedEyeY + 24} 102,${seatedDeskY - 2} 142,${seatedDeskY - 2}" fill="none" stroke="#b45309" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" />

      <!-- Seated Desk & Monitor -->
      <rect x="134" y="${seatedDeskY}" width="110" height="7" rx="2" fill="#59351e" />
      <line x1="154" y1="${seatedDeskY + 7}" x2="154" y2="${floorY}" stroke="#332014" stroke-width="4.5" />
      <line x1="226" y1="${seatedDeskY + 7}" x2="226" y2="${floorY}" stroke="#332014" stroke-width="4.5" />
      <line x1="210" y1="${seatedDeskY}" x2="210" y2="${seatedEyeY + 14}" stroke="#5c493c" stroke-width="4" />
      <rect x="200" y="${seatedEyeY - 2}" width="8" height="34" rx="2" fill="#231710" />

      <!-- Seated Eye Sightline & Callouts -->
      <line x1="101" y1="${seatedEyeY}" x2="200" y2="${seatedEyeY}" stroke="#b45309" stroke-width="1.8" stroke-dasharray="5 3" />
      <text x="116" y="${seatedEyeY - 6}" font-size="11" font-weight="700" font-family="monospace" fill="#b45309">EYE ${p.seatedEyeLineIn}"</text>
      <text x="148" y="${seatedDeskY - 8}" font-size="12" font-weight="800" font-family="monospace" fill="#59351e">DESK ${p.seatedDeskHeightIn}"</text>
      <text x="24" y="${seatY + 5}" font-size="11" font-weight="700" font-family="monospace" fill="#59351e">${p.chairSeatHeightIn}"</text>
      <text x="24" y="${seatY + 18}" font-size="10" font-family="monospace" fill="#5c493c">SEAT</text>
      ${footrestMarkup}

      <!-- RIGHT: STANDING WORKSTATION -->
      <!-- Standing Mat -->
      ${
        matPx > 0
          ? `<rect x="318" y="${floorY - matPx}" width="72" height="${matPx}" rx="2" fill="#b45309" opacity="0.85" />`
          : ''
      }

      <!-- Standing Person -->
      <circle cx="352" cy="${standingEyeY}" r="13" fill="#231710" />
      <line x1="352" y1="${standingEyeY + 14}" x2="352" y2="${standingDeskY + 34}" stroke="#231710" stroke-width="8" stroke-linecap="round" />
      <line x1="352" y1="${standingDeskY + 34}" x2="342" y2="${floorY - matPx - 3}" stroke="#231710" stroke-width="7.5" stroke-linecap="round" />
      <line x1="352" y1="${standingDeskY + 34}" x2="364" y2="${floorY - matPx - 3}" stroke="#231710" stroke-width="7.5" stroke-linecap="round" />
      <polyline points="352,${standingEyeY + 24} 364,${standingDeskY - 2} 410,${standingDeskY - 2}" fill="none" stroke="#b45309" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" />

      <!-- Standing Desk & Monitor -->
      <rect x="400" y="${standingDeskY}" width="122" height="7" rx="2" fill="#59351e" />
      <line x1="422" y1="${standingDeskY + 7}" x2="422" y2="${floorY}" stroke="#332014" stroke-width="5" />
      <line x1="500" y1="${standingDeskY + 7}" x2="500" y2="${floorY}" stroke="#332014" stroke-width="5" />
      <line x1="484" y1="${standingDeskY}" x2="484" y2="${standingEyeY + 14}" stroke="#5c493c" stroke-width="4" />
      <rect x="474" y="${standingEyeY - 2}" width="8" height="34" rx="2" fill="#231710" />

      <!-- Standing Eye Sightline & Callouts -->
      <line x1="365" y1="${standingEyeY}" x2="474" y2="${standingEyeY}" stroke="#b45309" stroke-width="1.8" stroke-dasharray="5 3" />
      <text x="378" y="${standingEyeY - 6}" font-size="11" font-weight="700" font-family="monospace" fill="#b45309">EYE ${p.standingEyeLineIn}"</text>
      <text x="410" y="${standingDeskY - 9}" font-size="12.5" font-weight="800" font-family="monospace" fill="#59351e">STAND ${p.standingDeskHeightIn}"</text>
      <text x="304" y="${floorY + 18}" font-size="10.5" font-family="monospace" fill="#5c493c">90° ELBOW · TOP BEZEL +${p.monitorAboveDeskIn}" ABOVE DESK</text>
    </svg>
  `;
}

function renderSpecsTable(evaluated) {
  els.specsTbody.innerHTML = '';

  for (const row of evaluated) {
    const { item, verdict, effectiveMinIn, effectiveMaxIn } = row;
    const v = verdictMeta(verdict);
    const url = buildAmazonUrl(item, AMAZON_AFFILIATE_TAG);

    let rangeCell = '';
    if (item.category === 'desk') {
      rangeCell = `${effectiveMinIn}"–${effectiveMaxIn}"`;
    } else if (item.category === 'chair') {
      rangeCell = `Seat ${item.minSeatHeightIn}"–${item.maxSeatHeightIn}"`;
    } else if (item.category === 'monitor-arm') {
      rangeCell = `${item.verticalLiftIn}" lift`;
    } else {
      rangeCell = `~${item.matThicknessIn}" terrain`;
    }

    const capCell =
      item.weightCapacityLbs >= 900 ? 'All Users' : `${item.weightCapacityLbs} lbs`;

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="model-cell">
        <strong>${esc(item.name)}</strong>
        <span class="model-sub">${esc(item.categoryLabel)} · ${esc(item.bestFor)}</span>
      </td>
      <td><span class="verdict-tag ${v.cls}">${v.label}</span></td>
      <td class="mono-cell">${esc(rangeCell)}</td>
      <td class="mono-cell">${esc(capCell)}</td>
      <td>${esc(item.frameType)}</td>
      <td class="mono-cell">${esc(item.warrantyYears)} yrs</td>
      <td class="no-print">
        <a class="table-cta" href="${esc(url)}" target="_blank" rel="sponsored noopener noreferrer">Check Amazon →</a>
      </td>
    `;
    els.specsTbody.appendChild(tr);
  }
}

function renderReviewCards(evaluated, profile) {
  els.reviewCards.innerHTML = '';

  for (const row of evaluated) {
    const { item, verdict, effectiveMinIn, effectiveMaxIn, reasons, warnings, highlights } = row;
    const v = verdictMeta(verdict);
    const url = buildAmazonUrl(item, AMAZON_AFFILIATE_TAG);

    const dynamicSpec =
      item.category === 'desk' && profile.desktopThicknessIn !== 1.0
        ? `${item.specSummary} · With ${profile.desktopThicknessIn}" top: ${effectiveMinIn}"–${effectiveMaxIn}"`
        : item.specSummary;

    const fitMessages = [...reasons, ...warnings, ...(reasons.length === 0 && warnings.length === 0 ? highlights : [])];

    const card = document.createElement('article');
    card.className = 'review-card';
    card.innerHTML = `
      <div class="review-top">
        <div class="review-heading-group">
          <div class="pill-row">
            <span class="verdict-tag ${v.cls}">${v.label}</span>
            <span class="best-for-pill">${esc(item.bestFor)}</span>
          </div>
          <h3 class="review-title">${esc(item.name)}</h3>
          <p class="spec-line">${esc(dynamicSpec)}</p>
        </div>
        <a class="btn-large" href="${esc(url)}" target="_blank" rel="sponsored noopener noreferrer">
          Check availability on Amazon
        </a>
      </div>

      <p class="review-summary">${esc(item.editorialSummary)}</p>

      <div class="pros-cons-grid">
        <div class="pc-box pros">
          <h4>Pros</h4>
          <ul class="pc-list">
            ${item.pros.map((pro) => `<li><span class="pc-mark" aria-hidden="true">+</span><span>${esc(pro)}</span></li>`).join('')}
          </ul>
        </div>
        <div class="pc-box cons">
          <h4>Cons</h4>
          <ul class="pc-list">
            ${item.cons.map((con) => `<li><span class="pc-mark" aria-hidden="true">−</span><span>${esc(con)}</span></li>`).join('')}
          </ul>
        </div>
      </div>

      ${
        fitMessages.length > 0
          ? `<ul class="fit-notes ${v.boxCls}">${fitMessages.map((msg) => `<li>${esc(msg)}</li>`).join('')}</ul>`
          : ''
      }
    `;
    els.reviewCards.appendChild(card);
  }
}

function update() {
  const heightIn = Number(els.ft.value) * 12 + Number(els.inches.value);
  els.heightCmBadge.textContent = `${inchesToCm(heightIn)} cm`;

  const rawInputs = {
    heightIn,
    shoeMatIn: els.shoeMat.value === '' ? 0.75 : Number(els.shoeMat.value),
    desktopThicknessIn: els.desktopThick.value === '' ? 1.0 : Number(els.desktopThick.value),
    gearWeightLbs: els.gearWeight.value === '' ? 85 : Number(els.gearWeight.value),
    stabilityPriority: els.stability.value,
  };

  const profile = calculateErgonomicProfile(rawInputs);

  const query = serializeDeskParams(rawInputs);
  if (typeof window !== 'undefined' && window.history?.replaceState) {
    window.history.replaceState(null, '', `?${query}`);
  }

  els.totalLoadBadge.textContent = `${profile.totalFrameLoadLbs} lbs total w/ top`;

  els.outChair.textContent = `${profile.chairSeatHeightIn}"`;
  els.outChairSub.textContent = `${profile.chairSeatHeightCm} cm · 90° flat-foot knee angle`;

  els.outSeatedDesk.textContent = `${profile.seatedDeskHeightIn}"`;
  els.outSeatedSub.textContent = `${profile.seatedDeskHeightCm} cm · Knee clearance ${profile.underDeskClearanceIn}"`;

  els.outStandingDesk.textContent = `${profile.standingDeskHeightIn}"`;
  els.outStandingSub.textContent = `${profile.standingDeskHeightCm} cm · 90° elbow incl. ${profile.shoeMatIn}" mat/shoe`;

  els.outEyeLine.textContent = `${profile.seatedEyeLineIn}" / ${profile.standingEyeLineIn}"`;
  els.outEyeSub.textContent = `Seated / Standing (+${profile.monitorAboveDeskIn}" above desk)`;

  els.svgWrap.innerHTML = renderPostureSvg(profile);

  els.footrestAdvisory.className = `advisory-box ${profile.footrestAdvisory.needed ? 'warn' : 'ok'}`;
  els.footrestAdvisory.innerHTML = `
    <strong>${esc(profile.footrestAdvisory.headline)}</strong>
    <span>${esc(profile.footrestAdvisory.detail)}</span>
  `;

  els.stabilityNote.innerHTML = `
    <strong>Recommended Frame Architecture: ${esc(profile.recommendedFrameClass)}</strong><br />
    <span>${esc(profile.stabilityHint)}</span>
  `;

  const evaluated = evaluateDeskCatalog(profile, catalog);
  renderSpecsTable(evaluated);
  renderReviewCards(evaluated, profile);
}

async function init() {
  populateInchSelect();

  const parsed = parseDeskParams(window.location.search);
  if (parsed.heightIn !== null) {
    els.ft.value = String(Math.floor(parsed.heightIn / 12));
    els.inches.value = String(parsed.heightIn % 12);
  }
  if (parsed.shoeMatIn !== null) els.shoeMat.value = String(parsed.shoeMatIn);
  if (parsed.desktopThicknessIn !== null) els.desktopThick.value = String(parsed.desktopThicknessIn);
  if (parsed.gearWeightLbs !== null) els.gearWeight.value = String(parsed.gearWeightLbs);
  if (parsed.stabilityPriority !== null) els.stability.value = parsed.stabilityPriority;

  const res = await fetch('./data/catalog.json');
  catalog = await res.json();

  for (const el of [els.ft, els.inches, els.shoeMat, els.desktopThick, els.gearWeight, els.stability]) {
    el.addEventListener('input', update);
    el.addEventListener('change', update);
  }

  els.printBtn.addEventListener('click', () => window.print());
  els.copyLinkBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      els.copyLinkBtn.textContent = 'Link Copied!';
      setTimeout(() => {
        els.copyLinkBtn.textContent = 'Copy Sizing Link';
      }, 1800);
    } catch {
      els.copyLinkBtn.textContent = 'Copy URL from Address Bar';
    }
  });

  update();
}

for (const btn of document.querySelectorAll('.yt-facade')) {
  btn.addEventListener('click', () => {
    const id = btn.dataset.ytId;
    const title = btn.dataset.ytTitle || 'YouTube Ergonomics Guide';
    if (!id) return;
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
    iframe.title = title;
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    iframe.allowFullscreen = true;
    iframe.className = 'yt-iframe';
    btn.replaceWith(iframe);
  });
}

init();
