// Texts for v1.25 accessibility & settings.
import type { zugangDe } from './zugang.de';

export const zugangEn: typeof zugangDe = {
  sections: { sound: 'Sound', look: 'Display & accessibility', play: 'Game', save: 'Saving' },
  textSize: 'Text size',
  sizes: { m: 'Normal', l: 'Large', xl: 'Extra large' },
  colorblind: 'Colour-blind mode (blue and orange instead of green and red)',
  reduceMotionHint: 'No wobbling, confetti or zoom. Follows your system setting on first launch.',
  ambienceVol: 'Ambience',
  save: {
    cloudOk: 'Saved to the cloud at {time}',
    cloudSyncing: 'Syncing with the cloud …',
    cloudError: 'Cloud sync failed, everything is saved locally',
    local: 'Saved on this device at {time}',
  },
};
