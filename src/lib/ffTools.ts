export type NameStyleCategory = "Pro / Clan" | "Gothic / Dark" | "Minimal" | "Symbols";

export interface GeneratedName {
  id: string;
  label: string;
  category: NameStyleCategory;
  text: string;
}

const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LOWER = "abcdefghijklmnopqrstuvwxyz";
const DIGITS = "0123456789";

function mapAlphabet(
  input: string,
  upperMap: string[],
  lowerMap: string[],
  digitMap?: string[],
): string {
  return Array.from(input)
    .map((ch) => {
      const ui = UPPER.indexOf(ch);
      if (ui >= 0 && upperMap[ui]) return upperMap[ui];
      const li = LOWER.indexOf(ch);
      if (li >= 0 && lowerMap[li]) return lowerMap[li];
      if (digitMap) {
        const di = DIGITS.indexOf(ch);
        if (di >= 0 && digitMap[di]) return digitMap[di];
      }
      return ch;
    })
    .join("");
}

const BOLD_UPPER = Array.from("𝗔𝗕𝗖𝗗𝗘𝗙𝗚𝗛𝗜𝗝𝗞𝗟𝗠𝗡𝗢𝗣𝗤𝗥𝗦𝗧𝗨𝗩𝗪𝗫𝗬𝗭");
const BOLD_LOWER = Array.from("𝗮𝗯𝗰𝗱𝗲𝗳𝗴𝗵𝗶𝗷𝗸𝗹𝗺𝗻𝗼𝗽𝗾𝗿𝘀𝘁𝘂𝘃𝘄𝘅𝘆𝘇");
const BOLD_DIGITS = Array.from("𝟬𝟭𝟮𝟯𝟰𝟱𝟲𝟳𝟴𝟵");

const FRAKTUR_UPPER = Array.from("𝔄𝔅ℭ𝔇𝔈𝔉𝔊ℌℑ𝔍𝔎𝔏𝔐𝔑𝔒𝔓𝔔ℜ𝔖𝔗𝔘𝔙𝔚𝔛𝔜ℨ");
const FRAKTUR_LOWER = Array.from("𝔞𝔟𝔠𝔡𝔢𝔣𝔤𝔥𝔦𝔧𝔨𝔩𝔪𝔫𝔬𝔭𝔮𝔯𝔰𝔱𝔲𝔳𝔴𝔵𝔶𝔷");

const SCRIPT_UPPER = Array.from("𝒜ℬ𝒞𝒟ℰℱ𝒢ℋℐ𝒥𝒦ℒℳ𝒩𝒪𝒫𝒬ℛ𝒮𝒯𝒰𝒱𝒲𝒳𝒴𝒵");
const SCRIPT_LOWER = Array.from("𝒶𝒷𝒸𝒹ℯ𝒻ℊ𝒽𝒾𝒿𝓀𝓁𝓂𝓃ℴ𝓅𝓆𝓇𝓈𝓉𝓊𝓋𝓌𝓍𝓎𝓏");

const SMALL_CAPS_LOWER = Array.from("ᴀʙᴄᴅᴇғɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ");

const MONO_UPPER = Array.from("𝙰𝙱𝙲𝙳𝙴𝙵𝙶𝙷𝙸𝙹𝙺𝙻𝙼𝙽𝙾𝙿𝚀𝚁𝚂𝚃𝚄𝚅𝚆𝚇𝚈𝚉");
const MONO_LOWER = Array.from("𝚊𝚋𝚌𝚍𝚎𝚏𝚐𝚑𝚒𝚓𝚔𝚕𝚖𝚗𝚘𝚙𝚚𝚛𝚜𝚝𝚞𝚟𝚠𝚡𝚢𝚣");

const CIRCLED_UPPER = Array.from("ⒶⒷⒸⒹⒺⒻⒼⒽⒾⒿⓀⓁⓂⓃⓄⓅⓆⓇⓈⓉⓊⓋⓌⓍⓎⓏ");
const CIRCLED_LOWER = Array.from("ⓐⓑⓒⓓⓔⓕⓖⓗⓘⓙⓚⓛⓜⓝⓞⓟⓠⓡⓢⓣⓤⓥⓦⓧⓨⓩ");

export const QUICK_FF_SYMBOLS = [
  "꧁",
  "꧂",
  "༺",
  "༻",
  "么",
  "✿",
  "ツ",
  "⚡",
  "☠",
  "★",
  "亗",
  "×͜×",
  "『",
  "』",
  "•",
];

/**
 * Generates Free Fire stylized nicknames combining Unicode font variants and
 * popular clan/pro symbol frames.
 */
export function generateStylishNames(rawName: string): GeneratedName[] {
  const clean = rawName.trim().slice(0, 18) || "RAISTAR";
  const bold = mapAlphabet(clean, BOLD_UPPER, BOLD_LOWER, BOLD_DIGITS);
  const fraktur = mapAlphabet(clean, FRAKTUR_UPPER, FRAKTUR_LOWER);
  const script = mapAlphabet(clean, SCRIPT_UPPER, SCRIPT_LOWER);
  const smallCaps = mapAlphabet(clean.toLowerCase(), SMALL_CAPS_LOWER, SMALL_CAPS_LOWER);
  const mono = mapAlphabet(clean, MONO_UPPER, MONO_LOWER);
  const circled = mapAlphabet(clean, CIRCLED_UPPER, CIRCLED_LOWER);

  return [
    { id: "royal-frame", label: "Royal King Frame", category: "Pro / Clan", text: `꧁༺ ${bold} ༻꧂` },
    { id: "tsu-tag", label: "Clan Tag (么)", category: "Pro / Clan", text: `么・${smallCaps}・么` },
    { id: "x-pro", label: "Pro Rusher (×͜×)", category: "Pro / Clan", text: `×͜× ${bold} ツ` },
    { id: "bracket-squad", label: "Esports Bracket", category: "Pro / Clan", text: `『${bold}』亗` },
    { id: "lightning", label: "Thunder Strike", category: "Symbols", text: `⚡${bold}⚡` },
    { id: "dark-fraktur", label: "Gothic Fraktur", category: "Gothic / Dark", text: `☠︎ ${fraktur} ☠︎` },
    { id: "shadow-wing", label: "Shadow Wings", category: "Gothic / Dark", text: `◥▓▓ ${fraktur} ▓▓◤` },
    { id: "star-aura", label: "Star Aura", category: "Symbols", text: `★彡 ${script} 彡★` },
    { id: "flower-vip", label: "VIP Blossom", category: "Symbols", text: `✿•${script}•✿` },
    { id: "small-caps", label: "Clean Small Caps", category: "Minimal", text: smallCaps },
    { id: "mono-clean", label: "Cyber Monospace", category: "Minimal", text: mono },
    { id: "circled", label: "Bubble Badges", category: "Minimal", text: circled },
    { id: "spaced-pro", label: "Clean Esports", category: "Minimal", text: `${Array.from(clean.toUpperCase()).join(" ")}` },
    { id: "crown-ace", label: "Grandmaster Crown", category: "Pro / Clan", text: `♛ ${bold} ♛` },
    { id: "demon-slayer", label: "Demon Fang", category: "Gothic / Dark", text: `꧁༒${fraktur}༒꧂` },
    { id: "umbrella-ff", label: "Umbrella Squad", category: "Symbols", text: `☂︎ ${smallCaps} ☂︎` },
  ];
}

export type DeviceRamTier = "low" | "mid" | "high" | "ios";
export type ScreenSizeTier = "compact" | "standard" | "large";
export type PlaystyleTier = "one-tap" | "smg-rush" | "balanced" | "sniper";

export interface SensitivityInput {
  ram: DeviceRamTier;
  screen: ScreenSizeTier;
  playstyle: PlaystyleTier;
}

export interface SensitivityResult {
  general: number;
  redDot: number;
  scope2x: number;
  scope4x: number;
  sniperScope: number;
  freeLook: number;
  fireButtonPercent: number;
  recommendedDpi: string;
  tip: string;
}

const clamp200 = (n: number) => Math.max(20, Math.min(200, Math.round(n)));

/**
 * Computes Free Fire OB46+ (0-200 scale) sensitivity recommendations from
 * device hardware tier, screen size, and combat playstyle.
 */
export function calculateSensitivity(input: SensitivityInput): SensitivityResult {
  const ramBase: Record<DeviceRamTier, number> = {
    low: 178,
    mid: 164,
    high: 152,
    ios: 146,
  };

  const screenDelta: Record<ScreenSizeTier, number> = {
    compact: 10,
    standard: 0,
    large: -8,
  };

  const styleOffsets: Record<
    PlaystyleTier,
    { gen: number; rd: number; s2: number; s4: number; awm: number; fl: number; fireBtn: number; tip: string }
  > = {
    "one-tap": {
      gen: 14,
      rd: 12,
      s2: -6,
      s4: -14,
      awm: -45,
      fl: -20,
      fireBtn: 44,
      tip: "Swipe from below the fire button center in a fast J-curve for Desert Eagle and M1887 one-taps.",
    },
    "smg-rush": {
      gen: 10,
      rd: 6,
      s2: 4,
      s4: -6,
      awm: -55,
      fl: -10,
      fireBtn: 48,
      tip: "Keep Red Dot slightly below General so MP40/UMP sprays stick to head level during close-range strafes.",
    },
    balanced: {
      gen: 0,
      rd: 0,
      s2: 0,
      s4: -10,
      awm: -50,
      fl: -15,
      fireBtn: 50,
      tip: "Great all-around Clash Squad and BR Ranked profile—adjust General by ±5 after two Training Grounds rounds.",
    },
    sniper: {
      gen: -12,
      rd: -8,
      s2: -4,
      s4: -12,
      awm: -28,
      fl: -25,
      fireBtn: 52,
      tip: "Lower Sniper Scope keeps AWM/M82B quick-switch flicks steady without overshooting moving targets.",
    },
  };

  const dpiByRam: Record<DeviceRamTier, string> = {
    low: "410 – 480 DPI (keeps drag smooth on 60Hz panels)",
    mid: "480 – 540 DPI (sweet spot for 90Hz Android screens)",
    high: "500 – 600 DPI (or keep default DPI on 120Hz displays)",
    ios: "Default iOS touch curve (use Gliding Cursor ~90 if enabled)",
  };

  const base = ramBase[input.ram] + screenDelta[input.screen];
  const off = styleOffsets[input.playstyle];

  return {
    general: clamp200(base + off.gen),
    redDot: clamp200(base - 8 + off.rd),
    scope2x: clamp200(base - 18 + off.s2),
    scope4x: clamp200(base - 26 + off.s4),
    sniperScope: clamp200(base - 40 + off.awm),
    freeLook: clamp200(base - 22 + off.fl),
    fireButtonPercent: off.fireBtn,
    recommendedDpi: dpiByRam[input.ram],
    tip: off.tip,
  };
}
