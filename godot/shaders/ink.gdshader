// shaders/ink.gdshader — Le contour noir « à l'encre » des personnages (comme un dessin animé).
// On redessine chaque morceau un peu plus gros, en noir, en ne gardant que l'arrière : seul le bord dépasse.
// L'épaisseur est en pixels (elle ne dépend pas de la taille de l'écran) et s'amincit quand le personnage est loin.
shader_type spatial;
render_mode cull_front, unshaded, shadows_disabled, fog_disabled;

uniform vec4 ink : source_color = vec4(0.13, 0.10, 0.14, 1.0);
uniform float width_px = 2.6;        // l'épaisseur du trait, en pixels, pour un écran de 844 px de haut
uniform float near_dist = 5.0;       // jusqu'à cette distance (m), le trait garde toute son épaisseur

void vertex() {
	vec4 clip = PROJECTION_MATRIX * (MODELVIEW_MATRIX * vec4(VERTEX, 1.0));
	vec3 nv = normalize(mat3(MODELVIEW_MATRIX) * NORMAL);
	vec2 nc = (PROJECTION_MATRIX * vec4(nv, 0.0)).xy * VIEWPORT_SIZE;   // la direction du bord, en pixels
	float l = length(nc);
	if (l > 1e-5) {
		float px = width_px * VIEWPORT_SIZE.y / 844.0 * clamp(near_dist / max(clip.w, 0.01), 0.35, 1.0);
		clip.xy += nc / l * px * 2.0 / VIEWPORT_SIZE * clip.w;
	}
	POSITION = clip;
}

void fragment() {
	ALBEDO = ink.rgb;
}
