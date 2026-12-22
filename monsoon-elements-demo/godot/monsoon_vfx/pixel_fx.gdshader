shader_type canvas_item;
// Recolour, outline, flash and dissolve for pixel art. Every step works on whole pixels.
// Effects use recolor = true. For your own sprites leave it off: outline, flash and dissolve still work.

uniform bool recolor = false;
uniform sampler2D index_sheet : filter_nearest; // red channel = colour number x 32
uniform vec4 ramp[7] : source_color;            // dark to light

uniform vec4 outline_color : source_color = vec4(0.0);
uniform vec4 flash_color : source_color = vec4(1.0);
uniform float flash : hint_range(0.0, 1.0) = 0.0;
uniform float dissolve : hint_range(0.0, 1.0) = 0.0;
uniform vec4 dissolve_edge : source_color = vec4(0.0); // alpha 0 = no coloured edge
uniform float cell = 64.0;                      // size of one animation frame in pixels

varying vec4 tint; // modulate, where this Godot version hands it to the shader

void vertex() {
	tint = COLOR;
}

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

// Smooth blobs about 7 pixels wide, so sprites break into clusters and not into dust.
float blobs(vec2 pixel) {
	vec2 p = pixel / 7.0;
	vec2 i = floor(p);
	vec2 f = smoothstep(0.0, 1.0, p - i);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

float left_after(vec2 pixel) { // above 0: this pixel has not dissolved yet
	return blobs(mod(pixel, cell)) - (dissolve * 1.02 - 0.01);
}

float solid(float alpha, vec2 pixel) {
	return alpha > 0.5 && left_after(pixel) > 0.0 ? 1.0 : 0.0;
}

void fragment() {
	vec2 pixel = floor(UV / TEXTURE_PIXEL_SIZE);
	if (recolor) {
		vec4 data = texture(index_sheet, UV);
		int number = int(round(data.r * 255.0 / 32.0));
		// Import bleeds colour into clear pixels, so alpha decides what is solid.
		COLOR = number > 0 && data.a > 0.5 ? ramp[number - 1] * tint : vec4(0.0);
	}
	float remaining = left_after(pixel);
	if (dissolve > 0.0) {
		if (remaining <= 0.0) {
			COLOR.a = 0.0;
		} else if (remaining < 0.09) {
			COLOR.rgb = mix(COLOR.rgb, dissolve_edge.rgb, dissolve_edge.a);
		}
	}
	COLOR.rgb = mix(COLOR.rgb, flash_color.rgb, flash);
	if (outline_color.a > 0.0 && COLOR.a < 0.5) {
		vec2 s = TEXTURE_PIXEL_SIZE;
		vec2 x = vec2(1.0, 0.0);
		vec2 y = vec2(0.0, 1.0);
		float near = solid(textureLod(TEXTURE, UV + s * x, 0.0).a, pixel + x) + solid(textureLod(TEXTURE, UV - s * x, 0.0).a, pixel - x)
				+ solid(textureLod(TEXTURE, UV + s * y, 0.0).a, pixel + y) + solid(textureLod(TEXTURE, UV - s * y, 0.0).a, pixel - y);
		if (near > 0.0) {
			COLOR = outline_color;
		}
	}
}
