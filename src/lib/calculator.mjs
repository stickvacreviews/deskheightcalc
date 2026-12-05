/**
 * ANSI/BIFMA G1-2013 & OSHA standing desk, chair, and monitor eye-line ergonomics calculator.
 */

export const VALID_STABILITY_PRIORITIES = [
  'standard-2leg',
  'tall-low-wobble',
  'compact-petite',
];

function clamp(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function round1(val) {
  return Math.round(val * 10) / 10;
}

export function round2(val) {
  return Math.round(val * 100) / 100;
}

export function inchesToCm(inches) {
  return round1(inches * 2.54);
}

export function formatFeetInches(totalInches) {
  const h = Math.round(Number(totalInches) || 69);
  const ft = Math.floor(h / 12);
  const rem = h % 12;
  return `${ft}'${rem}"`;
}

export function serializeDeskParams({
  heightIn,
  shoeMatIn,
  desktopThicknessIn,
  gearWeightLbs,
  stabilityPriority,
}) {
  const params = new URLSearchParams();
  params.set('h', String(Math.round(clamp(heightIn, 56, 82, 69))));
  params.set('m', String(round2(clamp(shoeMatIn, 0, 2, 0.75))));
  params.set('t', String(round2(clamp(desktopThicknessIn, 0.75, 1.5, 1.0))));
  params.set('w', String(Math.round(clamp(gearWeightLbs, 10, 450, 85))));
  params.set(
    's',
    VALID_STABILITY_PRIORITIES.includes(stabilityPriority) ? stabilityPriority : 'standard-2leg'
  );
  return params.toString();
}

export function parseDeskParams(searchString) {
  const params = new URLSearchParams(searchString || '');
  const h = params.has('h') ? Number(params.get('h')) : NaN;
  const m = params.has('m') ? Number(params.get('m')) : NaN;
  const t = params.has('t') ? Number(params.get('t')) : NaN;
  const w = params.has('w') ? Number(params.get('w')) : NaN;
  const s = params.get('s');

  return {
    heightIn: Number.isFinite(h) && h >= 56 && h <= 82 ? h : null,
    shoeMatIn: Number.isFinite(m) && m >= 0 && m <= 2 ? m : null,
    desktopThicknessIn: Number.isFinite(t) && t >= 0.75 && t <= 1.5 ? t : null,
    gearWeightLbs: Number.isFinite(w) && w >= 10 && w <= 450 ? w : null,
    stabilityPriority: VALID_STABILITY_PRIORITIES.includes(s || '') ? s : null,
  };
}

/**
 * Computes ANSI/BIFMA & OSHA ergonomic heights and advisories.
 */
export function calculateErgonomicProfile({
  heightIn = 69,
  shoeMatIn = 0.75,
  desktopThicknessIn = 1.0,
  gearWeightLbs = 85,
  stabilityPriority = 'standard-2leg',
} = {}) {
  const h = clamp(heightIn, 56, 82, 69);
  const mat = round2(clamp(shoeMatIn, 0, 2, 0.75));
  const top = round2(clamp(desktopThicknessIn, 0.75, 1.5, 1.0));
  const gearLbs = Math.round(clamp(gearWeightLbs, 10, 450, 85));
  const priority = VALID_STABILITY_PRIORITIES.includes(stabilityPriority)
    ? stabilityPriority
    : 'standard-2leg';

  // Seated heel allowance caps at typical indoor footwear thickness (0.75")
  // even when user stands on a thicker 1.0"–2.0" anti-fatigue standing mat.
  const seatedFootwearIn = Math.min(mat, 0.75);

  // Popliteal seat height (~25.6% stature + indoor shoe heel)
  const chairSeatHeightIn = round1(h * 0.256 + seatedFootwearIn);

  // ANSI/BIFMA seated desk surface height: seat pan + seated elbow clearance (~13.5% stature)
  const seatedDeskHeightIn = round1(chairSeatHeightIn + h * 0.135);

  // Standing desk surface height: elbow at 90 deg (~62.0% stature + footwear & standing mat)
  const standingDeskHeightIn = round1(h * 0.62 + mat);

  // Top-of-monitor eye line heights (OSHA horizontal eye gaze target)
  const seatedEyeLineIn = round1(chairSeatHeightIn + h * 0.445);
  const standingEyeLineIn = round1(h * 0.936 + mat);
  const monitorAboveDeskIn = round1(standingEyeLineIn - standingDeskHeightIn);

  // Under-desk clearance and estimated desktop slab weight (~45 lbs per 1.0" thickness for 60x30 top)
  const underDeskClearanceIn = round1(seatedDeskHeightIn - top);
  const estimatedDesktopLbs = Math.round(top * 45);
  const totalFrameLoadLbs = gearLbs + estimatedDesktopLbs;

  // Footrest advisory: triggers when seated desk height falls below standard 28"–29" fixed desks
  const standardFixedDeskMinIn = 28.0;
  const standardFixedDeskMidIn = 28.5;
  const footrestNeeded = seatedDeskHeightIn < standardFixedDeskMinIn;
  const footrestHeightIn = footrestNeeded
    ? round1(Math.max(1.0, standardFixedDeskMidIn - seatedDeskHeightIn))
    : 0;

  const footrestAdvisory = footrestNeeded
    ? {
        needed: true,
        recommendedFootrestIn: footrestHeightIn,
        headline: `Footrest Advisory: Ideal seated height (${seatedDeskHeightIn}") is below a standard 28"–29" fixed desk`,
        detail:
          seatedDeskHeightIn <= 25.5
            ? `Your ergonomic seated desk height (${seatedDeskHeightIn}") is ${footrestHeightIn}" lower than standard 28"–29" fixed desks. Choose an ANSI/BIFMA low-range standing desk (min ≤ 24.5") so your feet stay flat on the floor—or pair a fixed desk with a ${footrestHeightIn}" angled footrest.`
            : `Your ideal seated surface (${seatedDeskHeightIn}") sits ${footrestHeightIn}" below a standard 28.5" non-adjustable desk. A height-adjustable standing desk drops cleanly to ${seatedDeskHeightIn}", eliminating shoulder shrugging without requiring a footrest.`,
      }
    : {
        needed: false,
        recommendedFootrestIn: 0,
        headline: 'No Footrest Needed — Feet Plant Flat at Standard Desk Heights',
        detail: `Your ideal seated desk height (${seatedDeskHeightIn}") aligns naturally with or above standard 28"–29" desks, giving ${underDeskClearanceIn}" of under-desk knee clearance with a ${top}" desktop.`,
      };

  // Stability advisory based on user height & selected priority
  let recommendedFrameClass = 'Dual-Motor 2-Leg C-Frame';
  let stabilityHint = `A heavy-gauge dual-motor 2-leg frame handles ${totalFrameLoadLbs} lbs cleanly at ${standingDeskHeightIn}" standing height.`;
  if (priority === 'tall-low-wobble' || h >= 70) {
    recommendedFrameClass = '4-Leg or Lower-Crossbar Commercial Frame';
    stabilityHint =
      h >= 70
        ? `At ${formatFeetInches(h)} (standing desk ${standingDeskHeightIn}"), tall 2-leg columns have higher front-to-back leverage. A 4-leg frame or crossbar commercial desk cuts monitor wobble noticeably.`
        : `Prioritizing low wobble favors a 4-leg base or lower-crossbar frame to lock out monitor bounce while typing.`;
  } else if (priority === 'compact-petite' || h <= 64) {
    recommendedFrameClass = 'ANSI/BIFMA Low-Range Frame (Min ≤ 24.5")';
    stabilityHint = `At ${formatFeetInches(h)}, look for a 3-stage low-range frame reaching down to 22.6"–24.5" so seated elbows stay at 90° without a footrest.`;
  }

  return {
    heightIn: h,
    heightLabel: formatFeetInches(h),
    heightCm: inchesToCm(h),
    shoeMatIn: mat,
    desktopThicknessIn: top,
    gearWeightLbs: gearLbs,
    estimatedDesktopLbs,
    totalFrameLoadLbs,
    stabilityPriority: priority,
    chairSeatHeightIn,
    chairSeatHeightCm: inchesToCm(chairSeatHeightIn),
    seatedDeskHeightIn,
    seatedDeskHeightCm: inchesToCm(seatedDeskHeightIn),
    standingDeskHeightIn,
    standingDeskHeightCm: inchesToCm(standingDeskHeightIn),
    seatedEyeLineIn,
    seatedEyeLineCm: inchesToCm(seatedEyeLineIn),
    standingEyeLineIn,
    standingEyeLineCm: inchesToCm(standingEyeLineIn),
    monitorAboveDeskIn,
    underDeskClearanceIn,
    recommendedFrameClass,
    stabilityHint,
    footrestAdvisory,
  };
}

/**
 * Evaluates every desk, chair, monitor arm, and mat in data/catalog.json
 * returning dynamic verdict: 'fit' (BEST FIT), 'warn' (CHECK NOTE), or 'fail' (MISMATCH).
 */
export function evaluateDeskCatalog(profile, catalog) {
  const topOffset = round1(profile.desktopThicknessIn - 1.0);

  const evaluated = catalog.map((item) => {
    const reasons = [];
    const warnings = [];
    const highlights = [];
    let effectiveMinIn = item.minHeightIn ?? null;
    let effectiveMaxIn = item.maxHeightIn ?? null;

    if (item.category === 'desk') {
      effectiveMinIn = round1(item.minHeightIn + topOffset);
      effectiveMaxIn = round1(item.maxHeightIn + topOffset);

      // 1. Lift Capacity check against gear + estimated desktop slab weight
      if (profile.totalFrameLoadLbs > item.weightCapacityLbs) {
        reasons.push(
          `Estimated total lift load (${profile.totalFrameLoadLbs} lbs = ${profile.gearWeightLbs} lbs gear + ~${profile.estimatedDesktopLbs} lbs desktop) exceeds the ${item.weightCapacityLbs} lb frame rating.`
        );
      } else if (profile.totalFrameLoadLbs > item.weightCapacityLbs * 0.85) {
        warnings.push(
          `Operating at ${Math.round((profile.totalFrameLoadLbs / item.weightCapacityLbs) * 100)}% of the ${item.weightCapacityLbs} lb motor limit—consider higher capacity for future upgrades.`
        );
      } else {
        highlights.push(
          `Ample ${item.weightCapacityLbs - profile.totalFrameLoadLbs} lbs of spare motor headroom above your ${profile.totalFrameLoadLbs} lb total setup load.`
        );
      }

      // 2. Seated minimum height check
      if (profile.seatedDeskHeightIn < effectiveMinIn - 1.0) {
        reasons.push(
          `Minimum height (${effectiveMinIn}" with ${profile.desktopThicknessIn}" top) stays ${round1(effectiveMinIn - profile.seatedDeskHeightIn)}" above your ${profile.seatedDeskHeightIn}" ergonomic seated height.`
        );
      } else if (profile.seatedDeskHeightIn < effectiveMinIn) {
        warnings.push(
          `Minimum surface (${effectiveMinIn}") sits ${round1(effectiveMinIn - profile.seatedDeskHeightIn)}" above your ${profile.seatedDeskHeightIn}" seated target; add a low footrest or thinner 0.75" top.`
        );
      }

      // 3. Standing maximum height check
      if (profile.standingDeskHeightIn > effectiveMaxIn + 0.5) {
        reasons.push(
          `Maximum height (${effectiveMaxIn}" with ${profile.desktopThicknessIn}" top) falls ${round1(profile.standingDeskHeightIn - effectiveMaxIn)}" short of your ${profile.standingDeskHeightIn}" standing elbow height.`
        );
      } else if (profile.standingDeskHeightIn > effectiveMaxIn) {
        warnings.push(
          `Standing target (${profile.standingDeskHeightIn}") is ${round1(profile.standingDeskHeightIn - effectiveMaxIn)}" above rated max (${effectiveMaxIn}"); thinner shoes or mat brings it within range.`
        );
      }

      // 4. Stability priority checks
      if (profile.stabilityPriority === 'compact-petite') {
        if (effectiveMinIn > 25.5) {
          reasons.push(
            `Compact/Petite priority requires min height ≤ 24.5"; this frame stops at ${effectiveMinIn}".`
          );
        } else if (effectiveMinIn > 24.5) {
          warnings.push(
            `Starts at ${effectiveMinIn}" (slightly above the 24.5" ANSI/BIFMA petite target); UPLIFT V2 Commercial drops lower to 22.6".`
          );
        } else {
          highlights.push(`True ANSI/BIFMA petite low range (${effectiveMinIn}" minimum height).`);
        }
      }

      if (profile.stabilityPriority === 'tall-low-wobble') {
        if (!item.hasCrossbarOr4Leg) {
          warnings.push(
            `2-leg frame without a lower crossbar shows more front-to-back flex at ${profile.standingDeskHeightIn}" standing height than a 4-leg or crossbar frame.`
          );
        } else {
          highlights.push(
            `${item.frameType} minimizes front-to-back wobble at ${profile.standingDeskHeightIn}" standing height.`
          );
        }
      } else if (profile.heightIn >= 70 && !item.hasCrossbarOr4Leg && reasons.length === 0) {
        warnings.push(
          `At ${profile.heightLabel} (standing desk ${profile.standingDeskHeightIn}"), a 4-leg or crossbar frame offers noticeably less monitor sway than a standard 2-leg frame.`
        );
      }
    } else if (item.category === 'chair') {
      const minSeat = item.minSeatHeightIn;
      const maxSeat = item.maxSeatHeightIn;
      if (profile.chairSeatHeightIn < minSeat - 0.5 || profile.chairSeatHeightIn > maxSeat + 0.5) {
        warnings.push(
          `Target seat height (${profile.chairSeatHeightIn}") sits outside standard ${minSeat}"–${maxSeat}" cylinder range; request a low or tall gas cylinder (or add a footrest).`
        );
      } else {
        highlights.push(
          `Adjustable ${minSeat}"–${maxSeat}" seat cylinder cleanly covers your ${profile.chairSeatHeightIn}" ideal chair height.`
        );
      }
    } else if (item.category === 'monitor-arm') {
      if (profile.desktopThicknessIn > item.maxClampIn) {
        reasons.push(
          `Desktop thickness (${profile.desktopThicknessIn}") exceeds C-clamp capacity (${item.maxClampIn}").`
        );
      } else {
        highlights.push(
          `13" vertical lift brings top bezel cleanly to your ${profile.monitorAboveDeskIn}" above-desk eye line (seated ${profile.seatedEyeLineIn}" / standing ${profile.standingEyeLineIn}").`
        );
      }
      if (profile.gearWeightLbs >= 180) {
        warnings.push(
          `Heavy setup (${profile.gearWeightLbs} lbs total gear): confirm individual display weight is under 25 lbs per arm (use heavy-duty HX arm for 49" ultrawides).`
        );
      }
    } else if (item.category === 'accessory') {
      highlights.push(
        `Calculated contoured terrain (~${item.matThicknessIn}" core height) encourages ankle micro-movement; already accounted for in your ${profile.shoeMatIn}" standing footwear/mat setting.`
      );
      if (profile.shoeMatIn < 0.5) {
        warnings.push(
          `Adding this mat raises your standing eye and elbow line by ~0.75"—update the Footwear / Mat Thickness field to 0.75" when dialing in your standing preset.`
        );
      }
    }

    let verdict = 'fit';
    if (reasons.length > 0) verdict = 'fail';
    else if (warnings.length > 0) verdict = 'warn';

    return {
      item,
      verdict,
      effectiveMinIn,
      effectiveMaxIn,
      reasons,
      warnings,
      highlights,
    };
  });

  // Sort: primary desks first (ordered BEST FIT -> CHECK NOTE -> MISMATCH, preferring priority matches),
  // then ergonomic seating, monitor arm, and standing mat accessories.
  const categoryOrder = { desk: 0, chair: 1, 'monitor-arm': 2, accessory: 3 };
  const verdictRank = { fit: 0, warn: 1, fail: 2 };

  evaluated.sort((a, b) => {
    const catDiff = (categoryOrder[a.item.category] ?? 9) - (categoryOrder[b.item.category] ?? 9);
    if (catDiff !== 0) return catDiff;
    const vDiff = verdictRank[a.verdict] - verdictRank[b.verdict];
    if (vDiff !== 0) return vDiff;
    if (a.item.category === 'desk' && b.item.category === 'desk') {
      if (profile.stabilityPriority === 'tall-low-wobble') {
        return Number(b.item.hasCrossbarOr4Leg) - Number(a.item.hasCrossbarOr4Leg) || b.item.weightCapacityLbs - a.item.weightCapacityLbs;
      }
      if (profile.stabilityPriority === 'compact-petite') {
        return a.item.minHeightIn - b.item.minHeightIn;
      }
      return b.item.weightCapacityLbs - a.item.weightCapacityLbs;
    }
    return 0;
  });

  return evaluated;
}
