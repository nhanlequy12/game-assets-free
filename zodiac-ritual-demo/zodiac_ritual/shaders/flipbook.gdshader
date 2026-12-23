// Plays a sheet of 8 x 8 pictures on a quad that faces the camera. The sheet is premultiplied; the emission sheet holds the light above 1.
shader_type spatial;
render_mode unshaded, blend_premul_alpha, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled;

uniform sampler2D sheet : source_color, repeat_disable, filter_linear_mipmap;
uniform sampler2D emission : repeat_disable, filter_linear_mipmap;
uniform int columns = 8;
uniform int rows = 8;
uniform float frame = 0.0;
uniform float glow = 3.0; // How much light the emission sheet adds.
uniform float presence : hint_range(0.0, 1.0) = 1.0;
uniform bool upright = true; // Turns to the camera, but does not lean.

void vertex() {
	vec3 up = upright ? vec3(0.0, 1.0, 0.0) : INV_VIEW_MATRIX[1].xyz;
	vec3 right = normalize(cross(up, INV_VIEW_MATRIX[2].xyz));
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(vec4(right * length(MODEL_MATRIX[0].xyz), 0.0), vec4(up * length(MODEL_MATRIX[1].xyz), 0.0), vec4(cross(right, up), 0.0), MODEL_MATRIX[3]);
}

void fragment() {
	int cell = int(frame + 0.01) % /* the track may end up a hair below a whole number */ (columns * rows);
	vec2 uv = (vec2(float(cell % columns), float(cell / columns)) + UV) / vec2(float(columns), float(rows));
	vec4 picture = texture(sheet, uv);
	ALBEDO = picture.rgb * (1.0 + texture(emission, uv).r * glow) * presence;
	ALPHA = pow(picture.a, 2.2) * presence; // The colours became linear when they were read, the alpha has to follow.
}
