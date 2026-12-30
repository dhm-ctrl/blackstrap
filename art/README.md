# Frontier

Ideas and art for a first-person frontier RPG. The game itself is Blackstrap, in `game/blackstrap/`.

- `browser/`: the first pass, four games as one page with a 3D scene each. To run it, copy it to
  `game/frontier/`, where it shares the game’s copy of three.js.
- `concept/`: concept art for Blackstrap and Second Dusk in four styles (`classic`, `pixel`, `ink`, `gouache`),
  modelled in Python and rendered with Blender. `scenes.py` has the models and lighting, `paint.py` the finish.
  `blackstrap-fp` is the first-person view. Render `pixel` 640 wide; it comes out three times larger. Pictures are in `out/`.
- `concept/sprites.py`: renders the game's enemy sheets, `python sprites.py pale pale.png`, into its `img/`.
- `ui/`: a clickable mock-up of Blackstrap's interface. Open `index.html`.

```sh
cd art/concept
pip install bpy numpy scipy pillow OpenEXR
python scenes.py blackstrap ink out.exr 1920 20   # or dusk; width and samples
python paint.py blackstrap ink out.exr blackstrap-ink.png
```
