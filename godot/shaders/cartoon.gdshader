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
uniform int pattern = 0;             // un motif sur le t-shirt : 0 rien, 1 rayures, 2 pois, 3 losanges (le pull, v2.9)
uniform vec4 pattern_color : source_color = vec4(1.0);

varying vec3 body_pos;               // la position sur le personnage (repère du modèle) : le motif bouge avec lui

void vertex() {
	body_pos = VERTEX;
}

void fragment() {
	vec3 n = normalize(NORMAL);
	vec3 l = normalize(light_view);
	float lit = smoothstep(offset - edge, offset + edge, dot(n, l));
	vec3 base = albedo.rgb;
	if (pattern == 1) {                  // rayures verticales de 2 cm, tous les 9 cm (une au milieu, pas sur les flancs)
		float u = abs(fract(body_pos.x / 0.09 + 0.5) - 0.5);
		base = mix(base, pattern_color.rgb, smoothstep(0.13, 0.11, u));
	} else if (pattern == 2) {           // pois : une grille de petites boules (12 cm), décalée une rangée sur deux
		vec3 q = body_pos / 0.12;
		q.x += 0.5 * mod(floor(q.y) + floor(q.z), 2.0);
		float d = length(fract(q) - 0.5);
		base = mix(base, pattern_color.rgb, smoothstep(0.27, 0.25, d));
	} else if (pattern == 3) {           // losanges (le pull du premier de la classe), et de fines lignes croisées
		vec2 q = vec2(body_pos.x / 0.1, body_pos.y / 0.13);
		vec2 r = vec2(q.x + q.y, q.x - q.y);
		vec2 e = abs(fract(r) - 0.5);
		if (mod(floor(r.x) + floor(r.y), 2.0) > 0.5) base = pattern_color.rgb;
		if (min(e.x, e.y) < 0.045) base = vec3(0.96, 0.93, 0.84);
	}
	vec3 col = base * mix(shade_tint.rgb, vec3(1.0), lit);
	if (shine > 0.0) {
		float s = pow(max(dot(n, normalize(l + VIEW)), 0.0), 40.0);
		col = mix(col, vec3(1.0), smoothstep(0.55, 0.6, s) * shine);
	}
	ALBEDO = col * (1.0 + lift);
}
