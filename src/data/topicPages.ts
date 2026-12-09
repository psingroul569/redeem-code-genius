export type TopicPageKey = "india" | "ff-max" | "diamonds";

export interface TopicFAQ {
  q: string;
  a: string;
}

export interface TopicPageConfig {
  key: TopicPageKey;
  path: string;
  breadcrumb: string;
  shortTitle: string;
  h1Lead: string;
  h1Accent: string;
  defaultRegion: "INDIA" | "GLOBAL";
  lockRegion?: boolean;
  defaultCategory: "All" | "Diamond";
  titlePrefix: string;
  titleSuffix: string;
  descriptionTemplate: (dateLabel: string) => string;
  introParagraphs: string[];
  sectionHeading: string;
  highlights: { title: string; body: string }[];
  faqs: TopicFAQ[];
}

export const TOPIC_PAGES: Record<TopicPageKey, TopicPageConfig> = {
  india: {
    key: "india",
    path: "/free-fire-redeem-code-today-india",
    breadcrumb: "India Server Codes",
    shortTitle: "Free Fire Redeem Code Today India",
    h1Lead: "FREE FIRE REDEEM CODE",
    h1Accent: "TODAY INDIA",
    defaultRegion: "INDIA",
    lockRegion: true,
    defaultCategory: "All",
    titlePrefix: "Free Fire Redeem Code Today India",
    titleSuffix: "IND Server Working Codes",
    descriptionTemplate: (dateLabel) =>
      `Free Fire Redeem Code Today India (${dateLabel}) - verified IND server codes for diamonds, gun skins, and bundles on reward.ff.garena.com. Checked hourly.`,
    introParagraphs: [
      "Looking for today's working Free Fire Redeem Code India (IND) list? Every code below is filtered specifically for Indian and South Asian Free Fire MAX accounts so you do not waste claims on Brazil or Europe-locked codes.",
      "Garena India typically drops codes during IST evening livestreams, OB patch milestones, and regional esports broadcasts. Claims are capped per server—copy a working code below and paste it on reward.ff.garena.com before the daily quota fills.",
    ],
    sectionHeading: "India (IND) Server Redemption Notes",
    highlights: [
      {
        title: "IND Server Lock",
        body: "Codes issued for the India server only work on accounts registered to the IND shard. Accounts on Bangladesh (BD) or Singapore (SG) servers require their own regional drops.",
      },
      {
        title: "Free Fire MAX Compatible",
        body: "India players on Free Fire MAX redeem using the exact same 12-character codes and official Garena portal—items arrive directly in your in-game mail.",
      },
      {
        title: "Peak IST Drop Window",
        body: "Most new Indian drops go live between 12:00 PM and 9:00 PM IST around tournament streams and social milestones. Enable push alerts above to get pinged first.",
      },
    ],
    faqs: [
      {
        q: "Do Free Fire India redeem codes work in Free Fire MAX?",
        a: "Yes. Free Fire MAX in India uses the same account database and reward.ff.garena.com portal, so valid IND server codes deliver rewards straight to your Free Fire MAX mailbox.",
      },
      {
        q: "Why does a code say 'Failed to redeem. This code cannot be used in your region'?",
        a: "That error means the code was issued for another server such as Brazil (BR), Indonesia (ID), or Europe (EU). Stick to the IND server codes listed on this page.",
      },
      {
        q: "How quickly do India redeem codes expire?",
        a: "Popular Indian codes with diamonds or weapon skins often hit their 500–5,000 claim limit within a few hours of going live, even when the 12–18 hour timer has not ended.",
      },
    ],
  },
  "ff-max": {
    key: "ff-max",
    path: "/free-fire-max-redeem-code-today",
    breadcrumb: "Free Fire MAX Codes",
    shortTitle: "Free Fire MAX Redeem Code Today",
    h1Lead: "FREE FIRE MAX REDEEM",
    h1Accent: "CODE TODAY",
    defaultRegion: "GLOBAL",
    defaultCategory: "All",
    titlePrefix: "Free Fire MAX Redeem Code Today",
    titleSuffix: "Working FF MAX Codes",
    descriptionTemplate: (dateLabel) =>
      `Free Fire MAX Redeem Code Today (${dateLabel}) - latest working 12-character FF MAX codes for bundles, gun skins, gloo walls, and vouchers.`,
    introParagraphs: [
      "Get the newest Free Fire MAX redeem codes checked hourly across Global, India, Brazil, Indonesia, and Europe nodes. Because Free Fire and Free Fire MAX share Garena's Firelink progression, official 12-character codes unlock rewards in your FF MAX Vault immediately.",
      "Pick your account's server below, tap Copy on any active listing, and redeem directly on Garena's official portal at reward.ff.garena.com.",
    ],
    sectionHeading: "How Free Fire MAX Codes Work",
    highlights: [
      {
        title: "Shared Firelink Account",
        body: "You never need a separate FF MAX portal. Sign in to reward.ff.garena.com with the Google, Facebook, Apple, or VK login bound to your Free Fire MAX profile.",
      },
      {
        title: "HD Skins, Emotes & Bundles",
        body: "Weapon skins, gloo wall skins, and character outfits redeemed via FF MAX codes render with upgraded MAX animations and lobby effects automatically.",
      },
      {
        title: "Guest Accounts Blocked",
        body: "Garena rejects guest accounts at login. Open Free Fire MAX → Settings → Account and link a platform before attempting to redeem any code.",
      },
    ],
    faqs: [
      {
        q: "Is there a separate website for Free Fire MAX redeem codes?",
        a: "No. Both standard Free Fire and Free Fire MAX use Garena's single official redemption portal at reward.ff.garena.com.",
      },
      {
        q: "How long do Free Fire MAX rewards take to arrive in-game?",
        a: "Once you see the confirmation popup, diamonds and items usually appear in your Free Fire MAX in-game mail within 5 to 30 minutes (up to 24 hours during major OB updates).",
      },
      {
        q: "What should I do if a Free Fire MAX code fails?",
        a: "Verify your selected server region matches your account, avoid typing spaces when pasting, and try the most recently synced working code from the top of the list.",
      },
    ],
  },
  diamonds: {
    key: "diamonds",
    path: "/free-fire-diamond-redeem-code-today",
    breadcrumb: "Diamond Redeem Codes",
    shortTitle: "Free Fire Diamond Redeem Code Today",
    h1Lead: "FREE FIRE DIAMOND",
    h1Accent: "REDEEM CODE TODAY",
    defaultRegion: "GLOBAL",
    defaultCategory: "Diamond",
    titlePrefix: "Free Fire Diamond Redeem Code Today",
    titleSuffix: "Free Diamonds & Vouchers",
    descriptionTemplate: (dateLabel) =>
      `Free Fire Diamond Redeem Code Today (${dateLabel}) - verified FF diamond codes and Diamond Royale vouchers checked hourly. Safe, no login generators.`,
    introParagraphs: [
      "Searching for a working Free Fire diamond redeem code today? Direct diamond codes and Diamond Royale vouchers are Garena's rarest and fastest-expiring drops, typically released during major tournament milestones, anniversary streams, and official giveaway events.",
      "We filter Diamond and Royale Voucher drops first below—if no direct diamond drop is active on your server this hour, switch to All Rewards to grab free skins and bundles while waiting for the next diamond alert.",
    ],
    sectionHeading: "Safe Guide to Free Fire Diamond Codes",
    highlights: [
      {
        title: "Avoid Fake Diamond Generators",
        body: "No website can generate Free Fire diamonds from your UID alone. Only official 12–16 character codes redeemed on reward.ff.garena.com can add diamonds safely.",
      },
      {
        title: "Direct Diamonds vs. Vouchers",
        body: "Garena alternates between direct diamond drops (50–500 diamonds) and Diamond Royale Vouchers, which give free Luck Royale spins worth 60 diamonds each.",
      },
      {
        title: "Instant Push Alerts",
        body: "Diamond codes often cap out in under an hour. Use Notify Me on New Codes above so you receive an alert the moment a verified diamond drop appears.",
      },
    ],
    faqs: [
      {
        q: "Are Free Fire diamond redeem codes real?",
        a: "Yes, Garena occasionally distributes real diamond and Diamond Royale voucher codes during official esports finals and milestone broadcasts, though they have strict claim caps and expire quickly.",
      },
      {
        q: "Why are only a few Diamond codes listed right now?",
        a: "Garena releases cosmetic skin and bundle codes far more often than raw diamond codes. We never invent fake diamond codes—switch the filter to All to see every verified code currently active.",
      },
      {
        q: "Can a diamond redeem code get my Free Fire account banned?",
        a: "No, as long as you only redeem official alphanumeric codes on reward.ff.garena.com and never enter your password or UID into third-party generator sites.",
      },
    ],
  },
};

export const TOPIC_PAGE_LIST: TopicPageConfig[] = [
  TOPIC_PAGES.india,
  TOPIC_PAGES["ff-max"],
  TOPIC_PAGES.diamonds,
];
