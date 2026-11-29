// shaders/cartoon.gdshader — Le rendu « dessin animé » des personnages : la couleur franche de la tenue côté
// lumière, une ombre nette (une seule marche, à peine adoucie) teintée côté ombre. On calcule l'éclairage nous-mêmes
// (unshaded) : la couleur éclairée est EXACTEMENT celle de la tenue, comme sur un dessin. Comme dans un dessin animé,
// la lumière vient toujours d'en haut à gauche de l'image (elle suit la caméra) : on voit le côté éclairé, avec un
// croissant d'ombre sur un bord. Le contour noir est dessiné par ink.gdshader.
shader_type spatial;
render_mode cull_back, unshaded, shadows_disabled;

uniform vec4 albedo : source_color = vec4(1.0);
uniform vec4 shade_tint : source_color = vec4(0.7, 0.62, 0.82, 1.0);   // la couleur de l'ombre (multipliée)
uniform vec3 light_view = vec3(-0.45, 0.55, 0.7);  // vers la lumière, vue de la caméra (x : droite, y : haut, z : vers nous)
uniform float edge = 0.06;           // la douceur de la limite ombre / lumière (petit = net)
uniform float offset = -0.3;         // où tombe la limite (négatif : l'ombre n'est qu'un croissant sur le bord)
uniform float lift = 0.0;            // un peu plus clair (les yeux)
uniform float shine = 0.0;           // un petit reflet net (cheveux)

void fragment() {
	vec3 n = normalize(NORMAL);
	vec3 l = normalize(light_view);
	float lit = smoothstep(offset - edge, offset + edge, dot(n, l));
	vec3 col = albedo.rgb * mix(shade_tint.rgb, vec3(1.0), lit);
	if (shine > 0.0) {
		float s = pow(max(dot(n, normalize(l + VIEW)), 0.0), 40.0);
		col = mix(col, vec3(1.0), smoothstep(0.55, 0.6, s) * shine);
	}
	ALBEDO = col * (1.0 + lift);
}
