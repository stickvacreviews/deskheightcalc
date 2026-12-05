import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  calculateErgonomicProfile,
  evaluateDeskCatalog,
  inchesToCm,
  parseDeskParams,
  serializeDeskParams,
} from '../src/lib/calculator.mjs';
import { buildAmazonUrl } from '../src/lib/affiliate.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const catalog = JSON.parse(
  await fs.readFile(path.resolve(__dirname, '../data/catalog.json'), 'utf8')
);

test('Default 5\'9" user computes ANSI/BIFMA chair, seated, standing, and eye-line heights', () => {
  const p = calculateErgonomicProfile({
    heightIn: 69,
    shoeMatIn: 0.75,
    desktopThicknessIn: 1.0,
    gearWeightLbs: 85,
    stabilityPriority: 'standard-2leg',
  });

  assert.equal(p.chairSeatHeightIn, 18.4);
  assert.equal(p.seatedDeskHeightIn, 27.7);
  assert.equal(p.standingDeskHeightIn, 43.5);
  assert.equal(p.seatedEyeLineIn, 49.1);
  assert.equal(p.standingEyeLineIn, 65.3);
  assert.equal(p.totalFrameLoadLbs, 130);
  assert.equal(p.footrestAdvisory.needed, true);
});

test('Petite 5\'0" user triggers footrest advisory and favors UPLIFT V2 Commercial over 26" min desks', () => {
  const p = calculateErgonomicProfile({
    heightIn: 60,
    shoeMatIn: 0.5,
    desktopThicknessIn: 1.0,
    gearWeightLbs: 65,
    stabilityPriority: 'compact-petite',
  });

  assert.equal(p.seatedDeskHeightIn, 24.0);
  assert.equal(p.footrestAdvisory.needed, true);
  assert.ok(p.footrestAdvisory.recommendedFootrestIn >= 4.0);

  const results = evaluateDeskCatalog(p, catalog);
  const uplift = results.find((r) => r.item.id === 'uplift-v2-commercial');
  const e7Plus = results.find((r) => r.item.id === 'flexispot-e7-plus');

  assert.equal(uplift.verdict, 'fit');
  assert.equal(e7Plus.verdict, 'fail');
  assert.ok(e7Plus.reasons.some((msg) => msg.includes('Minimum height') || msg.includes('Compact/Petite')));
});

test('Tall 6\'6" user with thick standing mat warns/fails low-max desk while 4-leg E7 Plus fits', () => {
  const p = calculateErgonomicProfile({
    heightIn: 78,
    shoeMatIn: 1.5,
    desktopThicknessIn: 1.0,
    gearWeightLbs: 110,
    stabilityPriority: 'tall-low-wobble',
  });

  assert.equal(p.standingDeskHeightIn, 49.9);
  assert.equal(p.footrestAdvisory.needed, false);

  const results = evaluateDeskCatalog(p, catalog);
  const e7Plus = results.find((r) => r.item.id === 'flexispot-e7-plus');
  const uplift = results.find((r) => r.item.id === 'uplift-v2-commercial');
  const e7Pro = results.find((r) => r.item.id === 'flexispot-e7-pro');

  assert.equal(e7Plus.verdict, 'fit');
  assert.equal(uplift.verdict, 'fail');
  assert.equal(e7Pro.verdict, 'warn');
});

test('Heavy 200 lb gear setup with 1.5" butcher block rejects 200 lb Vari frame but fits E7 Pro & E7 Plus', () => {
  const p = calculateErgonomicProfile({
    heightIn: 70,
    shoeMatIn: 0.75,
    desktopThicknessIn: 1.5,
    gearWeightLbs: 200,
    stabilityPriority: 'standard-2leg',
  });

  assert.equal(p.estimatedDesktopLbs, 68);
  assert.equal(p.totalFrameLoadLbs, 268);

  const results = evaluateDeskCatalog(p, catalog);
  const vari = results.find((r) => r.item.id === 'vari-electric-desk');
  const e7Plus = results.find((r) => r.item.id === 'flexispot-e7-plus');

  assert.equal(vari.verdict, 'fail');
  assert.ok(vari.reasons.some((r) => r.includes('200 lb')));
  assert.equal(e7Plus.verdict, 'fit');
});

test('Catalog contains 7 complete entries with pros, cons, bestFor, searchQuery, and zero prices', () => {
  assert.equal(catalog.length, 7);
  for (const item of catalog) {
    assert.ok(item.bestFor && item.bestFor.length > 5);
    assert.ok(item.searchQuery && item.searchQuery.length > 5);
    assert.ok(Array.isArray(item.pros) && item.pros.length >= 2);
    assert.ok(Array.isArray(item.cons) && item.cons.length >= 2);
    assert.ok(!JSON.stringify(item).includes('$'), `Catalog item ${item.id} must not contain dollar prices`);
  }
});

test('URL parameter serialization round-trips cleanly and inchesToCm matches expected precision', () => {
  assert.equal(inchesToCm(43.5), 110.5);
  const query = serializeDeskParams({
    heightIn: 72,
    shoeMatIn: 1.25,
    desktopThicknessIn: 1.25,
    gearWeightLbs: 140,
    stabilityPriority: 'tall-low-wobble',
  });
  const parsed = parseDeskParams(`?${query}`);
  assert.deepEqual(parsed, {
    heightIn: 72,
    shoeMatIn: 1.25,
    desktopThicknessIn: 1.25,
    gearWeightLbs: 140,
    stabilityPriority: 'tall-low-wobble',
  });
});

test('buildAmazonUrl formats searchQuery links with and without demo-20 affiliate tag', () => {
  assert.equal(
    buildAmazonUrl({ searchQuery: 'FlexiSpot E7 Plus 4 Leg Standing Desk' }, 'demo-20'),
    'https://www.amazon.com/s?k=FlexiSpot%20E7%20Plus%204%20Leg%20Standing%20Desk&tag=demo-20'
  );
  assert.equal(
    buildAmazonUrl({ searchQuery: 'Ergotron LX Single Monitor Desk Arm' }, ''),
    'https://www.amazon.com/s?k=Ergotron%20LX%20Single%20Monitor%20Desk%20Arm'
  );
});
