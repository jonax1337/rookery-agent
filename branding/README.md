# Rookery / Rascal

**Put your chaos to work.**

Rascal is Rookery's production identity: a sharp, cursor-carrying rook with a crooked crest, a knowing eye and a little attitude. The custom slanted wordmark carries the same angular energy.

Open [brand-guide.html](brand-guide.html) for the visual guidelines and asset downloads.

## Palette

| Color | Hex | Role |
| --- | --- | --- |
| Ink | #171815 | Logo, text, dark surfaces |
| Coral | #FF4935 | Campaigns, light sidebar, dark-theme actions |
| Acid | #D9FF43 | Cursor, selected states, small highlights |
| Cream | #FFF7DF | Light ground, reversed logo |
| White | #FFFFFF | Single-color artwork |

The light interface uses a darker coral control tone (#C33727) for readable text and buttons. Error, warning and graph-category colors keep their functional meanings. Main text/control color pairs are checked by the brand verification script in both themes.

## Logos

All SVG logos contain editable vector paths: no embedded bitmaps, live text, external fonts, gradients or filters. The mascot has three traced color layers. The wordmark is custom outlined artwork, not a font.

- Horizontal: logo.svg and logo.png.
- Reversed: logo-light.svg and logo-light.png, for Ink backgrounds.
- Stacked: logo-stacked.svg and logo-stacked-light.svg, with matching PNGs.
- Separate mark and wordmark: mark.svg and wordmark.svg, with inverse cuts and PNGs.
- Single color: -mono.svg inherits currentColor when embedded inline; -white.svg is solid white. Matching PNGs are included.
- Small marks: mark-small.svg and mark-small-light.svg, checked from 16 to 48 px.
- App/browser: app-icon.svg, favicon.svg, favicon.ico, PNG favicons, Apple touch icon and 192/512/1024 px icons. They have no background: Rascal carries one wide, smooth Coral contour with a thin Ink edge, so the icon reads on light, dark and Coral surfaces alike, down to 16 px; the Apple touch icon sits on Ink because iOS fills transparency with black anyway.

Keep at least one eighth of the square mark width clear around the artwork. Use the horizontal logo at 160 px or wider, the wordmark at 120 px or wider, and the mark at 24 px or larger where possible. The 16 px cut is for favicons. Keep the beak, eye and cursor intact; do not mirror, stretch or add effects to the everyday logo.

## Campaign artwork

banner.png is the full 2172 × 724 README/campaign artwork: oversized bird on the left, rough printed transition, wordmark and Acid slogan. banner.webp is the lighter web export. social-card.png is a 1200 × 630 sharing image built from the vector masters. The rough grain is intentional campaign artwork; small logos use clean contours.

## Typography and voice

The logo uses its own custom outlined lettering. Bricolage Grotesque supplies characterful headings; Geist carries reading and controls; Geist Mono carries code and numeric details. The web app bundles these fonts locally. The kit includes Latin WOFF2 copies of all three faces, with their SIL Open Font Licenses.

Speak like a clever accomplice: clear, capable, lightly cheeky. Useful actions stay explicit: New conversation, Create task, Try again. The mischief belongs in the welcome and campaigns. Failures remain direct and helpful.

## Authoring and verification

From the repository root, install workspace dependencies with npm ci and branding dependencies with npm ci --prefix branding. Then:

```powershell
npm run build --prefix branding
npm test --prefix branding
npm run build -w @rookery/web
```

source/rascal.json contains the editable vector contours and palette. source/rascal-approved.svg preserves the checked mascot. The source/rascal folder contains the generated mascot, wordmark, banner, concept reference and exact image-generation prompts.

The exported kit also builds on its own: run npm ci, npm run build and npm test inside the extracted kit. ui-tokens.css preserves the app token pairs for those checks. Normal builds require Node.js only. To re-trace the raster masters, install requirements-vectorize.txt with Python, then run npm run vectorize --prefix branding. This authoring step uses [VTracer](https://github.com/visioncortex/vtracer); it is not a web-app dependency. Inspect the result before replacing the checked master.

The generator synchronizes app assets into packages/web/public. Brand checks cover vector-only artwork, the checked mascot at small sizes, unclipped bounds, public copies, icons, banner proportions and theme contrast.

Original campaign, mascot and wordmark masters were created with the built-in image generator, then the logo masters were reduced to flat colors and traced into SVG contours. The campaign remains a bitmap so its printed texture is preserved.
