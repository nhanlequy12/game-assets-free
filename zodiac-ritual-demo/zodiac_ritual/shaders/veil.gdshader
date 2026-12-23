// The dark body of the figure: hides the wheel behind it, so that only the drawn lines carry the shape.
shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, shadows_disabled, fog_disabled;

uniform float presence : hint_range(0.0, 1.0) = 1.0;
uniform float darkness : hint_range(0.0, 1.0) = 0.86;
uniform float reveal : hint_range(0.0, 1.0) = 1.0;
uniform float dissolve : hint_range(0.0, 1.0) = 0.0;
varying float shown;

void vertex() {
	float order = COLOR.r;
	float away = max(dissolve * 1.7 - (1.0 - order) * 0.45 - 0.1, 0.0);
	shown = smoothstep(0.0, 0.07, reveal * 1.12 - order) * (1.0 - smoothstep(0.0, 0.4, away));
}

void fragment() {
	ALBEDO = vec3(0.0);
	ALPHA = darkness * shown * presence;
}
