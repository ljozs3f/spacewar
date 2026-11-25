# Raw images

Put your raw images here, then run `make assets`. The processed files go to `public/assets/`.

- Large square PNGs (about 1024x1024).
- Background either transparent or flat solid magenta `#FF00FF`.
- Avoid magenta and strong pink right at the sprite's outline; colours inside the sprite are safe.
- File names must match `src/config/assets.ts` (e.g. `player.png`, `enemy_drone.png`, `bg_space.png`).

Missing files are fine: the game draws a placeholder for every image that does not exist.
This folder is ignored by git except for this README (see `.gitignore`).
