# Rookery / Riso

**Your crew is in.**

Riso is Rookery's identity: a real rook, drawn like a two-colour risograph print. Blue-black feathers, the pale bare patch at the base of a long grey beak, a bright round eye. Clever, calm and curious: the colleague who has already started. The wordmark is Fraunces at its softest, set heavy.

Open [brand-guide.html](brand-guide.html) for the visual guidelines and asset downloads.

## Palette

| Color | Hex | Role |
| --- | --- | --- |
| Paper | #F3EBDD | Light ground, sticker edge on dark grounds |
| Ink | #1E2340 | Line, text, dark surfaces |
| Blue | #3255A4 | Light-theme actions, the rook's sheen |
| Sunflower | #F2C14E | App icon, current page, dark-theme actions |
| Teal | #5FA8A0 | Third ink, terminal highlights |
| White | #FFFFFF | The eye, single-colour artwork |

The mark also uses a pale face patch (#E6DFD2) and a grey beak (#8A8F9E); neither is an interface colour. The light theme hovers with a pale Sunflower wash (#F5DD9C) so the full yellow stays special to the current page; the dark theme sits on a deeper ink (#181B2F) with Paper text and Sunflower actions. Error, warning and chart colours keep their functional meanings. The main text and control pairs of both themes are checked by the brand verification script.

## Logos

All SVG logos contain editable vector paths: no embedded bitmaps, live text, external fonts, gradients or filters. The mark has traced colour layers over an ink silhouette; the wordmark is Fraunces (wght 900, SOFT 100, WONK 1, opsz 144) converted to outlines.

- Horizontal: logo.svg and logo.png.
- Dark grounds: logo-light.svg and logo-light.png. The rook keeps its colours and gets a paper sticker edge; the wordmark turns Paper.
- Stacked: logo-stacked.svg and logo-stacked-light.svg, with matching PNGs.
- Separate mark and wordmark: mark.svg and wordmark.svg, with dark-ground cuts and PNGs.
- Single colour: -mono.svg in Ink, -white.svg in white, with the face patch and eye cut out. Matching PNGs are included.
- Small mark: mark-small.svg and mark-small-light.svg, a four-shape cut (silhouette, face, beak, eye) for 16 to 32 px.
- App and browser: app-icon.svg (full mark on a Sunflower tile), favicon.svg (small mark on the tile), favicon.ico, PNG favicons, Apple touch icon (full-bleed tile) and 192/512/1024 px icons.

Keep at least one eighth of the mark's width clear around it. Use the horizontal logo at 160 px or wider, the wordmark at 120 px or wider, and the full mark at 32 px or larger; below that, use the small mark. Do not recolour, mirror, stretch or add effects to the rook.

## Mascot and illustrations

source/riso/mascot-sheet.png is the model sheet: four views and five expressions. Every new drawing starts from it. The rook is never grumpy and never holds anything in its beak.

The kit ships six spot illustrations for empty states (illustrations/idle, schedule, memory, tangled, offline, done) and the welcome rook (illustrations/mascot-peek). They are cut from source/riso/spots.png and source/riso/mascot-peek.png: only paper connected to the edge becomes transparent, so the face patch and the props stay opaque on dark grounds.

Agents wear one of six crew portraits (illustrations/agents: reader, writer, researcher, planner, builder, support), cut as circles from source/riso/crew.png. The app picks one from the agent's id, so an agent keeps its face.

## Campaign artwork

banner.png is the 2172 × 724 README artwork: the rook on a branch before a Sunflower sun, the wordmark and the slogan. banner.webp is the lighter web export. social-card.png is a 1200 × 630 sharing image with the banner set on paper. Grain and misregistration belong to illustrations and campaign artwork; marks and logos use clean contours.

## Typography and voice

Fraunces (soft, heavy) for the wordmark and headings, Geist for reading and controls, Geist Mono for code and numbers. The web app bundles these fonts locally; the kit includes WOFF2 copies with their SIL Open Font Licenses.

Speak like a good colleague: calm, clear, a little warm. Actions stay plain: New conversation, Create task, Try again. The rook may say hello in a welcome; failures say what went wrong and what to do next.

## Authoring and verification

From the repository root, install workspace dependencies with npm ci and branding dependencies with npm ci --prefix branding. Then:

```powershell
npm run build --prefix branding
npm test --prefix branding
npm run build -w @rookery/web
```

source/riso.json holds the vector contours of the mark, the small mark and the wordmark, plus the palette. source/riso-approved.svg and source/riso-small-approved.svg are the checked marks the exports are compared against pixel for pixel. source/riso/ holds the generated masters (mark, small mark, welcome rook, spot sheet, crew sheet, banner, model sheet) and their exact image-generation prompts.

The exported kit also builds on its own: run npm ci, npm run build and npm test inside the extracted kit. ui-tokens.css preserves the app token pairs for those checks. Normal builds need Node.js only. To re-trace the masters or re-outline the wordmark, install requirements-vectorize.txt with Python, then run npm run vectorize --prefix branding. It uses [VTracer](https://github.com/visioncortex/vtracer) and fontTools; neither is a web-app dependency. Inspect the result before replacing the checked marks.

The generator synchronises app assets into packages/web/public. Brand checks cover vector-only artwork, the checked marks at small sizes, the outlined wordmark, the illustrations, public copies, icons and theme contrast.

The masters were made with image generation from one model sheet, flattened to the palette and traced into SVG contours. Illustrations and the banner stay raster to keep their print texture.
