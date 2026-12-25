# Prehistoric Creature Sounds (free demo)

Made by Liam Le.

28 of the 1,939 files of Prehistoric Creature Sounds, for trying out in your own project: one take of each sound, roars near and far, of Triceratops, Velociraptor, dire wolf, ammonite and spear hunter. They are the characters of the free demo of the Prehistoric Pixel Art Pack, so the two demos work together. The demo files are OGG at a lower quality than the full pack (32 kHz, about 56 kbps).

- `ogg/<category>/<character>/`: the sounds.
- `sounds.json`: the animation frame each sound starts on.
- `prehistoric_voice.gd`: Godot 4 script. Add an AudioStreamPlayer2D as a child of an AnimatedSprite2D, give it this script and set `character`, for example `triceratops`. With your own sprites call `play_sound("roar")`.

The full pack has 63 characters and 4 to 6 takes of every sound, as WAV (48 kHz, 16-bit) and OGG.

## AI disclosure

The sounds are cut from CC0 and public domain recordings of real animals, people, wood and stone. The code that does it and the text were written with an AI model (Claude). No audio generator was used.

## Licence

Free to try, also in prototypes that you do not publish. Not for released games or other published work. You may not resell or share the files themselves, train AI on them, or use AI to copy them. See LICENSE.txt.
