class_name PrehistoricSheet
## Turns a sheet of this pack into SpriteFrames, with every animation cut and timed:
##     $AnimatedSprite2D.sprite_frames = PrehistoricSheet.frames("res://sheets/dinosaurs/tyrannosaurus.json")
##     $AnimatedSprite2D.offset = PrehistoricSheet.ground_offset("res://sheets/dinosaurs/tyrannosaurus.json")
## Turn off `centered`, so the node's position is the point between the feet. Use flip_h to face left.


static func _read(json_path: String) -> Dictionary:
	var data = JSON.parse_string(FileAccess.get_file_as_string(json_path))
	assert(data is Dictionary, "Cannot read %s" % json_path)
	return data


static func frames(json_path: String) -> SpriteFrames:
	var data := _read(json_path)
	var sheet: Texture2D = load(json_path.get_base_dir().path_join(data.image))
	var columns := int(data.columns)
	var out := SpriteFrames.new()
	out.remove_animation(&"default")
	for anim: String in data.animations:
		var a: Dictionary = data.animations[anim]
		out.add_animation(anim)
		out.set_animation_speed(anim, a.fps)
		out.set_animation_loop(anim, a.loop)
		for i in int(a.frames):
			var piece := AtlasTexture.new()
			piece.atlas = sheet
			piece.region = Rect2(i % columns * data.frame_width, (int(a.row) + i / columns) * data.frame_height, data.frame_width, data.frame_height)
			out.add_frame(anim, piece)
	return out


static func ground_offset(json_path: String) -> Vector2:
	var data := _read(json_path)
	return -Vector2(data.ground_x, data.ground_y)
