# Prehistoric Beads

**This is the free demo: 10 of the 122 assets, with a DEMO mark on every frame.** It is for trying out only, see `LICENSE.txt`.

10 2D prehistoric assets that look like fuse-bead pixel art, drawn at 8x8 pixels per bead.

| Category | Count | Assets |
|---|---|---|
| Dinosaurs | 2 | Triceratops, Velociraptor |
| Animals | 2 | Dire Wolf, Ammonite |
| People | 1 | Spear Hunter |
| Plants | 2 | Ground Fern, Moss Cushion |
| Props | 3 | Hide Tent, Dolmen, Dinosaur Skull |

## Files

- `sheets/<category>/<asset>.png`: bead look, 8 px per bead. The top row faces right. Creatures and people have a second row facing left.
- `small/<category>/<asset>.png`: the same drawing at 1 px per bead, without the bead shine, for low-resolution games.
- `<asset>.json` next to each PNG: position of every frame (`x`, `y`, `w`, `h`), animations and suggested frames per second. Left-facing frames end in `-left`.
- `gif/`: animation previews.
- `manifest.json`: every asset with its category, size in beads and animations.

## Animations

| Kind | Animations |
|---|---|
| Walkers | `stand`, `run`, `jump`, `eat` |
| Flyers and swimmers | `stand`, `fly` or `swim`, `eat` |
| People | `stand`, `run`, `jump`, `act` (the character's own action) |
| Plants, flowers, props | `idle`, some of them animated |
| Tiles | `tile`, lava and water are animated |

Frame order comes from the JSON: `run` plays run0, run1, run2, run1.

## Use in Godot 4

1. Copy a sheet into your project. For `small/`, set the texture filter to Nearest.
2. Add an AnimatedSprite2D, choose *Add frames from a Sprite Sheet*, and enter the number of columns and rows.
3. All frames in a sheet have the same size, so the grid is even.

Other engines: slice the sheet by the frame size in the JSON. Creatures stand on the second bead from the bottom of the frame.

Tiles are 16x16 beads (128x128 px) and repeat without a seam. Backgrounds are 80x45 beads (640x360 px) and repeat left to right.

## Limits

- Sizes are chosen for readability, not for scientific scale between species.
- Species from different periods are in one pack.
- Not tested inside Unity or GameMaker.
- No sound.

## AI disclosure

The graphics, code and text in this pack were made with an AI model that wrote programs to draw every frame. No image generator was used.

## Licence

See `LICENSE.txt`.
