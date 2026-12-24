// Los humanos vienen sin esqueleto y con los brazos abiertos: aquí se bajan y
// se mueven brazos y piernas al andar, doblando los vértices.
// ponytail: cortes por altura y anchura; si llegan modelos con huesos, borrar.
shader_type spatial;

uniform sampler2D albedo_tex : source_color, filter_linear_mipmap, hint_default_white;
uniform sampler2D orm_tex : filter_linear_mipmap, hint_default_white;
uniform sampler2D normal_tex : filter_linear_mipmap, hint_normal;
uniform vec4 albedo : source_color = vec4(1.0);
uniform float roughness_mul = 1.0;
uniform float metallic_mul = 1.0;

uniform mat4 to_model;    // malla -> modelo (alto 1, de -0.5 a 0.5; z a los lados)
uniform mat4 from_model;
uniform float shoulder_y;
uniform float shoulder_z;
uniform float waist_y;    // por debajo no hay brazos
uniform float leg_y;      // desde aquí hacia abajo se mueven las piernas
uniform float drop;       // cuánto bajar los brazos (radianes)
uniform float swing = 0.0;
uniform float phase = 0.0;

mat2 turn(float a) {
	return mat2(vec2(cos(a), sin(a)), vec2(-sin(a), cos(a)));
}

void vertex() {
	vec3 p = (to_model * vec4(VERTEX, 1.0)).xyz;
	vec3 n = mat3(to_model) * NORMAL;
	vec3 t = mat3(to_model) * TANGENT;
	vec3 b = mat3(to_model) * BINORMAL;
	float side = p.z < 0.0 ? -1.0 : 1.0;
	float arm = smoothstep(shoulder_z * 0.85, shoulder_z * 1.35, abs(p.z)) * smoothstep(waist_y - 0.08, waist_y, p.y)
		* (1.0 - smoothstep(shoulder_y + 0.07, shoulder_y + 0.11, p.y));  // el pelo no es brazo
	float leg = (1.0 - smoothstep(leg_y - 0.1, leg_y, p.y)) * (1.0 - arm);
	float step_angle = swing * sin(phase) * side;

	// bajar el brazo alrededor del hombro (plano lado-arriba)
	mat2 m = turn(-drop * arm);
	vec2 r = m * vec2(side * p.z - shoulder_z, p.y - shoulder_y);
	p.z = side * (r.x + shoulder_z);
	p.y = r.y + shoulder_y;
	vec2 v = m * vec2(side * n.z, n.y); n.z = side * v.x; n.y = v.y;
	v = m * vec2(side * t.z, t.y); t.z = side * v.x; t.y = v.y;
	v = m * vec2(side * b.z, b.y); b.z = side * v.x; b.y = v.y;

	// balanceo al andar (plano frente-arriba): piernas y brazos contrarios
	float pivot = mix(leg_y, shoulder_y, arm);
	m = turn(step_angle * (leg - 0.8 * arm));
	r = m * vec2(p.x, p.y - pivot);
	p.x = r.x;
	p.y = r.y + pivot;
	n.xy = m * n.xy;
	t.xy = m * t.xy;
	b.xy = m * b.xy;

	VERTEX = (from_model * vec4(p, 1.0)).xyz;
	NORMAL = normalize(mat3(from_model) * n);
	TANGENT = normalize(mat3(from_model) * t);
	BINORMAL = normalize(mat3(from_model) * b);
}

void fragment() {
	ALBEDO = texture(albedo_tex, UV).rgb * albedo.rgb;
	vec3 orm = texture(orm_tex, UV).rgb;
	ROUGHNESS = orm.g * roughness_mul;
	METALLIC = orm.b * metallic_mul;
	NORMAL_MAP = texture(normal_tex, UV).rgb;
}
