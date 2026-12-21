const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const LINEAR_DIR = path.join(ROOT, 'assets', 'icons', 'linear');
const SOLID_DIR = path.join(ROOT, 'assets', 'icons', 'solid');
const OUT_FILE = path.join(ROOT, 'src', 'components', 'iconMap.js');

const PROTECTED = new Set(['none', 'currentcolor', 'white', '#fff', '#ffffff', 'transparent']);
const COLOR_RE = /^(#[0-9a-f]{3,8}|rgb\(.+\)|hsla?\(.+\)|[a-z]+)$/i;

const replaceColors = (content) => {
  let changed = 0;
  const out = content.replace(/(stroke|fill)=("([^"]*)"|'([^']*)')/g, (m, attr, _q, dq, sq) => {
    const val = (dq !== undefined ? dq : sq).trim();
    if (PROTECTED.has(val.toLowerCase())) return m;
    if (COLOR_RE.test(val)) {
      changed += 1;
      return `${attr}="currentColor"`;
    }
    return m;
  });
  return { out, changed };
};

const scan = (dir) => {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.svg')).sort();
};

const checkLeftovers = (content) => {
  const hits = content.match(/(stroke|fill)="(#(?!fff|ffffff)[0-9a-f]{3,8}|black|[a-z]*black[a-z]*)"/gi);
  return hits ? [...new Set(hits)] : [];
};

const main = () => {
  fs.mkdirSync(LINEAR_DIR, { recursive: true });
  fs.mkdirSync(SOLID_DIR, { recursive: true });

  const report = { normalized: [], leftovers: {}, missingCounterpart: [] };
  for (const [dir] of [[LINEAR_DIR], [SOLID_DIR]]) {
    for (const file of scan(dir)) {
      const full = path.join(dir, file);
      const raw = fs.readFileSync(full, 'utf8');
      const { out, changed } = replaceColors(raw);
      if (changed > 0) {
        fs.writeFileSync(full, out);
        report.normalized.push(`${path.basename(dir)}/${file} (${changed})`);
      }
      const left = checkLeftovers(out);
      if (left.length > 0) report.leftovers[`${path.basename(dir)}/${file}`] = left;
    }
  }

  const linear = scan(LINEAR_DIR).map((f) => f.slice(0, -4));
  const solid = scan(SOLID_DIR).map((f) => f.slice(0, -4));
  const linearSet = new Set(linear);
  const solidSet = new Set(solid);
  for (const n of linear) if (!solidSet.has(n)) report.missingCounterpart.push(`solid/${n}.svg`);
  for (const n of solid) if (!linearSet.has(n)) report.missingCounterpart.push(`linear/${n}.svg`);

  const seen = new Set();
  for (const n of [...linear, ...solid]) {
    const k = n.toLowerCase();
    if (seen.has(k)) console.warn(`[icons] doublon insensible a la casse : "${n}"`);
    seen.add(k);
  }

  const entry = (names, sub) =>
    names.map((n) => `  ${JSON.stringify(n)}: require('../../assets/icons/${sub}/${n}.svg'),`).join('\n');

  const generated = `// GENERE AUTOMATIQUEMENT — ne pas modifier.
// Source : assets/icons/linear + assets/icons/solid
// Regenerer avec : npm run icons
export const linearIcons = {
${entry(linear, 'linear')}
};

export const solidIcons = {
${entry(solid, 'solid')}
};

export const iconCounts = { linear: ${linear.length}, solid: ${solid.length} };
`;
  fs.writeFileSync(OUT_FILE, generated);

  console.log(`[icons] linear: ${linear.length}, solid: ${solid.length} -> src/components/iconMap.js`);
  if (report.normalized.length > 0) {
    console.log(`[icons] normalises vers currentColor (${report.normalized.length}) :`);
    report.normalized.slice(0, 20).forEach((l) => console.log(`  - ${l}`));
    if (report.normalized.length > 20) console.log(`  ... +${report.normalized.length - 20}`);
  }
  const leftKeys = Object.keys(report.leftovers);
  if (leftKeys.length > 0) {
    console.warn('[icons] couleurs codées en dur restantes :');
    leftKeys.slice(0, 20).forEach((k) => console.warn(`  - ${k}: ${report.leftovers[k].join(', ')}`));
  }
  if (report.missingCounterpart.length > 0 && linear.length + solid.length > 0) {
    console.log(`[icons] sans equivalent dans l'autre style (${report.missingCounterpart.length}) :`);
    report.missingCounterpart.slice(0, 20).forEach((l) => console.log(`  - ${l}`));
  }
  if (linear.length + solid.length === 0) {
    console.log('[icons] dossiers vides : deposez vos SVG Iconixto dans assets/icons/linear et assets/icons/solid puis relancez.');
  }
};

main();
