import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const source = path.join(root, 'www', 'assets', 'icons', 'icon-512.png');
const res = path.join(root, 'android', 'app', 'src', 'main', 'res');
const background = '#9b385c';

const sizes = {
  mdpi: 48,
  hdpi: 72,
  xhdpi: 96,
  xxhdpi: 144,
  xxxhdpi: 192
};

for (const [density, size] of Object.entries(sizes)) {
  const dir = path.join(res, `mipmap-${density}`);
  await mkdir(dir, { recursive: true });
  const output = await sharp(source)
    .resize(size, size, { fit: 'cover' })
    .png()
    .toBuffer();

  await writeFile(path.join(dir, 'ic_launcher.png'), output);
  await writeFile(path.join(dir, 'ic_launcher_round.png'), output);
}

const drawableDir = path.join(res, 'drawable-nodpi');
await mkdir(drawableDir, { recursive: true });
const foreground = await sharp(source)
  .resize(360, 360, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .extend({
    top: 76,
    bottom: 76,
    left: 76,
    right: 76,
    background: { r: 0, g: 0, b: 0, alpha: 0 }
  })
  .png()
  .toBuffer();
await writeFile(path.join(drawableDir, 'ic_launcher_foreground.png'), foreground);

const adaptiveDir = path.join(res, 'mipmap-anydpi-v26');
await mkdir(adaptiveDir, { recursive: true });
const adaptive = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>
`;
await writeFile(path.join(adaptiveDir, 'ic_launcher.xml'), adaptive);
await writeFile(path.join(adaptiveDir, 'ic_launcher_round.xml'), adaptive);

const valuesDir = path.join(res, 'values');
await mkdir(valuesDir, { recursive: true });
await writeFile(path.join(valuesDir, 'ic_launcher_background.xml'), `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">${background}</color>
</resources>
`);

console.log('Iconos Android generados: mipmap legacy, adaptive y round.');
