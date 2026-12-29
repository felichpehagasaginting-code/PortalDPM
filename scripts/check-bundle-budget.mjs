import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const NEXT_DIR = path.resolve(process.cwd(), '.next');

const ROUTES_TO_CHECK = [
  { route: '/', manifestRel: 'server/app/page_client-reference-manifest.js', allowMotion: true, maxAppKb: 35 },
  { route: '/profil', manifestRel: 'server/app/profil/page_client-reference-manifest.js', allowMotion: true, maxAppKb: 35 },
  { route: '/regulasi', manifestRel: 'server/app/regulasi/page_client-reference-manifest.js', allowMotion: false, maxAppKb: 25 },
  { route: '/regulasi/prolegmas', manifestRel: 'server/app/regulasi/prolegmas/page_client-reference-manifest.js', allowMotion: false, maxAppKb: 25 },
  { route: '/regulasi/risalah', manifestRel: 'server/app/regulasi/risalah/page_client-reference-manifest.js', allowMotion: false, maxAppKb: 25 },
  { route: '/aspirasi', manifestRel: 'server/app/aspirasi/page_client-reference-manifest.js', allowMotion: false, maxAppKb: 25 },
  { route: '/rapor', manifestRel: 'server/app/rapor/page_client-reference-manifest.js', allowMotion: false, maxAppKb: 25 },
  { route: '/riset', manifestRel: 'server/app/riset/page_client-reference-manifest.js', allowMotion: false, maxAppKb: 25 },
  { route: '/agenda', manifestRel: 'server/app/agenda/page_client-reference-manifest.js', allowMotion: false, maxAppKb: 25 },
  { route: '/pemira', manifestRel: 'server/app/pemira/page_client-reference-manifest.js', allowMotion: false, maxAppKb: 25 },
];

function gzipSizeBytes(relChunkPath) {
  const clean = relChunkPath.replace(/^\/_next\//, '');
  const fullPath = path.join(NEXT_DIR, clean);
  if (!fs.existsSync(fullPath)) return 0;
  return zlib.gzipSync(fs.readFileSync(fullPath)).length;
}

const buildManifest = JSON.parse(
  fs.readFileSync(path.join(NEXT_DIR, 'build-manifest.json'), 'utf8'),
);
const sharedFiles = new Set([
  ...(buildManifest.polyfillFiles ?? []),
  ...(buildManifest.rootMainFiles ?? []),
]);

let sharedGzip = 0;
for (const f of sharedFiles) {
  sharedGzip += gzipSizeBytes(f);
}
console.log(`Shared Next.js + React runtime: ${(sharedGzip / 1024).toFixed(1)} KB gzip\n`);

let hasFailure = false;

for (const cfg of ROUTES_TO_CHECK) {
  const manifestPath = path.join(NEXT_DIR, cfg.manifestRel);
  if (!fs.existsSync(manifestPath)) {
    console.error(`[FAIL] Manifest missing for ${cfg.route}: ${cfg.manifestRel}`);
    hasFailure = true;
    continue;
  }

  const raw = fs.readFileSync(manifestPath, 'utf8');
  const appChunks = new Set();

  const entryMatch = raw.match(/"entryJSFiles":(\{.*?\})(?=,"edge|,"entryCSS|\};|\n|$)/);
  if (entryMatch) {
    const chunkMatches = entryMatch[1].match(/static\/chunks\/[^"]+\.js/g) ?? [];
    for (const c of chunkMatches) {
      if (!sharedFiles.has(c)) appChunks.add(c);
    }
  }

  let appGzip = 0;
  let containsMotion = false;
  for (const chunk of appChunks) {
    appGzip += gzipSizeBytes(chunk);
    const fullPath = path.join(NEXT_DIR, chunk.replace(/^\/_next\//, ''));
    if (fs.existsSync(fullPath)) {
      const content = fs.readFileSync(fullPath, 'utf8');
      if (/\bScrollTrigger\b|lenis-smooth/i.test(content)) {
        containsMotion = true;
      }
    }
  }

  if (!cfg.allowMotion && (containsMotion || /gsap|lenis/i.test(raw))) {
    console.error(`[FAIL] Work route ${cfg.route} unexpectedly references GSAP/Lenis!`);
    hasFailure = true;
  }

  const appKb = Math.round((appGzip / 1024) * 10) / 10;
  const totalKb = Math.round(((sharedGzip + appGzip) / 1024) * 10) / 10;
  if (appKb > cfg.maxAppKb) {
    console.error(`[FAIL] ${cfg.route}: app JS ${appKb} KB gzip exceeds ${cfg.maxAppKb} KB`);
    hasFailure = true;
  } else {
    console.log(
      `[OK] ${cfg.route.padEnd(22)} app=${appKb} KB gzip (max ${cfg.maxAppKb} KB) | total=${totalKb} KB gzip | motion=${cfg.allowMotion}`,
    );
  }
}

if (hasFailure) {
  process.exit(1);
}
