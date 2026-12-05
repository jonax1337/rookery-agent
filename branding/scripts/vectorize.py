"""Rebuild the Riso identity's editable vector masters.

Optional authoring step: pip install -r requirements-vectorize.txt
Normal asset builds use the committed riso.json and need only Node.js.

The marks are traced from the generated flat masters in source/riso. The
wordmark is Fraunces (SIL OFL) at its blackest, softest, wonkiest display
instance, outlined once here so the logo never depends on a runtime font.
"""
import io
import json
import subprocess
import tempfile
from pathlib import Path
import xml.etree.ElementTree as ET

from PIL import Image
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
import vtracer

ROOT = Path(__file__).resolve().parent.parent
COLORS = {"paper": "#F3EBDD", "ink": "#1E2340", "blue": "#3255A4", "sun": "#F2C14E", "teal": "#5FA8A0", "white": "#FFFFFF"}
# Mark-only tones: the rook's bare face patch and its grey beak. They live in the artwork, not in the UI palette.
MARK_COLORS = {"face": "#E6DFD2", "beak": "#8A8F9E"}
MARK_ROLES = {"ink": (30, 35, 64), "blue": (50, 85, 164), "face": (230, 223, 210), "beak": (138, 143, 158), "white": (255, 255, 255)}
SMALL_ROLES = {key: MARK_ROLES[key] for key in ("ink", "face", "beak", "white")}
WORDMARK_INSTANCE = {"wght": 900, "SOFT": 100, "WONK": 1, "opsz": 144}
FRAUNCES = ROOT / "node_modules/@fontsource-variable/fraunces/files/fraunces-latin-full-normal.woff2"


def trace_mask(mask):
    raw = io.BytesIO()
    mask.save(raw, format="PNG")
    result = vtracer.convert_raw_image_to_svg(raw.getvalue(), img_format="png", colormode="binary", mode="spline", filter_speckle=12, corner_threshold=60, length_threshold=4.0, splice_threshold=45, path_precision=3)
    tree = ET.fromstring(result)
    return [{key: value for key, value in node.attrib.items() if key in ("d", "transform")} for node in tree.iter() if node.tag.endswith("}path")]


def trace(path, roles):
    """Trace a flat-colour master into a silhouette plus one layer per colour role.

    The silhouette is drawn first in ink, so the hairline seams vtracer leaves
    between neighbouring colour layers read as the drawing's own dark edges.
    """
    image = Image.open(path).convert("RGBA")
    bounds = image.getchannel("A").point(lambda a: 255 if a >= 128 else 0).getbbox()
    if not bounds:
        raise ValueError(f"{path.name} is empty")
    image = image.crop(bounds)
    palette = list(roles.items())
    classes = []
    for red, green, blue, alpha in image.get_flattened_data():
        if alpha < 128:
            classes.append(None)
        else:
            classes.append(min(palette, key=lambda item: sum((a - b) ** 2 for a, b in zip((red, green, blue), item[1])))[0])
    layers = []
    silhouette = Image.new("L", image.size, 255)
    silhouette.putdata([255 if value is None else 0 for value in classes])
    layers.append({"role": "silhouette", "paths": trace_mask(silhouette)})
    # Ink goes last: it carries the pupil and the nostril, which sit on top of the lighter shapes.
    for role in [*(name for name in roles if name != "ink"), "ink"]:
        mask = Image.new("L", image.size, 255)
        mask.putdata([0 if value == role else 255 for value in classes])
        paths = trace_mask(mask)
        if not paths:
            raise ValueError(f"{path.name}: missing {role} contours")
        layers.append({"role": role, "paths": paths})
    width, height = image.size
    scale = 224 / max(width, height)
    x, y = (256 - width * scale) / 2, (256 - height * scale) / 2
    return {"width": 256, "height": 256, "transform": f"translate({x:.4f} {y:.4f}) scale({scale:.7f})", "layers": layers}


def outline_wordmark():
    with tempfile.TemporaryDirectory() as folder:
        font = instantiateVariableFont(TTFont(FRAUNCES), WORDMARK_INSTANCE)
        font.flavor = None
        instance = Path(folder) / "fraunces-rookery.ttf"
        font.save(instance)
        # fontkit applies the font's own kerning, which a bare advance-width layout would lose.
        result = subprocess.run(["node", str(ROOT / "scripts/outline-wordmark.mjs"), str(instance), "Rookery"], capture_output=True, text=True, check=True)
    return json.loads(result.stdout)


def body(art, colors):
    content = []
    for layer in art["layers"]:
        fill = colors["ink" if layer["role"] == "silhouette" else layer["role"]]
        paths = "".join('<path ' + " ".join(f'{key}="{value}"' for key, value in item.items()) + '/>' for item in layer["paths"])
        content.append(f'<g fill="{fill}">{paths}</g>')
    return f'<g transform="{art["transform"]}">' + "".join(content) + "</g>"


def main():
    mark = trace(ROOT / "source/riso/mark.png", MARK_ROLES)
    small = trace(ROOT / "source/riso/mark-small.png", SMALL_ROLES)
    word = outline_wordmark()
    source = {"name": "Rookery Riso", "slogan": "Your crew is in.", "colors": COLORS, "markColors": MARK_COLORS, "mark": mark, "markSmall": small, "wordmark": word}
    (ROOT / "source/riso.json").write_text(json.dumps(source, indent=2) + "\n", encoding="utf-8")
    colors = {**COLORS, **MARK_COLORS}
    for name, art in (("riso-approved.svg", mark), ("riso-small-approved.svg", small)):
        svg = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">' + body(art, colors) + '</svg>\n'
        (ROOT / "source" / name).write_text(svg, encoding="utf-8")
    print(json.dumps({"markPaths": sum(len(layer["paths"]) for layer in mark["layers"]), "smallPaths": sum(len(layer["paths"]) for layer in small["layers"]), "wordmark": [word["width"], word["height"]]}))


if __name__ == "__main__":
    main()
