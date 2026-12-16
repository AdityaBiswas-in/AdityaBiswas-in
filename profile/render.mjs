import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import {
  PIXEL_FONT_5X7,
  THEMES,
  embedFontCss,
  escapeXml,
  getIconBrandColor,
  getIconSvg,
  getPalette,
  sampleDataFallback,
  seededRandom,
  shortHash,
} from './lib.mjs';

let activeTheme = 'red';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');
const AVATAR_PATH = path.join(__dirname, 'avatar.jpg');
const CARDS_DIR = path.join(__dirname, 'cards');

const CYCLE = 12; // 12s loop: build -> hold -> clear -> build

function wrapSvg(width, height, fontCss, extraCss, body, title) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escapeXml(title)}">
  <style>
    ${fontCss}
    ${extraCss}
    @media (prefers-reduced-motion: reduce) {
      * {
        animation: none !important;
        transition: none !important;
        opacity: 1 !important;
        transform: none !important;
        stroke-dashoffset: 0 !important;
      }
    }
  </style>
  ${body}
</svg>`;
}

function cardFrame(w, h, p, titleText, badgeText = '') {
  return `
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="14" fill="${p.card}" stroke="${p.border}" stroke-width="1"/>
  ${titleText ? `<text x="28" y="34" class="mono" font-size="13" font-weight="700" fill="${p.secondary}" letter-spacing="0.8">${escapeXml(titleText)}</text>` : ''}
  ${badgeText ? `<text x="${w - 28}" y="34" text-anchor="end" class="mono" font-size="11" fill="${p.secondary}" opacity="0.85">${escapeXml(badgeText)}</text>` : ''}
  `;
}

async function loadAvatarGrid() {
  const { data } = await sharp(AVATAR_PATH)
    .resize(40, 40, { fit: 'cover' })
    .grayscale()
    .normalize()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return data; // 40 * 40 bytes (0..255)
}

async function renderHeader(mode, config, avatarBytes) {
  const p = getPalette(activeTheme, mode);
  const w = 1280;
  const h = 420;
  const name = (config.name || 'ADITYA').toUpperCase().slice(0, 8);
  const usedText = `${name}${config.role}${config.location}@${config.username}`;
  const fontCss = await embedFontCss(usedText);

  // Left: 40x40 avatar square grid
  const cell = 7.6;
  const gap = 1.2;
  const step = cell + gap;
  const startX = 44;
  const startY = 34;

  let avatarRects = '';
  for (let row = 0; row < 40; row++) {
    for (let col = 0; col < 40; col++) {
      const dx = (col - 19.5) / 19.5;
      const dy = (row - 19.5) / 19.5;
      if (dx * dx + dy * dy > 1.0) continue;

      const lum = avatarBytes[row * 40 + col]; // 0 (black) .. 255 (white)

      let shadeIdx;
      if (mode === 'light') {
        // Dark hair/features -> darkest shade (6), light background -> 0 (empty)
        shadeIdx = Math.min(6, Math.max(0, Math.round(((255 - lum) / 255) * 6)));
      } else {
        // Dark mode: flip so bright face highlights pop in bright red/pink, dark shadows stay deep
        shadeIdx = Math.min(6, Math.max(0, Math.round((lum / 255) * 6)));
      }

      const isEmpty = shadeIdx === 0;
      const fill = p.faceRamp[shadeIdx];
      const delay = ((row * 0.025 + col * 0.02) % 2.2).toFixed(2);
      const x = (startX + col * step).toFixed(1);
      const y = (startY + row * step).toFixed(1);

      avatarRects += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="1.8" fill="${fill}" opacity="${isEmpty ? '0.45' : '1'}" class="sq" style="animation-delay:${delay}s"/>`;
    }
  }

  // Right: 5x7 pixel font name on a contribution-style grid
  const cols = name.length * 6 - 1;
  const rows = 7;
  const pSize = 14;
  const pGap = 3.5;
  const pStep = pSize + pGap;
  const gridW = cols * pStep;
  const gridStartX = 450 + Math.max(0, Math.floor((780 - gridW) / 2));
  const gridStartY = 92;

  const rand = seededRandom(1337);
  let nameRects = '';
  for (let c = 0; c < cols; c++) {
    const charIdx = Math.floor(c / 6);
    const localCol = c % 6;
    const ch = name[charIdx] || ' ';
    const glyph = PIXEL_FONT_5X7[ch] || PIXEL_FONT_5X7[' '];

    for (let r = 0; r < rows; r++) {
      const isLit = localCol < 5 && glyph[r][localCol] === '1';
      const x = (gridStartX + c * pStep).toFixed(1);
      const y = (gridStartY + r * pStep).toFixed(1);
      const delay = (0.4 + (c / cols) * 1.8).toFixed(2);

      if (isLit) {
        nameRects += `<rect x="${x}" y="${y}" width="${pSize}" height="${pSize}" rx="3" fill="${p.squares[4]}" class="lit" style="animation-delay:${delay}s"/>`;
      } else {
        const bgLevel = rand() > 0.72 ? 1 : 0;
        nameRects += `<rect x="${x}" y="${y}" width="${pSize}" height="${pSize}" rx="3" fill="${p.squares[bgLevel]}" opacity="${bgLevel ? '0.65' : '0.45'}"/>`;
      }
    }
  }

  const extraCss = `
    @keyframes sqBuild {
      0%, 4% { opacity: 0.12; transform: scale(0.6); }
      18%, 86% { opacity: 1; transform: scale(1); }
      94%, 100% { opacity: 0.12; transform: scale(0.6); }
    }
    @keyframes litWave {
      0%, 6% { fill: ${p.squares[1]}; transform: scale(0.75); }
      20%, 84% { fill: ${mode === 'dark' ? p.squares[4] : p.squares[3]}; transform: scale(1); }
      45% { fill: ${mode === 'dark' ? '#FFFFFF' : p.accent}; }
      94%, 100% { fill: ${p.squares[1]}; transform: scale(0.75); }
    }
    @keyframes sweepBeam {
      0%, 15% { transform: translateX(-220px); opacity: 0; }
      25% { opacity: 0.35; }
      45% { transform: translateX(820px); opacity: 0; }
      100% { transform: translateX(820px); opacity: 0; }
    }
    .sq { transform-box: fill-box; transform-origin: center; animation: sqBuild ${CYCLE}s ease-in-out infinite; }
    .lit { transform-box: fill-box; transform-origin: center; animation: litWave ${CYCLE}s ease-in-out infinite; }
    .sweep { animation: sweepBeam ${CYCLE}s ease-in-out infinite; }
  `;

  const avatarSize = 39 * step + cell;
  const avatarCx = (startX + avatarSize / 2).toFixed(1);
  const avatarCy = (startY + avatarSize / 2).toFixed(1);
  const avatarR = (avatarSize / 2 + 4).toFixed(1);
  const avatarOuterR = (avatarSize / 2 + 9).toFixed(1);

  const body = `
    ${cardFrame(w, h, p, `@${config.username}`, 'PROFILE // 2026')}
    <circle cx="${avatarCx}" cy="${avatarCy}" r="${avatarOuterR}" fill="none" stroke="${p.border}" stroke-width="1"/>
    <circle cx="${avatarCx}" cy="${avatarCy}" r="${avatarR}" fill="${p.cardAlt}" stroke="${p.squares[3]}" stroke-width="2.5"/>
    <g>${avatarRects}</g>
    <g clip-path="url(#nameClip)">
      <clipPath id="nameClip"><rect x="440" y="70" width="800" height="160" rx="8"/></clipPath>
      ${nameRects}
      <rect x="440" y="70" width="120" height="160" fill="${mode === 'dark' ? '#FFFFFF' : p.accent}" opacity="0.18" transform="skewX(-18)" class="sweep"/>
    </g>
    <text x="${gridStartX}" y="268" class="mono" font-size="18" font-weight="700" fill="${p.text}">${escapeXml(config.role)}</text>
    <text x="${gridStartX}" y="302" class="mono" font-size="13" fill="${p.secondary}" letter-spacing="1.4">${escapeXml(config.location)}  •  OPEN TO COLLABORATE</text>
    <line x1="${gridStartX}" y1="330" x2="1220" y2="330" stroke="${p.border}" stroke-width="1"/>
    <text x="${gridStartX}" y="362" class="mono" font-size="12" fill="${p.secondary}">Every square tells a story — built with contribution pixels &amp; CSS keyframes</text>
  `;

  return wrapSvg(w, h, fontCss, extraCss, body, `${config.name} GitHub Header`);
}

async function renderAbout(mode, config) {
  const p = getPalette(activeTheme, mode);
  const w = 1280;
  const h = 300;
  const commits = config.about || [];
  const usedText = 'git log --graph --oneline (HEAD -> main) ' + commits.map((c) => `${shortHash(c.message)} ${c.message} ${c.date}`).join(' ');
  const fontCss = await embedFontCss(usedText);

  const extraCss = `
    @keyframes lineDraw {
      0%, 4% { stroke-dashoffset: 220; }
      22%, 88% { stroke-dashoffset: 0; }
      95%, 100% { stroke-dashoffset: 220; }
    }
    @keyframes rowIn {
      0%, 5% { opacity: 0; transform: translateX(-10px); }
      20%, 88% { opacity: 1; transform: translateX(0); }
      95%, 100% { opacity: 0; transform: translateX(-10px); }
    }
    .branch-line { stroke-dasharray: 220; animation: lineDraw ${CYCLE}s ease-out infinite; }
    .commit-row { animation: rowIn ${CYCLE}s ease-out infinite; }
  `;

  let rowsSvg = '';
  const baseY = 92;
  const rowGap = 48;
  commits.forEach((c, idx) => {
    const y = baseY + idx * rowGap;
    const hash = shortHash(c.message);
    const delay = (0.35 * idx).toFixed(2);
    const isHead = idx === 0;
    rowsSvg += `
      <g class="commit-row" style="animation-delay:${delay}s">
        <rect x="44" y="${y - 7}" width="14" height="14" rx="3" fill="${isHead ? p.squares[4] : p.squares[2]}" stroke="${p.card}" stroke-width="2"/>
        <text x="76" y="${y + 4}" class="mono" font-size="13.5" font-weight="700" fill="${p.accentBright}">${hash}</text>
        ${isHead ? `<rect x="148" y="${y - 12}" width="128" height="22" rx="4" fill="${p.squares[1]}" stroke="${p.squares[3]}" stroke-width="1"/>
        <text x="212" y="${y + 3.5}" text-anchor="middle" class="mono" font-size="11.5" font-weight="700" fill="${p.text}">HEAD -&gt; main</text>` : ''}
        <text x="${isHead ? 292 : 154}" y="${y + 4}" class="mono" font-size="14" fill="${p.text}">${escapeXml(c.message)}</text>
        <text x="1236" y="${y + 4}" text-anchor="end" class="mono" font-size="12.5" fill="${p.secondary}">${escapeXml(c.date)}</text>
      </g>
    `;
  });

  const body = `
    ${cardFrame(w, h, p, '$ git log --graph --oneline -n 4', 'ABOUT ME')}
    <line x1="51" y1="88" x2="51" y2="${baseY + (commits.length - 1) * rowGap}" stroke="${p.squares[3]}" stroke-width="2.5" class="branch-line"/>
    ${rowsSvg}
  `;
  return wrapSvg(w, h, fontCss, extraCss, body, 'About Me Git Log');
}

async function renderStack(mode, config) {
  const p = getPalette(activeTheme, mode);
  const w = 1280;
  const h = 310;
  const stack = (config.stack || []).slice(0, 16);
  const usedText = 'TECH STACK & TOOLBELT 16 TOOLS ' + stack.map((s) => s.name).join(' ');
  const fontCss = await embedFontCss(usedText);

  const extraCss = `
    @keyframes tilePop {
      0%, 5% { opacity: 0; transform: scale(0.75); }
      20%, 88% { opacity: 1; transform: scale(1); }
      95%, 100% { opacity: 0; transform: scale(0.75); }
    }
    .tile { transform-box: fill-box; transform-origin: center; animation: tilePop ${CYCLE}s cubic-bezier(0.2, 0.8, 0.2, 1) infinite; }
  `;

  const tileW = 136;
  const tileH = 104;
  const gapX = 16;
  const gapY = 16;
  const startX = 44;
  const startY = 64;

  let tilesSvg = '';
  stack.forEach((item, idx) => {
    const col = idx % 8;
    const row = Math.floor(idx / 8);
    const x = startX + col * (tileW + gapX);
    const y = startY + row * (tileH + gapY);
    const delay = (idx * 0.1).toFixed(2);
    const brandColor = getIconBrandColor(item.slug, p.text, mode);
    tilesSvg += `
      <g class="tile" style="animation-delay:${delay}s">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="10" fill="${p.cardAlt}" stroke="${brandColor}" stroke-opacity="0.35" stroke-width="1.2"/>
        ${getIconSvg(item.slug, x + (tileW - 34) / 2, y + 20, 34, brandColor)}
        <text x="${x + tileW / 2}" y="${y + 82}" text-anchor="middle" class="mono" font-size="12" font-weight="700" fill="${p.text}">${escapeXml(item.name)}</text>
      </g>
    `;
  });

  const body = `
    ${cardFrame(w, h, p, 'TECH STACK & TOOLBELT', `${stack.length} TOOLS`)}
    ${tilesSvg}
  `;
  return wrapSvg(w, h, fontCss, extraCss, body, 'Tech Stack');
}

async function renderStats(mode, data) {
  const p = getPalette(activeTheme, mode);
  const w = 630;
  const h = 320;
  const s = data.stats;
  const metrics = [
    { label: 'COMMITS', value: s.commits },
    { label: 'PRS', value: s.prs },
    { label: 'ISSUES', value: s.issues },
    { label: 'STARS', value: s.stars },
    { label: 'REPOS', value: s.repos },
  ];
  const usedText = 'GITHUB STATS Sample data ' + metrics.map((m) => `${m.label} ${m.value}`).join(' ');
  const fontCss = await embedFontCss(usedText);

  const extraCss = `
    @keyframes dropBlock {
      0%, 5% { opacity: 0; transform: translateY(-18px); }
      22%, 88% { opacity: 1; transform: translateY(0); }
      95%, 100% { opacity: 0; transform: translateY(-18px); }
    }
    .blk { animation: dropBlock ${CYCLE}s cubic-bezier(0.2, 0.8, 0.2, 1) infinite; }
  `;

  const maxLog = Math.max(...metrics.map((m) => Math.log10(m.value + 1)), 1);
  const colW = 104;
  const startX = 48;
  const baseY = 264;
  const blockSize = 14;
  const blockGap = 3;

  let barsSvg = '';
  metrics.forEach((m, idx) => {
    const cx = startX + idx * colW + 40;
    const blocksCount = Math.max(2, Math.round((Math.log10(m.value + 1) / maxLog) * 10));
    for (let b = 0; b < blocksCount; b++) {
      const by = baseY - (b + 1) * (blockSize + blockGap);
      const shade = Math.min(4, Math.max(1, Math.ceil(((b + 1) / blocksCount) * 4)));
      const delay = (idx * 0.18 + b * 0.08).toFixed(2);
      barsSvg += `<rect x="${cx - 18}" y="${by}" width="36" height="${blockSize}" rx="3" fill="${p.squares[shade]}" class="blk" style="animation-delay:${delay}s"/>`;
    }
    const topY = baseY - blocksCount * (blockSize + blockGap) - 10;
    barsSvg += `
      <text x="${cx}" y="${topY}" text-anchor="middle" class="mono blk" font-size="14" font-weight="700" fill="${p.text}" style="animation-delay:${(idx * 0.18 + 0.4).toFixed(2)}s">${m.value}</text>
      <text x="${cx}" y="290" text-anchor="middle" class="mono" font-size="11.5" font-weight="700" fill="${p.secondary}">${m.label}</text>
    `;
  });

  const body = `
    ${cardFrame(w, h, p, 'GITHUB STATS', data.isSample ? 'Sample data' : 'LIVE')}
    ${barsSvg}
  `;
  return wrapSvg(w, h, fontCss, extraCss, body, 'GitHub Stats');
}

async function renderLanguages(mode, data) {
  const p = getPalette(activeTheme, mode);
  const w = 630;
  const h = 320;
  const raw = data.languages.slice(0, 6);
  const total = raw.reduce((sum, l) => sum + l.size, 0) || 1;
  const langs = raw.map((l, idx) => ({
    name: l.name,
    pct: Math.round((l.size / total) * 100),
    color: p.langColors[idx % p.langColors.length],
  }));
  // Ensure grid sums to 100
  const pctSum = langs.reduce((s, l) => s + l.pct, 0);
  if (langs.length && pctSum !== 100) {
    langs[0].pct = Math.max(1, langs[0].pct + (100 - pctSum));
  }

  const usedText = 'LANGUAGES 10x10 GRID Sample data % ' + langs.map((l) => `${l.name} ${l.pct}%`).join(' ');
  const fontCss = await embedFontCss(usedText);

  const extraCss = `
    @keyframes cellPop {
      0%, 4% { opacity: 0.15; transform: scale(0.7); }
      22%, 88% { opacity: 1; transform: scale(1); }
      95%, 100% { opacity: 0.15; transform: scale(0.7); }
    }
    .lcell { transform-box: fill-box; transform-origin: center; animation: cellPop ${CYCLE}s ease-out infinite; }
  `;

  // Build 100-cell color array
  const cells = [];
  for (const l of langs) {
    for (let i = 0; i < l.pct && cells.length < 100; i++) cells.push(l.color);
  }
  while (cells.length < 100) cells.push(p.squares[0]);

  const size = 18;
  const gap = 3;
  const step = size + gap;
  const gx = 36;
  const gy = 68;

  let gridSvg = '';
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const delay = (i * 0.02).toFixed(2);
    gridSvg += `<rect x="${gx + c * step}" y="${gy + r * step}" width="${size}" height="${size}" rx="3.5" fill="${cells[i]}" class="lcell" style="animation-delay:${delay}s"/>`;
  }

  let legendSvg = '';
  langs.forEach((l, idx) => {
    const ly = 86 + idx * 34;
    legendSvg += `
      <rect x="285" y="${ly - 12}" width="14" height="14" rx="3" fill="${l.color}"/>
      <text x="310" y="${ly}" class="mono" font-size="13.5" font-weight="700" fill="${p.text}">${escapeXml(l.name)}</text>
      <text x="594" y="${ly}" text-anchor="end" class="mono" font-size="13.5" fill="${p.secondary}">${l.pct}%</text>
    `;
  });

  const body = `
    ${cardFrame(w, h, p, 'LANGUAGES', data.isSample ? 'Sample data' : '10x10 = 100%')}
    ${gridSvg}
    ${legendSvg}
  `;
  return wrapSvg(w, h, fontCss, extraCss, body, 'Top Languages');
}

function computeStreaks(calendar) {
  const days = [];
  for (const w of calendar.weeks || []) {
    for (const d of w.contributionDays || []) days.push(d);
  }
  let longest = 0;
  let longestStart = '';
  let longestEnd = '';
  let cur = 0;
  let curStart = '';
  const longestIndices = new Set();
  let bestStartIdx = 0;
  let bestEndIdx = -1;
  let tmpStartIdx = 0;

  days.forEach((d, i) => {
    if (d.contributionCount > 0) {
      if (cur === 0) {
        curStart = d.date;
        tmpStartIdx = i;
      }
      cur++;
      if (cur >= longest) {
        longest = cur;
        longestStart = curStart;
        longestEnd = d.date;
        bestStartIdx = tmpStartIdx;
        bestEndIdx = i;
      }
    } else {
      cur = 0;
    }
  });
  for (let i = bestStartIdx; i <= bestEndIdx; i++) longestIndices.add(i);

  let currentStreak = 0;
  let currentStart = '';
  let currentEnd = '';
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].contributionCount > 0) {
      if (currentStreak === 0) currentEnd = days[i].date;
      currentStart = days[i].date;
      currentStreak++;
    } else if (i < days.length - 1) {
      break;
    }
  }

  return {
    days,
    total: calendar.totalContributions || 0,
    longest,
    longestRange: longestStart && longestEnd ? `${longestStart} → ${longestEnd}` : '—',
    current: currentStreak,
    currentRange: currentStart && currentEnd ? `${currentStart} → ${currentEnd}` : 'No active streak',
    longestIndices,
  };
}

async function renderStreak(mode, data) {
  const p = getPalette(activeTheme, mode);
  const w = 1280;
  const h = 320;
  const st = computeStreaks(data.calendar);
  const usedText = `CONTRIBUTION STREAK TOTAL CONTRIBUTIONS CURRENT STREAK LONGEST STREAK Sample data ${st.total} ${st.current} ${st.longest} ${st.longestRange} ${st.currentRange}`;
  const fontCss = await embedFontCss(usedText);

  const extraCss = `
    @keyframes streakLit {
      0%, 10% { fill: ${p.squares[2]}; transform: scale(1); }
      28%, 88% { fill: ${p.squares[4]}; transform: scale(1.12); }
      95%, 100% { fill: ${p.squares[2]}; transform: scale(1); }
    }
    .st-day { transform-box: fill-box; transform-origin: center; animation: streakLit ${CYCLE}s ease-in-out infinite; }
  `;

  const size = 13;
  const gap = 3;
  const step = size + gap;
  const gx = 36;
  const gy = 86;

  let gridSvg = '';
  let streakStep = 0;
  st.days.slice(-364).forEach((d, idx) => {
    const col = Math.floor(idx / 7);
    const row = idx % 7;
    const x = gx + col * step;
    const y = gy + row * step;
    const cnt = d.contributionCount || 0;
    const level = cnt === 0 ? 0 : cnt === 1 ? 1 : cnt <= 3 ? 2 : cnt <= 6 ? 3 : 4;
    const isLongest = st.longestIndices.has(idx);
    if (isLongest) {
      const delay = (0.4 + streakStep * 0.08).toFixed(2);
      streakStep++;
      gridSvg += `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="2.5" fill="${p.squares[4]}" class="st-day" style="animation-delay:${delay}s"/>`;
    } else {
      gridSvg += `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="2.5" fill="${p.squares[level]}"/>`;
    }
  });

  const statX = 920;
  const statsSvg = `
    <rect x="${statX}" y="68" width="320" height="210" rx="10" fill="${p.cardAlt}" stroke="${p.border}" stroke-width="1"/>
    <text x="${statX + 24}" y="106" class="mono" font-size="11.5" fill="${p.secondary}">TOTAL CONTRIBUTIONS</text>
    <text x="${statX + 296}" y="106" text-anchor="end" class="mono" font-size="20" font-weight="700" fill="${p.text}">${st.total}</text>

    <line x1="${statX + 20}" y1="128" x2="${statX + 300}" y2="128" stroke="${p.border}"/>

    <text x="${statX + 24}" y="160" class="mono" font-size="11.5" fill="${p.secondary}">CURRENT STREAK</text>
    <text x="${statX + 296}" y="160" text-anchor="end" class="mono" font-size="20" font-weight="700" fill="${p.accentBright}">${st.current}d</text>
    <text x="${statX + 24}" y="180" class="mono" font-size="10.5" fill="${p.secondary}">${escapeXml(st.currentRange)}</text>

    <line x1="${statX + 20}" y1="198" x2="${statX + 300}" y2="198" stroke="${p.border}"/>

    <text x="${statX + 24}" y="230" class="mono" font-size="11.5" fill="${p.secondary}">LONGEST STREAK</text>
    <text x="${statX + 296}" y="230" text-anchor="end" class="mono" font-size="20" font-weight="700" fill="${p.text}">${st.longest}d</text>
    <text x="${statX + 24}" y="250" class="mono" font-size="10.5" fill="${p.secondary}">${escapeXml(st.longestRange)}</text>
  `;

  const body = `
    ${cardFrame(w, h, p, 'CONTRIBUTION STREAK', data.isSample ? 'Sample data' : '52 WEEKS')}
    ${gridSvg}
    ${statsSvg}
  `;
  return wrapSvg(w, h, fontCss, extraCss, body, 'Contribution Streak');
}

async function renderProjectsHeader(mode) {
  const p = getPalette(activeTheme, mode);
  const w = 1280;
  const h = 84;
  const fontCss = await embedFontCss('FEATURED PROJECTS SELECTED REPOSITORIES');
  const body = `
    ${cardFrame(w, h, p, '', '')}
    <rect x="28" y="31" width="16" height="16" rx="3" fill="${p.squares[3]}"/>
    <rect x="48" y="31" width="16" height="16" rx="3" fill="${p.squares[2]}"/>
    <text x="78" y="45" class="mono" font-size="16" font-weight="700" fill="${p.text}" letter-spacing="1">FEATURED PROJECTS</text>
    <text x="1252" y="45" text-anchor="end" class="mono" font-size="12" fill="${p.secondary}">SELECTED REPOSITORIES</text>
  `;
  return wrapSvg(w, h, fontCss, '', body, 'Featured Projects');
}

async function renderProjectCard(mode, proj, idx) {
  const p = getPalette(activeTheme, mode);
  const w = 630;
  const h = 210;
  const usedText = `${proj.name} ${proj.description} ${proj.language} ${proj.tags.join(' ')}`;
  const fontCss = await embedFontCss(usedText);

  // Word-wrap description to ~58 chars per line
  const words = proj.description.split(' ');
  const lines = [];
  let cur = '';
  for (const word of words) {
    if ((cur + ' ' + word).trim().length > 58) {
      lines.push(cur.trim());
      cur = word;
    } else {
      cur = (cur + ' ' + word).trim();
    }
  }
  if (cur) lines.push(cur);

  let tagsSvg = '';
  let tx = 28;
  for (const tag of proj.tags.slice(0, 3)) {
    const tw = tag.length * 8 + 20;
    tagsSvg += `
      <rect x="${tx}" y="156" width="${tw}" height="24" rx="6" fill="${p.cardAlt}" stroke="${p.border}" stroke-width="1"/>
      <text x="${tx + tw / 2}" y="172" text-anchor="middle" class="mono" font-size="11" fill="${p.secondary}">${escapeXml(tag)}</text>
    `;
    tx += tw + 10;
  }

  const extraCss = `
    @keyframes dotPulse {
      0%, 100% { opacity: 0.7; }
      50% { opacity: 1; }
    }
    .pdot { animation: dotPulse ${CYCLE}s ease-in-out infinite; animation-delay: ${(idx * 0.4).toFixed(1)}s; }
  `;

  const body = `
    ${cardFrame(w, h, p, '', proj.language)}
    <rect x="28" y="25" width="12" height="12" rx="3" fill="${p.accentBright}" class="pdot"/>
    <text x="50" y="36" class="mono" font-size="16" font-weight="700" fill="${p.text}">${escapeXml(proj.name)}</text>
    <text x="28" y="84" class="mono" font-size="13" fill="${p.secondary}">${escapeXml(lines[0] || '')}</text>
    <text x="28" y="108" class="mono" font-size="13" fill="${p.secondary}">${escapeXml(lines[1] || '')}</text>
    ${tagsSvg}
    <text x="602" y="172" text-anchor="end" class="mono" font-size="12" font-weight="700" fill="${p.accentBright}">OPEN REPO -&gt;</text>
  `;
  return wrapSvg(w, h, fontCss, extraCss, body, proj.name);
}

async function renderLinkCard(mode, link) {
  const p = getPalette(activeTheme, mode);
  const w = 300;
  const h = 92;
  const usedText = `${link.label} ${link.handle}`;
  const fontCss = await embedFontCss(usedText);
  const brandColor = getIconBrandColor(link.slug, p.accentBright, mode);
  const body = `
    ${cardFrame(w, h, p, '', '')}
    <rect x="18" y="22" width="48" height="48" rx="10" fill="${p.cardAlt}" stroke="${brandColor}" stroke-opacity="0.45" stroke-width="1.2"/>
    ${getIconSvg(link.slug, 30, 34, 24, brandColor)}
    <text x="80" y="42" class="mono" font-size="14.5" font-weight="700" fill="${p.text}">${escapeXml(link.label)}</text>
    <text x="80" y="64" class="mono" font-size="11.5" fill="${p.secondary}">${escapeXml(link.handle)}</text>
  `;
  return wrapSvg(w, h, fontCss, '', body, link.label);
}

async function renderFooter(mode) {
  const p = getPalette(activeTheme, mode);
  const w = 1280;
  const h = 130;
  const fontCss = await embedFontCss('$ git push origin main Everything up-to-date');

  const blocks = 36;
  const bw = 24;
  const gap = 6;
  const startX = 110;
  let barSvg = '';
  for (let i = 0; i < blocks; i++) {
    const shade = i < 12 ? 2 : i < 26 ? 3 : 4;
    const delay = (i * 0.06).toFixed(2);
    barSvg += `<rect x="${startX + i * (bw + gap)}" y="58" width="${bw}" height="16" rx="3" fill="${p.squares[shade]}" class="fblk" style="animation-delay:${delay}s"/>`;
  }

  const extraCss = `
    @keyframes fillBar {
      0%, 6% { opacity: 0.15; transform: scale(0.7); }
      25%, 88% { opacity: 1; transform: scale(1); }
      95%, 100% { opacity: 0.15; transform: scale(0.7); }
    }
    @keyframes doneFade {
      0%, 22% { opacity: 0; }
      32%, 88% { opacity: 1; }
      95%, 100% { opacity: 0; }
    }
    .fblk { transform-box: fill-box; transform-origin: center; animation: fillBar ${CYCLE}s ease-out infinite; }
    .fdone { animation: doneFade ${CYCLE}s ease-out infinite; }
  `;

  const body = `
    ${cardFrame(w, h, p, '', '')}
    <text x="110" y="40" class="mono" font-size="13.5" font-weight="700" fill="${p.text}">$ git push origin main</text>
    ${barSvg}
    <text x="110" y="102" class="mono fdone" font-size="12.5" font-weight="700" fill="${p.accentBright}">Everything up-to-date</text>
  `;
  return wrapSvg(w, h, fontCss, extraCss, body, 'Git Push Footer');
}

function pictureTag(name, widthAttr, alt, displayMode = 'auto') {
  if (displayMode === 'dark' || displayMode === 'light') {
    return `<img src="./profile/cards/${name}-${displayMode}.svg" width="${widthAttr}" alt="${escapeXml(alt)}" />`;
  }
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${name}-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./profile/cards/${name}-light.svg" />
  <img src="./profile/cards/${name}-dark.svg" width="${widthAttr}" alt="${escapeXml(alt)}" />
</picture>`;
}

function generateReadme(config, displayMode = 'auto') {
  const projectPairs = [];
  for (let i = 0; i < config.projects.length; i += 2) {
    const a = config.projects[i];
    const b = config.projects[i + 1];
    projectPairs.push(
      `<p align="center">\n  <a href="${a.url}">${pictureTag(`project-${i + 1}`, '49%', a.name, displayMode)}</a>\n  ${b ? `<a href="${b.url}">${pictureTag(`project-${i + 2}`, '49%', b.name, displayMode)}</a>` : ''}\n</p>`
    );
  }

  const linkRows = [];
  for (let i = 0; i < config.links.length; i += 4) {
    const slice = config.links.slice(i, i + 4);
    const items = slice
      .map((l, idx) => `  <a href="${l.url}">${pictureTag(`link-${i + idx + 1}`, '23%', l.label, displayMode)}</a>`)
      .join('\n');
    linkRows.push(`<p align="center">\n${items}\n</p>`);
  }

  const themePalette = getPalette(activeTheme, displayMode === 'light' ? 'light' : 'dark');
  const themeHex = themePalette.accent.replace('#', '');
  const workflowUrl = `https://github.com/${config.username}/${config.username}/actions/workflows/profile-cards.yml`;

  const themePills = Object.keys(THEMES)
    .map((t) => {
      const hex = getPalette(t, 'dark').accent.replace('#', '');
      const isCurrent = t === activeTheme;
      const label = isCurrent ? `${t.toUpperCase()} ✓` : t;
      const style = isCurrent ? 'for-the-badge' : 'flat-square';
      return `<a href="${workflowUrl}"><img src="https://img.shields.io/badge/${encodeURIComponent(label)}-${hex}?style=${style}" alt="${escapeXml(t)} theme" /></a>`;
    })
    .join('\n  ');

  return `<div align="center">

${pictureTag('header', '100%', `${config.name} Header Card`, displayMode)}

${pictureTag('about', '100%', 'About Me Git Log', displayMode)}

${pictureTag('stack', '100%', 'Tech Stack and Toolbelt', displayMode)}

<p align="center">
  ${pictureTag('stats', '49%', 'GitHub Stats', displayMode)}
  ${pictureTag('languages', '49%', 'Top Languages', displayMode)}
</p>

${pictureTag('streak', '100%', 'Contribution Streak', displayMode)}

${pictureTag('projects-header', '100%', 'Featured Projects', displayMode)}

${projectPairs.join('\n\n')}

${linkRows.join('\n\n')}

${pictureTag('footer', '100%', 'Git Push Origin Main Footer', displayMode)}

<p align="center">
  <a href="${workflowUrl}">
    <img src="https://img.shields.io/badge/Switch_Theme-${encodeURIComponent(`${activeTheme} (${displayMode})`)}-${themeHex}?style=for-the-badge&amp;logo=githubactions&amp;logoColor=white" alt="Switch Theme" />
  </a>
</p>

<p align="center">
  ${themePills}
</p>

</div>
`;
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  activeTheme = process.env.PROFILE_THEME || config.theme || 'red';
  const displayMode = process.env.PROFILE_MODE || config.mode || 'auto';
  let data;
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    data = { ...JSON.parse(raw), isSample: false };
  } catch {
    data = sampleDataFallback();
  }

  const avatarBytes = await loadAvatarGrid();
  await fs.mkdir(CARDS_DIR, { recursive: true });

  for (const mode of ['light', 'dark']) {
    const tasks = [
      ['header', renderHeader(mode, config, avatarBytes)],
      ['about', renderAbout(mode, config)],
      ['stack', renderStack(mode, config)],
      ['stats', renderStats(mode, data)],
      ['languages', renderLanguages(mode, data)],
      ['streak', renderStreak(mode, data)],
      ['projects-header', renderProjectsHeader(mode)],
      ['footer', renderFooter(mode)],
    ];

    config.projects.forEach((proj, idx) => {
      tasks.push([`project-${idx + 1}`, renderProjectCard(mode, proj, idx)]);
    });
    config.links.forEach((link, idx) => {
      tasks.push([`link-${idx + 1}`, renderLinkCard(mode, link)]);
    });

    for (const [name, svgPromise] of tasks) {
      const svg = await svgPromise;
      await fs.writeFile(path.join(CARDS_DIR, `${name}-${mode}.svg`), svg, 'utf8');
    }
  }

  await fs.writeFile(path.join(ROOT_DIR, 'README.md'), generateReadme(config, displayMode), 'utf8');
  console.log(`Rendered ${8 + config.projects.length + config.links.length} card pairs into profile/cards/ and updated README.md`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
