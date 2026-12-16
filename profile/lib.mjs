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

export const THEMES = {
  red: {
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
  },
  cyan: {
    light: {
      card: '#EFF9FB',
      cardAlt: '#E2F3F7',
      border: '#C4E4EC',
      text: '#071E26',
      secondary: '#4C6F7A',
      accent: '#0891B2',
      accentBright: '#0E7490',
      squares: ['#DCF0F4', '#A5E3EE', '#47C9DF', '#0891B2', '#155E75'],
      faceRamp: ['#DCF0F4', '#B5E8F1', '#7BD9EA', '#35C2DC', '#0891B2', '#0E7490', '#0A4B5E'],
      langColors: ['#0891B2', '#0E7490', '#22D3EE', '#0284C7', '#4C6F7A', '#38BDF8'],
    },
    dark: {
      card: '#071216',
      cardAlt: '#0C1A20',
      border: '#16303B',
      text: '#ECFEFF',
      secondary: '#86B0BD',
      accent: '#06B6D4',
      accentBright: '#22D3EE',
      squares: ['#10252E', '#134657', '#0E7490', '#06B6D4', '#22D3EE'],
      faceRamp: ['#10252E', '#133A48', '#155367', '#0E7490', '#06B6D4', '#22D3EE', '#67E8F9'],
      langColors: ['#22D3EE', '#06B6D4', '#0E7490', '#38BDF8', '#86B0BD', '#67E8F9'],
    },
  },
  blue: {
    light: {
      card: '#EFF6FF',
      cardAlt: '#E3EEFD',
      border: '#C7DCFA',
      text: '#0B1730',
      secondary: '#4D6185',
      accent: '#2563EB',
      accentBright: '#1D4ED8',
      squares: ['#DCE8FC', '#B0CCFA', '#6EA2F7', '#2563EB', '#1E40AF'],
      faceRamp: ['#DCE8FC', '#BCD4FA', '#8EB6F8', '#5B93F5', '#2563EB', '#1D4ED8', '#17348A'],
      langColors: ['#2563EB', '#1D4ED8', '#60A5FA', '#3B82F6', '#4D6185', '#93C5FD'],
    },
    dark: {
      card: '#090F1C',
      cardAlt: '#0F172A',
      border: '#1E2D4D',
      text: '#EFF6FF',
      secondary: '#8FA4CC',
      accent: '#3B82F6',
      accentBright: '#60A5FA',
      squares: ['#131E36', '#1B3466', '#1D4ED8', '#3B82F6', '#60A5FA'],
      faceRamp: ['#131E36', '#172A50', '#1B3C7A', '#1D4ED8', '#3B82F6', '#60A5FA', '#93C5FD'],
      langColors: ['#60A5FA', '#3B82F6', '#1D4ED8', '#818CF8', '#8FA4CC', '#93C5FD'],
    },
  },
  violet: {
    light: {
      card: '#F5F3FF',
      cardAlt: '#ECE7FE',
      border: '#D8CEFD',
      text: '#1C0E36',
      secondary: '#67538A',
      accent: '#7C3AED',
      accentBright: '#5B21B6',
      squares: ['#E7E0FC', '#CBBDFB', '#A386F8', '#7C3AED', '#5B21B6'],
      faceRamp: ['#E7E0FC', '#D3C5FB', '#B89FF9', '#9973F6', '#7C3AED', '#5B21B6', '#3F1482'],
      langColors: ['#7C3AED', '#5B21B6', '#A78BFA', '#8B5CF6', '#67538A', '#C4B5FD'],
    },
    dark: {
      card: '#0F0A1A',
      cardAlt: '#171026',
      border: '#2B1F47',
      text: '#F5F3FF',
      secondary: '#A695C9',
      accent: '#8B5CF6',
      accentBright: '#A78BFA',
      squares: ['#1D1433', '#362163', '#5B21B6', '#8B5CF6', '#A78BFA'],
      faceRamp: ['#1D1433', '#2B1A4E', '#42227A', '#5B21B6', '#8B5CF6', '#A78BFA', '#C4B5FD'],
      langColors: ['#A78BFA', '#8B5CF6', '#5B21B6', '#C084FC', '#A695C9', '#DDD6FE'],
    },
  },
  emerald: {
    light: {
      card: '#ECFDF5',
      cardAlt: '#DFFAEF',
      border: '#B8F0D8',
      text: '#052417',
      secondary: '#416E5B',
      accent: '#059669',
      accentBright: '#047857',
      squares: ['#D3F6E7', '#9CE6C6', '#4FCF98', '#059669', '#065F46'],
      faceRamp: ['#D3F6E7', '#ADEBD0', '#7ADBAF', '#3EC88D', '#059669', '#047857', '#044E3A'],
      langColors: ['#059669', '#047857', '#34D399', '#10B981', '#416E5B', '#6EE7B7'],
    },
    dark: {
      card: '#07140F',
      cardAlt: '#0C1E17',
      border: '#17382B',
      text: '#ECFDF5',
      secondary: '#82B59F',
      accent: '#10B981',
      accentBright: '#34D399',
      squares: ['#10291F', '#144D36', '#047857', '#10B981', '#34D399'],
      faceRamp: ['#10291F', '#123B2B', '#14583E', '#047857', '#10B981', '#34D399', '#6EE7B7'],
      langColors: ['#34D399', '#10B981', '#047857', '#2DD4BF', '#82B59F', '#6EE7B7'],
    },
  },
  amber: {
    light: {
      card: '#FFFBEB',
      cardAlt: '#FEF3C7',
      border: '#FDE68A',
      text: '#291504',
      secondary: '#7C5A34',
      accent: '#D97706',
      accentBright: '#B45309',
      squares: ['#FEF0C7', '#FCD98A', '#F9B44C', '#D97706', '#92400E'],
      faceRamp: ['#FEF0C7', '#FDE1A0', '#FBC96B', '#F59E0B', '#D97706', '#B45309', '#78350F'],
      langColors: ['#D97706', '#B45309', '#FBBF24', '#F59E0B', '#7C5A34', '#FCD34D'],
    },
    dark: {
      card: '#160F06',
      cardAlt: '#1F1509',
      border: '#3B2811',
      text: '#FFFBEB',
      secondary: '#C7A97F',
      accent: '#F59E0B',
      accentBright: '#FBBF24',
      squares: ['#291C0B', '#54340D', '#92400E', '#D97706', '#FBBF24'],
      faceRamp: ['#291C0B', '#3E280C', '#693B0E', '#92400E', '#D97706', '#F59E0B', '#FCD34D'],
      langColors: ['#FBBF24', '#F59E0B', '#B45309', '#FB923C', '#C7A97F', '#FDE68A'],
    },
  },
  rose: {
    light: {
      card: '#FFF1F2',
      cardAlt: '#FFE4E6',
      border: '#FECDD3',
      text: '#2A0812',
      secondary: '#884F5B',
      accent: '#E11D48',
      accentBright: '#BE123C',
      squares: ['#FFE0E5', '#FDA4AF', '#FB7185', '#E11D48', '#9F1239'],
      faceRamp: ['#FFE0E5', '#FECDD3', '#FDA4AF', '#FB7185', '#E11D48', '#BE123C', '#881337'],
      langColors: ['#E11D48', '#BE123C', '#FB7185', '#F43F5E', '#884F5B', '#FDA4AF'],
    },
    dark: {
      card: '#18080D',
      cardAlt: '#220C13',
      border: '#3D1723',
      text: '#FFF1F2',
      secondary: '#C28E9A',
      accent: '#F43F5E',
      accentBright: '#FB7185',
      squares: ['#290F17', '#5E1328', '#9F1239', '#E11D48', '#FB7185'],
      faceRamp: ['#290F17', '#441120', '#70122D', '#9F1239', '#E11D48', '#FB7185', '#FDA4AF'],
      langColors: ['#FB7185', '#F43F5E', '#BE123C', '#F472B6', '#C28E9A', '#FDA4AF'],
    },
  },
  indigo: {
    light: {
      card: '#EEF2FF',
      cardAlt: '#E0E7FF',
      border: '#C7D2FE',
      text: '#111338',
      secondary: '#52578A',
      accent: '#4F46E5',
      accentBright: '#3730A3',
      squares: ['#E0E7FF', '#C7D2FE', '#818CF8', '#4F46E5', '#3730A3'],
      faceRamp: ['#E0E7FF', '#C7D2FE', '#A5B4FC', '#818CF8', '#4F46E5', '#3730A3', '#27207A'],
      langColors: ['#4F46E5', '#3730A3', '#818CF8', '#6366F1', '#52578A', '#A5B4FC'],
    },
    dark: {
      card: '#090B1A',
      cardAlt: '#0F1229',
      border: '#1F244D',
      text: '#EEF2FF',
      secondary: '#8F96C9',
      accent: '#6366F1',
      accentBright: '#818CF8',
      squares: ['#131736', '#232B66', '#3730A3', '#6366F1', '#818CF8'],
      faceRamp: ['#131736', '#1B214E', '#2B337A', '#3730A3', '#6366F1', '#818CF8', '#A5B4FC'],
      langColors: ['#818CF8', '#6366F1', '#3730A3', '#A78BFA', '#8F96C9', '#C7D2FE'],
    },
  },
  teal: {
    light: {
      card: '#F0FDFA',
      cardAlt: '#CCFBF1',
      border: '#99F6E4',
      text: '#042F2E',
      secondary: '#3E706D',
      accent: '#0D9488',
      accentBright: '#0F766E',
      squares: ['#D7F9F3', '#99F6E4', '#5EEAD4', '#0D9488', '#115E59'],
      faceRamp: ['#D7F9F3', '#B2F5EA', '#7AECE0', '#2DD4BF', '#0D9488', '#0F766E', '#0B4F4A'],
      langColors: ['#0D9488', '#0F766E', '#2DD4BF', '#14B8A6', '#3E706D', '#5EEAD4'],
    },
    dark: {
      card: '#051413',
      cardAlt: '#091F1D',
      border: '#143B37',
      text: '#F0FDFA',
      secondary: '#7DB5B0',
      accent: '#14B8A6',
      accentBright: '#2DD4BF',
      squares: ['#0C2926', '#114D47', '#0F766E', '#14B8A6', '#2DD4BF'],
      faceRamp: ['#0C2926', '#0F3B37', '#115952', '#0F766E', '#14B8A6', '#2DD4BF', '#5EEAD4'],
      langColors: ['#2DD4BF', '#14B8A6', '#0F766E', '#22D3EE', '#7DB5B0', '#99F6E4'],
    },
  },
  orange: {
    light: {
      card: '#FFF7ED',
      cardAlt: '#FFEDD5',
      border: '#FED7AA',
      text: '#2B1103',
      secondary: '#855336',
      accent: '#EA580C',
      accentBright: '#C2410C',
      squares: ['#FFE8D1', '#FDBA74', '#FB923C', '#EA580C', '#9A3412'],
      faceRamp: ['#FFE8D1', '#FED7AA', '#FDBA74', '#FB923C', '#EA580C', '#C2410C', '#7C2D12'],
      langColors: ['#EA580C', '#C2410C', '#FB923C', '#F97316', '#855336', '#FDBA74'],
    },
    dark: {
      card: '#170B04',
      cardAlt: '#211007',
      border: '#3D2010',
      text: '#FFF7ED',
      secondary: '#C79B81',
      accent: '#F97316',
      accentBright: '#FB923C',
      squares: ['#29150A', '#59280E', '#9A3412', '#EA580C', '#FB923C'],
      faceRamp: ['#29150A', '#401F0C', '#6E2D0F', '#9A3412', '#EA580C', '#FB923C', '#FDBA74'],
      langColors: ['#FB923C', '#F97316', '#C2410C', '#FBBF24', '#C79B81', '#FED7AA'],
    },
  },
  lime: {
    light: {
      card: '#F7FEE7',
      cardAlt: '#ECFCCB',
      border: '#D9F99D',
      text: '#132404',
      secondary: '#526E35',
      accent: '#65A30D',
      accentBright: '#4D7C0F',
      squares: ['#E8FAD0', '#BEF264', '#A3E635', '#65A30D', '#3F6212'],
      faceRamp: ['#E8FAD0', '#D9F99D', '#BEF264', '#84CC16', '#65A30D', '#4D7C0F', '#365314'],
      langColors: ['#65A30D', '#4D7C0F', '#A3E635', '#84CC16', '#526E35', '#BEF264'],
    },
    dark: {
      card: '#0B1204',
      cardAlt: '#111C07',
      border: '#233810',
      text: '#F7FEE7',
      secondary: '#9AB87A',
      accent: '#84CC16',
      accentBright: '#A3E635',
      squares: ['#172609', '#2B4710', '#3F6212', '#65A30D', '#A3E635'],
      faceRamp: ['#172609', '#21360C', '#315210', '#4D7C0F', '#84CC16', '#A3E635', '#BEF264'],
      langColors: ['#A3E635', '#84CC16', '#4D7C0F', '#34D399', '#9AB87A', '#D9F99D'],
    },
  },
  mono: {
    light: {
      card: '#F8FAFC',
      cardAlt: '#F1F5F9',
      border: '#CBD5E1',
      text: '#0F172A',
      secondary: '#475569',
      accent: '#334155',
      accentBright: '#0F172A',
      squares: ['#E2E8F0', '#CBD5E1', '#94A3B8', '#475569', '#0F172A'],
      faceRamp: ['#E2E8F0', '#CBD5E1', '#94A3B8', '#64748B', '#475569', '#334155', '#0F172A'],
      langColors: ['#0F172A', '#334155', '#64748B', '#475569', '#94A3B8', '#CBD5E1'],
    },
    dark: {
      card: '#0B0F17',
      cardAlt: '#111827',
      border: '#243044',
      text: '#F8FAFC',
      secondary: '#94A3B8',
      accent: '#94A3B8',
      accentBright: '#E2E8F0',
      squares: ['#172030', '#293548', '#475569', '#94A3B8', '#F8FAFC'],
      faceRamp: ['#172030', '#232E42', '#334155', '#475569', '#64748B', '#94A3B8', '#E2E8F0'],
      langColors: ['#F8FAFC', '#CBD5E1', '#94A3B8', '#64748B', '#475569', '#E2E8F0'],
    },
  },
};

export const PALETTES = THEMES.red;

export function getPalette(themeName, mode) {
  const theme = THEMES[themeName] || THEMES.red;
  return theme[mode] || theme.dark;
}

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
