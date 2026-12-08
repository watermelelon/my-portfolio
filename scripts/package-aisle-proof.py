"""Package the rough source drop without re-rendering or rebuilding the app."""
from pathlib import Path
from PIL import Image
import json
import shutil
import zipfile

root = Path(__file__).resolve().parents[1]
source = root / 'public/images/store-aisle/rough'
manifest = json.loads((source / 'layer-manifest.json').read_text(encoding='utf-8'))
for variant in ['desktop', 'mobile']:
    for layer in manifest[variant]['layers']:
        file = source / layer['file']
        with Image.open(file) as image:
            assert list(image.size) == manifest[variant]['canvas']
            # The floor is the opaque room base; WebP omits a redundant all-255
            # alpha channel. Every isolated foreground/light plate needs alpha.
            assert image.mode == 'RGBA' or layer['name'] == 'aisle-floor'
        assert file.stat().st_size == layer['bytes'] < 800_000
assert manifest['runtimeAisleBytes'] < 6_000_000

archive = source.parent / 'aisle-perspective-proof.zip'
with zipfile.ZipFile(archive, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as bundle:
    for file in sorted(source.rglob('*')):
        if file.is_file():
            bundle.write(file, file.relative_to(source))
    bundle.write(root / 'artifacts/aisle-perspective-proof/README.md', 'verification.md')
    for name in ['src/lib/storeAisle.ts', 'src/lib/storeThreshold.ts', 'src/hooks/useStoreThreshold.ts', 'src/components/StoreRoomFrame.tsx', 'src/components/SelectedMixesWall.tsx', 'src/components/AisleScene.css', 'src/components/StoreDolly.css']:
        bundle.write(root / name, 'implementation/' + name)
with zipfile.ZipFile(archive) as check:
    assert check.testzip() is None
    count = len(check.namelist())
if (root / 'dist/images/store-aisle').is_dir():
    shutil.copy2(archive, root / 'dist/images/store-aisle' / archive.name)
    shutil.copy2(source / 'README.md', root / 'dist/images/store-aisle/rough/README.md')
print(json.dumps({'archiveBytes':archive.stat().st_size, 'files':count, 'runtimeAisleBytes':manifest['runtimeAisleBytes']}))
