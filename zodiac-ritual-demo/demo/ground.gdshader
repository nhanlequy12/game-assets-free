// Stone slabs for the demo: they show the light and the haze of the effect.
shader_type spatial;
varying vec3 place;

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = smoothstep(0.0, 1.0, fract(p));
	return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

float height(vec2 p) {
	vec2 q = p / 1.6 + vec2(0.5 * mod(floor(p.y / 1.6), 2.0), 0.0);
	vec2 edge = 0.5 - abs(fract(q) - 0.5);
	float slab = smoothstep(0.0, 0.03, min(edge.x, edge.y));
	return slab * 0.05 + 0.02 * hash(floor(q)) + 0.03 * noise(p * 3.0) + 0.012 * noise(p * 11.0);
}

void vertex() {
	place = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	float h = height(place.xz);
	vec3 up = normalize(vec3(h - height(place.xz + vec2(0.03, 0.0)), 0.06, h - height(place.xz + vec2(0.0, 0.03))));
	NORMAL = normalize((VIEW_MATRIX * vec4(up, 0.0)).xyz);
	ALBEDO = vec3(0.05, 0.052, 0.06) * (0.6 + 6.0 * h);
	ROUGHNESS = 0.55 + 0.25 * noise(place.xz * 5.0);
}
