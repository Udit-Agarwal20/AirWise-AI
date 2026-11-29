"""Draw AirWise's cityscape from seeded geometry and noise. Requires Pillow."""

import argparse
import math
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw, ImageFilter

WIDTH, HEIGHT = 1240, 827
SIZE = WIDTH, HEIGHT
SEED = 10827
rng = Random(SEED)


def interpolated_color(start, end, ratio):
    return tuple(round(a + (b - a) * ratio) for a, b in zip(start, end))


def field(columns, rows):
    image = Image.new("L", (columns, rows))
    image.putdata([rng.randrange(256) for _ in range(columns * rows)])
    return image.resize(SIZE, Image.Resampling.BICUBIC)


def sky():
    broad = field(8, 7).load()
    thin = field(19, 27).load()
    fine = field(78, 51).load()
    image = Image.new("RGB", SIZE)
    pixels = []
    for y in range(HEIGHT):
        depth = y / HEIGHT
        color = interpolated_color((29, 58, 53), (91, 109, 83), depth)
        for x in range(WIDTH):
            side = x / WIDTH
            glow = 32 * math.exp(-(((side - .82) / .42) ** 2 + ((depth - .53) / .34) ** 2))
            clouds = (broad[x, y] - 128) * .10 + (thin[x, y] - 128) * .04 + (fine[x, y] - 128) * .014
            pixels.append(tuple(round(v + glow * w + clouds) for v, w in zip(color, (1, .85, .51))))
    image.putdata(pixels)
    return image


def ridge(image, horizon, drift, color, blur):
    mask = Image.new("L", SIZE)
    contour = []
    edge = rng.uniform(0, math.tau)
    for x in range(-12, WIDTH + 24, 12):
        y = horizon + drift * math.sin(x / 141 + edge) + drift * .42 * math.sin(x / 42 + edge * .8)
        contour.append((x, round(y + rng.uniform(-2, 2))))
    ImageDraw.Draw(mask).polygon(contour + [(WIDTH + 24, HEIGHT), (-12, HEIGHT)], fill=color[3])
    image.paste(color[:3], (0, 0, WIDTH, HEIGHT), mask.filter(ImageFilter.GaussianBlur(blur)))


def skyline(image, floor, scale, colors, alpha, blur):
    layer = Image.new("RGBA", SIZE, (*colors[0], 0))
    draw = ImageDraw.Draw(layer)
    x = -9
    while x < WIDTH + 10:
        width = rng.randrange(11, 38) * scale
        base = floor + rng.randrange(18, 67) * scale + math.sin(x / 160) * 15
        block = rng.randrange(19, 82) * scale
        if rng.random() < .13 and x > WIDTH * .40:
            block *= 1.66
        top = base - block
        color = rng.choice(colors)
        wall = (*color, alpha)
        draw.rectangle((x, top, x + width, base), fill=wall)
        shade = interpolated_color(color, (24, 48, 42), .27)
        draw.rectangle((x + width * .77, top + 1, x + width, base), fill=(*shade, alpha))
        roof = rng.randrange(2, 17) * scale
        if rng.random() < .68:
            draw.rectangle((x + width * .21, top - roof, x + width * .72, top), fill=wall)
        if rng.random() < .23:
            antenna = x + width * .57
            draw.line((antenna, top - roof, antenna, top - roof - 6 * scale), fill=wall, width=1)
        for wy in range(round(top + 8 * scale), round(base - 3 * scale), max(4, round(9 * scale))):
            for wx in range(round(x + 4 * scale), round(x + width * .78), max(4, round(6 * scale))):
                if rng.random() < .60:
                    window = interpolated_color(color, (157, 153, 104), rng.uniform(.07, .28))
                    draw.rectangle((wx, wy, wx + scale, wy + scale * 1.3), fill=(*window, alpha))
        x += max(4, width + rng.uniform(-6, 9) * scale)
    blurred = layer.filter(ImageFilter.GaussianBlur(blur))
    image.paste(blurred, mask=blurred.getchannel("A"))


def mist(image, center, spread, tint, strength):
    veil = Image.new("RGB", SIZE, tint)
    mask = Image.new("L", (1, HEIGHT))
    mask.putdata([round(strength * math.exp(-((y - center) / spread) ** 2)) for y in range(HEIGHT)])
    image.paste(veil, mask=mask.resize(SIZE))


def treetops(image):
    layer = Image.new("RGBA", SIZE, (27, 53, 40, 0))
    draw = ImageDraw.Draw(layer)
    for _ in range(1100):
        x = rng.randrange(WIDTH)
        y = rng.randrange(653, HEIGHT) + round(math.sin(x / 155) * 23)
        width = rng.randrange(3, 29)
        green = rng.choice([(24, 51, 40), (34, 62, 45), (29, 56, 43), (45, 67, 48)])
        draw.ellipse((x, y, x + width, y + width * .7), fill=(*green, rng.randrange(70, 132)))
    blurred = layer.filter(ImageFilter.GaussianBlur(1.15))
    image.paste(blurred, mask=blurred.getchannel("A"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", nargs="?", type=Path, default=Path("public/airwise-atmosphere.webp"))
    args = parser.parse_args()
    image = sky()
    ridge(image, 432, 18, (72, 95, 78, 242), 5)
    ridge(image, 482, 20, (64, 88, 72, 218), 4)
    skyline(image, 563, .64, [(72, 89, 72), (87, 101, 76), (78, 92, 74)], 220, 1.7)
    mist(image, 540, 81, (143, 145, 110), 94)
    skyline(image, 641, .91, [(46, 73, 60), (54, 77, 61), (64, 83, 64)], 248, .75)
    mist(image, 583, 59, (141, 143, 110), 67)
    ridge(image, 725, 26, (32, 61, 48, 235), 3)
    treetops(image)
    image.save(args.output, format="WEBP", quality=87, method=6)


if __name__ == "__main__":
    main()
