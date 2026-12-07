// Generates the social-preview image and the app icon so no binary assets live in the repo.
//   public/favicon.svg  ->  public/apple-touch-icon.png (180x180)
//   scripts/og.svg      ->  public/og.png (1200x630)
// Runs automatically before `npm run build` and `npm run dev`.
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const icon = await readFile(join(root, 'public/favicon.svg'));
await sharp(icon, { density: 384 }).resize(180, 180).png().toFile(join(root, 'public/apple-touch-icon.png'));

const og = await readFile(join(root, 'scripts/og.svg'));
await sharp(og).png({ compressionLevel: 9 }).toFile(join(root, 'public/og.png'));

console.log('assets: apple-touch-icon.png, og.png');
