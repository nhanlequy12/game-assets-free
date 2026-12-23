class_name ZodiacRitual
extends Node3D
## Plays one ritual. The timing lives in the AnimationPlayer "Timeline", animation "ritual".
## A one-shot ends by itself. A loop fades in with play() and out with stop().

## Emitted when a one-shot has ended or a loop has faded out.
signal finished

const FADE := 0.5

@export var autoplay := true
@export_range(0.1, 4.0, 0.05) var speed := 1.0

var playing := false
## Animated by the Timeline: names of the one-shot particle nodes to fire, separated by spaces.
var burst := "":
	set(value):
		burst = value
		for part_name in burst.split(" ", false):
			get_node(part_name).restart()

var _fade: Tween
var _presence := 0.0

@onready var _timeline: AnimationPlayer = $Timeline


func _ready() -> void:
	_timeline.animation_finished.connect(func(_name: StringName) -> void: _finish())
	visible = false
	if autoplay:
		play()


func play() -> void:
	if _fade:
		_fade.kill()
	visible = true
	playing = true
	_timeline.stop()
	_timeline.play(&"ritual", -1, speed)
	_timeline.advance(0.0)
	if _loops():
		_fade_to(1.0)
	else:
		_set_presence(1.0)


func stop() -> void:
	if not playing:
		return
	if _loops():
		_fade_to(0.0)
		_fade.tween_callback(_finish)
	else:
		_finish()


func _loops() -> bool:
	return _timeline.get_animation(&"ritual").loop_mode != Animation.LOOP_NONE


func _fade_to(value: float) -> void:
	if _fade:
		_fade.kill()
	_fade = create_tween()
	_fade.tween_method(_set_presence, _presence, value, FADE / speed)


func _set_presence(value: float) -> void:
	_presence = value
	for part in find_children("*", "GeometryInstance3D", true, false):
		if part.material_override is ShaderMaterial:
			part.material_override.set_shader_parameter(&"presence", value)
	var light: OmniLight3D = get_node_or_null(^"Light")
	if light:
		light.light_specular = value * 0.5
		light.omni_range = maxf(value * 8.0, 0.01)


func _finish() -> void:
	if not playing:
		return
	playing = false
	visible = false
	_presence = 0.0
	_timeline.stop()
	finished.emit()
