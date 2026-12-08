"""Bake the street grade, surface light, soft haze and wet-road reflections."""
from pathlib import Path
import json
import random
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageStat

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'artifacts/store-plates'
OUT = ROOT / 'public/images/store-baked'
OUT.mkdir(parents=True, exist_ok=True)
SIGN_ONLY = '--sign-only' in sys.argv
FACADE_ONLY = '--facade-only' in sys.argv
CARS_ONLY = '--cars-only' in sys.argv
# Pillow's radial gradient reaches ~180 at an edge midpoint, 255 at corners.
# Clamp to the inscribed ellipse so every boundary is fully transparent.
RADIAL = Image.radial_gradient('L').point(lambda p: round(255 * max(0, 1 - p / 180) ** 2))
assert all(RADIAL.getpixel(p) == 0 for p in [(0,128), (128,0), (255,128), (128,255)])

def save(image, name, quality=88):
    image.save(OUT / name, 'WEBP', quality=quality, method=4)

def grade(image, factors=(.72, .75, .86)):
    r, g, b, a = image.convert('RGBA').split()
    image = Image.merge('RGBA', (r.point(lambda v: round(v*factors[0])),
        g.point(lambda v: round(v*factors[1])), b.point(lambda v: round(v*factors[2])), a))
    return ImageEnhance.Color(image).enhance(1.18)

def radial(canvas, color, x, y, rx, ry, alpha):
    """Continuous falloff, with zero opacity and zero slope at the edge."""
    patch_size = (max(2, round(rx*2)), max(2, round(ry*2)))
    mask = RADIAL.resize(patch_size, Image.Resampling.BICUBIC).point(lambda p: round(p*alpha/255))
    patch = Image.new('RGBA', patch_size, color)
    patch.putalpha(mask)
    left, top = round(x-rx), round(y-ry)
    x0, y0 = max(0, left), max(0, top)
    x1, y1 = min(canvas.width, left+patch.width), min(canvas.height, top+patch.height)
    if x1 > x0 and y1 > y0:
        canvas.alpha_composite(patch.crop((x0-left, y0-top, x1-left, y1-top)), (x0, y0))

def reflection(canvas, color, x, y, width, height, alpha, seed):
    """Broken soft ripples, rather than hard rectangles with diagonal steps."""
    rng = random.Random(seed)
    radial(canvas, color, x, y+height*.43, width*.5, height*.85, alpha*.5)
    for step in range(0, round(height), 8):
        t = step / max(1, height)
        ripple_width = width * rng.uniform(.2, .75) * (.65 + t*.5)
        radial(canvas, color, x+rng.uniform(-width*.18, width*.18), y+step,
               ripple_width/2, rng.uniform(1.3, 3.2), alpha*(1-t)**1.3*rng.uniform(.5, 1))

def extend(image, size, pavement=False):
    image = image.convert('RGBA')
    extended = Image.new('RGBA', size)
    extended.alpha_composite(image)
    if pavement and size[1] > image.height:
        # Resolve the textured sidewalk into road, without stretching one row
        # into vertical stripes. Blend across the original edge as well.
        overlap = min(38, image.height)
        start = image.height-overlap
        length = size[1]-start
        mean = ImageStat.Stat(image.crop((0, start, image.width, image.height))).mean[:3]
        column = Image.new('RGBA', (1, length))
        column.putdata([tuple(round(mean[c]*(1-y/length) + (24,32,46)[c]*(y/length))
                             for c in range(3)) + (255,) for y in range(length)])
        surface = column.resize((image.width, length))
        blend = Image.new('L', (1, length))
        blend.putdata([round(255*min(1, y/overlap)) for y in range(length)])
        extended.paste(surface, (0, start), blend.resize(surface.size))
    return extended

for name in ([] if SIGN_ONLY or CARS_ONLY else ['desktop', 'mobile']):
    geometry = json.loads((SRC / f'{name}-geometry.json').read_text())
    w, h = map(round, (geometry['world']['width'], geometry['world']['height']))
    size = (3*w, h+round(h*.28))
    base = Image.new('RGBA', size)
    for part in ['neighbors', 'street', 'facade']:
        source = extend(Image.open(SRC / f'{name}-{part}.png'), size, part == 'street')
        image = grade(source, (.59, .62, .76) if part == 'neighbors' else (.72, .75, .86))
        if part == 'facade':
            original = ImageEnhance.Color(source).enhance(1.18)
            mask = Image.new('L', size)
            brush = ImageDraw.Draw(mask)
            for key in ['leftWindow', 'rightWindow']:
                r = geometry[key]
                brush.rectangle((r['x']+3, r['y']+3, r['x']+r['width']-3, r['y']+r['height']-3), fill=220)
            image = Image.composite(original, image, mask)
        save(image, f'{name}-{part}.webp')
        base.alpha_composite(image)
    save(base, f'{name}-base.webp', 90)
    # Registered editing layers, independent from the combined runtime base.
    for part in ['facade-shell', 'windows', 'props', 'pavement', 'neon', 'roles', 'cat', 'cat-body', 'cat-eyes']:
        image = extend(Image.open(SRC / f'{name}-{part}.png'), size, part == 'pavement')
        if part == 'windows':
            image = Image.blend(grade(image), ImageEnhance.Color(image).enhance(1.18), 220/255)
        elif part not in ['neon', 'roles', 'cat', 'cat-body', 'cat-eyes']:
            image = grade(image)
        save(image, f'{name}-{part}.webp', 94 if part in ['neon', 'roles', 'cat', 'cat-body', 'cat-eyes'] else 90)
    if FACADE_ONLY:
        print(name, 'facade and runtime base ready')
        continue
    sky = grade(Image.open(SRC / f'{name}-sky.png'), (.72, .74, .86))
    radial(sky, '#c46c54', sky.width*.5, sky.height*.7, sky.width*.7, sky.height*.2, 36)
    save(sky, f'{name}-sky.webp', 90)
    red, amber, blue = [Image.new('RGBA', size) for _ in range(3)]
    sign, door = geometry['sign'], geometry['door']
    frame = geometry.get('doorFrame', door)
    dx = door['x']+door['width']/2
    threshold = frame['y']+frame['height']
    floor = h*(.85 if name == 'desktop' else .88)
    sx = sign['x']+sign['width']/2
    sy = sign['y']+sign['height']*.65
    radial(red, '#f04c33', sx, sy, sign['width']*.8, sign['height']*1.2, 90)
    radial(red, '#e96b45', sx, sign['y']+sign['height'], sign['width']*.7, h*.15, 95)
    reflection(red, '#fb6551', sx-w*.12, floor, w*.4, size[1]-floor, 175, 32)
    # A restrained streak directly below the sign, independent of door amber.
    reflection(red, '#ee594d', sx-w*.04, floor+h*.09, w*.14, size[1]-floor-h*.09, 85, 94)
    radial(amber, '#ffce88', dx, door['y']+door['height']*.6, door['width']*1.5, door['height']*1.4, 130)
    # Ground and mist are overlapping radial fields; no polygon or trapezoid mask.
    radial(amber, '#ffce8b', dx, threshold+h*.04, w*.095, h*.13, 185)
    radial(amber, '#ffbd69', dx, floor+h*.11, w*.19, h*.2, 140)
    reflection(amber, '#ffdaa0', dx, floor, w*.26, size[1]-floor, 195, 12)
    for key in ['leftWindow', 'rightWindow']:
        r = geometry[key]
        x = r['x']+r['width']/2
        radial(amber, '#ffb45e', x, r['y']+r['height']*.8, r['width']*.8, r['height']*.8, 75)
        radial(amber, '#edb26c', x, floor+h*.025, r['width'], h*.1, 95)
    for index, key in enumerate(['leftLamp', 'rightLamp']):
        r = geometry[key]
        root = geometry.get(key+'Root')
        x, y = r['x']+r['width']/2, r['y']+r['height']*.55
        foot_x = root['x']+root['width']/2 if root else x
        foot_y = root['y']+root['height'] if root else floor
        radial(amber, '#ffd093', x, y, w*.07, w*.075, 105)
        radial(amber, '#ffe2b0', x, y, r['width']*.6, r['height']*.65, 140)
        radial(amber, '#edb667', (x+foot_x)/2, (y+foot_y)/2, w*.08, (foot_y-y)*.7, 40)
        radial(amber, '#efbd7e', foot_x, foot_y+h*.015, w*.115, h*.055, 150)
        reflection(amber, '#edbd80', foot_x, foot_y, w*.14, size[1]-foot_y, 95, index+81)
    r = geometry['blueSign']
    bx, by = r['x']+r['width']/2, r['y']+r['height']/2
    radial(blue, '#5d92f2', bx+w*.035, by-h*.035, w*.2, h*.3, 105)
    radial(blue, '#739dff', sx-w*.12, sign['y']+sign['height'], sign['width']*.65, h*.08, 70)
    reflection(blue, '#739bf4', bx+w*.025, floor, w*.3, size[1]-floor, 160, 57)
    for color, image in [('red', red), ('amber', amber), ('blue', blue)]:
        save(ImageEnhance.Color(image).enhance(1.12), f'{name}-glow-{color}.webp')
    print(name, size, 'soft light fields and extended wet street ready')

for part in ([] if FACADE_ONLY or CARS_ONLY else ['base', 'letter', 'record']):
    sprite = Image.open(SRC / f'sign-{part}.png').convert('RGBA')
    if part in ['letter', 'record']:
        assert sprite.getpixel((0, 0))[3] == 0, f'{part} sprite needs a transparent background'
    save(sprite, f'sign-{part}.webp', 95)
if not SIGN_ONLY and not FACADE_ONLY:
    for vehicle in ['wagon', 'sedan']:
        car = Image.open(SRC / f'foreground-{vehicle}.png').convert('RGBA')
        # A small baked edge softness, never a live CSS/SVG blur during travel.
        car = Image.blend(car, car.filter(ImageFilter.GaussianBlur(.85)), .35)
        save(car, f'foreground-{vehicle}.webp', 93)
if not SIGN_ONLY and not FACADE_ONLY and not CARS_ONLY:
    room = ImageEnhance.Color(Image.open(SRC / 'interior-3x.png').convert('RGB')).enhance(1.10)
    room.save(OUT / 'interior-3x.png')
    save(room, 'interior-3x.webp', 92)
    save(room.resize((1200, 1800), Image.Resampling.LANCZOS), 'interior.webp', 91)
    save(room.resize((600, 900), Image.Resampling.LANCZOS), 'interior-mobile.webp', 90)
    rng = random.Random(18)
    grain = Image.new('RGBA', (64, 64))
    grain.putdata([(255, 240, 213, rng.randrange(0, 14)) if rng.random() > .5 else
                   (12, 18, 30, rng.randrange(0, 14)) for _ in range(4096)])
    grain.save(OUT / 'grain.png')
manifest = {p.name: {'bytes': p.stat().st_size, 'size': list(Image.open(p).size)}
            for p in OUT.iterdir() if p.suffix in ['.webp', '.png']}
(OUT / 'manifest.json').write_text(json.dumps(manifest, indent=2))
print('Baked assets:', sum(v['bytes'] for v in manifest.values()), 'bytes across all variants and exports')
