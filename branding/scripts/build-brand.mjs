import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { openSync } from 'fontkit';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = JSON.parse(await fs.readFile(path.join(root, 'source/rascal.json'), 'utf8'));
const { colors, slogan } = source;
const write = (name, data) => fs.writeFile(path.join(root, name), data);
const svg = (w, h, body) => '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Rookery"><title>Rookery</title>'+body+'</svg>\n';
const group = (body, transform) => '<g transform="'+transform+'">'+body+'</g>';

function artwork(art, inverse = false, mono) {
  const fills = { ...colors, ...(inverse ? { ink: colors.cream, cream: colors.ink } : {}) };
  return group(art.layers.filter(layer => !mono || layer.role === 'ink').map(layer =>
    '<g fill="'+(mono ?? fills[layer.role])+'">'+layer.paths.map(p =>
      '<path d="'+p.d+'"'+(p.transform ? ' transform="'+p.transform+'"' : '')+'/>'
    ).join('')+'</g>'
  ).join(''), art.transform);
}
const mark = (inverse = false, mono) => artwork(source.mark, inverse, mono);
const word = (inverse = false, mono) => artwork(source.wordmark, inverse, mono);
const lockup = (inverse, mono) => group(mark(inverse, mono), 'translate(8 16)') + group(word(inverse, mono), 'translate(300 4) scale(.64)');
const stacked = (inverse, mono) => group(mark(inverse, mono), 'translate(122 16)') + group(word(inverse, mono), 'translate(22 300) scale(.456)');
const assets = {};
for (const [suffix, inverse, mono] of [
  ['', false, undefined], ['-light', true, undefined], ['-mono', false, 'currentColor'], ['-white', false, '#FFFFFF'],
]) {
  assets['logo'+suffix+'.svg'] = svg(960, 288, lockup(inverse, mono));
  assets['mark'+suffix+'.svg'] = svg(256, 256, mark(inverse, mono));
  assets['wordmark'+suffix+'.svg'] = svg(1000, source.wordmark.height, word(inverse, mono));
  assets['logo-stacked'+suffix+'.svg'] = svg(500, 520, stacked(inverse, mono));
  if (!mono) assets['mark-small'+suffix+'.svg'] = svg(256, 256, mark(inverse));
}
// App icons carry no background: a Coral contour with an Ink edge keeps Rascal legible on any surface.
function silhouette(fill, width) {
  const [ink] = source.mark.layers.find(layer => layer.role === 'ink').paths;
  const [cursor] = source.mark.layers.find(layer => layer.role === 'acid').paths;
  const outline = ink.d.split(/(?=M)/)[0];
  return group('<g fill="'+fill+'" stroke="'+fill+'" stroke-width="'+width+'" stroke-linejoin="round">'
    +'<path d="'+outline+'" transform="'+ink.transform+'"/><path d="'+cursor.d+'" transform="'+cursor.transform+'"/></g>', source.mark.transform);
}
async function outlinedIcon(contour) {
  const body = silhouette(colors.ink, contour * 1.5) + silhouette(colors.coral, contour) + mark();
  const probe = '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="-64 -64 384 384">'+body+'</svg>';
  const { info } = await sharp(Buffer.from(probe)).trim().toBuffer({ resolveWithObject: true });
  const unit = 384 / 1024, margin = 4;
  const [x, y, w, h] = [info.trimOffsetLeft, info.trimOffsetTop, info.width, info.height].map(v => Math.abs(v) * unit);
  const scale = (256 - 2 * margin) / Math.max(w, h);
  const [cx, cy] = [x - 64 + w / 2, y - 64 + h / 2];
  return svg(256, 256, group(body, 'translate(128 128) scale('+scale.toFixed(4)+') translate('+(-cx).toFixed(2)+' '+(-cy).toFixed(2)+')'));
}
assets['app-icon.svg'] = await outlinedIcon(100);
// The favicon gets a bolder contour so it still separates from the tab bar at 16 px.
assets['favicon.svg'] = await outlinedIcon(170);
const icon = () => assets['app-icon.svg'];
for (const [name, data] of Object.entries(assets)) await write(name, data);
for (const suffix of ['', '-light', '-mono', '-white']) {
  for (const name of ['logo', 'mark', 'wordmark', 'logo-stacked']) {
    await sharp(Buffer.from(assets[name+suffix+'.svg'])).resize(name === 'mark' ? 1024 : 1920).png().toFile(path.join(root, name+suffix+'.png'));
  }
}
for (const [name, size] of [['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512], ['icon-1024.png', 1024]]) {
  // iOS fills transparent touch icons with black anyway; Ink makes that explicit.
  const image = sharp(Buffer.from(icon())).resize(size, size);
  await (name === 'apple-touch-icon.png' ? image.flatten({ background: colors.ink }) : image).png().toFile(path.join(root, name));
}
const frames = [];
for (const size of [16, 32, 48, 256]) {
  const data = await sharp(Buffer.from(assets['favicon.svg'])).resize(size, size).png().toBuffer();
  frames.push({ size, data });
  if (size !== 256) await write('favicon-'+size+'.png', data);
}
const head = Buffer.alloc(6);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(frames.length, 4);
let offset = 6 + frames.length * 16;
const entries = frames.map(({ size, data }) => {
  const entry = Buffer.alloc(16);
  entry[0] = size === 256 ? 0 : size; entry[1] = entry[0];
  entry.writeUInt16LE(1, 4); entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(data.length, 8); entry.writeUInt32LE(offset, 12);
  offset += data.length;
  return entry;
});
await write('favicon.ico', Buffer.concat([head, ...entries, ...frames.map(frame => frame.data)]));
await write('colors.css', ':root {\n'+Object.entries(colors).map(([name, value]) => '  --rookery-'+name+': '+value+';').join('\n')+'\n}\n');
await write('colors.json', JSON.stringify(colors, null, 2)+'\n');
await write('site.webmanifest', JSON.stringify({
  name: 'Rookery', short_name: 'Rookery', description: slogan, start_url: '/', scope: '/', display: 'standalone',
  theme_color: colors.coral, background_color: colors.cream,
  icons: [192, 512].map(size => ({ src: 'icon-'+size+'.png', sizes: size+'x'+size, type: 'image/png', purpose: 'any' })),
}, null, 2)+'\n');

// Keep the campaign's printed texture; everyday logos remain genuine vector paths.
await fs.copyFile(path.join(root, 'source/rascal/banner.png'), path.join(root, 'banner.png'));
await sharp(path.join(root, 'banner.png')).resize({ width: 1920, withoutEnlargement: true }).webp({ quality: 88 }).toFile(path.join(root, 'banner.webp'));
const fontRoot = path.join(root, 'node_modules/@fontsource-variable');
const displayFont = openSync(path.join(fontRoot, 'bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2'));
function lettering(text, size) {
  const scale = size / displayFont.unitsPerEm;
  let offset = 0;
  const contours = [];
  for (const glyph of displayFont.layout(text).glyphs) {
    for (const { command, args } of glyph.path.commands) {
      const points = [];
      for (let i = 0; i < args.length; i += 2) points.push(Number((offset + args[i] * scale).toFixed(3)), Number((-args[i + 1] * scale).toFixed(3)));
      contours.push({ moveTo: 'M', lineTo: 'L', quadraticCurveTo: 'Q', bezierCurveTo: 'C', closePath: 'Z' }[command]+points.join(' '));
    }
    offset += glyph.advanceWidth * scale;
  }
  return '<path d="'+contours.join('')+'"/>';
}
const social = svg(1200, 630, '<rect width="1200" height="630" fill="'+colors.coral+'"/>'
  +group(mark(), 'translate(-100 -15) scale(2.45)')
  +group(word(), 'translate(510 80) scale(.64)')
  +'<g fill="'+colors.ink+'" transform="translate(540 450)">'+lettering('Put your chaos', 54)+'</g>'
  +'<g fill="'+colors.ink+'" transform="translate(540 516)">'+lettering('to work.', 54)+'</g>');
await sharp(Buffer.from(social)).png().toFile(path.join(root, 'social-card.png'));
const preview = svg(1440, 760,
  '<rect width="1440" height="760" fill="'+colors.cream+'"/><rect x="820" width="620" height="760" fill="'+colors.ink+'"/>'
  +group(lockup(false), 'translate(40 100) scale(.76)')
  +group(stacked(true), 'translate(875 50)')
  +[16, 24, 32, 48, 96].map((size, i) => group(mark(), 'translate('+(65+i*125)+' 450) scale('+size/256+')')).join('')
  +Object.values(colors).map((color, i) => '<rect x="'+(65+i*130)+'" y="655" width="108" height="36" rx="4" fill="'+color+'"/>').join(''));
await sharp(Buffer.from(preview)).png().toFile(path.join(root, 'preview.png'));
await fs.mkdir(path.join(root, 'fonts'), { recursive: true });
for (const family of ['geist', 'geist-mono', 'bricolage-grotesque']) {
  await fs.copyFile(path.join(fontRoot, family, 'files', family+'-latin-wght-normal.woff2'), path.join(root, 'fonts', family+'.woff2'));
  await fs.copyFile(path.join(fontRoot, family, 'LICENSE'), path.join(root, 'fonts', family+'-LICENSE.txt'));
}
const publicFiles = [...Object.keys(assets), 'favicon.ico', 'favicon-16.png', 'favicon-32.png', 'favicon-48.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'site.webmanifest', 'social-card.png'];
const publicRoot = path.join(root, '../packages/web/public');
const integrated = await fs.stat(path.join(root, '../packages/web/package.json')).then(() => true, () => false);
if (integrated) {
  await fs.mkdir(publicRoot, { recursive: true });
  for (const name of publicFiles) await fs.copyFile(path.join(root, name), path.join(publicRoot, name));
  const theme = await fs.readFile(path.join(root, '../packages/web/src/styles/index.css'), 'utf8');
  const light = theme.match(/\n:root \{([^}]+)\}/)[0];
  const dark = theme.match(/\n\.dark \{([^}]+)\}/)[0];
  await write('ui-tokens.css', "@import './colors.css';\n" + light + '\n' + dark + '\n');
}
console.log(JSON.stringify({ status: 'ok', identity: source.name, publicFiles: publicFiles.length }));
