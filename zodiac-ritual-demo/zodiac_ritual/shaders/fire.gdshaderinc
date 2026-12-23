// Shared by the shaders of the ritual. Colours are linear light, above 1 so that Glow catches them.
uniform vec3 ember : source_color = vec3(0.541, 0.118, 0.071);
uniform vec3 deep : source_color = vec3(0.910, 0.314, 0.102);
uniform vec3 body : source_color = vec3(1.0, 0.698, 0.220);
uniform vec3 core : source_color = vec3(1.0, 0.965, 0.878);
uniform float presence : hint_range(0.0, 1.0) = 1.0; // Fades the whole effect in and out.
uniform float level = 1.0;                           // Brightness.
uniform sampler2D depth_tex : hint_depth_texture, repeat_disable, filter_nearest;

// Dim light is ember red, more light turns orange, gold and at last white.
vec3 fire(float light) {
	vec3 c = mix(vec3(0.0), ember * 0.4, clamp(light / 0.12, 0.0, 1.0));
	c = mix(c, deep * 1.25, clamp((light - 0.12) / 0.30, 0.0, 1.0));
	c = mix(c, body * 2.8, clamp((light - 0.42) / 0.38, 0.0, 1.0));
	return mix(c, core * 7.0, clamp((light - 0.80) / 0.50, 0.0, 1.0));
}

float hash(float n) {
	return fract(sin(n * 127.1 + 3.7) * 43758.5453);
}

// 0 where the surface touches other geometry, 1 once it is `distance` in front of it: soft particles.
float soft_contact(vec2 screen_uv, vec3 view_pos, mat4 inv_projection, float distance) {
	float depth = texture(depth_tex, screen_uv).r;
#if CURRENT_RENDERER == RENDERER_COMPATIBILITY
	depth = depth * 2.0 - 1.0;
#endif
	vec4 scene = inv_projection * vec4(screen_uv * 2.0 - 1.0, depth, 1.0);
	return smoothstep(0.0, distance, view_pos.z - scene.z / scene.w);
}
