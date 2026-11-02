"""Rebuild Rascal's editable vector masters from the generated artwork.

Optional authoring step: pip install -r requirements-vectorize.txt
Normal asset builds use the committed rascal.json and need only Node.js.
"""
import io
import json
import math
from pathlib import Path
import xml.etree.ElementTree as ET

from PIL import Image
import vtracer

ROOT = Path(__file__).resolve().parent.parent
COLORS = {"ink": "#171815", "coral": "#FF4935", "acid": "#D9FF43", "cream": "#FFF7DF", "white": "#FFFFFF"}
PALETTE = [(23, 24, 21), (255, 247, 223), (217, 255, 67)]


def trace(image, wordmark=False):
    image = image.convert("RGBA")
    bounds = image.getchannel("A").point(lambda a: 255 if a >= 128 else 0).getbbox()
    if not bounds:
        raise ValueError("The artwork is empty")
    image = image.crop(bounds)
    pixels = list(image.get_flattened_data())
    classes = []
    for red, green, blue, alpha in pixels:
        if alpha < 128:
            classes.append(-1)
        elif wordmark:
            classes.append(0)
        else:
            classes.append(min(range(3), key=lambda i: sum((a - b) ** 2 for a, b in zip((red, green, blue), PALETTE[i]))))
    layers = []
    for index, role in enumerate(["ink"] if wordmark else ["ink", "cream", "acid"]):
        mask = Image.new("L", image.size, 255)
        mask.putdata([0 if value == index else 255 for value in classes])
        raw = io.BytesIO()
        mask.save(raw, format="PNG")
        result = vtracer.convert_raw_image_to_svg(raw.getvalue(), img_format="png", colormode="binary", mode="spline", filter_speckle=20, corner_threshold=60, length_threshold=4.0, splice_threshold=45, path_precision=3)
        tree = ET.fromstring(result)
        paths = [{key: value for key, value in node.attrib.items() if key in ("d", "transform")} for node in tree.iter() if node.tag.endswith("}path")]
        if not paths:
            raise ValueError(f"Missing {role} contours")
        layers.append({"role": role, "paths": paths})
    width, height = image.size
    if wordmark:
        scale = 976 / width
        canvas_width, canvas_height = 1000, math.ceil(height * scale + 24)
        x, y = 12, 12
    else:
        scale = 224 / max(width, height)
        canvas_width, canvas_height = 256, 256
        x, y = (256 - width * scale) / 2, (256 - height * scale) / 2
    return {"width": canvas_width, "height": canvas_height, "transform": f"translate({x:.4f} {y:.4f}) scale({scale:.7f})", "layers": layers}


def body(art):
    content = []
    for layer in art["layers"]:
        paths = "".join('<path ' + " ".join(f'{key}="{value}"' for key, value in item.items()) + '/>' for item in layer["paths"])
        content.append(f'<g fill="{COLORS[layer["role"]]}">{paths}</g>')
    return f'<g transform="{art["transform"]}">' + "".join(content) + "</g>"


def main():
    mark = trace(Image.open(ROOT / "source/rascal/mascot.png"))
    word = trace(Image.open(ROOT / "source/rascal/wordmark.png"), wordmark=True)
    source = {"name": "Rookery Rascal", "concept": "37-rascal", "slogan": "Put your chaos to work.", "colors": COLORS, "mark": mark, "wordmark": word}
    (ROOT / "source/rascal.json").write_text(json.dumps(source, indent=2) + "\n", encoding="utf-8")
    approved = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">' + body(mark) + '</svg>\n'
    (ROOT / "source/rascal-approved.svg").write_text(approved, encoding="utf-8")
    print(json.dumps({"markPaths": sum(len(layer["paths"]) for layer in mark["layers"]), "wordmarkPaths": len(word["layers"][0]["paths"]), "wordmarkCanvas": [word["width"], word["height"]]}))


if __name__ == "__main__":
    main()
