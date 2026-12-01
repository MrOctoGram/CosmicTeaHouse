// Texts for v1.23 Feedback: progress bars, stats with history and records.
import type { rueckDe } from './rueck.de';

export const rueckEn: typeof rueckDe = {
  afford: '{pct} % saved',
  curve: 'Production over time',
  curveHint: 'One data point every 5 minutes while the game is open (last 7 days, this device only). The height is logarithmic so early and late values both stay visible.',
  curveEmpty: 'The history fills up while the game is open. Check back in a few minutes.',
  curveFrom: 'from {a}/s',
  curveTo: 'to {b}/s',
  records: 'Records',
  rec: {
    tps: 'Highest production',
    fish: 'Biggest catch',
    fishNone: 'none yet',
    pirates: 'Best pirate wave',
    cookies: 'Cookies baked',
    orders: 'Orders served',
    legends: 'Legendary cellar teas',
    journeys: 'Star journeys',
    stars: 'Shooting stars caught',
  },
  fishRecord: '{fish}, {n} cm',
};
