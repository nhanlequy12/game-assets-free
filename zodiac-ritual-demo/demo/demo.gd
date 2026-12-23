extends Node3D
## Keys 1 to 4 show an effect. The camera turns slowly round it.

const SIGNS: Array[String] = ["capricorn"]
const KINDS: Array[String] = ["ritual", "ritual_loop", "ritual_flipbook", "ritual_loop_flipbook"]
const PAUSE := 0.8

var _effect: ZodiacRitual
var _sign := 0
var _kind := 0
var _time := 0.0


func _ready() -> void:
	_show(0, 0)


func _process(delta: float) -> void:
	_time += delta
	$Pivot.rotation.y = 0.45 * sin(_time * 0.25)


func _unhandled_key_input(event: InputEvent) -> void:
	var kind: int = event.keycode - KEY_1
	if event.pressed and kind >= 0 and kind < KINDS.size():
		_show(_sign, kind)
	elif event.pressed and event.keycode in [KEY_LEFT, KEY_RIGHT]:
		_show(posmod(_sign + (1 if event.keycode == KEY_RIGHT else -1), SIGNS.size()), _kind)


func _show(sign_: int, kind: int) -> void:
	_sign = sign_
	_kind = kind
	if _effect:
		_effect.queue_free()
	# Loaded when needed: the sheets of all signs together do not fit into a small graphics card.
	_effect = load("res://zodiac_ritual/%s/%s_%s.tscn" % [SIGNS[_sign], SIGNS[_sign], KINDS[_kind]]).instantiate()
	add_child(_effect)
	_effect.finished.connect(_again.bind(_effect))


func _again(effect: ZodiacRitual) -> void:
	await get_tree().create_timer(PAUSE).timeout
	if is_instance_valid(effect) and effect == _effect:
		effect.play()
