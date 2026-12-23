// Lines of light. The mesh is a ribbon without width (see dev/export_glb.py): this shader spreads it towards the camera, never thinner than a pixel.
// NORMAL = direction, UV = (side, place on the line), UV2 = (light, radius), COLOR = (order of appearance, luck, loose, how late it dissolves).
shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled, skip_vertex_transform;
#include "fire.gdshaderinc"

uniform float reveal : hint_range(0.0, 1.0) = 1.0;    // The light runs along the order of appearance.
uniform float front = 1.0;                            // How bright its head burns.
uniform float dissolve : hint_range(0.0, 1.0) = 0.0;  // Lines tear off, the last ones that appeared first.
uniform vec3 drift = vec3(1.75, 0.75, 0.0);           // Where they fly.
uniform float curl = 0.3;                             // How much each one goes its own way.
uniform float late_share = 0.45;                      // How much the order counts for when a line tears off,
uniform float luck_share = 0.35;                      // and how much chance.
uniform vec3 sweep = vec3(0.0);                       // If set: lines go in this direction across the picture instead, 1 / metres. The far end goes last.
uniform vec3 pull = vec3(0.0);                        // Lines that tear off are drawn, per axis,
uniform vec3 pull_to = vec3(0.0);                     // to this place.
uniform float lowest = -99.0;                         // Nothing falls below this height, metres from the middle of the wheel.
uniform float dots = 0.0;                             // Lines that tear off break into so many dots.
uniform float wind = 0.0;                             // Sways what is loose, metres.
uniform float gust = 0.0;                             // Waves that run along the mane of the wheel, metres.
uniform float gust_turn = 0.0;                        // Where they are; a whole number of turns closes a loop.
uniform float surge = 0.0;                            // One gust that runs down the mane: how much longer the flames get, metres.
uniform float surge_at = -1.0;                        // Where it is on the order of appearance.
uniform float twinkle : hint_range(0.0, 1.0) = 0.0;
uniform float crown = 0.0;                            // Extra light for what passes the top of the wheel.
uniform float shade : hint_range(0.0, 1.0) = 0.0;     // Dims the lower side of the wheel.
uniform float runner = -1.0;                          // Place of a spark on the order of appearance; below 0 there is none.
uniform float runner_light = 1.1;                     // How bright that spark is.
uniform float runner_tail = 0.075;                    // How long the light stays behind it.
uniform float far_dim : hint_range(0.0, 1.0) = 0.0;   // Dims the half that is farther from the camera.
uniform vec2 keep_clear[24];                           // The sign, as points: lines fade next to it.
uniform float keep_width = 0.0;
uniform float clear_middle = 0.0;                     // Lines fade within this distance of the middle.
varying float lit;
varying float fine;
varying float side;
varying float torn;
varying float place;

void vertex() {
	float order = COLOR.r;
	float luck = COLOR.g;
	float loose = COLOR.b;
	float along = UV.y;
	vec3 p = VERTEX;
	vec3 sway = vec3(sin(TIME * 5.2 + p.y * 2.3 + p.x * 1.9), 0.6 * sin(TIME * 4.3 + p.x * 2.6), 0.4 * sin(TIME * 6.0 + p.x * 3.0));
	p += sway * loose * along * along * wind;
	float wave = sin(TAU * (order * 2.5 - gust_turn * 2.0) + luck * 1.5) + 0.5 * sin(TAU * (order * 6.0 - gust_turn * 3.0) + luck * 2.5);
	p += (cross(NORMAL, vec3(0.0, 0.0, 1.0)) * along * wave + NORMAL * 0.45 * sin(TAU * (order * 3.0 - gust_turn * 2.0) + 1.0)) * along * gust;
	float blown = exp(-pow((order - surge_at) / 0.13, 2.0)) * step(0.001, surge);
	p += (NORMAL + 0.5 * cross(NORMAL, vec3(0.0, 0.0, 1.0))) * along * along * surge * blown * (0.5 + luck);
	float away = max(dissolve * 1.7 - ((dot(sweep, sweep) > 0.0 ? clamp(dot(VERTEX, sweep) + 0.5, 0.0, 1.0) : 1.0 - order) * late_share + luck * luck_share) * COLOR.a, 0.0);
	vec3 stray = vec3(sin(p.y * 3.1 + luck * 9.0), sin(p.x * 2.7 + luck * 7.0), sin(p.x * 2.1 + p.y * 1.7));
	p += (drift + stray * curl * length(drift)) * pow(away * (1.0 + 0.8 * along), 1.15);
	p = mix(p, pull_to, pull * smoothstep(0.0, 0.8, away));
	p.y = max(p.y, min(lowest, VERTEX.y));
	torn = smoothstep(0.02, 0.7, away);
	place = along;

	float left = reveal * 1.12 - order;
	lit = UV2.x * level * smoothstep(0.0, 0.04, left);
	lit += front * exp(-max(left, 0.0) * 18.0) * step(0.0001, left) * step(reveal, 0.999) * step(0.001, UV2.x);
	lit *= 1.0 + twinkle * (0.5 * sin(TIME * (7.0 + 11.0 * luck) + luck * 40.0) + 0.5 * sin(TIME * (15.0 + 13.0 * luck) + luck * 90.0));
	lit *= (1.0 + 0.2 * wave * step(0.001, gust)) * (1.0 + 0.5 * blown);
	vec3 out_ = mat3(MODEL_MATRIX) * p;
	lit *= 1.0 + crown * pow(max(normalize(out_ + vec3(0.0, 1e-5, 0.0)).y, 0.0), 14.0);
	lit *= 1.0 - shade * (0.5 - 0.5 * normalize(out_ + vec3(0.0, 1e-5, 0.0)).y);
	if (runner >= 0.0) {
		float behind = runner - order;
		lit += runner_light * min(UV2.x * 2.0, 1.0) * exp(-pow(behind / (behind > 0.0 ? runner_tail : 0.012), 2.0));
	}
	lit *= clear_middle > 0.0 ? smoothstep(clear_middle * 0.65, clear_middle, length(VERTEX.xy)) : 1.0;
	lit *= (1.0 - smoothstep(0.1, 0.8, away)) * (1.0 + 0.4 * exp(-pow((away - 0.1) / 0.1, 2.0)) * step(0.001, away)) * presence;

	vec4 view = MODELVIEW_MATRIX * vec4(p, 1.0);
	lit *= 1.0 - far_dim * smoothstep(-1.2, 1.2, MODELVIEW_MATRIX[3].z - view.z);
	if (keep_width > 0.0) {
		float near = 9.0;
		for (int i = 1; i < 24; i++) {
			vec2 ab = keep_clear[i] - keep_clear[i - 1];
			if (dot(ab, ab) < 1.0) { // A longer step leads to the next stroke of the sign.
				vec2 ap = VERTEX.xy - keep_clear[i - 1];
				near = min(near, length(ap - ab * clamp(dot(ap, ab) / dot(ab, ab), 0.0, 1.0)));
			}
		}
		lit *= mix(0.12, 1.0, smoothstep(0.0, keep_width, near));
	}
	vec3 to_eye = normalize(-view.xyz);
	vec3 across = cross(normalize(mat3(MODELVIEW_MATRIX) * NORMAL), to_eye);
	across /= max(length(across), 0.05);
	float pixel = -view.z * 2.0 / (abs(PROJECTION_MATRIX[1][1]) * VIEWPORT_SIZE.y);
	float wide = UV2.y * length(MODEL_MATRIX[0].xyz);
	float shown = max(wide, pixel);
	fine = wide / shown;
	side = UV.x * 2.0 - 1.0;
	VERTEX = view.xyz + across * side * shown;
	NORMAL = to_eye;
}

void fragment() {
	float profile = max(1.0 - side * side, 0.0); // Bright in the middle, soft at the edges. MSAA can sample past the edge.
	float dot_ = dots > 0.0 ? 1.0 - smoothstep(1.0 - torn - 0.1, 1.0 - torn + 0.1, abs(fract(place * dots) * 2.0 - 1.0)) * step(0.001, torn) : 1.0;
	ALBEDO = fire(lit) * profile * fine * dot_;
	ALPHA = soft_contact(SCREEN_UV, VERTEX, INV_PROJECTION_MATRIX, 0.05);
}
