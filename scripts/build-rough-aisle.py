"""Phase-one perspective proof. All geometry shares VP=(.5,.45); no AI/raster edits.

Pillow exports pre-softened alpha WebPs. Editable SVG groups and a plain layered PSD
are provided for the perspective review; this is deliberately not final artwork.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import json, math, struct, zipfile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/images/store-aisle/rough'
OUT.mkdir(parents=True, exist_ok=True)
VP = (.5, .45)
LIGHT = '#ffe2ae'
NAMES = ['floor', 'shelves-far', 'back-wall', 'shelves-mid', 'shelves-near', 'ceiling', 'light-overlay']


def write_psd(path, layers, composite):
    """PSD v1, RGB8, straight alpha, named normal layers and merged RGB preview.
    Raw channel encoding keeps this source dependency-free and lossless.
    """
    w, h = composite.size
    records, channels = [], []
    for name, image in reversed(layers):
        bounds = image.getbbox() or (0, 0, 1, 1)
        x0, y0, x1, y1 = bounds
        crop = image.crop(bounds)
        data = [b'\0\0' + crop.getchannel(c).tobytes() for c in 'RGBA']
        record = struct.pack('>iiiiH', y0, x0, y1, x1, 4)
        for channel, payload in zip([0, 1, 2, -1], data):
            record += struct.pack('>hI', channel, len(payload))
        pascal = name.encode('ascii')[:255]
        pascal = bytes([len(pascal)]) + pascal
        pascal += b'\0' * (-len(pascal) % 4)
        extra = b'\0' * 8 + pascal
        record += b'8BIMnorm' + bytes([255, 0, 2 if name == 'vp-guide-50-45' else 0, 0]) + struct.pack('>I', len(extra)) + extra
        records.append(record)
        channels.extend(data)
    info = struct.pack('>h', len(layers)) + b''.join(records) + b''.join(channels)
    info += b'\0' * (len(info) % 2)
    layer_mask = struct.pack('>I', len(info)) + info + b'\0' * 4
    merged = Image.new('RGB', (w, h), '#241e1b')
    merged.paste(composite, mask=composite.getchannel('A'))
    header = b'8BPS' + struct.pack('>H', 1) + b'\0' * 6 + struct.pack('>HIIHH', 3, h, w, 8, 3)
    path.write_bytes(header + b'\0' * 8 + struct.pack('>I', len(layer_mask)) + layer_mask + b'\0\0' + b''.join(merged.getchannel(c).tobytes() for c in 'RGB'))
    with Image.open(path) as check:
        assert check.size == (w, h) and check.format == 'PSD'


def build(variant, w, h, end_scale):
    folder = OUT / variant
    folder.mkdir(exist_ok=True)
    sx, sy = VP
    # q=1 is the distant wall; q=end_scale reaches the viewport edges exactly.
    def point(side, y, q):
        return (sx + (side - sx) * q / end_scale, sy + (y - sy) * q / end_scale)

    layers, groups, stats = [], [], []
    current_svg = []
    current_image = None
    draw = None

    def polygon(points, fill):
        pts = [(round(x * w), round(y * h)) for x, y in points]
        draw.polygon(pts, fill=fill)
        current_svg.append(f'<polygon points="{" ".join(f"{x*w:.3f},{y*h:.3f}" for x,y in points)}" fill="{fill}"/>')

    def line(points, fill, width=1):
        pts = [(round(x * w), round(y * h)) for x, y in points]
        draw.line(pts, fill=fill, width=max(1, round(width * w / 2560)))
        current_svg.append(f'<polyline points="{" ".join(f"{x*w:.3f},{y*h:.3f}" for x,y in points)}" fill="none" stroke="{fill}" stroke-width="{width*w/2560:.3f}"/>')

    def rect(x, y, rw, rh, fill):
        polygon([(x,y),(x+rw,y),(x+rw,y+rh),(x,y+rh)], fill)

    def shelf(q0, q1, near=False, count=15):
        for side in (0, 1):
            polygon([point(side, 0, q0), point(side, 0, q1), point(side, 1, q1), point(side, 1, q0)], '#252b29' if side == 0 else '#30312b')
            for row in (.12, .37, .62, .87):
                polygon([point(side,row,q0),point(side,row,q1),point(side,row+.028,q1),point(side,row+.028,q0)], '#9b7950' if side else '#866b48')
                # Book/sleeve spines share the exact projected shelf plane.
                for j in range(count):
                    a = q0 + (q1-q0) * (j+.08) / count
                    b = q0 + (q1-q0) * (j+.83) / count
                    colors = ['#947552', '#c19b68', '#6b7561', '#8f5949', '#59716b', '#b6aa80']
                    color = colors[(j + round(row*10) + side*2) % len(colors)]
                    top = row-.16 + (j%3)*.009
                    polygon([point(side,top,a),point(side,top,b),point(side,row-.009,b),point(side,row-.009,a)],color)
            for q in (q0,q1):
                line([point(side,0,q),point(side,1,q)], '#b58e5c', 5)

    for name in NAMES:
        current_image = Image.new('RGBA', (w,h))
        draw = ImageDraw.Draw(current_image)
        current_svg = []
        if name == 'floor':
            rect(0,0,1,1,'#262827')
            # Extend all the way behind the back wall: different layer speeds
            # must never reveal a gap between the wall and the floor.
            polygon([VP,(-1,2.1),(2,2.1)], '#604b35')
            polygon([(0,0),(1,0),point(1,0,1),point(0,0,1)], '#292b29')
            for x in [-2,-1,-.5,0,.25,.5,.75,1,1.5,2,3]:
                line([VP,(x,1.3)], '#89704c', 2)
            for q in [1.2,1.5,1.9,2.45,3.2,4.3]:
                line([point(0,1,q),point(1,1,q)], '#3d382c', 3)
        elif name == 'back-wall':
            polygon([point(0,0,1),point(1,0,1),point(1,1,1),point(0,1,1)], '#2c2822')
            # Reserved sleeves, no UI text baked into any runtime image.
            for x in [.18,.405,.63]:
                a=point(x,.38,1); b=point(x+.19,.74,1)
                rect(a[0],a[1],b[0]-a[0],b[1]-a[1],'#8b816c')
        # The far plane bleeds behind the wall and the other shelf bands. This
        # overlap is intentional: independently moving planes cannot expose holes.
        elif name == 'shelves-far': shelf(.68,4.8,count=90)
        elif name == 'shelves-mid': shelf(1.5,2.35)
        elif name == 'shelves-near':
            shelf(2.28,4.8, True, count=10)
            current_image = current_image.filter(ImageFilter.GaussianBlur(w/900))
        elif name == 'ceiling':
            # Lamps share the center ray. Four depths in one low-cost moving plate.
            for q in [1.16,1.65,2.3,3.3]:
                a = point(.5,0,q)
                center = point(.5,.14,q)
                half = .055*q/end_scale
                line([a,center],'#8d8267',5)
                polygon([(center[0]-half,center[1]),(center[0]+half,center[1]),(center[0]+half*1.7,center[1]+.023*q),(center[0]-half*1.7,center[1]+.023*q)],'#c6a26b')
                line([(center[0]-half*1.6,center[1]+.023*q),(center[0]+half*1.6,center[1]+.023*q)],LIGHT,8)
        else:
            # Small baked light field, resampled once. No live filters or blending.
            small = Image.new('RGBA', (256,144 if variant=='desktop' else 455))
            pix = small.load()
            for y in range(small.height):
                for x in range(small.width):
                    radius = math.hypot((x/small.width-.5)*1.5,(y/small.height-.45)*1.1)
                    alpha = round(max(0, 1-radius*2.1)**2 * 62)
                    pix[x,y]=(255,226,174,alpha)
            current_image=small.resize((w,h),Image.Resampling.BICUBIC)
            current_svg.append('<rect width="100%" height="100%" fill="url(#warm-light)"/>')
        current_image.save(folder/f'aisle-{name}.webp', lossless=True, method=6)
        layers.append((f'aisle-{name}',current_image))
        (folder/f'aisle-{name}.svg').write_text(svg(w,h,''.join(current_svg)),encoding='utf-8')
        groups.append(f'<g inkscape:groupmode="layer" inkscape:label="aisle-{name}" id="aisle-{name}">{"".join(current_svg)}</g>')
        stats.append({'name':f'aisle-{name}','file':f'{variant}/aisle-{name}.webp','bytes':(folder/f'aisle-{name}.webp').stat().st_size,'canvas':[w,h],'alpha':True})
    composite=Image.new('RGBA',(w,h))
    for _,im in layers: composite=Image.alpha_composite(composite,im)
    composite.save(folder/'aisle-first-frame.webp',quality=83,method=6)
    # Guide is deliberately separate from runtime files; hidden in the PSD.
    guide=Image.new('RGBA',(w,h)); gd=ImageDraw.Draw(guide)
    gd.line([(w*.5,0),(w*.5,h)],fill='#8ee1d4',width=2)
    gd.line([(0,h*.45),(w,h*.45)],fill='#8ee1d4',width=2)
    rays=''
    for x,y in [(0,0),(1,0),(1,1),(0,1)]:
        gd.line([(w*.5,h*.45),(x*w,y*h)],fill='#8ee1d477',width=2)
        rays+=f'<path d="M {w*.5} {h*.45} L {x*w} {y*h}" stroke="#8ee1d4" opacity=".5"/>'
    gd.ellipse((w*.5-12,h*.45-12,w*.5+12,h*.45+12),outline='#d7fff3',width=3)
    Image.alpha_composite(composite,guide).save(folder/'aisle-perspective-guide.png')
    source=''.join(groups)+f'<g inkscape:groupmode="layer" inkscape:label="VP 50% 45%" id="vp-guide"><path d="M {w*.5} 0 V {h} M 0 {h*.45} H {w}" stroke="#8ee1d4"/>{rays}<text x="{w*.5+20}" y="{h*.45+30}" fill="#caffed" font-size="24">VP: 50% / 45%</text></g>'
    (folder/'aisle-layered-source.svg').write_text(svg(w,h,source),encoding='utf-8')
    write_psd(folder/'aisle-layered-source.psd',layers+[('vp-guide-50-45',guide)],composite)
    assert all(s['bytes']<800_000 for s in stats)
    return {'canvas':[w,h],'vanishingPoint':{'xPercent':50,'yPercent':45,'x':w*.5,'y':h*.45},'backWallStartScale':1/end_scale,'backWallEndScale':1,'layers':stats}


def svg(w,h,body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><defs><radialGradient id="warm-light" cx="50%" cy="45%" r="60%"><stop stop-color="{LIGHT}" stop-opacity=".24"/><stop offset="1" stop-color="{LIGHT}" stop-opacity="0"/></radialGradient></defs>{body}</svg>'


manifest={'status':'phase-one-perspective-proof','version':1,'ambientLight':LIGHT,'doorGlowCenter':LIGHT,'noFinalArtwork':True}
manifest['desktop']=build('desktop',2560,1440,3)
manifest['mobile']=build('mobile',1080,1920,2.6)
for side in ['left','right']:
    hinge='0 220' if side=='left' else '100 220'
    handle=83 if side=='left' else 17
    body=f'<title>Closed {side} door leaf; hinge at {hinge}</title><metadata>{{"hinge":[{0 if side=="left" else 100},220],"glass":"transparent","scale":"vector"}}</metadata><path fill="#334139" fill-rule="evenodd" d="M0 0H100V440H0Z M9 15V299H91V15Z"/><path d="M5 5H95V435H5Z M9 15H91V299H9Z" fill="none" stroke="#c4a578" stroke-width="3"/><path d="M9 314H91V427H9Z" fill="#344039" stroke="#8e8062" stroke-width="2"/><path d="M{handle} 260V298" stroke="#ffe2ae" stroke-width="5" stroke-linecap="round"/>'
    (OUT/f'door-leaf-{side}.svg').write_text(svg(100,440,body),encoding='utf-8')
manifest['doors']={'left':{'file':'door-leaf-left.svg','viewBox':[0,0,100,440],'hinge':[0,220]},'right':{'file':'door-leaf-right.svg','viewBox':[0,0,100,440],'hinge':[100,220]}}
manifest['runtimeAisleBytes']=sum(l['bytes'] for v in ['desktop','mobile'] for l in manifest[v]['layers'])
(OUT/'layer-manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
archive=OUT.parent/'aisle-perspective-proof.zip'
with zipfile.ZipFile(archive,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for file in OUT.rglob('*'):
        if file.is_file(): z.write(file,file.relative_to(OUT))
print(json.dumps({'runtimeAisleBytes':manifest['runtimeAisleBytes'],'archiveBytes':archive.stat().st_size,'variants':['2560x1440','1080x1920'],'VP':'50% 45%','light':LIGHT}))
