// Echte Vorbilder der Signature-Tees: Name, Wassertemperatur und Ziehzeit.
// Die Texte zur Herkunft stehen in src/i18n/life.*.ts. Rein informativ, ohne Einfluss aufs Spiel.
export interface TeaFact {
  /** Name des echten Vorbilds (Eigenname, in allen Sprachen gleich). */
  real: string;
  /** Wassertemperatur in °C. */
  temp: number;
  /** Ziehzeit in Minuten [von, bis]; bei Kaltauszug in Stunden (cold: true). */
  steep: [number, number];
  cold?: boolean;
}

export const TEA_FACTS: Record<string, TeaFact> = {
  honey_white: { real: 'Bai Mu Dan', temp: 85, steep: [3, 4] },
  mint_morning: { real: 'Atay (Gunpowder & Nana)', temp: 90, steep: [3, 4] },
  lemon_sun: { real: 'Bai Hao Yin Zhen', temp: 75, steep: [4, 5] },
  station_classic: { real: 'Assam Breakfast', temp: 95, steep: [3, 5] },
  glorb_jelly: { real: 'Zhēnzhū Nǎichá', temp: 85, steep: [4, 5] },
  comet_clear: { real: 'Kōridashi Sencha', temp: 0, steep: [1, 1], cold: true },
  moon_cloud: { real: 'Mizudashi Shou Mei', temp: 6, steep: [6, 8], cold: true },
  homesick: { real: 'Guìhuā Bái Chá', temp: 80, steep: [3, 4] },
  fire_kettle: { real: 'Masala Chai', temp: 100, steep: [5, 8] },
  amber_broth: { real: 'Kashmiri Kahwa', temp: 100, steep: [4, 6] },
  spore_roast: { real: 'Lapsang Souchong', temp: 95, steep: [3, 4] },
  merchant_luck: { real: 'Hōjicha', temp: 100, steep: [1, 1] },
  aurora_white: { real: 'Mòlì Yín Zhēn', temp: 80, steep: [3, 4] },
  photon_glow: { real: 'Darjeeling White', temp: 80, steep: [2, 3] },
  night_sky: { real: 'Earl Grey', temp: 95, steep: [3, 4] },
  quiet_light: { real: 'Yuè Guāng Bái', temp: 80, steep: [3, 4] },
  geode_green: { real: 'Süütei Tsai', temp: 95, steep: [5, 10] },
  moss_latte: { real: 'Hong Kong Nai Cha', temp: 98, steep: [5, 8] },
  cave_dawn: { real: 'Lǎo Bái Chá', temp: 95, steep: [4, 5] },
  slow_hills: { real: 'Uji Matcha', temp: 75, steep: [1, 1] },
  ink_cooler: { real: 'Cha Yen', temp: 100, steep: [4, 5] },
  nebula_float: { real: 'Nǎigài Chá', temp: 85, steep: [4, 5] },
  deep_current: { real: 'Southern Sweet Tea', temp: 95, steep: [4, 5] },
  eight_arms: { real: 'Iced Matcha', temp: 70, steep: [1, 1] },
};
