# Blackstrap

A first-person frontier game. Rebuild a ghost town by day, hold it by night, and dig for what’s under it.

Plain HTML and JavaScript with three.js. There is no build step.

## Running it

The game uses JavaScript modules, so it needs a local server rather than opening the file directly:

```sh
npx serve game   # then open /blackstrap/
```

Add `#dev` to the address for `dev` in the console.

## Desktop app

`desktop/` is a small Electron app that opens the `game/` folder as it is, so there is one copy of the game.

```sh
cd desktop
npm install
npm start      # play it
npm test       # play it briefly and check that saves work
npm run dist   # build an installer for this computer into desktop/dist/
```

To release a version, push a tag. GitHub Actions builds the Windows, Mac and Linux apps, tests each one
and puts them on the Releases page:

```sh
git tag v0.1.0
git push origin v0.1.0
```

The apps aren’t signed by a known developer, so Windows and Mac warn before opening them the first time.

## What’s where

- `game/blackstrap/`: the game. Numbers and names are in `js/data.js`, rules and the save in `js/state.js`,
  the fog in `js/fog.js`.
- `game/office/three/`: three.js 0.180.0, copied unmodified from npm. The game loads it from `../office/three/`,
  so keep the two folders side by side.
- `desktop/`: the desktop app. The icon is `build/icon.png`.
- `art/`: concept art and the sources for the enemy sheets (`art/concept/sprites.py`).

The font, Jersey 15, is under the OFL.

Saves are in the browser’s `localStorage`, so they belong to the address the game is served from.
The desktop app has its own (`app://blackstrap`, which must not change). To move a game between them, use
Save to a file and Open a save file in the menu.
