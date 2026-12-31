"""Packs the layers that opening.mjs cut into the small pictures of the opening. See README.md."""
import json
import math
import os
import re
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

SRC = sys.argv[1]
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
OUT = os.path.join(ROOT, 'src/mountain/opening')
GROUPS = 4

os.makedirs(OUT, exist_ok=True)
land, bare, crowd, clouds, tablets = (
    np.asarray(Image.open(os.path.join(SRC, name + '.png')).convert('RGBA')).copy()
    for name in ('land', 'bare', 'crowd', 'clouds', 'tablets')
)
H, W = land.shape[:2]
boxes = {}


def save(name, pixels, quality, scale=1, box=None):
    """Keeps only the part that is not empty, and remembers where it goes, in percents."""
    if box is None:
        ys, xs = np.nonzero(pixels[..., 3] > 2)
        box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    left, top, right, bottom = (int(v) for v in box)
    image = Image.fromarray(pixels).crop((left, top, right, bottom))
    if scale != 1:
        image = image.resize((round(image.width * scale), round(image.height * scale)), Image.LANCZOS)
    image.save(os.path.join(OUT, name + '.webp'), quality=quality, alpha_quality=70, method=6)
    boxes[name] = {
        'left': round(left / W * 100, 3),
        'top': round(top / H * 100, 3),
        'width': round((right - left) / W * 100, 3),
        'height': round((bottom - top) / H * 100, 3),
    }


# The shadows of the crowd are baked into the ground, so they become a layer that comes with it.
# Inside the fence the shadow is the mountain's own, and stays.
with_shadow, without = land[..., :3].astype(float), bare[..., :3].astype(float)
people = crowd[..., 3] > 40
y, x = np.mgrid[0:H, 0:W]
# The fence, as an ellipse on the picture. It moves with the height the camera looks at.
framing = open(os.path.join(ROOT, 'src/mountain/framing.ts')).read()
look_y = float(re.search(r'lookY: ([\d.]+)', framing).group(1))
pitch = math.radians(float(re.search(r'pitch: ([\d.]+)', framing).group(1)))
units = float(re.search(r'PICTURE_HEIGHT = ([\d.]+)', framing).group(1))
middle = 0.5073 + look_y * math.cos(pitch) * 0.983 / units
inside = ((x - W / 2) / (W * 0.394)) ** 2 + ((y - H * middle) / (H * 0.0725)) ** 2
outside = np.clip((inside - 0.97) / 0.06, 0, 1)
first = with_shadow + (without - with_shadow) * outside[..., None]

# Under the tablets there is a gap in the summit. It is filled with the stone around it.
ys, xs = np.nonzero(tablets[..., 3] > 40)
gap = np.zeros((H, W), bool)
gap[ys.max() - 26:ys.max() + 8, xs.min() - 6:xs.max() + 6] = True
gap &= first.mean(-1) < 150
gap = ndimage.binary_dilation(gap, iterations=4)
nearest = ndimage.distance_transform_edt(gap, return_distances=False, return_indices=True)
filled = first[nearest[0], nearest[1]]
first[gap] = np.stack([ndimage.gaussian_filter(filled[..., i], 3) for i in range(3)], -1)[gap]
Image.fromarray(first.astype(np.uint8)).save(os.path.join(OUT, 'land.webp'), quality=82, method=6)

dark = np.clip(1 - (with_shadow / np.maximum(first, 1)).min(-1), 0, 1)
dark[(outside == 0) | (dark < 0.015)] = 0
shadow = np.zeros((H, W, 4), np.uint8)
shadow[..., :3] = (60, 45, 40)
shadow[..., 3] = np.clip(dark * 1.2, 0, 1) * 255
save('shadows', shadow, 50, 0.5)

# Every figure joins one of the groups, and all the groups share one box
labels, count = ndimage.label(people, np.ones((3, 3)))
nearest = ndimage.distance_transform_edt(labels == 0, return_distances=False, return_indices=True)
group = np.random.default_rng(3).integers(0, GROUPS, count + 1)[labels[nearest[0], nearest[1]]]
ys, xs = np.nonzero(crowd[..., 3] > 2)
box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
for i in range(GROUPS):
    part = crowd.copy()
    part[..., 3] = np.where(group == i, part[..., 3], 0)
    save(f'crowd-{i + 1}', part, 72, box=box)

save('clouds', clouds, 85)
save('tablets', tablets, 85)
json.dump(boxes, open(os.path.join(OUT, 'boxes.json'), 'w'), indent=2)
print({f: os.path.getsize(os.path.join(OUT, f)) for f in sorted(os.listdir(OUT))})
