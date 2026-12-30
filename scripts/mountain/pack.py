"""Packs the output of build.py into the small files the app loads. See README.md."""
import base64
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
# Muted cloth colors of the crowd
CLOTH = ['4a4f58', '2f333b', '7d7568', '5f6b7d', '8d7a66', '3d3a3e', '6c6258', '93897b', '46536a', '5b4a43', 'a1937f', '383f4b']

# build.py writes `window.SINAI_DATA={...}`
text = open(os.path.join(SRC, 'sinai-data.js')).read()
scene = json.loads(text[text.index('{'):text.rindex('}') + 1])
blob = bytearray()


def put(array):
    while len(blob) % 4:
        blob.append(0)
    offset = len(blob)
    blob.extend(array.tobytes())
    return offset


def read(text, dtype, width):
    return np.frombuffer(base64.b64decode(text), dtype).reshape(-1, width)


def quantize(values):
    low = values.min(axis=0)
    span = np.maximum(values.max(axis=0) - low, 1e-6)
    return np.round((values - low) / span * 65535).astype(np.uint16), low, span


# How each attribute is stored: source type, components, name in the manifest
KINDS = {'p': ('<f4', 3, 'position'), 'u': ('<f4', 2, 'uv'), 'c': ('u1', 3, 'color'), 't': ('<f4', 1, 'hue'), 'l': ('<f4', 1, 'line'), 'k': ('u1', 1, 'part'), 'i': ('u1', 1, 'lump')}


def mesh(source):
    columns, meta = [], []
    for key, (dtype, width, name) in KINDS.items():
        if key not in source:
            continue
        values = read(source[key], dtype, width)
        if dtype == '<f4':
            stored, low, span = quantize(values.astype(np.float64))
            info = {'min': [round(float(x), 6) for x in low], 'span': [round(float(x), 6) for x in span]}
        else:
            stored, info = values, {}
        columns.append(stored)
        meta.append((name, width, info))
    joined = np.concatenate([c.astype(np.uint16) for c in columns], axis=1)
    _, first, index = np.unique(joined, axis=0, return_index=True, return_inverse=True)
    index = index.reshape(-1)
    assert len(first) < 65536
    result = {'vertices': len(first), 'index': {'offset': put(index.astype('<u2')), 'count': len(index)}, 'attributes': {}}
    for stored, (name, width, info) in zip(columns, meta):
        result['attributes'][name] = {'offset': put(stored[first]), 'size': width, 'type': 'u8' if stored.dtype == np.uint8 else 'u16', **info}
    return result


def lumps(clouds):
    """Which lump of cloud each corner belongs to: on each side one body, then its small torn pieces."""
    count = len(read(clouds['p'], '<f4', 3))
    side, body, piece = count // 2, 196 * 3, 60
    at = np.arange(count) % side
    lump = np.where(at < body, 0, 1 + (at - body) // piece) + 4 * (np.arange(count) // side)
    return base64.b64encode(lump.astype(np.uint8).tobytes())


scene['clouds']['i'] = lumps(scene['clouds'])
manifest = {
    'height': scene['H'],
    'groundSize': scene['GS'],
    'stones': [{'center': s['p'], 'size': [s['w'], s['h'], s['d']], 'yaw': s['yaw']} for s in scene['stones']],
    'cloth': [[round((int(c[i:i + 2], 16) / 255) ** 2.2, 4) for i in (0, 2, 4)] for c in CLOTH],
    'rocks': [mesh(r) for r in scene['rocks']],
    'mountain': mesh(scene['mountain']),
    'clouds': mesh(scene['clouds']),
    'fence': mesh(scene['fence']),
    'figures': [mesh(k) for k in scene['kinds']],
}
# x, z, turn, figure, scale, cloth
people = np.array(scene['people'], np.float32)
manifest['people'] = {'offset': put(people), 'count': len(people), 'stride': people.shape[1]}

os.makedirs(OUT, exist_ok=True)
open(os.path.join(OUT, 'mountain.gz.bin'), 'wb').write(gzip.compress(bytes(blob), 9, mtime=0))
json.dump(manifest, open(MANIFEST, 'w'), separators=(',', ':'))
for source, target, quality in (('rocks', 'rocks', 86), ('light0', 'light-out', 84), ('light1', 'light-in', 84), ('ground', 'ground', 84), ('bg', 'sky', 84)):
    Image.open(os.path.join(SRC, source + '.jpg')).save(os.path.join(OUT, target + '.webp'), quality=quality, method=6)
print({f: os.path.getsize(os.path.join(OUT, f)) // 1024 for f in sorted(os.listdir(OUT))}, os.path.getsize(MANIFEST) // 1024)
