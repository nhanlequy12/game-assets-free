# Prehistoric Pixel Art Pack

Made by Liam Le.

**This is the free demo: 15 of the 143 assets, with a DEMO mark on every frame.** It is for trying out only, see `LICENSE.txt`.

15 prehistoric 2D pixel art assets, 2,596 frames, side view.

| Category | Count | Assets |
|---|---|---|
| Dinosaurs | 2 | Triceratops, Velociraptor |
| Animals | 2 | Dire Wolf, Ammonite |
| People | 1 | Spear Hunter |
| Plants | 2 | Ground Fern, Conifer Sapling |
| Flowers | 2 | Sunburst Daisy, Bell Flower |
| Props | 2 | Hide Tent, Dolmen |
| Icons | 2 | Meat on the Bone, Bone |
| Tiles | 2 | Grass, Dirt |

## Files

- `sheets/<category>/<asset>.png`: one sheet per asset. Every animation starts on a new row; a long one goes on in the row below. Every frame has the same size, transparent background.
- `sheets/<category>/<asset>.json`: frame size, `columns` (frames in a full row), the point on the ground between the feet, and for each animation its first row, frame count, speed and whether it loops. Frame `i` is in column `i % columns`, row `row + i / columns` rounded down.
- `load_sheet.gd`: Godot 4 script that builds the animations from the JSON.

Characters face right. Flip the sprite in your engine to face left.

## Animations

| Character | Animations |
|---|---|
| Triceratops | `stand`, `breathe`, `walk`, `run`, `jump`, `lie`, `sleep`, `attack1`, `attack2`, `eat`, `alert`, `roar`, `hurt`, `bleed`, `death` |
| Velociraptor | `stand`, `breathe`, `walk`, `run`, `jump`, `lie`, `sleep`, `attack1`, `attack2`, `eat`, `roar`, `sniff`, `hurt`, `bleed`, `death` |
| Dire Wolf | `stand`, `breathe`, `walk`, `run`, `jump`, `lie`, `sleep`, `attack1`, `attack2`, `eat`, `sniff`, `howl`, `hurt`, `bleed`, `death` |
| Ammonite | `stand`, `breathe`, `swim`, `dash`, `glide`, `lie`, `sleep`, `attack1`, `attack2`, `eat`, `alert`, `hurt`, `bleed`, `death` |
| Spear Hunter | `stand`, `breathe`, `walk`, `run`, `jump`, `lie`, `sleep`, `attack1`, `attack2`, `eat`, `alert`, `roar`, `act`, `hurt`, `bleed`, `death` |

`hurt`, `bleed` and `death` start from the standing pose. The flyers' `death` starts from `fly` and falls to the ground. `death` ends lying still: hold its last frame.

**Blood is only in `bleed`.** `hurt` and `death` have none, so a game without blood can leave that one animation out. There are no organs or severed limbs. The child is never wounded and never dies: it has a mild `hurt` (it stumbles, sits and gets up) and `run_away` instead.

The voice animation is called `roar`; Parasaurolophus and the mammoth have `call`, Corythosaurus `honk`, the dire wolf `howl` and Cryolophosaurus `display` instead. Dunkleosteus, ammonite, trilobite and the child have none.

`lie` is played once and leads into `sleep`. The attacks and the jump start and end in the standing pose. The jump is drawn with its height, so do not move the sprite up as well.
Plants, flowers, props and icons have one animation, `idle`; some are a single picture. Lava and shallow water are animated tiles.

Characters move at 15 to 44 frames a second, so they stay smooth in a game that runs at 60.

## Use in Godot 4

1. Copy `sheets/` and `load_sheet.gd` into your project. Set the default texture filter to Nearest.
2. Add an AnimatedSprite2D with this script:

```gdscript
extends AnimatedSprite2D

func _ready() -> void:
	var file := "res://sheets/dinosaurs/triceratops.json"
	centered = false
	sprite_frames = PrehistoricSheet.frames(file)
	offset = PrehistoricSheet.ground_offset(file)
	play("walk")
```

The JSON files are read while the game runs, so add `*.json` to the non-resource files in your export preset.

Other engines: slice the sheet by the frame size in the JSON, left to right and top to bottom. No sheet is wider than 4096 px.

## Limits

- Sizes are chosen for readability, not for scientific scale between species.
- Species from different periods are in one pack.
- Not tested inside Unity or GameMaker.
- No sound in this download. Matching roars, attacks and cries are a separate pack, Prehistoric Creature Sounds: https://liamle.itch.io/prehistoric-creature-sounds-dinosaur-sfx

## AI disclosure

The graphics, code and text in this pack were made with an AI model that wrote programs to draw every frame. No image generator was used.

## Licence

For trying out and for prototypes you do not publish. You may not remove the DEMO mark. You may not resell or share the files themselves, train AI on them, or use AI to copy them. See `LICENSE.txt`.
