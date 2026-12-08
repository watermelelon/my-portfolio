"""Prepare the selected vector sketch for React and the layer export bundle."""
import json
import re
from pathlib import Path
import xml.etree.ElementTree as ET

root = Path(__file__).resolve().parents[1]
ns = {'s': 'http://www.w3.org/2000/svg'}
source = root / 'public/design/title-studies/01-after-hours.svg'
tree = ET.parse(source)
groups = []
for group in tree.getroot().findall('s:g', ns):
    identity = group.get('id', '')
    if not identity.startswith('tube-'):
        continue
    if 'record-' in identity:
        continue
    paths = group.findall('s:path', ns)
    # A closed, full-height neon record reads as O even at phone scale.
    centerline = ('M831.07 207.85 Q842 207.85 851 196 '
                  'M884 145 A36 36 0 1 1 884 217 A36 36 0 1 1 884 145'
                  if identity == 'tube-5-letter-5-o' else paths[0].get('d'))
    # Separate the r shoulder from the i downstroke; keep an unmistakable dot.
    if identity == 'tube-13-letter-7-r':
        centerline = ('M1002.95 371.66 C1014 357 1024 330 1030 316 '
                      'L1018 373 M1026 341 C1039 318 1053 311 1065 321 L1071 329')
    elif identity == 'tube-14-letter-8-i':
        centerline = ('M1105 316 L1093 360 Q1087 379 1102 377 Q1134 377 1161.82 371.66 '
                      'M1112 282 L1113 280')
    start = re.match(r'M([\d.-]+)\s+([\d.-]+)', centerline)
    groups.append({
        'id': identity,
        'd': centerline,
        'width': 6.0 if 'underline' in identity else (10.0 if int(identity.split('-')[1]) >= 6 else 9.2),
        'blue': 'underline' in identity or 'record-label' in identity,
        'flicker': identity == 'tube-2-letter-2-i',
        'dim': False,
        'clip': [float(start[1]), float(start[2])],
    })
assert sum(item['flicker'] for item in groups) == 1
(root / 'src/data/afterHoursNeon.ts').write_text(
    '// Generated from the approved After Hours centerline SVG.\n'
    'export const afterHoursTubes = ' + json.dumps(groups, indent=2) + ' as const;\n', encoding='utf-8')
interior = (root / 'public/images/store-layers/interior.svg').read_text(encoding='utf-8')
(root / 'public/images/store-layers/interior-3x.svg').write_text(interior.replace('width="600" height="900"', 'width="1800" height="2700"', 1), encoding='utf-8')
print('Prepared After Hours tube geometry and 1800 x 2700 room plate. Run node scripts/export-after-hours.mjs to export the sign.')
