// shaders/soft_toon.gdshader — Le rendu « 3D douce et colorée » des personnages et du décor.
// Une ombre douce et teintée (jamais grise : un peu violette), un reflet rond, et un liseré clair sur les bords.
shader_type spatial;
render_mode cull_back;

uniform vec4 albedo : source_color = vec4(1.0);
uniform vec4 shade_tint : source_color = vec4(0.62, 0.56, 0.82, 1.0);   // la couleur de l'ombre (multipliée)
uniform float ramp_center = 0.0;        // où passe la limite ombre / lumière (−1…1)
uniform float ramp_soft = 0.32;         // douceur de cette limite
uniform float spec_strength = 0.16;     // le reflet
uniform float spec_size = 22.0;
uniform vec4 rim_color : source_color = vec4(1.0, 0.96, 0.9, 1.0);
uniform float rim_strength = 0.22;      // le liseré clair sur les bords
uniform float emission = 0.0;           // pour les yeux qui brillent

void fragment() {
	ALBEDO = albedo.rgb;
	ROUGHNESS = 0.7;
	SPECULAR = 0.0;
	float rim = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	EMISSION = rim_color.rgb * rim * rim_strength * albedo.rgb + albedo.rgb * emission;
}

void light() {
	float ndl = dot(NORMAL, LIGHT);
	float t = smoothstep(ramp_center - ramp_soft, ramp_center + ramp_soft, ndl) * ATTENUATION;
	vec3 ramp = mix(shade_tint.rgb, vec3(1.0), t);
	DIFFUSE_LIGHT += ramp * LIGHT_COLOR / PI;
	vec3 h = normalize(LIGHT + VIEW);
	SPECULAR_LIGHT += pow(max(dot(NORMAL, h), 0.0), spec_size) * spec_strength * ATTENUATION * LIGHT_COLOR / PI;
}
