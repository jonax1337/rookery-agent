// Outlines a word in a static font instance and prints it as one SVG path, for vectorize.py.
import { openSync } from 'fontkit';

const [fontPath, text] = process.argv.slice(2);
const font = openSync(fontPath);
const size = 200;
const scale = size / font.unitsPerEm;
const run = font.layout(text);
const margin = 12;
let x = margin;
const contours = [];
let top = Infinity, bottom = -Infinity;
run.glyphs.forEach((glyph, index) => {
  const box = glyph.bbox;
  top = Math.min(top, -box.maxY * scale);
  bottom = Math.max(bottom, -box.minY * scale);
  contours.push(glyph.path.scale(scale, -scale).translate(x, 0).toSVG());
  x += run.positions[index].xAdvance * scale;
});
const width = Math.ceil(x + margin);
const height = Math.ceil(bottom - top + 2 * margin);
const shift = (margin - top).toFixed(3);
console.log(JSON.stringify({ width, height, transform: 'translate(0 ' + shift + ')', layers: [{ role: 'ink', paths: [{ d: contours.join('') }] }] }));
