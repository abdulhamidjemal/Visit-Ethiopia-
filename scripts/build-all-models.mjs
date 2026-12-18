import { buildLalibelaModel } from './build-lalibela.mjs';
import { buildAksumModel } from './build-aksum.mjs';
import { buildGondarModel } from './build-gondar.mjs';
import { buildHararModel } from './build-harar.mjs';
import { buildTiyaModel } from './build-tiya.mjs';

async function main() {
  console.log('Building all 5 Ethiopian historical GLB models...');
  await buildLalibelaModel();
  await buildAksumModel();
  await buildGondarModel();
  await buildHararModel();
  await buildTiyaModel();
  console.log('All 5 GLB assets compiled successfully.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
