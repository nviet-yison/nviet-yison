import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";
import * as simpleIcons from "simple-icons";

const config = JSON.parse(fs.readFileSync("profile/config.json", "utf8"));
const dataPath = "profile/data/github.json";
const hasRealData = fs.existsSync(dataPath);
const ghData = hasRealData ? JSON.parse(fs.readFileSync(dataPath, "utf8")) : makeSampleData();

const cardsDir = "profile/cards";
fs.mkdirSync(cardsDir, { recursive: true });

function esc(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function shortHash(text) {
  return crypto.createHash("sha1").update(text).digest("hex").slice(0, 7);
}

function makeSampleData() {
  const days = [];
  const now = new Date();
  for (let i = 363; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const seed = (i * 37 + 13) % 19;
    let count = 0;
    if (i >= 40 && i <= 54) count = 3 + (i % 4);
    else if (seed < 5) count = seed;
    days.push({ date: d.toISOString().slice(0, 10), contributionCount: count });
  }
  return {
    stats: { commits: 142, prs: 8, issues: 5, stars: 12, repos: 4, followers: 9 },
    totalContributions: days.reduce((s, d) => s + d.contributionCount, 0),
    days,
    languages: [
      { name: "TypeScript", color: "#3178C6", size: 42000 },
      { name: "Python", color: "#3572A5", size: 31000 },
      { name: "Rust", color: "#DEA584", size: 16000 },
      { name: "C++", color: "#F34B7D", size: 11000 }
    ]
  };
}

function getIconPath(iconKey) {
  const icon = simpleIcons[iconKey];
  if (icon && icon.path) return icon.path;
  // Fallback simple cube icon
  return "M12 2L2 7l10 5 10-5-10-5zm0 7.5L4.5 6 12 2.5 19.5 6 12 9.5zM2 17l10 5 10-5M2 12l10 5 10-5";
}

const FONT_5X7 = {
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  V: ["10001", "10001", "10001", "10001", "01010", "01010", "00100"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10001", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  W: ["10001", "10001", "10001", "10001", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  " ": ["000", "000", "000", "000", "000", "000", "000"]
};

const FONT_STACK = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

function svgWrap(w, h, theme, styles, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
  <style>
    text { font-family: ${FONT_STACK}; }
    @media (prefers-reduced-motion: reduce) {
      * { animation: none !important; opacity: 1 !important; transform: none !important; }
    }
    ${styles}
  </style>
  <rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="18" fill="${theme.card}" stroke="${theme.border}" stroke-width="2"/>
  ${body}
</svg>`;
}

function sampleBadge(theme, x, y) {
  if (hasRealData) return "";
  return `<g transform="translate(${x}, ${y})">
    <rect width="104" height="22" rx="6" fill="${theme.squares[1]}" stroke="${theme.border}" stroke-width="1"/>
    <text x="52" y="15" text-anchor="middle" font-size="11" fill="${theme.secondary}">Dữ liệu mẫu</text>
  </g>`;
}

async function getAvatarGrid() {
  const avatarPath = "profile/avatar.jpg";
  if (!fs.existsSync(avatarPath)) return null;
  const { data } = await sharp(avatarPath)
    .resize(40, 40, { fit: "cover", position: "attention" })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return data;
}

function renderHeader(theme, mode, avatarRaw) {
  const w = 1280, h = 420;
  let avatarSvg = "";
  const cell = 8, gap = 1, startX = 42, startY = 30;
  const shades = theme.avatarShades;

  if (avatarRaw) {
    const isBg = new Uint8Array(40 * 40);
    const queue = [];
    for (let i = 0; i < 40; i++) {
      for (const [x, y] of [[i, 0], [i, 39], [0, i], [39, i]]) {
        const p = y * 40 + x;
        if (!isBg[p] && avatarRaw[p] > 235) {
          isBg[p] = 1;
          queue.push(p);
        }
      }
    }
    while (queue.length) {
      const p = queue.shift();
      const x = p % 40, y = Math.floor(p / 40);
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (nx >= 0 && nx < 40 && ny >= 0 && ny < 40) {
          const np = ny * 40 + nx;
          if (!isBg[np] && avatarRaw[np] > 235) {
            isBg[np] = 1;
            queue.push(np);
          }
        }
      }
    }

    for (let y = 0; y < 40; y++) {
      for (let x = 0; x < 40; x++) {
        const p = y * 40 + x;
        const lum = avatarRaw[p];
        if (isBg[p]) {
          avatarSvg += `<rect x="${startX + x * (cell + gap)}" y="${startY + y * (cell + gap)}" width="${cell}" height="${cell}" rx="2" fill="${shades[0]}" opacity="0.45"/>`;
          continue;
        }
        const norm = lum / 255;
        let idx = mode === "light"
          ? Math.min(6, Math.max(1, Math.floor((1 - norm) * 6.5) + 1))
          : Math.min(6, Math.max(1, Math.floor(norm * 6.5) + 1));
        const delay = ((x + y) * 0.025).toFixed(2);
        avatarSvg += `<rect class="px" style="animation-delay:${delay}s" x="${startX + x * (cell + gap)}" y="${startY + y * (cell + gap)}" width="${cell}" height="${cell}" rx="2" fill="${shades[idx]}"/>`;
      }
    }
  }

  // Pixel name grid on the right
  const nameUpper = config.name.toUpperCase();
  const cols = [];
  for (const ch of nameUpper) {
    const glyph = FONT_5X7[ch] || FONT_5X7[" "];
    for (let c = 0; c < glyph[0].length; c++) {
      cols.push(glyph.map(row => row[c] === "1"));
    }
    cols.push([false, false, false, false, false, false, false]);
  }
  const gridCols = Math.max(30, cols.length + 2);
  const offsetCol = Math.floor((gridCols - cols.length) / 2);
  const nx0 = 450, ny0 = 74, nSize = 18, nGap = 5;
  let nameSvg = "";
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < gridCols; c++) {
      const gx = nx0 + c * (nSize + nGap);
      const gy = ny0 + r * (nSize + nGap);
      const isLit = c >= offsetCol && c < offsetCol + cols.length && cols[c - offsetCol][r];
      const bgFill = theme.squares[(c * 3 + r * 5) % 2];
      if (isLit) {
        const delay = (0.4 + c * 0.045).toFixed(2);
        nameSvg += `<rect x="${gx}" y="${gy}" width="${nSize}" height="${nSize}" rx="4" fill="${bgFill}"/>`;
        nameSvg += `<rect class="lit" style="animation-delay:${delay}s" x="${gx}" y="${gy}" width="${nSize}" height="${nSize}" rx="4" fill="${theme.squares[3]}"/>`;
      } else {
        nameSvg += `<rect x="${gx}" y="${gy}" width="${nSize}" height="${nSize}" rx="4" fill="${bgFill}" opacity="0.65"/>`;
      }
    }
  }

  const styles = `
    .px { animation: pop 12s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    .lit { animation: lightup 12s ease-in-out infinite; }
    @keyframes pop {
      0%, 4% { opacity: 0; transform: scale(0.4); }
      12%, 82% { opacity: 1; transform: scale(1); }
      92%, 100% { opacity: 0; transform: scale(0.4); }
    }
    @keyframes lightup {
      0%, 8% { opacity: 0; }
      16%, 82% { opacity: 1; }
      92%, 100% { opacity: 0; }
    }
  `;

  const body = `
    ${avatarSvg}
    ${nameSvg}
    <text x="450" y="292" font-size="22" font-weight="600" fill="${theme.text}">${esc(config.role)}</text>
    <text x="450" y="334" font-size="17" fill="${theme.secondary}">@${esc(config.username)}  •  ${esc(config.location)}</text>
    <rect x="450" y="358" width="120" height="6" rx="3" fill="${theme.squares[3]}"/>
  `;
  return svgWrap(w, h, theme, styles, body);
}

function renderAbout(theme) {
  const w = 1280, h = 250;
  const rows = config.about.map((item, i) => {
    const y = 78 + i * 42;
    const hash = shortHash(item.message);
    const delay = (i * 0.35).toFixed(2);
    const head = i === 0 ? `<tspan fill="${theme.squares[4]}" font-weight="700"> (HEAD -&gt; main)</tspan>` : "";
    return `
      <g class="row" style="animation-delay:${delay}s">
        <circle cx="56" cy="${y - 5}" r="6" fill="${i === 0 ? theme.squares[4] : theme.squares[3]}"/>
        <text x="82" y="${y}" font-size="16" fill="${theme.squares[3]}" font-weight="700">${hash}</text>
        <text x="172" y="${y}" font-size="16" fill="${theme.text}">${esc(item.message)}${head}</text>
        <text x="1236" y="${y}" text-anchor="end" font-size="14" fill="${theme.secondary}">${esc(item.date)}</text>
      </g>
    `;
  }).join("");

  const styles = `
    .branch { stroke-dasharray: 200; animation: drawLine 12s ease-in-out infinite; }
    .row { animation: fadeRow 12s ease-in-out infinite; }
    @keyframes drawLine {
      0%, 5% { stroke-dashoffset: 200; }
      20%, 82% { stroke-dashoffset: 0; }
      92%, 100% { stroke-dashoffset: 200; }
    }
    @keyframes fadeRow {
      0%, 6% { opacity: 0; transform: translateX(-8px); }
      18%, 82% { opacity: 1; transform: translateX(0); }
      92%, 100% { opacity: 0; transform: translateX(-8px); }
    }
  `;

  const body = `
    <text x="42" y="42" font-size="15" font-weight="700" fill="${theme.secondary}">$ git log --graph --oneline</text>
    <line class="branch" x1="56" y1="73" x2="56" y2="${78 + (config.about.length - 1) * 42 - 5}" stroke="${theme.squares[2]}" stroke-width="3" stroke-linecap="round"/>
    ${rows}
  `;
  return svgWrap(w, h, theme, styles, body);
}

function renderStack(theme) {
  const w = 1280, h = 190;
  const count = config.stack.length;
  const tileW = 136, tileH = 104, gap = 15;
  const startX = Math.floor((w - (count * tileW + (count - 1) * gap)) / 2);

  const tiles = config.stack.map((item, i) => {
    const x = startX + i * (tileW + gap);
    const y = 60;
    const delay = (i * 0.16).toFixed(2);
    const pathD = getIconPath(item.icon);
    return `
      <g class="tile" style="animation-delay:${delay}s">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="14" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1.5"/>
        <g transform="translate(${x + tileW / 2 - 16}, ${y + 20}) scale(1.33)">
          <path d="${pathD}" fill="${theme.squares[3]}"/>
        </g>
        <text x="${x + tileW / 2}" y="${y + 82}" text-anchor="middle" font-size="14" font-weight="600" fill="${theme.text}">${esc(item.name)}</text>
      </g>
    `;
  }).join("");

  const styles = `
    .tile { animation: flipIn 12s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    @keyframes flipIn {
      0%, 5% { opacity: 0; transform: scaleY(0.2); }
      15%, 82% { opacity: 1; transform: scaleY(1); }
      92%, 100% { opacity: 0; transform: scaleY(0.2); }
    }
  `;

  const body = `
    <text x="42" y="38" font-size="15" font-weight="700" fill="${theme.secondary}">CÔNG CỤ</text>
    ${tiles}
  `;
  return svgWrap(w, h, theme, styles, body);
}

function renderStats(theme) {
  const w = 630, h = 280;
  const s = ghData.stats;
  const items = [
    { label: "Commits", val: s.commits },
    { label: "PRs", val: s.prs },
    { label: "Issues", val: s.issues },
    { label: "Stars", val: s.stars },
    { label: "Repos", val: s.repos }
  ];
  const maxBlocks = 8;
  const colW = 104, startX = 56, baseY = 224, blockW = 44, blockH = 14, gap = 4;

  const towers = items.map((it, idx) => {
    const cx = startX + idx * colW + 30;
    const blocks = it.val <= 0 ? 1 : Math.min(maxBlocks, Math.max(1, Math.round(Math.log10(it.val + 1) * 3.2)));
    let bSvg = "";
    for (let b = 0; b < blocks; b++) {
      const by = baseY - (b + 1) * (blockH + gap);
      const shade = theme.squares[Math.min(4, 1 + Math.floor((b / maxBlocks) * 4))];
      const delay = (idx * 0.15 + b * 0.08).toFixed(2);
      bSvg += `<rect class="blk" style="animation-delay:${delay}s" x="${cx - blockW / 2}" y="${by}" width="${blockW}" height="${blockH}" rx="4" fill="${shade}"/>`;
    }
    const topY = baseY - blocks * (blockH + gap) - 10;
    return `
      ${bSvg}
      <text class="blk" style="animation-delay:${(idx * 0.15 + 0.5).toFixed(2)}s" x="${cx}" y="${topY}" text-anchor="middle" font-size="16" font-weight="700" fill="${theme.text}">${it.val}</text>
      <text x="${cx}" y="250" text-anchor="middle" font-size="13" fill="${theme.secondary}">${it.label}</text>
    `;
  }).join("");

  const styles = `
    .blk { animation: drop 12s ease-in-out infinite; }
    @keyframes drop {
      0%, 5% { opacity: 0; transform: translateY(-16px); }
      16%, 82% { opacity: 1; transform: translateY(0); }
      92%, 100% { opacity: 0; transform: translateY(-16px); }
    }
  `;

  const body = `
    <text x="32" y="38" font-size="15" font-weight="700" fill="${theme.secondary}">THỐNG KÊ</text>
    ${sampleBadge(theme, w - 122, 20)}
    ${towers}
  `;
  return svgWrap(w, h, theme, styles, body);
}

function renderLanguages(theme) {
  const w = 630, h = 280;
  const langs = ghData.languages.slice(0, 5);
  const total = langs.reduce((s, l) => s + l.size, 0) || 1;
  const palette = [theme.squares[4], theme.squares[3], theme.squares[2], theme.squares[1], theme.secondary];

  const cells = [];
  let assigned = 0;
  const langPcts = langs.map((l, i) => {
    const pct = i === langs.length - 1 ? Math.max(0, 100 - assigned) : Math.round((l.size / total) * 100);
    assigned += pct;
    return { ...l, pct, fill: palette[i % palette.length] };
  });
  for (const l of langPcts) {
    for (let k = 0; k < l.pct && cells.length < 100; k++) cells.push(l.fill);
  }
  while (cells.length < 100) cells.push(theme.squares[0]);

  let gridSvg = "";
  const gx0 = 36, gy0 = 62, sz = 16, gap = 4;
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10), c = i % 10;
    const delay = (i * 0.018).toFixed(2);
    gridSvg += `<rect class="cell" style="animation-delay:${delay}s" x="${gx0 + c * (sz + gap)}" y="${gy0 + r * (sz + gap)}" width="${sz}" height="${sz}" rx="4" fill="${cells[i]}"/>`;
  }

  const legend = langPcts.map((l, i) => {
    const y = 84 + i * 36;
    return `
      <rect x="280" y="${y - 12}" width="14" height="14" rx="4" fill="${l.fill}"/>
      <text x="306" y="${y}" font-size="15" font-weight="600" fill="${theme.text}">${esc(l.name)}</text>
      <text x="590" y="${y}" text-anchor="end" font-size="15" fill="${theme.secondary}">${l.pct}%</text>
    `;
  }).join("");

  const styles = `
    .cell { animation: fillCell 12s ease-in-out infinite; }
    @keyframes fillCell {
      0%, 5% { opacity: 0.15; }
      15%, 82% { opacity: 1; }
      92%, 100% { opacity: 0.15; }
    }
  `;

  const body = `
    <text x="32" y="38" font-size="15" font-weight="700" fill="${theme.secondary}">NGÔN NGỮ</text>
    ${sampleBadge(theme, w - 122, 20)}
    ${gridSvg}
    ${legend}
  `;
  return svgWrap(w, h, theme, styles, body);
}

function renderStreak(theme) {
  const w = 1280, h = 250;
  const days = ghData.days.slice(-364);
  let longest = 0, cur = 0, bestEnd = -1, bestStart = -1, tmpStart = 0;
  for (let i = 0; i < days.length; i++) {
    if (days[i].contributionCount > 0) {
      if (cur === 0) tmpStart = i;
      cur++;
      if (cur > longest) {
        longest = cur;
        bestStart = tmpStart;
        bestEnd = i;
      }
    } else {
      cur = 0;
    }
  }
  let currentStreak = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].contributionCount > 0) currentStreak++;
    else if (i < days.length - 1) break;
  }

  let graphSvg = "";
  const gx0 = 42, gy0 = 70, sz = 14, gap = 3;
  for (let i = 0; i < days.length; i++) {
    const col = Math.floor(i / 7), row = i % 7;
    const c = days[i].contributionCount;
    const lvl = c === 0 ? 0 : c < 2 ? 1 : c < 5 ? 2 : c < 9 ? 3 : 4;
    const inBest = i >= bestStart && i <= bestEnd && longest > 0;
    const x = gx0 + col * (sz + gap);
    const y = gy0 + row * (sz + gap);
    if (inBest) {
      const delay = (0.3 + (i - bestStart) * 0.08).toFixed(2);
      graphSvg += `<rect x="${x}" y="${y}" width="${sz}" height="${sz}" rx="3" fill="${theme.squares[1]}"/>`;
      graphSvg += `<rect class="st" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${sz}" height="${sz}" rx="3" fill="${theme.squares[4]}"/>`;
    } else {
      graphSvg += `<rect x="${x}" y="${y}" width="${sz}" height="${sz}" rx="3" fill="${theme.squares[lvl]}"/>`;
    }
  }

  const bestRange = bestStart >= 0 ? `${days[bestStart].date} → ${days[bestEnd].date}` : "—";
  const styles = `
    .st { animation: glow 12s ease-in-out infinite; }
    @keyframes glow {
      0%, 8% { opacity: 0; }
      18%, 82% { opacity: 1; }
      92%, 100% { opacity: 0; }
    }
  `;

  const body = `
    <text x="42" y="40" font-size="15" font-weight="700" fill="${theme.secondary}">ĐÓNG GÓP &amp; CHUỖI NGÀY</text>
    ${sampleBadge(theme, w - 132, 20)}
    ${graphSvg}
    <g transform="translate(960, 74)">
      <text x="0" y="18" font-size="13" fill="${theme.secondary}">TỔNG ĐÓNG GÓP</text>
      <text x="0" y="48" font-size="28" font-weight="700" fill="${theme.text}">${ghData.totalContributions}</text>
      <text x="0" y="88" font-size="13" fill="${theme.secondary}">CHUỖI DÀI NHẤT</text>
      <text x="0" y="116" font-size="24" font-weight="700" fill="${theme.squares[4]}">${longest} ngày</text>
      <text x="0" y="136" font-size="12" fill="${theme.secondary}">${esc(bestRange)}</text>
      <text x="160" y="88" font-size="13" fill="${theme.secondary}">HIỆN TẠI</text>
      <text x="160" y="116" font-size="24" font-weight="700" fill="${theme.text}">${currentStreak} ngày</text>
    </g>
  `;
  return svgWrap(w, h, theme, styles, body);
}

function renderProjectsHeader(theme) {
  return svgWrap(1280, 66, theme, "", `
    <text x="42" y="40" font-size="15" font-weight="700" fill="${theme.secondary}">DỰ ÁN NỔI BẬT</text>
  `);
}

function renderProjectCard(theme, proj) {
  const w = 1280, h = 164;
  let tagX = 42;
  const tagsSvg = proj.tags.map((t, i) => {
    const tw = t.length * 9 + 24;
    const el = `
      <g class="tag" style="animation-delay:${(0.2 + i * 0.15).toFixed(2)}s">
        <rect x="${tagX}" y="112" width="${tw}" height="28" rx="8" fill="${theme.squares[1]}" stroke="${theme.border}" stroke-width="1"/>
        <text x="${tagX + tw / 2}" y="131" text-anchor="middle" font-size="13" fill="${theme.text}">${esc(t)}</text>
      </g>
    `;
    tagX += tw + 10;
    return el;
  }).join("");

  const styles = `
    .tag { animation: tagPop 12s ease-in-out infinite; }
    @keyframes tagPop {
      0%, 6% { opacity: 0; transform: translateY(6px); }
      16%, 82% { opacity: 1; transform: translateY(0); }
      92%, 100% { opacity: 0; transform: translateY(6px); }
    }
  `;

  const body = `
    <text x="42" y="52" font-size="24" font-weight="700" fill="${theme.squares[4]}">${esc(proj.name)}</text>
    <circle cx="1110" cy="44" r="6" fill="${proj.languageColor || theme.squares[3]}"/>
    <text x="1126" y="49" font-size="15" font-weight="600" fill="${theme.text}">${esc(proj.language)}</text>
    <text x="42" y="88" font-size="16" fill="${theme.secondary}">${esc(proj.description)}</text>
    ${tagsSvg}
  `;
  return svgWrap(w, h, theme, styles, body);
}

function renderLinkCard(theme, link) {
  const w = 410, h = 88;
  const pathD = getIconPath(link.icon);
  const body = `
    <g transform="translate(34, 28) scale(1.33)">
      <path d="${pathD}" fill="${theme.squares[3]}"/>
    </g>
    <text x="86" y="44" font-size="18" font-weight="700" fill="${theme.text}">${esc(link.name)}</text>
    <text x="86" y="66" font-size="13" fill="${theme.secondary}">${esc(link.handle)}</text>
  `;
  return svgWrap(w, h, theme, "", body);
}

function renderFooter(theme) {
  const w = 1280, h = 110;
  let bar = "";
  const totalSq = 28;
  for (let i = 0; i < totalSq; i++) {
    const delay = (0.2 + i * 0.06).toFixed(2);
    bar += `<rect x="${310 + i * 22}" y="46" width="16" height="16" rx="3" fill="${theme.squares[0]}"/>`;
    bar += `<rect class="sq" style="animation-delay:${delay}s" x="${310 + i * 22}" y="46" width="16" height="16" rx="3" fill="${theme.squares[3]}"/>`;
  }
  const styles = `
    .sq { animation: barFill 12s ease-in-out infinite; }
    .done { animation: doneFade 12s ease-in-out infinite; }
    @keyframes barFill {
      0%, 5% { opacity: 0; }
      18%, 82% { opacity: 1; }
      92%, 100% { opacity: 0; }
    }
    @keyframes doneFade {
      0%, 24% { opacity: 0; }
      32%, 82% { opacity: 1; }
      92%, 100% { opacity: 0; }
    }
  `;
  const body = `
    <text x="42" y="60" font-size="16" font-weight="700" fill="${theme.text}">$ git push origin main</text>
    ${bar}
    <text class="done" x="1238" y="60" text-anchor="end" font-size="16" font-weight="600" fill="${theme.squares[4]}">Mọi thứ đã cập nhật</text>
  `;
  return svgWrap(w, h, theme, styles, body);
}

function pictureTag(name, alt, widthPct) {
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg">
  <img alt="${esc(alt)}" src="profile/cards/${name}-dark.svg" width="${widthPct}%">
</picture>`;
}

const avatarRaw = await getAvatarGrid();

for (const mode of ["light", "dark"]) {
  const theme = config.theme[mode];
  fs.writeFileSync(`${cardsDir}/header-${mode}.svg`, renderHeader(theme, mode, avatarRaw));
  fs.writeFileSync(`${cardsDir}/about-${mode}.svg`, renderAbout(theme));
  fs.writeFileSync(`${cardsDir}/stack-${mode}.svg`, renderStack(theme));
  fs.writeFileSync(`${cardsDir}/stats-${mode}.svg`, renderStats(theme));
  fs.writeFileSync(`${cardsDir}/languages-${mode}.svg`, renderLanguages(theme));
  fs.writeFileSync(`${cardsDir}/streak-${mode}.svg`, renderStreak(theme));
  fs.writeFileSync(`${cardsDir}/projects-header-${mode}.svg`, renderProjectsHeader(theme));
  config.projects.forEach((p, idx) => {
    fs.writeFileSync(`${cardsDir}/project-${idx}-${mode}.svg`, renderProjectCard(theme, p));
  });
  config.links.forEach((l, idx) => {
    fs.writeFileSync(`${cardsDir}/link-${idx}-${mode}.svg`, renderLinkCard(theme, l));
  });
  fs.writeFileSync(`${cardsDir}/footer-${mode}.svg`, renderFooter(theme));
}

const linksRow = config.links.map((l, idx) =>
  `<a href="${l.url}">${pictureTag(`link-${idx}`, l.name, 32)}</a>`
).join("\n");

const projectsBlock = config.projects.map((p, idx) =>
  `<a href="${p.url}">${pictureTag(`project-${idx}`, p.name, 100)}</a>`
).join("\n");

const readme = `<div align="center">

${pictureTag("header", `${config.name} header`, 100)}

${pictureTag("about", "About git log", 100)}

${pictureTag("stack", "Tech stack", 100)}

${pictureTag("stats", "GitHub stats", 49)}
${pictureTag("languages", "Top languages", 49)}

${pictureTag("streak", "Contribution streak", 100)}

${pictureTag("projects-header", "Featured project", 100)}

${projectsBlock}

${linksRow}

${pictureTag("footer", "git push origin main", 100)}

</div>
`;

fs.writeFileSync("README.md", readme);
console.log("Rendered all SVG cards and updated README.md!");
