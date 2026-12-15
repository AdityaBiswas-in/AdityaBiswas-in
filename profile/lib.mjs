import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';
import * as simpleIcons from 'simple-icons';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FONTS_DIR = path.join(__dirname, 'fonts');

let regularFontBuf = null;
let boldFontBuf = null;

export const PALETTES = {
  light: {
    card: '#FBF3EC',
    cardAlt: '#F6EAE1',
    border: '#EAD3CC',
    text: '#1E0B0C',
    secondary: '#7A5E5A',
    accent: '#E1141A',
    accentBright: '#9A0B10',
    squares: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'],
    faceRamp: ['#F1E2DD', '#F7D2CB', '#F5ABA1', '#EE7B72', '#E1141A', '#BA0F14', '#7A070B'],
    langColors: ['#E1141A', '#9A0B10', '#F08A80', '#C44536', '#7A5E5A', '#D97757'],
  },
  dark: {
    card: '#140A0B',
    cardAlt: '#1C0E10',
    border: '#2E1A1C',
    text: '#FBF3EC',
    secondary: '#A98F8B',
    accent: '#E1141A',
    accentBright: '#FF5A5E',
    squares: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'],
    faceRamp: ['#24100F', '#420B0E', '#6B0F14', '#9A1218', '#C8141A', '#E8363B', '#FF787C'],
    langColors: ['#FF5A5E', '#E1141A', '#9A1218', '#F08A80', '#A98F8B', '#FF8A80'],
  },
};

export function escapeXml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function shortHash(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 7);
}

export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

export async function embedFontCss(usedText) {
  if (!regularFontBuf) {
    regularFontBuf = await fs.readFile(path.join(FONTS_DIR, 'JetBrainsMono-Regular.ttf'));
    boldFontBuf = await fs.readFile(path.join(FONTS_DIR, 'JetBrainsMono-Bold.ttf'));
  }
  const uniqueChars = Array.from(new Set(usedText + ' 0123456789.:,-_()[]/>•')).join('');
  const [regSub, boldSub] = await Promise.all([
    subsetFont(regularFontBuf, uniqueChars, { targetFormat: 'woff2' }),
    subsetFont(boldFontBuf, uniqueChars, { targetFormat: 'woff2' }),
  ]);
  return `
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 400;
      src: url(data:font/woff2;base64,${regSub.toString('base64')}) format('woff2');
    }
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 700;
      src: url(data:font/woff2;base64,${boldSub.toString('base64')}) format('woff2');
    }
    .mono { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  `;
}

const SLUG_ALIASES = {
  html5: 'siHtml5',
  css: 'siCss',
  css3: 'siCss',
  javascript: 'siJavascript',
  typescript: 'siTypescript',
  react: 'siReact',
  python: 'siPython',
  c: 'siC',
  php: 'siPhp',
  mysql: 'siMysql',
  git: 'siGit',
  github: 'siGithub',
  vercel: 'siVercel',
  netlify: 'siNetlify',
  figma: 'siFigma',
  x: 'siX',
  reddit: 'siReddit',
  discord: 'siDiscord',
  instagram: 'siInstagram',
  facebook: 'siFacebook',
  gmail: 'siGmail',
  openjdk: 'siOpenjdk',
};

const FALLBACK_ICONS = {
  vscode: '<path d="M17.5 2.5L9 10.2 4.5 6.8 2.5 8l4 4-4 4 2 1.2L9 13.8l8.5 7.7 4-1.8V4.3l-4-1.8zm0 4.5v10l-5.5-5 5.5-5z"/>',
  linkedin: '<path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/>',
  globe: '<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm7.93 9h-3.95a15.3 15.3 0 0 0-1.36-5.2A8.03 8.03 0 0 1 19.93 11zM12 4.07c.92 1.28 1.67 3.04 1.97 4.93h-3.94c.3-1.89 1.05-3.65 1.97-4.93zM4.07 13h3.95a15.3 15.3 0 0 0 1.36 5.2A8.03 8.03 0 0 1 4.07 13zm3.95-2H4.07a8.03 8.03 0 0 1 5.31-5.2A15.3 15.3 0 0 0 8.02 11zM12 19.93c-.92-1.28-1.67-3.04-1.97-4.93h3.94c-.3 1.89-1.05 3.65-1.97 4.93zM14.34 13H9.66a13.7 13.7 0 0 1 0-2h4.68a13.7 13.7 0 0 1 0 2zm.28 5.2A15.3 15.3 0 0 0 15.98 13h3.95a8.03 8.03 0 0 1-5.31 5.2z"/>',
  openjdk: '<path d="M12 2L4 6.5v11L12 22l8-4.5v-11L12 2zm0 2.3l5.7 3.2L12 10.7 6.3 7.5 12 4.3zm-6 5l5 2.8v6.6l-5-2.8V9.3zm7 9.4v-6.6l5-2.8v6.6l-5 2.8z"/>',
};

const FALLBACK_COLORS = {
  vscode: '007ACC',
  linkedin: '0A66C2',
  globe: '38BDF8',
  openjdk: 'ED8B00',
};

function hexLuminance(hex) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getIconBrandColor(slug, fallbackColor, mode = 'dark') {
  const key = SLUG_ALIASES[slug];
  const icon = key ? simpleIcons[key] : null;
  const rawHex = icon?.hex || FALLBACK_COLORS[slug];
  if (!rawHex) return fallbackColor;
  const lum = hexLuminance(rawHex);
  if (mode === 'dark' && lum < 0.07) return '#FBF3EC';
  if (mode === 'light' && lum > 0.88) return fallbackColor;
  return `#${rawHex}`;
}

export function getIconSvg(slug, x, y, size, color) {
  const key = SLUG_ALIASES[slug];
  const icon = key ? simpleIcons[key] : null;
  if (icon && icon.path) {
    return `<g transform="translate(${x}, ${y}) scale(${(size / 24).toFixed(4)})"><path d="${icon.path}" fill="${color}"/></g>`;
  }
  const fallback = FALLBACK_ICONS[slug] || FALLBACK_ICONS.globe;
  return `<g transform="translate(${x}, ${y}) scale(${(size / 24).toFixed(4)})" fill="${color}">${fallback}</g>`;
}

export const PIXEL_FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

export function sampleDataFallback() {
  const weeks = [];
  const rand = seededRandom(42);
  const start = new Date('2025-12-21T00:00:00Z');
  for (let w = 0; w < 52; w++) {
    const contributionDays = [];
    for (let d = 0; d < 7; d++) {
      const dt = new Date(start.getTime() + (w * 7 + d) * 86400000);
      const r = rand();
      let count = 0;
      if (w >= 34 && w <= 36 && d >= 1 && d <= 5) count = 4 + Math.floor(rand() * 5);
      else if (r > 0.72) count = 1 + Math.floor(rand() * 7);
      else if (r > 0.55) count = 1;
      contributionDays.push({
        date: dt.toISOString().slice(0, 10),
        contributionCount: count,
      });
    }
    weeks.push({ contributionDays });
  }
  return {
    isSample: true,
    stats: { commits: 327, prs: 39, issues: 3, stars: 8, repos: 21 },
    languages: [
      { name: 'HTML', size: 4141 },
      { name: 'Python', size: 1873 },
      { name: 'CSS', size: 1476 },
      { name: 'TypeScript', size: 1312 },
      { name: 'JavaScript', size: 1061 },
      { name: 'PHP', size: 137 },
    ],
    calendar: {
      totalContributions: 377,
      weeks,
    },
  };
}
