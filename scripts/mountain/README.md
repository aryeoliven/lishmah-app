# The mountain of the path screen

The 3D Mount Sinai is sculpted by code in Blender, and all of its light is baked into textures. The app only draws the result, which keeps it light on phones.

Nothing here runs in the build. Run it only to change the mountain itself: its shape, stones, tablets, clouds, fence or crowd.

```bash
pip install bpy numpy scipy opencv-python-headless pillow   # Python 3.13 for bpy 5.3
mkdir -p /tmp/mountain && cd /tmp/mountain   # with bg.jpg in it
python3 <repo>/scripts/mountain/build.py 0.12   # quick look, about 2 minutes
python3 <repo>/scripts/mountain/build.py 0.9    # final quality, about 15 minutes on 2 cores
python3 <repo>/scripts/mountain/pack.py .       # writes src/mountain/files/ and src/mountain/manifest.json
```

- `build.py` builds the stones, tablets, clouds, fence, crowd and light. `mount.py` builds the mountain itself: the panels, the gradient of each one and the contour lines. The look follows `docs/design/mountain-reference.png`. The number is the bake quality.
- The light is baked twice, with the stones out and with the stones in. The app mixes the two around each stone, so the shadow follows a stone that sinks.
- To move only the people, add `crowd` and skip the rest of the light. It takes about 2 minutes at 0.9 and leaves the mountain, stones and light files as they are:

  ```bash
  python3 <repo>/scripts/mountain/build.py 0.9 crowd
  python3 <repo>/scripts/mountain/pack_crowd.py .   # the people and the ground under them
  ```

  Then cut the opening again and replace `poster.webp`, as described below.
- `bg.jpg`, the sky, is not generated: it is the app's paper (`public/illustrations/paper.webp`). Put it in the working folder before `pack.py`.
- `poster.webp` is not generated either. It is a picture of the scene at rest, with no names, no climber and no active stone, 1020 by 2000, with 17 units of the scene from top to bottom (`PICTURE_HEIGHT` in `framing.ts`), and only the victory screen shows it. Replace it when the look changes.
- The mesh is stored as gzip (`mountain.gz.bin`), because the server does not compress this kind of file. The app unpacks it.
- **The opening** (`src/mountain/opening/`) is cut from the scene itself, so it sits exactly over the 3D. Run this after every change to how the mountain looks.

  ```bash
  mkdir -p /tmp/opening
  node scripts/mountain/opening.mjs /tmp/opening      # draws the layers (needs Playwright, installed globally)
  python3 scripts/mountain/opening.py /tmp/opening    # writes src/mountain/opening/
  ```

- Camera, stone depth and positions on the screen: `src/mountain/framing.ts`. Shine, lines, sky and storm: `src/mountain/shaders.ts`. The climber: `climber.ts`. The moment an aliyah is completed: `celebration.ts`.
