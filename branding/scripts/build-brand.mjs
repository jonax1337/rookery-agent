import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = JSON.parse(await fs.readFile(path.join(root, 'source/riso.json'), 'utf8'));
const { colors, slogan } = source;
const artColors = { ...colors, ...source.markColors };
const write = (name, data) => fs.writeFile(path.join(root, name), data);
const svg = (w, h, body, defs = '') => '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Rookery"><title>Rookery</title>'+(defs ? '<defs>'+defs+'</defs>' : '')+body+'</svg>\n';
const group = (body, transform) => '<g transform="'+transform+'">'+body+'</g>';
const paths = layer => layer.paths.map(p => '<path d="'+p.d+'"'+(p.transform ? ' transform="'+p.transform+'"' : '')+'/>').join('');
const layer = (art, role) => art.layers.find(l => l.role === role);
const artScale = art => Number(art.transform.match(/scale\(([\d.]+)\)/)[1]);
/** Lowest alpha the image generator gives a pixel it means to be opaque. */
const GENERATOR_OPAQUE_ALPHA = 248;

/** The rook in its own colours, exactly as the approved master draws it. */
function colored(art) {
  return group(art.layers.map(l => '<g fill="'+artColors[l.role === 'silhouette' ? 'ink' : l.role]+'">'+paths(l)+'</g>').join(''), art.transform);
}
/**
 * For dark grounds the rook keeps its colours and gets a paper sticker edge,
 * the way the riso sticker sheet cuts it: an ink-on-ink head would vanish.
 */
function stickered(art, width = 14) {
  const stroke = (width / artScale(art)).toFixed(2);
  return group('<g fill="'+colors.paper+'" stroke="'+colors.paper+'" stroke-width="'+stroke+'" stroke-linejoin="round">'+paths(layer(art, 'silhouette'))+'</g>', art.transform) + colored(art);
}
/** One colour: the silhouette with the face patch and the eye knocked out through a mask, the pupil left standing. */
function single(art, id, fill) {
  const holes = ['face', 'white'].filter(role => layer(art, role)).map(role => '<g fill="#000">'+paths(layer(art, role))+'</g>').join('');
  const pupils = '<g fill="#fff">'+paths(layer(art, 'ink'))+'</g>';
  const mask = '<mask id="'+id+'" maskUnits="userSpaceOnUse" x="0" y="0" width="256" height="256">'+group('<g fill="#fff">'+paths(layer(art, 'silhouette'))+'</g>'+holes+pupils, art.transform)+'</mask>';
  return { defs: mask, body: '<rect width="256" height="256" fill="'+fill+'" mask="url(#'+id+')"/>' };
}
function markArt(art, variant, id) {
  if (variant === '') return { defs: '', body: colored(art) };
  if (variant === '-light') return { defs: '', body: stickered(art) };
  return single(art, id, variant === '-mono' ? 'currentColor' : '#FFFFFF');
}
const wordFill = { '': colors.ink, '-light': colors.paper, '-mono': 'currentColor', '-white': '#FFFFFF' };
const word = variant => group('<g fill="'+wordFill[variant]+'">'+paths(source.wordmark.layers[0])+'</g>', source.wordmark.transform);
const W = source.wordmark;

const assets = {};
for (const variant of ['', '-light', '-mono', '-white']) {
  const mark = markArt(source.mark, variant, 'rook-mark');
  const small = markArt(source.markSmall, variant, 'rook-small');
  // Lockups: the 256-unit mark beside or above the outlined wordmark, with room for the sticker edge.
  const lockupWidth = 296 + W.width + 8, lockupHeight = 288;
  assets['logo'+variant+'.svg'] = svg(lockupWidth, lockupHeight, group(mark.body, 'translate(16 16)') + group(word(variant), 'translate(296 '+((lockupHeight - W.height) / 2 + 8).toFixed(1)+')'), mark.defs);
  const stackWidth = W.width + 16, stackHeight = 290 + W.height;
  assets['logo-stacked'+variant+'.svg'] = svg(stackWidth, stackHeight, group(mark.body, 'translate('+((stackWidth - 256) / 2)+' 16)') + group(word(variant), 'translate(8 282)'), mark.defs);
  assets['mark'+variant+'.svg'] = svg(256, 256, mark.body, mark.defs);
  assets['mark-small'+variant+'.svg'] = svg(256, 256, small.body, small.defs);
  assets['wordmark'+variant+'.svg'] = svg(W.width, W.height, word(variant));
}
/** App icons sit on a sunflower tile, like the riso app icon: it reads on light, dark and coloured surfaces. */
const tile = (art, inset, radius) => svg(256, 256, '<rect width="256" height="256" rx="'+radius+'" fill="'+colors.sun+'"/>' + group(colored(art), 'translate('+inset+' '+inset+') scale('+((256 - 2 * inset) / 256).toFixed(4)+')'));
assets['app-icon.svg'] = tile(source.mark, 22, 56);
// The favicon uses the four-shape cut and fills more of its tile, so it survives 16 px.
assets['favicon.svg'] = tile(source.markSmall, 10, 48);
for (const [name, data] of Object.entries(assets)) await write(name, data);

for (const variant of ['', '-light', '-mono', '-white']) {
  for (const name of ['logo', 'mark', 'wordmark', 'logo-stacked']) {
    // Mono SVGs inherit currentColor, which a rasteriser resolves to black; their PNGs are set in ink.
    const document = variant === '-mono' ? assets[name+variant+'.svg'].replaceAll('currentColor', colors.ink) : assets[name+variant+'.svg'];
    await sharp(Buffer.from(document)).resize(name === 'mark' ? 1024 : 1920).png().toFile(path.join(root, name+variant+'.png'));
  }
}
const fullBleed = svg(256, 256, '<rect width="256" height="256" fill="'+colors.sun+'"/>' + group(colored(source.mark), 'translate(26 26) scale(.797)'));
for (const [name, size] of [['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512], ['icon-1024.png', 1024]]) {
  // iOS rounds and masks the touch icon itself, so it gets the full-bleed tile.
  await sharp(Buffer.from(name === 'apple-touch-icon.png' ? fullBleed : assets['app-icon.svg'])).resize(size, size).png().toFile(path.join(root, name));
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
  theme_color: colors.paper, background_color: colors.paper,
  icons: [192, 512].map(size => ({ src: 'icon-'+size+'.png', sizes: size+'x'+size, type: 'image/png', purpose: 'any' })),
}, null, 2)+'\n');

// Campaign artwork keeps its printed riso texture; everyday logos stay genuine vector paths.
await fs.copyFile(path.join(root, 'source/riso/banner.png'), path.join(root, 'banner.png'));
await sharp(path.join(root, 'banner.png')).resize({ width: 1920, withoutEnlargement: true }).webp({ quality: 88 }).toFile(path.join(root, 'banner.webp'));
const bannerStrip = await sharp(path.join(root, 'banner.png')).resize(1200, 400).toBuffer();
// The printed paper is a shade warmer than the flat Paper token; fill the card with the banner's own
// paper, sampled from the empty band above the wordmark, so the strip has no visible edge.
const paperBand = await sharp(bannerStrip).extract({ left: 560, top: 0, width: 600, height: 24 }).toBuffer();
const { channels: bannerPaper } = await sharp(paperBand).stats();
const cardGround = { r: Math.round(bannerPaper[0].mean), g: Math.round(bannerPaper[1].mean), b: Math.round(bannerPaper[2].mean) };
await sharp({ create: { width: 1200, height: 630, channels: 3, background: cardGround } })
  // A 256-colour palette keeps the print grain and brings the card from about 950 KB to about a third.
  .composite([{ input: bannerStrip, left: 0, top: 115 }]).png({ palette: true, quality: 90, compressionLevel: 9, dither: 0.6 }).toFile(path.join(root, 'social-card.png'));

/**
 * Lifts the riso spot illustrations off their paper.
 *
 * Only paper that touches the edge of a vignette becomes transparent - a flood
 * fill rather than a colour key - because the rook's bare face patch and the
 * blank clipboard are paper-coloured too and must stay opaque.
 */
async function liftOffPaper(input, region) {
  const { data, info } = await sharp(input).extract(region).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const at = (x, y) => (y * width + x) * 3;
  const border = [];
  for (let x = 0; x < width; x += 4) border.push(at(x, 0), at(x, height - 1));
  for (let y = 0; y < height; y += 4) border.push(at(0, y), at(width - 1, y));
  const paper = [0, 1, 2].map(c => border.map(i => data[i + c]).sort((a, b) => a - b)[border.length >> 1]);
  const distance = i => Math.hypot(data[i] - paper[0], data[i + 1] - paper[1], data[i + 2] - paper[2]);
  const [solid, clear] = [44, 22];
  const alpha = new Uint8Array(width * height).fill(255);
  const queue = [];
  const visit = (x, y) => {
    const p = y * width + x;
    if (alpha[p] !== 255) return;
    const d = distance(p * 3);
    if (d >= solid) return;
    alpha[p] = d <= clear ? 0 : Math.round(255 * (d - clear) / (solid - clear));
    if (alpha[p] === 255) alpha[p] = 254;
    queue.push(p);
  };
  for (let x = 0; x < width; x++) { visit(x, 0); visit(x, height - 1); }
  for (let y = 0; y < height; y++) { visit(0, y); visit(width - 1, y); }
  while (queue.length) {
    const p = queue.pop();
    const x = p % width, y = (p - x) / width;
    if (alpha[p] > 0) continue;
    if (x > 0) visit(x - 1, y);
    if (x < width - 1) visit(x + 1, y);
    if (y > 0) visit(x, y - 1);
    if (y < height - 1) visit(x, y + 1);
  }
  const rgba = Buffer.alloc(width * height * 4);
  for (let p = 0; p < width * height; p++) {
    rgba[p * 4] = data[p * 3]; rgba[p * 4 + 1] = data[p * 3 + 1]; rgba[p * 4 + 2] = data[p * 3 + 2];
    rgba[p * 4 + 3] = alpha[p] === 254 ? 255 : alpha[p];
  }
  return sharp(rgba, { raw: { width, height, channels: 4 } }).trim({ threshold: 0 });
}
const illustrations = ['idle', 'schedule', 'memory', 'tangled', 'offline', 'done'];
const spots = path.join(root, 'source/riso/spots.png');
const sheet = await sharp(spots).metadata();
const [cellW, cellH] = [Math.floor(sheet.width / 3), Math.floor(sheet.height / 2)];
await fs.mkdir(path.join(root, 'illustrations'), { recursive: true });
for (const [index, name] of illustrations.entries()) {
  const region = { left: (index % 3) * cellW + 6, top: Math.floor(index / 3) * cellH + 6, width: cellW - 12, height: cellH - 12 };
  const lifted = await (await liftOffPaper(spots, region)).png().toBuffer();
  await sharp(lifted).resize({ width: 360, height: 360, fit: 'inside' }).webp({ quality: 86, alphaQuality: 90 }).toFile(path.join(root, 'illustrations', name+'.webp'));
}
await (await solidified(path.join(root, 'source/riso/mascot-peek.png'))).trim({ threshold: 0 }).resize({ width: 320, height: 320, fit: 'inside' }).webp({ quality: 86, alphaQuality: 90 }).toFile(path.join(root, 'illustrations', 'mascot-peek.webp'));

/** The six crew portraits along the bottom of source/riso/crew.png: name and horizontal centre. */
const crew = [['reader', 148], ['writer', 379], ['researcher', 610], ['planner', 837], ['builder', 1068], ['support', 1299]];
const CREW_CENTER_Y = 825;
/** A little inside the printed circle, so its rough edge and the props poking out stay off the avatar. */
const CREW_RADIUS = 108;
/** Twice the largest size the app shows an agent avatar at (40 px, Avatar size lg). */
const AVATAR_SIZE = 80;
const crewSheet = path.join(root, 'source/riso/crew.png');
const crewMask = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+CREW_RADIUS * 2+'" height="'+CREW_RADIUS * 2+'"><circle cx="'+CREW_RADIUS+'" cy="'+CREW_RADIUS+'" r="'+CREW_RADIUS+'"/></svg>');
await fs.mkdir(path.join(root, 'illustrations/agents'), { recursive: true });
for (const [name, centerX] of crew) {
  const portrait = await sharp(crewSheet).extract({ left: centerX - CREW_RADIUS, top: CREW_CENTER_Y - CREW_RADIUS, width: CREW_RADIUS * 2, height: CREW_RADIUS * 2 })
    .ensureAlpha().composite([{ input: crewMask, blend: 'dest-in' }]).png().toBuffer();
  await sharp(portrait).resize(AVATAR_SIZE, AVATAR_SIZE).webp({ quality: 88, alphaQuality: 90 }).toFile(path.join(root, 'illustrations/agents', name+'.webp'));
}

/**
 * The image generator leaves its "opaque" pixels at alpha 249-253, which lets a dark ground
 * show through the feathers. Stretch alpha so that band becomes solid; soft edges stay soft.
 */
async function solidified(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 3; i < data.length; i += 4) data[i] = Math.min(255, Math.round(data[i] * 255 / GENERATOR_OPAQUE_ALPHA));
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } });
}

const preview = svg(1440, 760,
  '<rect width="1440" height="760" fill="'+colors.paper+'"/><rect x="820" width="620" height="760" fill="'+colors.ink+'"/>'
  +group(stripDocument(assets['logo.svg']), 'translate(40 90) scale(.66)')
  +group(stripDocument(assets['logo-stacked-light.svg']), 'translate(880 70) scale(.62)')
  +[16, 24, 32, 48, 96].map((size, i) => group(colored(size < 40 ? source.markSmall : source.mark), 'translate('+(65+i*125)+' 450) scale('+size/256+')')).join('')
  +Object.values(colors).map((color, i) => '<rect x="'+(65+i*125)+'" y="655" width="104" height="36" rx="4" fill="'+color+'" stroke="'+colors.ink+'" stroke-opacity=".15"/>').join(''));
function stripDocument(document) {
  return document.replace(/^[\s\S]*?<title>Rookery<\/title>/, '').replace(/<\/svg>\s*$/, '');
}
await sharp(Buffer.from(preview)).png().toFile(path.join(root, 'preview.png'));

const fontRoot = path.join(root, 'node_modules/@fontsource-variable');
await fs.mkdir(path.join(root, 'fonts'), { recursive: true });
for (const [family, file] of [['fraunces', 'fraunces-latin-full-normal.woff2'], ['geist', 'geist-latin-wght-normal.woff2'], ['geist-mono', 'geist-mono-latin-wght-normal.woff2']]) {
  await fs.copyFile(path.join(fontRoot, family, 'files', file), path.join(root, 'fonts', family+'.woff2'));
  await fs.copyFile(path.join(fontRoot, family, 'LICENSE'), path.join(root, 'fonts', family+'-LICENSE.txt'));
}
const publicFiles = [...Object.keys(assets), 'favicon.ico', 'favicon-16.png', 'favicon-32.png', 'favicon-48.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'site.webmanifest', 'social-card.png',
  ...[...illustrations, 'mascot-peek'].map(name => 'illustrations/'+name+'.webp'), ...crew.map(([name]) => 'illustrations/agents/'+name+'.webp')];
const publicRoot = path.join(root, '../packages/web/public');
const integrated = await fs.stat(path.join(root, '../packages/web/package.json')).then(() => true, () => false);
if (integrated) {
  await fs.mkdir(path.join(publicRoot, 'illustrations/agents'), { recursive: true });
  for (const name of publicFiles) await fs.copyFile(path.join(root, name), path.join(publicRoot, name));
  const theme = await fs.readFile(path.join(root, '../packages/web/src/styles/index.css'), 'utf8');
  const light = theme.match(/\n:root \{([^}]+)\}/)[0];
  const dark = theme.match(/\n\.dark \{([^}]+)\}/)[0];
  await write('ui-tokens.css', "@import './colors.css';\n" + light + '\n' + dark + '\n');
}
console.log(JSON.stringify({ status: 'ok', identity: source.name, publicFiles: publicFiles.length }));
