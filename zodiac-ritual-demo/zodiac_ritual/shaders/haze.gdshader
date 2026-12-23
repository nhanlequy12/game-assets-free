// Hot air: bends what is behind it. On a quad that faces the camera.
shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled;

uniform sampler2D screen_tex : hint_screen_texture, repeat_disable, filter_linear;
uniform float presence : hint_range(0.0, 1.0) = 1.0;
uniform float strength = 0.0; // Share of the screen height; 0.006 is a hot day.

void vertex() {
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(INV_VIEW_MATRIX[0] * length(MODEL_MATRIX[0].xyz), INV_VIEW_MATRIX[1] * length(MODEL_MATRIX[1].xyz), INV_VIEW_MATRIX[2], MODEL_MATRIX[3]);
}

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float inside = smoothstep(1.0, 0.35, length(p));
	vec2 wave = vec2(sin(p.y * 17.0 + TIME * 7.0) + 0.6 * sin(p.y * 31.0 + p.x * 9.0 + TIME * 11.0), 0.5 * sin(p.x * 13.0 + p.y * 7.0 + TIME * 6.0));
	ALBEDO = texture(screen_tex, SCREEN_UV + wave * strength * inside * presence).rgb;
	ALPHA = inside * step(0.00001, strength * presence);
}
