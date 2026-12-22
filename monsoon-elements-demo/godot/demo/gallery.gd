extends Control
## Every effect at once. Click one to see it large; the controls change all of them.

const COLUMNS := 10 # 5 rows fit
const BACKGROUNDS: Array[Color] = [Color("262d38"), Color("6d8a5f"), Color("d9d2bd")]

var effects: Array[PixelEffect] = []
var large: PixelEffect

@onready var grid: Control = $Grid
@onready var title: Label = $Side/Title


func _ready() -> void:
	var files := Array(ResourceLoader.list_directory("res://monsoon_vfx")).filter(func(f: String) -> bool: return f.ends_with(".tscn"))
	for i in files.size():
		var fx := _spawn(files[i])
		grid.add_child(fx)
		fx.position = Vector2(i % COLUMNS * 64, i / COLUMNS * 64) - fx.offset
		effects.append(fx)
		var hit := Button.new()
		hit.flat = true
		hit.focus_mode = Control.FOCUS_NONE
		hit.position = Vector2(i % COLUMNS * 64, i / COLUMNS * 64)
		hit.size = Vector2(64, 64)
		hit.tooltip_text = files[i].get_basename()
		hit.pressed.connect(_show_large.bind(files[i]))
		grid.add_child(hit)
	_show_large(files[0])

	for i in BACKGROUNDS.size():
		$Side/Background.add_item(["Dark", "Grass", "Light"][i])
	for text in ["Monsoon", "Dusk", "Jade"]:
		$Side/Palette.add_item(text)
	$Side/Background.item_selected.connect(func(i: int) -> void: $Back.color = BACKGROUNDS[i])
	$Side/Palette.item_selected.connect(func(i: int) -> void: _each(func(fx: PixelEffect) -> void: fx.palette = i as PixelEffect.Palette))
	$Side/Outline.toggled.connect(func(on: bool) -> void: _each(func(fx: PixelEffect) -> void: fx.outline = Color.WHITE if on else Color.TRANSPARENT))
	$Side/Dissolve.value_changed.connect(func(v: float) -> void: _each(func(fx: PixelEffect) -> void: fx.dissolve = v))
	$Side/Speed.value_changed.connect(func(v: float) -> void: _each(func(fx: PixelEffect) -> void: fx.speed = v))


func _spawn(file: String) -> PixelEffect:
	var fx: PixelEffect = load("res://monsoon_vfx/" + file).instantiate()
	fx.finished.connect(func() -> void: get_tree().create_timer(0.5).timeout.connect(fx.play))
	return fx


func _show_large(file: String) -> void:
	var old := large
	large = _spawn(file)
	if old:
		large.palette = old.palette
		large.outline = old.outline
		large.dissolve = old.dissolve
		large.speed = old.speed
		old.queue_free()
	large.scale = Vector2(2, 2) # 2x of the 2x window, still on whole pixels
	$Large.add_child(large)
	large.position = -large.offset * 2
	title.text = file.get_basename()


func _each(change: Callable) -> void:
	for fx in effects:
		change.call(fx)
	change.call(large)
