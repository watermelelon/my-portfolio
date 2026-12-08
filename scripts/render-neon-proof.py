"""Copy the actual vector export capture as the standalone sign proof.

Run bake-store-plates.mjs (or its --sign-only variant) after exporting the SVG.
This is artwork captured from the SVG, not a screenshot of the website.
"""
from pathlib import Path
from shutil import copyfile

root = Path(__file__).resolve().parents[1]
copyfile(root / 'artifacts/store-plates/sign-proof.png',
         root / 'public/images/store-layers/after-hours-sign-proof.png')
print('Saved the exact neon artwork proof from the SVG capture.')
