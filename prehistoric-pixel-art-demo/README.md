# Prehistoric Pixel Art Pack

**This is the free demo: 15 of the 122 assets, with a DEMO mark on every frame.** It is for trying out only, see `LICENSE.txt`.

15 prehistoric 2D pixel art assets, 834 frames, side view.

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

- `sheets/<category>/<asset>.png`: one sheet per asset. Every row is one animation, every frame has the same size, transparent background.
- `sheets/<category>/<asset>.json`: frame size, the point on the ground between the feet, and for each animation its row, frame count, speed and whether it loops.
- `load_sheet.gd`: Godot 4 script that builds the animations from the JSON.

Characters face right. Flip the sprite in your engine to face left.

## Animations

| Character | Animations |
|---|---|
| Triceratops | `stand`, `breathe`, `walk`, `run`, `jump`, `lie`, `sleep`, `attack1`, `attack2`, `eat`, `alert` |
| Velociraptor | `stand`, `breathe`, `walk`, `run`, `jump`, `lie`, `sleep`, `attack1`, `attack2`, `eat`, `sniff` |
| Dire Wolf | `stand`, `breathe`, `walk`, `run`, `jump`, `lie`, `sleep`, `attack1`, `attack2`, `eat`, `sniff`, `howl` |
| Ammonite | `stand`, `breathe`, `swim`, `dash`, `glide`, `lie`, `sleep`, `attack1`, `attack2`, `eat`, `alert` |
| Spear Hunter | `stand`, `breathe`, `walk`, `run`, `jump`, `lie`, `sleep`, `attack1`, `attack2`, `eat`, `alert`, `act` |

`lie` is played once and leads into `sleep`. The attacks and the jump start and end in the standing pose. The jump is drawn with its height, so do not move the sprite up as well.
Plants, flowers, props and icons have one animation, `idle`; some are a single picture. Lava and shallow water are animated tiles.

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

Other engines: slice the sheet by the frame size in the JSON.

## Limits

- Sizes are chosen for readability, not for scientific scale between species.
- Species from different periods are in one pack.
- Not tested inside Unity or GameMaker.
- No sound.

## AI disclosure

The graphics, code and text in this pack were made with an AI model that wrote programs to draw every frame. No image generator was used.

## Licence

For trying out and for prototypes you do not publish. You may not remove the DEMO mark. You may not resell or share the files themselves, train AI on them, or use AI to copy them. See `LICENSE.txt`.
