"""Puts a new crowd into the files the app loads, and leaves the mountain as it is. See README.md."""
import gzip
import json
import os
import sys

import numpy as np
from PIL import Image

SRC = sys.argv[1] if len(sys.argv) > 1 else '.'
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
OUT = os.path.join(ROOT, 'src/mountain/files')
MANIFEST = os.path.join(ROOT, 'src/mountain/manifest.json')
MESH = os.path.join(OUT, 'mountain.gz.bin')

manifest = json.load(open(MANIFEST))
people = np.array(json.load(open(os.path.join(SRC, 'people.json'))), np.float32)
blob = gzip.decompress(open(MESH, 'rb').read())
old = manifest['people']
# pack.py writes the people last
assert len(blob) == old['offset'] + old['count'] * old['stride'] * 4
blob = blob[:old['offset']] + people.tobytes()
manifest['people'] = {'offset': old['offset'], 'count': len(people), 'stride': people.shape[1]}
open(MESH, 'wb').write(gzip.compress(blob, 9, mtime=0))
json.dump(manifest, open(MANIFEST, 'w'), separators=(',', ':'))
Image.open(os.path.join(SRC, 'ground.jpg')).save(os.path.join(OUT, 'ground.webp'), quality=84, method=6)
print(len(people), 'people')
