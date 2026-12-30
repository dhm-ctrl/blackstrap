# Blackstrap

A first-person frontier game. Rebuild a ghost town by day, hold it by night, and dig for what’s under it.

Plain HTML and JavaScript with three.js. There is no build step.

## Running it

The game uses JavaScript modules, so it needs a local server rather than opening the file directly:

```sh
npx serve game   # then open /blackstrap/
```

Add `#dev` to the address for `dev` in the console.

## What’s where

- `game/blackstrap/`: the game. Numbers and names are in `js/data.js`, rules and the save in `js/state.js`,
  the fog in `js/fog.js`.
- `game/office/three/`: three.js 0.180.0, copied unmodified from npm. The game loads it from `../office/three/`,
  so keep the two folders side by side.
- `art/`: concept art and the sources for the enemy sheets (`art/concept/sprites.py`).

The font, Jersey 15, is under the OFL.

Saves are in the browser’s `localStorage`, so they belong to the address the game is served from.
