import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { SOUND_CUES } from '../public/sound-cues.js';
import { STARTER_CARDS } from '../src/starter-v07.js';
import { EXPANSION_09 } from '../src/seed.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const requireFile = file => {
  if (!fs.statSync(path.join(root, file), { throwIfNoEntry: false })?.isFile()) {
    throw new Error('Missing required release file: ' + file);
  }
};
const pkg = JSON.parse(read('package.json'));
const config = JSON.parse(read('wrangler.jsonc'));
const version = pkg.version;
if (!read('public/index.html').includes('HEXXAN / PLAYTEST ' + version + '</span>')) {
  throw new Error('Frontend version does not match package.json');
}
if (config.main !== 'src/worker.js' || config.assets?.directory !== './public') {
  throw new Error('Wrangler must deploy src/worker.js and public/');
}

const required = [
  'public/index.html','public/atelier.html','public/app.js','public/arena.js','public/card-type.js','public/ritual-overhaul.css',
  'public/battle.js','public/duel-fx.js','public/rules.js',
  'public/style.css','public/fonts.css','public/visual.css','public/combat.css',
  'public/assets/card-back.png','public/assets/playmat.webp',
  'public/assets/frame.webp','public/assets/familiar.webp','public/assets/ritual.webp',
  'src/worker.js','src/seed.js','src/starter-v07.js','src/music.js','src/card-update.js',
  'public/music.js','public/admin-music.js','public/keywords.js','public/expansion-0110.css',
  'public/assets/music/normal-battle.mp3','public/assets/sfx/phase-slide.mp3','public/assets/sfx/breach-alarm.mp3','public/assets/sfx/sealed-roar.mp3','public/assets/sfx/incarnation-rise.mp3'
];
for (const file of ['public/room-sync.js','public/room-sync.css']) requireFile(file);
for (const file of required) requireFile(file);
for (const file of new Set(Object.values(SOUND_CUES).flatMap(c=>c.files))) requireFile('public/assets/sfx/'+file+'.mp3');
if (!read('src/worker.js').includes('./starter-v07.js')) {
  throw new Error('Worker is missing Covenant starter integration');
}

function checkAsset(value) {
  if (typeof value === 'string' && value.startsWith('/assets/')) {
    requireFile('public' + value);
  } else if (value && typeof value === 'object') {
    for (const child of Object.values(value)) checkAsset(child);
  }
}
checkAsset(STARTER_CARDS);
checkAsset(EXPANSION_09);
for(let n=1;n<=47;n++)requireFile(`public/assets/expansion-09/sigils/claymore_${String(n).padStart(2,"0")}.png`);

for (const dir of ['public', 'src']) {
  for (const entry of fs.readdirSync(path.join(root, dir))) {
    if (!entry.endsWith('.js')) continue;
    const file = dir + '/' + entry;
    const result = spawnSync(process.execPath, ['--check', path.join(root, file)], { stdio: 'inherit' });
    if (result.status !== 0) throw new Error('JavaScript syntax error: ' + file);
    for (const match of read(file).matchAll(/(?:from\s*|import\s*)['"](\.[^'"]+)['"]/g)) {
      requireFile(path.normalize(path.join(dir, match[1].split('?')[0])));
    }
  }
}

for (const file of ['public/index.html','public/atelier.html','public/fonts.css','public/style.css','public/combat.css','public/visual.css']) {
  for (const match of read(file).matchAll(/(?:src\s*=\s*|href\s*=\s*|url\(\s*)['"]?(\/(?:assets\/)?[a-zA-Z0-9_./-]+\.(?:css|js|webp|png|ttf|mp3))\b/g)) {
    requireFile('public' + match[1]);
  }
}
console.log('HEXXAN ' + pkg.version + ' RELEASE VERIFIED');
console.log('Worker: src/worker.js | Static assets: public/');
