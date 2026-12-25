class_name PrehistoricVoice
extends AudioStreamPlayer2D
## Plays the sounds of one character in time with an AnimatedSprite2D that shows the animations of the
## Prehistoric Pixel Art Pack. Add it as a child of the sprite and set `character`. Every sound starts on
## the frame it was made for, with a different take each time.
## Roars and calls have a dry near version and an echoing far one; the distance to the camera picks it.
## For your own sprites use `play_sound("roar")` instead; it plays at once.

## The id of the character, for example "triceratops". All of them are in sounds.json.
@export var character := "triceratops"
## Where the `ogg` or `wav` folder of this pack is. sounds.json is looked for beside it.
@export_dir var folder := "res://ogg"
## From this many pixels between the character and the middle of the view the far version plays.
## Keep it well below `max_distance`, or a far roar is too quiet to hear.
@export var far_from := 900.0

var _starts := {}
var _streams := {}
var _far := {}
var _last := []


func _ready() -> void:
	var data = JSON.parse_string(FileAccess.get_file_as_string(folder.get_base_dir().path_join("sounds.json")))
	assert(data is Dictionary and data.has(character), "No sounds for %s" % character)
	for anim: String in data[character].sounds:
		var sound: Dictionary = data[character].sounds[anim]
		var place := "%s/%s" % [data[character].category, character]
		_starts[anim] = int(sound.start_frame)
		_streams[anim] = _takes(sound.files, place)
		if sound.has("far_files"):
			_far[anim] = _takes(sound.far_files, place)
	var sprite := get_parent() as AnimatedSprite2D
	if sprite:
		sprite.frame_changed.connect(_on_frame.bind(sprite))
		sprite.animation_changed.connect(_on_frame.bind(sprite))
		_on_frame(sprite)


func play_sound(anim: String) -> void:
	stream = _far[anim] if _far.has(anim) and _distance() >= far_from else _streams[anim]
	play()


func _takes(files: Array, place: String) -> AudioStreamRandomizer:
	var takes := AudioStreamRandomizer.new()
	takes.playback_mode = AudioStreamRandomizer.PLAYBACK_RANDOM_NO_REPEATS
	for file: String in files:
		takes.add_stream(-1, load(folder.path_join("%s/%s.%s" % [place, file, folder.get_file()])))
	return takes


func _distance() -> float:
	var middle := get_canvas_transform().affine_inverse() * (get_viewport_rect().size / 2)
	return global_position.distance_to(middle)


func _on_frame(sprite: AnimatedSprite2D) -> void:
	var now := [sprite.animation, sprite.frame, Engine.get_process_frames()]
	if now != _last and _starts.get(String(sprite.animation), -1) == sprite.frame:
		# A short loop comes round before its sound is over: let it finish.
		if not (playing and stream in [_streams[String(sprite.animation)], _far.get(String(sprite.animation))] and sprite.sprite_frames.get_animation_loop(sprite.animation)):
			play_sound(sprite.animation)
	_last = now
