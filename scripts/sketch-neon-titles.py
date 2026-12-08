"""Export three native-vector title studies and matching raster review sheets.

The tube lettering is drawn as centerline paths, not rasterized font outlines.
No font files or third-party image assets are needed for the SVG exports.
"""
from pathlib import Path
import math
import re
from html import escape
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = Path(__file__).resolve().parents[1] / 'public' / 'design' / 'title-studies'
OUT.mkdir(parents=True, exist_ok=True)
W, H, SS = 1400, 520, 2

# Normalized centerline lettering: path, advance.
SCRIPT = {
 'E': ('M76 12 C54 -8 8 0 9 31 C10 53 48 54 61 45 M61 45 C18 41 -3 60 8 83 C19 107 64 98 85 80', 85),
 'S': ('M77 14 C53 -8 13 0 15 24 C17 43 65 37 70 58 C79 91 20 109 3 84 C-5 70 13 61 26 64 M70 58 C77 64 82 74 86 80', 86),
 'a': ('M0 80 C13 72 14 47 31 47 C51 47 42 78 28 82 C7 88 10 53 31 47 M43 47 C39 61 34 78 43 83 C49 88 58 82 62 80', 62),
 'e': ('M0 80 C14 74 43 62 32 49 C23 37 7 54 10 70 C14 94 36 89 49 80', 49),
 'i': ('M0 80 C9 72 15 49 18 47 C16 60 10 77 18 82 C24 86 31 82 35 80 M21 27 L22 26', 35),
 'l': ('M0 80 C18 60 44 4 30 1 C16 -2 9 49 17 72 C22 88 38 86 47 80', 47),
 'm': ('M0 80 C8 69 15 49 20 47 L14 81 C22 62 33 43 44 47 C57 52 43 73 45 81 C52 62 65 43 76 47 C88 52 72 76 80 82 C86 86 94 82 98 80', 98),
 'n': ('M0 80 C9 68 16 50 21 47 L15 81 C23 62 37 43 48 48 C61 54 43 76 51 82 C57 86 65 83 70 80', 70),
 'o': ('M0 80 C11 73 13 47 30 47 C48 47 44 75 29 82 C9 91 8 61 22 51 C37 41 45 57 49 67 C52 74 55 78 59 80', 59),
 'r': ('M0 80 C10 69 17 47 19 44 C14 61 13 65 23 61 C34 52 42 46 43 52 C38 59 33 73 39 81 C44 87 53 83 58 80', 58),
 't': ('M0 80 C13 68 24 30 32 13 M26 29 C20 48 7 77 19 84 C26 89 39 85 46 80 M10 42 L46 39', 46),
}
CAPS = {
 'E': ('M65 0 L20 0 Q5 0 5 15 L5 85 Q5 100 20 100 L65 100 M5 50 L55 50', 78),
 'M': ('M5 100 L5 12 Q5 -3 15 6 L40 48 L65 6 Q75 -3 75 12 L75 100', 88),
 'I': ('M15 0 L15 100', 38),
 'L': ('M5 0 L5 82 Q5 100 23 100 L65 100', 78),
 'O': ('M40 0 C-7 0 -7 100 40 100 C87 100 87 0 40 0 Z', 88),
 'S': ('M68 10 C45 -12 5 1 5 25 C5 49 66 47 68 73 C70 102 26 111 4 91', 83),
 'A': ('M3 100 L30 12 Q40 -10 50 12 L77 100 M17 66 L63 66', 88),
 'N': ('M5 100 L5 8 Q5 -4 13 9 L67 91 Q75 104 75 92 L75 0', 88),
 'T': ('M3 0 L77 0 M40 0 L40 100', 88),
 'R': ('M5 100 L5 0 L39 0 C80 0 81 50 39 50 L5 50 M39 50 L78 100', 88),
 ' ': ('', 47),
}

def parse_path(d):
    tokens = re.findall(r'[MLCQZ]|-?\d+(?:\.\d+)?', d)
    commands, index = [], 0
    lengths = {'M': 2, 'L': 2, 'C': 6, 'Q': 4, 'Z': 0}
    while index < len(tokens):
        command = tokens[index]
        count = lengths[command]
        values = list(map(float, tokens[index+1:index+1+count]))
        commands.append((command, values))
        index += count + 1
    return commands

def transformed(d, x, y, scale=1, slant=0):
    commands = []
    for kind, values in parse_path(d):
        points = []
        for i in range(0, len(values), 2):
            px, py = values[i:i+2]
            points += [x + scale * (px + slant * (100-py)), y + scale * py]
        commands.append((kind, points))
    return commands

def serialize(commands):
    return ' '.join(kind + ' '.join(f'{n:.2f}' for n in values) for kind, values in commands)

def contours(commands):
    result, current, point, start = [], [], (0, 0), (0, 0)
    for kind, values in commands:
        if kind == 'M':
            if current: result.append(current)
            point = tuple(values); start = point; current = [point]
        elif kind == 'L':
            point = tuple(values); current.append(point)
        elif kind == 'Z':
            current.append(start); point = start
        elif kind in ('Q', 'C'):
            origin = point
            count = 28 if kind == 'C' else 20
            for step in range(1, count+1):
                t = step / count; u = 1-t
                if kind == 'Q':
                    p = (u*u*origin[0] + 2*u*t*values[0] + t*t*values[2], u*u*origin[1] + 2*u*t*values[1] + t*t*values[3])
                else:
                    p = (u**3*origin[0] + 3*u*u*t*values[0] + 3*u*t*t*values[2] + t**3*values[4], u**3*origin[1] + 3*u*u*t*values[1] + 3*u*t*t*values[3] + t**3*values[5])
                current.append(p)
            point = current[-1]
    if current: result.append(current)
    return result

def word(text, alphabet, x, y, width, slant=0):
    advance = sum(alphabet[c][1] for c in text)
    scale = width / advance
    result = []
    for index, char in enumerate(text):
        d, spacing = alphabet[char]
        if d:
            result.append({'commands': transformed(d, x, y, scale, slant), 'color': 'red', 'width': 6.4, 'id': f'letter-{index}-{char}'})
        x += spacing * scale
    return result

def line(d, color, width=3, ident='underline'):
    return {'commands': parse_path(d), 'color': color, 'width': width, 'id': ident}

def icon(cx, cy, radius):
    def circle(r):
        k = .55228475 * r
        return [('M', [cx+r, cy]), ('C', [cx+r, cy+k, cx+k, cy+r, cx, cy+r]), ('C', [cx-k, cy+r, cx-r, cy+k, cx-r, cy]), ('C', [cx-r, cy-k, cx-k, cy-r, cx, cy-r]), ('C', [cx+k, cy-r, cx+r, cy-k, cx+r, cy]), ('Z', [])]
    return [{'commands': circle(radius), 'color': 'red', 'width': 4.5, 'id': 'record-rim'}, {'commands': circle(radius*.72), 'color': 'red', 'width': 2, 'id': 'record-groove'}, {'commands': circle(radius*.22), 'color': 'blue', 'width': 3, 'id': 'record-label'}]

options = [
 {'slug': '01-after-hours', 'name': 'After Hours', 'note': 'A loose script. Warm, personal, a little offbeat.', 'board': (40, 30, 1360, 465), 'paths':
    word('Emilio', SCRIPT, 285, 63, 650, .08) + word('Santamaria', SCRIPT, 170, 235, 1095, .08) + icon(118, 148, 43) + [line('M180 432 C500 412 1010 432 1260 410', 'blue', 3.5)]},
 {'slug': '02-electric-corner', 'name': 'Electric Corner', 'note': 'Rounded capitals. The clearest read from the street.', 'board': (40, 30, 1360, 465), 'paths':
    word('EMILIO', CAPS, 450, 67, 590) + word('SANTAMARIA', CAPS, 165, 244, 1120) + icon(252, 148, 53) + [line('M165 429 L1260 429', 'blue', 3.5)]},
 {'slug': '03-nightline', 'name': 'Nightline', 'note': 'One slanted line. A low, wide, late-night roof sign.', 'board': (40, 170, 1360, 400), 'paths':
    word('EMILIO SANTAMARIA', CAPS, 205, 210, 1090, .2) + icon(123, 272, 42) + [line('M207 357 L1275 357', 'blue', 3)]},
]

def svg(option):
    x1,y1,x2,y2 = option['board']
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" role="img" aria-labelledby="title desc"><title id="title">{escape(option["name"])} — Emilio Santamaria</title><desc id="desc">{escape(option["note"])} Red neon with warm-white cores, a blue underline and a record icon. All lettering is editable vector tube geometry.</desc>', '<defs><filter id="bloom" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="10"/></filter><filter id="near" x="-15%" y="-60%" width="130%" height="220%"><feGaussianBlur stdDeviation="3"/></filter><radialGradient id="board-light"><stop stop-color="#62231d" stop-opacity=".22"/><stop offset="1" stop-color="#111c22" stop-opacity="0"/></radialGradient></defs>', f'<rect width="{W}" height="{H}" fill="#0d151e"/><g id="sign-board"><rect x="{x1}" y="{y1}" width="{x2-x1}" height="{y2-y1}" rx="9" fill="#162126" stroke="#3b4946" stroke-width="2"/><rect x="{x1+8}" y="{y1+8}" width="{x2-x1-16}" height="{y2-y1-16}" rx="5" fill="url(#board-light)" stroke="#27332f"/></g>']
    for index, item in enumerate(option['paths']):
        d = serialize(item['commands']); blue = item['color'] == 'blue'
        halo, tube, core = ('#236bff', '#5696ff', '#c4dcff') if blue else ('#ff341b', '#ff5a36', '#ffe3cd')
        w = item['width']
        parts.append(f'<g id="tube-{index}-{item["id"]}" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="{d}" stroke="{halo}" stroke-width="{w*2.5}" opacity=".32" filter="url(#bloom)"/><path d="{d}" stroke="{halo}" stroke-width="{w*1.8}" opacity=".65" filter="url(#near)"/><path d="{d}" stroke="{tube}" stroke-width="{w}"/><path d="{d}" stroke="{core}" stroke-width="{w*.31}"/></g>')
    for x,y in [(x1+20,y1+20),(x2-20,y1+20),(x1+20,y2-20),(x2-20,y2-20)]:
        parts.append(f'<circle cx="{x}" cy="{y}" r="3" fill="#6d7060"/><path d="M{x-2} {y}h4" stroke="#27312f"/>')
    return '\n'.join(parts) + '</svg>'

def mask_for(items, color, width_multiplier):
    mask = Image.new('L', (W*SS, H*SS))
    draw = ImageDraw.Draw(mask)
    for item in items:
        if item['color'] != color: continue
        width = max(1, round(item['width'] * width_multiplier * SS))
        for contour in contours(item['commands']):
            points = [(round(x*SS), round(y*SS)) for x,y in contour]
            draw.line(points, fill=255, width=width, joint='curve')
            for px,py in (points[0], points[-1]):
                r=width/2; draw.ellipse((px-r,py-r,px+r,py+r), fill=255)
    return mask

def render(option):
    base = Image.new('RGB', (W*SS, H*SS), '#0d151e')
    draw = ImageDraw.Draw(base)
    x1,y1,x2,y2 = [int(n*SS) for n in option['board']]
    draw.rounded_rectangle((x1,y1,x2,y2), radius=9*SS, fill='#162126', outline='#3b4946', width=2*SS)
    draw.rounded_rectangle((x1+8*SS,y1+8*SS,x2-8*SS,y2-8*SS), radius=5*SS, outline='#27332f', width=SS)
    for color,halo,tube,core in [('red','#ff341b','#ff5a36','#ffe3cd'),('blue','#236bff','#5696ff','#c4dcff')]:
        for multiplier,blur,alpha,ink in [(2.5,10,.32,halo),(1.8,3,.65,halo),(1,0,1,tube),(.31,0,1,core)]:
            mask=mask_for(option['paths'], color, multiplier)
            if blur: mask=mask.filter(ImageFilter.GaussianBlur(blur*SS))
            if alpha < 1: mask=mask.point(lambda value: int(value*alpha))
            base.paste(Image.new('RGB',base.size,ink),(0,0),mask)
    draw = ImageDraw.Draw(base)
    for x,y in [(x1+20*SS,y1+20*SS),(x2-20*SS,y1+20*SS),(x1+20*SS,y2-20*SS),(x2-20*SS,y2-20*SS)]:
        draw.ellipse((x-3*SS,y-3*SS,x+3*SS,y+3*SS),fill='#6d7060')
        draw.line((x-2*SS,y,x+2*SS,y),fill='#27312f',width=SS)
    return base.resize((W,H),Image.Resampling.LANCZOS)

def export_review():
    font_path='C:/Windows/Fonts/segoeui.ttf'
    label_font=ImageFont.truetype(font_path,24)
    small_font=ImageFont.truetype(font_path,20)
    sheet=Image.new('RGB',(1500,1900),'#0d151e')
    sheet_draw=ImageDraw.Draw(sheet)
    sheet_draw.text((65,30),'EMILIO SANTAMARIA / RED NEON TITLE STUDIES',font=label_font,fill='#e7d2ae')
    sheet_draw.text((65,72),'Three lettering directions. Same red tubes, blue accent, and matte dark board.',font=small_font,fill='#a9ada7')
    for index,option in enumerate(options):
        (OUT/(option['slug']+'.svg')).write_text(svg(option),encoding='utf-8')
        raster=render(option)
        raster.save(OUT/(option['slug']+'.png'))
        top=125+index*585
        sheet_draw.text((65,top),f'{index+1:02} / {option["name"].upper()}',font=label_font,fill='#f0daba')
        sheet.paste(raster,(50,top+40))
        sheet_draw.text((65,top+552),option['note'],font=small_font,fill='#a9ada7')
    sheet.save(OUT/'title-comparison.png')
    print(f'Exported 3 SVGs, 3 PNGs and comparison sheet to {OUT}')

if __name__ == '__main__':
    export_review()
