// Texts for v1.5 "Pull update": in-between improvements, synergies, rare shooting stars, records.
import type { sogDe } from './sog.de';

export const sogEn: typeof sogDe = {
  extraUpgrades: {
    kettle: ['Descaled Base', 'Whistle Round', 'Copper Hood', 'Star-Patterned Kettle'],
    drone: ['Padded Grippers', 'Smooth Cornering', 'Tea Cosy on Board', 'Formation Flying'],
    garden: ['Earthworm Family', 'Music for the Beds', 'Moon Seeds', 'Herb Maze'],
    lounge: ['Crochet Doilies', 'Bookmarks for Everyone', 'Wingback Chairs', 'Star Dome'],
    asteroid: ['Moss Carpet', 'Comet-Tail Irrigation', 'Tea Blossom Terraces', 'A Little Moon Next Door'],
    caravan: ['Picnic Hampers', 'Lanterns on the Bow', 'Padded Tea Chests', 'Constellation Navigation'],
    icewell: ['Icicle Chimes', 'Frost Flower Filter', 'Ancient Ice Layers', 'Aurora Spring'],
    observatory: ['Polished Brass', 'Night Shift Cocoa', 'Comet Telescope', 'Planetarium'],
    portal: ['Doormat by the Portal', 'Fragrant Edges', 'Portal with a Windowsill', 'Portal Junction'],
  },
  extraDesc: '{name}: production ×1.5.',
  lockedTeaser: 'A new building is taking shape …',
  lockedProgress: 'appears at {n} star coins',
  starComet: 'Golden Comet! Production ×77 for {s} seconds!',
  starShower: 'Star shower! {n} little stars fall one after another. Catch as many as you can.',
  starShowerTip: '+{n} · {left} to go',
  starShowerEnd: 'The star shower is over. +{n}',
  buffComet: 'Golden Comet ×77',
  record: 'New record: {n} per second!',
  stats: {
    synergy: 'Synergy',
    journey: 'Journeys',
    kitchen: 'Tea kitchen',
    cookies: 'Cookie jar',
    regulars: 'Regulars',
    combo: 'All multipliers combined',
  },
};
