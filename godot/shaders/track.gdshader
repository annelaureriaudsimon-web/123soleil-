// shaders/track.gdshader — La piste de la cour : un revêtement corail, des couloirs tracés en blanc,
// la ligne de départ et le damier d'arrivée. Tout est calculé ici (aucune image) : un seul dessin pour toute la piste.
shader_type spatial;

uniform vec4 base : source_color = vec4(0.94, 0.47, 0.36, 1.0);
uniform vec4 base2 : source_color = vec4(0.91, 0.43, 0.33, 1.0);
uniform vec4 line_col : source_color = vec4(1.0, 0.97, 0.92, 1.0);
uniform vec4 dark : source_color = vec4(0.17, 0.18, 0.26, 1.0);
uniform float x_left = -2.75;          // les bords de la piste (m)
uniform float x_right = 0.75;
uniform float lane = 1.0;              // la largeur d'un couloir (m) ; toi au milieu du couloir x = 0
uniform float finish = 135.0;          // la ligne d'arrivée (m)
uniform vec4 shade_tint : source_color = vec4(0.70, 0.60, 0.80, 1.0);

varying vec3 wpos;

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

float band(float x, float c, float w) {
	float aa = fwidth(x) * 1.2;
	return 1.0 - smoothstep(w - aa, w + aa, abs(x - c));
}

void fragment() {
	float x = wpos.x, z = -wpos.z;
	float k = 0.5 + 0.5 * sin(z * 0.8 + sin(x * 1.7) * 0.6);                        // un revêtement doux, pas tout plat
	vec3 col = mix(base.rgb, base2.rgb, k * 0.55);
	float lines = max(band(x, x_left + 0.12, 0.05), band(x, x_right - 0.12, 0.05));  // les bords
	float u = x / lane + 0.5;                                                         // les couloirs : entre deux voies
	float d = abs(u - round(u)) * lane;
	lines = max(lines, (1.0 - smoothstep(0.03 - fwidth(x), 0.03 + fwidth(x), d)) * step(x_left + 0.4, x) * step(x, x_right - 0.4));
	lines = max(lines, band(z, 0.0, 0.1) * step(x_left, x) * step(x, x_right));      // la ligne de départ
	col = mix(col, line_col.rgb, lines);
	if (z > finish - 0.05 && z < finish + 1.25) {                                    // le damier d'arrivée
		float c = mod(floor((x - x_left) / 0.4) + floor((z - finish) / 0.4), 2.0);
		col = mix(line_col.rgb, dark.rgb, c);
	}
	ALBEDO = col;
	ROUGHNESS = 0.9;
	SPECULAR = 0.0;
}

void light() {
	float t = smoothstep(-0.3, 0.3, dot(NORMAL, LIGHT)) * ATTENUATION;
	DIFFUSE_LIGHT += mix(shade_tint.rgb, vec3(1.0), t) * LIGHT_COLOR / PI;
}
