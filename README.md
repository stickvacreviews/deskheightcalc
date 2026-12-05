# deskheightcalc

Zero-dependency **Standing Desk Height, Chair Seat & Monitor Eye-Line Calculator** plus side-by-side standing desk reviews built to ANSI/BIFMA G1-2013 & OSHA ergonomic guidelines.

## Ergonomic Formulas Implemented (`src/lib/calculator.mjs`)

1. **Seated Chair Seat Height:**
   Computes popliteal seat pan target (`heightIn × 0.256 + min(shoeMatIn, 0.75)`) so thighs remain parallel to the floor and knees bend ~90°.
2. **ANSI/BIFMA Seated Desk Surface Height:**
   Adds seated elbow clearance (`chairSeatHeightIn + heightIn × 0.135`) and triggers a **Footrest Advisory** whenever your ergonomic seated height sits below standard `28"–29"` fixed desks.
3. **Standing Desk Surface Height (90° Elbow):**
   Computes `heightIn × 0.62 + shoeMatIn`, factoring footwear and anti-fatigue standing mat thickness directly into LED preset targets.
4. **Top-of-Monitor Eye Line (Seated & Standing):**
   Computes horizontal gaze targets (`chairSeatHeightIn + heightIn × 0.445` seated, `heightIn × 0.936 + shoeMatIn` standing) and required monitor elevation above the desk surface.
5. **Frame Load, Height Range & Stability Fit Engine:**
   Evaluates all 7 catalog entries (FlexiSpot E7 Pro, UPLIFT V2 Commercial, FlexiSpot E7 Plus 4-Leg, Vari Electric, Steelcase Series 1 / Branch Ergonomic Chair, Ergotron LX Arm, Topo Standing Mat) against user gear + desktop load, effective desktop thickness offset, petite low-range (`≤ 24.5"`), and tall stability priority (`4-leg` / `crossbar`), assigning live `BEST FIT`, `CHECK NOTE`, or `MISMATCH` verdicts.

## Local Development

```bash
npm test
npm run build
npm run dev
```

To build with an Amazon Associate tag locally:

```bash
AMAZON_AFFILIATE_TAG=yourtag-20 npm run build
```

## GitHub Pages Deployment

No affiliate tag is hardcoded in source files. `.github/workflows/deploy.yml` injects `vars.AMAZON_AFFILIATE_TAG` at build time:

1. Enable **Settings → Pages → Source: GitHub Actions**.
2. Set Repository Variable `AMAZON_AFFILIATE_TAG` under **Settings → Secrets and variables → Actions → Variables**.
3. Push to `main`.

## Disclosure & License

- **Affiliate Disclosure:** As an Amazon Associate I earn from qualifying purchases.
- **License:** [MIT](./LICENSE)
