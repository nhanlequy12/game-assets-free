@tool
class_name PixelEffect
extends Sprite2D
## One animated pixel effect. Its colours can be swapped or replaced while it plays.

## The last frame of a one-shot effect has been shown. The node is hidden and can be played again.
signal finished
## The frame on which the force lands is shown. Do damage, sound and screen shake here. Loops never send it.
signal hit

enum Palette { MONSOON, DUSK, JADE, CUSTOM }

@export var palette := Palette.MONSOON:
	set(value):
		palette = value
		_apply()
## Used when Palette is Custom. Dark to light. Give as many colours as the presets have.
@export var custom_colors: PackedColorArray:
	set(value):
		custom_colors = value
		_apply()
## A one-pixel line around the effect. Alpha 0 turns it off.
@export var outline := Color.TRANSPARENT:
	set(value):
		outline = value
		_apply()
@export_range(0.0, 1.0) var dissolve := 0.0:
	set(value):
		dissolve = value
		_apply()
@export_range(0.05, 4.0) var speed := 1.0
@export var autoplay := true

@export_group("Effect data")
## How long each frame is shown, in 1/60 s.
@export var frame_ticks: PackedInt32Array
@export var hit_frame := -1
@export var loop := false
@export var monsoon: PackedColorArray
@export var dusk: PackedColorArray
@export var jade: PackedColorArray

var playing := false
var _time := 0.0 # ticks since the current frame appeared


func _ready() -> void:
	_apply()
	if Engine.is_editor_hint():
		return # The editor shows the key frame saved in the scene.
	if autoplay:
		play()
	else:
		hide()


## Starts from the first frame, also when it is already playing.
func play() -> void:
	_time = 0.0
	frame = 0
	playing = true
	show()


## Hides the effect at once. Does not emit finished.
func stop() -> void:
	playing = false
	hide()


## Breaks the effect up over some seconds, then stops it and emits finished. Meant for loops.
func fade_out(seconds := 0.4) -> void:
	var tween := create_tween()
	tween.tween_property(self, "dissolve", 1.0, seconds)
	await tween.finished
	stop()
	dissolve = 0.0
	finished.emit()


func colors() -> PackedColorArray:
	return [monsoon, dusk, jade, custom_colors][palette]


func _process(delta: float) -> void:
	if not playing:
		return
	_time += delta * speed * 60.0
	while playing and _time >= frame_ticks[frame] - 0.001: # float sums can land just below a whole tick
		_time -= frame_ticks[frame]
		if frame < hframes - 1 or loop:
			frame = (frame + 1) % hframes
			if frame == hit_frame:
				hit.emit()
		else:
			stop()
			finished.emit()


func _apply() -> void:
	if material == null: # still loading
		return
	var ramp := colors()
	var full := PackedColorArray()
	for i in 7: # the shader always reads 7 colours
		full.append(ramp[mini(i, ramp.size() - 1)] if ramp else Color.MAGENTA)
	material.set_shader_parameter("ramp", full)
	material.set_shader_parameter("outline_color", outline)
	material.set_shader_parameter("dissolve", dissolve)
