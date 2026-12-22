# Monsoon Elements

Free demo of Monsoon Elements: 9 animated pixel effects of water, fire and lightning, 107 frames, drawn at 64x64. **Every frame of the demo has a DEMO watermark.**

The full pack has no watermark and 49 effects. It adds the river village set (thrown conical hat, leaping carp, bamboo, banana leaf, firecrackers, lotus lantern and more), more water, fire and lightning, and ice, wind, earth, mud, smoke and plants. It uses the same folder and names: copy it over this demo and the watermark is gone, with no changes to your scenes.

- **Godot 4:** one drag-and-drop scene per effect, with a shader for palettes, outline and dissolve
- **Any engine:** sprite sheets and single frames as PNG
- **Three palettes:** `monsoon` (natural), `dusk` (purple and orange), `jade` (green and teal). In Godot you can also use your own colours.

## Godot 4

1. Copy the folder `godot/monsoon_vfx` into the root of your project, so its path is `res://monsoon_vfx/`.
2. Drag a scene, for example `fire_bolt.tscn`, into your level.
3. Pick a palette in the Inspector.

No plugin is needed. To see everything at once, open the `godot` folder as a project and run it.

| Setting | What it does |
|---|---|
| Palette | Monsoon, Dusk, Jade or Custom |
| Custom Colors | Your colours, dark to light, used when Palette is Custom |
| Outline | One-pixel line around the effect. Alpha 0 turns it off |
| Dissolve | 0 to 1, breaks the effect up in clusters of pixels |
| Speed | Playback speed |
| Autoplay | Plays when the scene enters the tree. Otherwise it stays hidden until `play()` |

From code:

```gdscript
var hit: PixelEffect = preload("res://monsoon_vfx/fire_hit.tscn").instantiate()
hit.finished.connect(hit.queue_free) # effects hide when they end, they do not free themselves
add_child(hit)
hit.global_position = target.global_position
```

- `hit` is sent on the frame where the force lands: do damage, sound and screen shake there. Loops do not send it.
- `play()` starts from the first frame, `stop()` hides the effect at once.
- `fade_out(0.4)` dissolves a looping effect, then stops it and emits `finished`.
- To face left, set `scale.x = -1`. Do not use Flip H: it ignores the pivot.

### The shader on your own sprites

`pixel_fx.gdshader` also works on ordinary sprites. Put it in a ShaderMaterial, leave `recolor` off, and use `flash`, `outline_color` and `dissolve`, for example for hits and deaths. Set `cell` to the size of one frame if it is not 64. The outline needs one empty pixel around the drawing inside each frame.

## Other engines

- `png/sheets/<palette>/`: one row per effect. The name ends in `_strip<frames>`
- `png/sheets_2x/<palette>/`: the same, doubled. No extra detail
- `png/frames/<palette>/<effect>/`: single frames
- `gif/`: a preview of each effect on a dark background
- `manifest.json`: frames, FPS, frame times, hit frame, loop, pivot, colours and file paths

One-shot effects are not played at an even speed: they rush in, hold the hit frame twice as long and slow down as they fade. The Godot scenes do this for you. Elsewhere, set the time of each frame from `frame_ticks` (in 1/60 s); `hit_frame` counts from 0, and -1 means a loop. A fixed FPS also works, but hits feel softer.

Use nearest-neighbour (point) filtering and no compression. Pivots are pixels from the top left of a 64x64 frame. Every pixel is fully solid or fully clear.

## Effects

### Water and ice

| Name | What it is | Frames | FPS | Plays | Pivot |
|---|---|---|---|---|---|
| `water_splash` | Drop hits water: crown, rebound column, ripples | 14 | 15 | once | 32, 54 |
| `water_bolt` | Water projectile, flies right | 12 | 15 | loop | 43, 32 |
| `water_hit` | Water projectile impact | 9 | 16 | once | 28, 32 |
| `rain_splash` | Patch of rain hitting the ground | 18 | 15 | loop | 32, 54 |

### Lightning and wind

| Name | What it is | Frames | FPS | Plays | Pivot |
|---|---|---|---|---|---|
| `lightning_strike` | Bolt from above with ground sparks | 13 | 15 | once | 32, 54 |
| `spark_hit` | Small electric impact | 7 | 16 | once | 32, 32 |
| `thunder_orb` | Electric projectile, flies right | 12 | 14 | loop | 32, 32 |

### Fire, plants and pickups

| Name | What it is | Frames | FPS | Plays | Pivot |
|---|---|---|---|---|---|
| `fire_bolt` | Fire projectile, flies right | 12 | 15 | loop | 40, 32 |
| `fire_hit` | Fire projectile impact | 10 | 16 | once | 32, 32 |

Effects that play "around a character" leave the middle free for a sprite of about 24x32 pixels.

## Tested with

Godot 4.8 on Windows 10 with one NVIDIA card, in the Compatibility, Mobile and Forward+ renderers: every effect, in all three palettes, was compared pixel by pixel with the PNG files.

Not tested: other Godot versions, other graphics cards, HDR 2D, web, phones, Unity and GameMaker.

## Limits

- Each effect faces one way. Projectiles and slashes are drawn for the right.
- Each effect node has its own material, so many at once are not drawn in one batch.
- No sound.

## AI disclosure

The graphics, code and text were made with an AI model (Claude): it wrote programs that draw every frame. No image generator was used. A person chose the direction and approved the final set.

## Licence

Free to try, also in prototypes that you do not publish. Not for released games or other published work. You may not remove or hide the watermark, by hand or with AI or other tools, train AI on the files, or use AI to copy them. The full pack may be used in unlimited personal and commercial projects. See `LICENSE.txt`.
