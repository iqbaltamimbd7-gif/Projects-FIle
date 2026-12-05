# Editable archipelago assets

Use Blender 4.3 or newer, Python 3 and Pillow. From this folder run:

```sh
sh render.sh web graphics print photo packaging
```

Each name writes a WebP with an alpha channel, a triangle mesh and camera metadata into the assets folder. The generator reuses the original authored waterfront geometry in `courtyard-original.py`. The three independent studio scenes are in `neighborhoods.py`. The stepped Penang gallery is enlarged in `render-islands.py`. Each sprite keeps its authored transparent canvas, for registration with the orbit mesh. Each JSON file provides the local world-space bridge socket, orthographic span, target and origin position. Footprint bounds are ordered [minX, minY, maxX, maxY]. Coordinates use Z up. No bridge between districts or link lettering is included.
