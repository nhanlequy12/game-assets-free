// A spark or a mote of star dust, for GPUParticles3D. With stretched on a tall quad it is a streak along its flight.
shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled;
#include "fire.gdshaderinc"

uniform bool stretched = false;
uniform float blink : hint_range(0.0, 1.0) = 0.0;
varying float lit;

void vertex() {
	float id = hash(float(INSTANCE_ID));
	float pulse = 0.5 + 0.5 * sin(TIME * (6.0 + 14.0 * id) + id * 40.0);
	lit = COLOR.a * mix(1.0, pulse * pulse * 1.4, blink) * (0.45 + 0.85 * hash(id * 91.0)) * level * presence;
	vec3 size = max(vec3(length(MODEL_MATRIX[0].xyz), length(MODEL_MATRIX[1].xyz), length(MODEL_MATRIX[2].xyz)), 1e-5);
	vec3 up = stretched ? MODEL_MATRIX[1].xyz / size.y : INV_VIEW_MATRIX[1].xyz;
	vec3 ahead = INV_VIEW_MATRIX[2].xyz;
	vec3 right = normalize(cross(up, ahead) + vec3(1e-5, 0.0, 0.0));
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(vec4(right * size.x, 0.0), vec4(up * size.y, 0.0), vec4(ahead * size.z, 0.0), MODEL_MATRIX[3]);
}

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float shape = stretched ? max(1.0 - p.x * p.x, 0.0) * smoothstep(1.0, -0.2, p.y) * smoothstep(-1.0, -0.75, p.y) : pow(max(1.0 - length(p), 0.0), 1.6);
	ALBEDO = fire(lit * shape) * step(0.001, shape);
	ALPHA = soft_contact(SCREEN_UV, VERTEX, INV_PROJECTION_MATRIX, 0.12);
}
