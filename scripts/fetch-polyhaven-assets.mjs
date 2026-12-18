import fs from 'node:fs/promises';
import path from 'node:path';

const CACHE_DIR = path.resolve('.cache/polyhaven');
const HDRI_DIR = path.resolve('public/hdris');

const TEXTURE_IDS = [
  'red_sandstone_wall',
  'red_laterite_soil_stones',
  'cliff_side',
  'granite_wall',
  'aerial_ground_rock',
  'medieval_blocks_03',
  'rustic_stone_wall_02',
  'aerial_grass_rock',
  'coral_stone_wall',
  'clay_plaster',
  'weathered_brown_planks',
  'dark_rock_02',
];

const HDRI_ASSETS = [
  { id: 'aarfontein_dawn', out: 'highland-dawn.hdr' },
  { id: 'drakensberg_solitary_mountain_puresky', out: 'mountain-puresky.hdr' },
  { id: 'bambanani_sunset', out: 'african-sunset.hdr' },
];

async function downloadFile(url, destPath) {
  try {
    const stat = await fs.stat(destPath);
    if (stat.size > 0) return false;
  } catch {
    // file missing, proceed to download
  }
  await fs.mkdir(path.dirname(destPath), { recursive: true });
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} fetching ${url}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  await fs.writeFile(destPath, buffer);
  return true;
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} fetching ${url}`);
  }
  return response.json();
}

async function main() {
  console.log('Fetching Poly Haven CC0 PBR texture sets (1k JPG)...');

  for (const texId of TEXTURE_IDS) {
    const manifest = await fetchJson(`https://api.polyhaven.com/files/${texId}`);
    const targetDir = path.join(CACHE_DIR, 'textures', texId);

    const channels = [
      { key: 'Diffuse', file: 'diff.jpg' },
      { key: 'nor_gl', file: 'nor_gl.jpg' },
      { key: 'Rough', file: 'rough.jpg' },
      { key: 'AO', file: 'ao.jpg' },
    ];

    for (const ch of channels) {
      const url = manifest?.[ch.key]?.['1k']?.jpg?.url;
      if (url) {
        const downloaded = await downloadFile(url, path.join(targetDir, ch.file));
        if (downloaded) console.log(`  + ${texId}/${ch.file}`);
      }
    }
  }

  console.log('Fetching Poly Haven CC0 1k HDRIs...');
  for (const hdri of HDRI_ASSETS) {
    const manifest = await fetchJson(`https://api.polyhaven.com/files/${hdri.id}`);
    const url = manifest?.hdri?.['1k']?.hdr?.url;
    if (!url) throw new Error(`Missing 1k HDR for ${hdri.id}`);
    const downloaded = await downloadFile(url, path.join(HDRI_DIR, hdri.out));
    if (downloaded) console.log(`  + public/hdris/${hdri.out}`);
  }

  console.log('Poly Haven CC0 assets ready.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
