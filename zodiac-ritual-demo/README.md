# Zodiac Ritual VFX 3D - Free demo

Made by Liam Le.

**This is the free demo: 1 of the 12 signs, Capricorn, exactly as it is in the full pack.** It has 2 of the 24 effects, a one-shot and a loop, each as a 3D scene and as a flipbook. It is for trying out only, see `LICENSE.txt`.

A sea-goat leaps to the top of a wheel of light, touches it with its horns, and ice runs down the rim on both sides.

## Try it

Import this folder as a project in Godot 4 and press Play. The first import takes a while, because Godot compresses the large sheets once.

| Key | Scene | What it is |
|---|---|---|
| 1 | `capricorn_ritual` | One-shot in 3D, 2.67 s |
| 2 | `capricorn_ritual_loop` | Endless loop in 3D |
| 3 | `capricorn_ritual_flipbook` | The one-shot as a flat picture that turns to the camera |
| 4 | `capricorn_ritual_loop_flipbook` | The loop as a flat picture |

## In your own project

1. Copy the `zodiac_ritual` folder into the root of your project, so the path is `res://zodiac_ritual/`.
2. Drag a scene into a dark level, with its origin at ground level. The wheel faces local +Z.
3. Turn on Glow in your WorldEnvironment and use AgX tone mapping, as in `demo/demo.tscn`.

```gdscript
var ritual: ZodiacRitual = preload("res://zodiac_ritual/capricorn/capricorn_ritual.tscn").instantiate()
add_child(ritual) # Plays at once because Autoplay is on.
ritual.finished.connect(ritual.queue_free)
```

The full pack uses the same folder and file names, so you can copy it over this demo later.

Tested in Godot 4.8 on Windows. Not tested on a phone.

## AI disclosure

Made with AI assistance (Claude). The AI wrote the shaders, the Godot scenes and the scripts that draw the figures. No AI image generator was used, and there are no third-party assets.

## Licence

For trying out and for prototypes you do not publish. You may not resell or share the files themselves, train AI on them, or use AI to copy them. See LICENSE.txt.
