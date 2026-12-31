// The drawing, alive. Everything that moves is a function of the time T of the
// drawing, so slowing, stopping or reversing T works for all of it.
const Scena = (() => {
    const W = 4200, H = 2100;
    const stage = document.getElementById('scena');
    const glCanvas = document.getElementById('disegno');
    const over = document.getElementById('sopra');
    let ctx = over.getContext('2d');
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    let T = 40;
    let speed = calm ? 0 : 1;
    const cam = { x: W / 2, y: H / 2, z: 0.3 };
    let view = { w: 1, h: 1, dpr: 1, right: 0, bottom: 0 };
    let flight = null;
    let night = 0, dark = false;    // how much night there is now, and where it is going
    let whole = false;              // the whole drawing in view, with margins
    let paper = [1, 1, 1];
    const glide = { x: 0, y: 0 };
    const focus = { x: 0, y: 0, r: 300, on: false, a: 0 };
    const events = {};
    const rings = [];
    const listeners = [];
    const sin = Math.sin, cos = Math.cos, PI = Math.PI;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const mix = (a, b, t) => a + (b - a) * t;
    const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const mod = (a, n) => ((a % n) + n) % n;
    const rnd = n => { const v = sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

    // Seconds since something was set off, or -1. Going back in time undoes it.
    const since = (name, dur) => {
        const t = events[name] === undefined ? -1 : T - events[name];
        return t >= 0 && t <= dur ? t : -1;
    };
    const start = name => { events[name] = T; };
    // A few hops that fade out
    const hop = (name, h = 24) => {
        const t = since(name, 1.6);
        return t < 0 ? 0 : -Math.abs(sin(t * PI / 0.55)) * h * (1 - t / 1.65);
    };

    /* ---- Things that sway, float or jump: the drawing is bent around them ----
       x, y, half width, half height, reach, pivot x, pivot y, motion → [dx, dy, turn, growth] */

    const PULSE = 9;
    const wire = [[2515, 1294], [2630, 1294], [2796, 1287], [2952, 1277], [3078, 1256]];
    const pulse = () => mod(T, PULSE) / 3.2;    // 0–1 along the wire, then rest
    const cow = i => {
        const t = shock(i);
        const own = hop('mucca' + i, 26);
        return own || (t > 0 && t < 0.7 ? -sin(t / 0.7 * PI) * 26 : 0);
    };
    // Seconds since cow i got the pulse, or was touched; -1 when it is long gone
    const shock = i => {
        const own = since('mucca' + i, 1.8), t = mod(T, PULSE) - (i + 1) / 4 * 3.2 - 0.1;
        return own >= 0 ? own : t >= 0 && t < 1.8 ? t : -1;
    };
    const jolted = i => () => { const t = shock(i), k = t < 0 ? 0 : Math.max(0, 1 - t / 0.55); return [sin(T * 61) * 3 * k, cow(i), sin(T * 53) * 0.05 * k, 0]; };
    // The UFO and its beam: x, y, tilt, length of the beam, strength. When it leaves, the beam goes with it, shorter
    const soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
    function ship() {
        let x = 2328 + sin(T * 0.8) * 7, y = 70 + sin(T * 1.3) * 5, a = sin(T * 0.8) * 0.06, long = 1;
        const t = since('ufo', 6);
        if (t >= 0) {
            const k = t < 2 ? Math.pow(t / 2, 3) : 0, b = t > 3 ? Math.pow(1 - (t - 3) / 3, 3) : 0;
            x += k * 2300 - (t > 3 ? b * 1700 : 0);
            y += sin(k * PI) * 160 + (t > 3 ? b * 200 : 0);
            a += k * 0.5 - b * 0.3;
            if (t >= 2 && t <= 3) x = -500;
            long = t < 3 ? 1 - 0.75 * soft(t / 0.6) : 0.25 + 0.75 * soft((t - 5) / 0.9);
        }
        return [x, y, a, long, 0.86 + 0.14 * sin(T * 3)];
    }
    // Without the beam the abducted one drops on the pipe, and waits
    const dropped = () => { const t = since('ufo', 6); return t < 0 ? 0 : t < 5 ? soft((t - 0.2) * 2.5) : 1 - soft(t - 5); };
    // The bubbles over the city talk: a message runs along the dashed line, from one end to the other and back
    const TALK = 17, chat = ['bolla3', 'bolla2', 'bolla1', 'bolla5', 'bolla4'];
    const lines = [[[3214, 197], [3152, 167]], [[3080, 184], [3056, 226], [3030, 266]], [[3050, 312], [3140, 342], [3226, 374]], [[3308, 364], [3360, 282], [3402, 206]]];
    const backwards = () => mod(Math.floor(T / TALK), 2) === 1;
    const talking = name => {       // seconds since it took the word, or -1
        const own = since(name, 4.2), i = chat.indexOf(name), t = mod(T, TALK) - (backwards() ? 4 - i : i) * 3;
        return own >= 0 ? own : t >= 0 && t < 4.2 ? t : -1;
    };
    const bubble = (name, a, s, p) => () => {
        const t = talking(name);
        return [cos(T * s * 0.7 + p) * a * 0.5, sin(T * s + p) * a, 0, t >= 0 && t < 0.45 ? sin(t / 0.45 * PI) * 0.09 : 0];
    };

    const actors = {
        cubo: [445, 1475, 245, 225, 1.5, 0, 0, () => [0, sin(T * 0.8) * 6 + hop('cubo', 30), sin(T * 0.55) * 0.014, 0]],
        cubetto: [40, 1335, 65, 58, 1.7, 0, 0, () => [0, sin(T * 0.9 + 1) * 5, sin(T * 0.7) * 0.03, 0]],
        barca: [1335, 1920, 180, 150, 1.45, 0, 0, () => [sin(T * 0.3) * 10, sin(T * 0.9 + 2) * 5 + hop('barca', 18), sin(T * 0.75) * 0.022, 0]],
        vela: [715, 2010, 175, 120, 1.5, 0, 0, () => [sin(T * 0.25 + 2) * 12, sin(T * 0.8) * 5, sin(T * 0.6) * 0.03, 0]],
        squalo: [112, 1765, 36, 28, 2.4, 0, 0, () => [sin(T * 0.4) * 16, sin(T * 1.1) * 3 + hop('squalo', 22), 0, 0]],
        nuotatore: [682, 1180, 54, 32, 2, 0, 0, () => [sin(T * 1.8) * 5, cos(T * 1.8) * 2.5 + hop('nuotatore', 14), sin(T * 1.8) * 0.05, 0]],
        sos: [1905, 1985, 62, 48, 1.7, 0, 0, () => [0, sin(T * 1.9) * 5 + hop('soccorso', 22), sin(T * 2.6) * 0.07, 0]],
        scritta: [1895, 1911, 58, 32, 1.5, 0, 0, () => [0, 0, 0, Math.max(0, sin(T * 3)) * 0.12]],
        boa: [1148, 1668, 28, 28, 2, 0, 0, () => [0, sin(T * 1.5) * 5 + hop('boa', 14), sin(T * 1.2) * 0.16, 0]],
        orso: [1622, 492, 64, 96, 1.35, 0, 92, () => [0, hop('orso', 20), sin(T * 0.9) * 0.018, 0]],
        rosa: [1623, 335, 27, 27, 1.35, 0, 0, () => {
            const t = since('orso', 5);
            return [0, 0, sin(T * 0.7) * 0.35 + (t < 0 ? 0 : t * (5 - t) * sin(t * 2.4) * 0.35), 0];
        }],
        coniglio: [992, 634, 40, 56, 1.35, 0, 50, () => [0, hop('coniglio', 26), sin(T * 1.7) * 0.03, 0]],
        farfalla: [925, 512, 20, 22, 2, 0, 0, () => [sin(T * 1.3) * 8, cos(T * 2.1) * 7, sin(T * 3) * 0.3, sin(T * 9) * 0.12]],
        paracadute: [516, 138, 42, 58, 1.5, 0, -45, () => [sin(T * 0.35) * 10, sin(T * 0.5) * 6 + hop('paracadute', 16), sin(T * 1.1) * 0.13, 0]],
        orologio: [405, 530, 42, 44, 1.3, 0, -40, () => [0, 0, sin(T * 2.2) * 0.2, since('tempo', 3) < 0 ? 0 : 0.14]],
        rapito: [2303, 167, 20, 24, 1.7, 0, 0, () => { const d = dropped(), k = 1 - d; return [sin(T * 0.8) * 4 * k - d * 12, sin(T * 0.6) * 13 * k + d * 27, sin(T * 0.9) * 0.5 * k, 0]; }],
        pianta: [2176, 229, 20, 22, 1.5, 0, 24, () => [0, Math.max(0, sin(T * 0.7)) * 9 + hop('pianta', 16), sin(T * 2.4) * 0.14, 0]],
        trex: [1779, 287, 26, 25, 1.6, 20, 20, () => [Math.max(0, sin(T * 0.45)) * -10, hop('trex', 14), sin(T * 0.9) * 0.09, 0]],
        gatto: [2728, 140, 40, 36, 1.5, 0, 0, () => [sin(T * 0.4) * 8, sin(T * 0.55) * 7, sin(T * 0.3) * 0.16 + (since('gatto', 2) < 0 ? 0 : sin(since('gatto', 2) * PI) * 0.7), 0]],
        saturno: [3535, 38, 88, 52, 1.35, 0, 0, () => [0, sin(T * 0.3) * 4, sin(T * 0.22) * 0.09, 0]],
        bolla1: [2983, 315, 76, 66, 1.22, 0, 0, bubble('bolla1', 5, 0.9, 0)],
        bolla2: [3090, 145, 84, 62, 1.22, 0, 0, bubble('bolla2', 5, 0.8, 1.7)],
        bolla3: [3257, 222, 64, 58, 1.22, 0, 0, bubble('bolla3', 5, 1, 3.1)],
        bolla4: [3431, 172, 64, 56, 1.22, 0, 0, bubble('bolla4', 5, 0.85, 4.4)],
        bolla5: [3272, 396, 56, 52, 1.22, 0, 0, bubble('bolla5', 4, 0.95, 5.6)],
        mucca0: [2640, 1277, 64, 48, 1.6, 0, 0, jolted(0)],
        mucca1: [2796, 1310, 62, 46, 1.6, 0, 0, jolted(1)],
        mucca2: [2952, 1262, 62, 48, 1.6, 0, 0, jolted(2)],
        contadino: [2505, 1290, 30, 56, 1.4, 0, 52, () => [0, hop('contadino', 18), sin(T * 1.3) * 0.04, 0]],
        albert: [3096, 1250, 28, 52, 1.5, 0, 50, () => [0, hop('albert', 20), sin(T * 1.6) * 0.06, 0]],
        bagnino: [1938, 1590, 30, 46, 1.5, 0, 60, () => [0, hop('bagnino', 14), sin(T * 0.6) * 0.09, 0]],
        cappelli: [3335, 1585, 88, 80, 1.2, 0, 70, () => [0, sin(T * 1.1) * 5, sin(T * 0.7) * 0.03, 0]],
        persona0: [3212, 1727, 32, 64, 1.35, 0, 62, () => [0, hop('cappelli', 26), sin(T * 1.2) * 0.035, 0]],
        persona1: [3347, 1767, 32, 64, 1.35, 0, 62, () => [0, hop('cappelli', 14), sin(T * 1 + 2) * 0.035, 0]],
        persona2: [3411, 1667, 28, 56, 1.35, 0, 54, () => [0, hop('cappelli', 14), sin(T * 1.1 + 4) * 0.035, 0]],
        persona3: [3475, 1741, 28, 56, 1.35, 0, 54, () => [0, hop('cappelli', 26), sin(T * 1.3 + 1) * 0.035, 0]],
        bandiera1: [3974, 598, 26, 16, 1.6, -26, 0, () => [0, 0, sin(T * 2.6) * 0.17, sin(T * 3.9) * 0.05]],
        bandiera2: [3634, 806, 26, 16, 1.6, -26, 0, () => [0, 0, sin(T * 2.6 + 1) * 0.17, sin(T * 3.9 + 1) * 0.05]],
        palma1: [355, 868, 52, 54, 1.5, 12, 130, () => [0, 0, sin(T * 1.1) * 0.045 + sin(T * 2.7) * 0.012, 0]],
        palma2: [1620, 1265, 52, 54, 1.5, 12, 145, () => [0, 0, sin(T * 1.1 + 1) * 0.045 + sin(T * 2.7) * 0.012, 0]],
        palma3: [2125, 1490, 48, 54, 1.5, 6, 180, () => [0, 0, sin(T * 1.1 + 2) * 0.04 + sin(T * 2.7) * 0.012, 0]],
        cavallo: [3945, 1090, 100, 165, 1.2, 0, 160, () => {
            const t = since('troia', 3);
            return [t < 0 ? 0 : sin(t * 26) * 4 * (1 - t / 3), 0, sin(T * 0.7) * 0.012, 0];
        }],
        soldati: [3762, 1140, 66, 48, 1.4, 0, 0, () => [sin(T * 0.9) * 7, -Math.abs(sin(T * 5)) * 4, 0, 0]],
        treccia: [3562, 985, 13, 34, 1.5, 0, -34, () => [0, 0, sin(T * 1.4) * 0.14 + (since('treccia', 3) < 0 ? 0 : sin(since('treccia', 3) * 7) * 0.3), 0]],
        asino: [2600, 1012, 44, 52, 1.3, -10, 48, () => [0, hop('asino', 18), sin(T * 0.8) * 0.03, 0]],
        escursionista: [4095, 1532, 36, 70, 1.3, 0, 66, () => [0, -Math.abs(sin(T * 1.6)) * 5 + hop('escursionista', 14), sin(T * 1.6) * 0.03, 0]],
        fuoco: [2355, 915, 19, 32, 1.5, 0, 30, () => [0, 0, sin(T * 7) * 0.09 + sin(T * 11) * 0.05, sin(T * 9) * 0.1]],
        tri1: [3978, 78, 58, 42, 1.3, 0, 0, () => [sin(T * 0.5) * 6, cos(T * 0.6) * 7, sin(T * 0.4) * 0.12, 0]],
        tri2: [4128, 290, 32, 28, 1.5, 0, 0, () => [sin(T * 0.6 + 2) * 6, cos(T * 0.5) * 7, sin(T * 0.5) * 0.25, 0]],
        tri3: [4048, 350, 74, 60, 1.25, 0, 0, () => [sin(T * 0.4 + 1) * 5, cos(T * 0.55 + 1) * 6, sin(T * 0.3) * 0.07, 0]],
        greco: [4030, 1246, 24, 34, 1.4, 0, 0, () => [0, hop('greco', 14), sin(T * 1.8) * 0.06, 0]],
        nido: [2925, 1904, 30, 22, 1.6, 0, 0, () => [0, hop('nido', 18), sin(T * 1.5) * 0.07, 0]],
        castello: [2116, 1805, 36, 24, 1.6, 0, 0, () => [0, hop('castello', 14), 0, 0]],
        pi: [1737, 187, 30, 28, 1.5, 0, 0, () => [0, hop('pi', 18), sin(T * 0.8) * 0.12, 0]]
    };
    const names = Object.keys(actors), N = names.length;

    /* ---- Drawing on the graphics card ---- */

    const LAMPS = 13;
    const vert = `#version 300 es
    precision highp float;
    in vec2 a; out vec2 v;
    uniform vec4 A[${N}], B[${N}], C[${N}];
    uniform vec4 cam; // offset x, y, zoom
    uniform vec2 res;
    void main() {
        vec2 d = vec2(0);
        for (int i = 0; i < ${N}; i++) {
            vec2 q = a - A[i].xy;
            float r = length(q / A[i].zw);
            if (r < C[i].z) {
                float k = 1. - smoothstep(1., C[i].z, r);
                vec2 p = q - C[i].xy;
                float c = cos(B[i].z * k), s = sin(B[i].z * k);
                d += mat2(c, s, -s, c) * p * (1. + B[i].w * k) - p + B[i].xy * k;
            }
        }
        d *= clamp(min(a, vec2(${W}, ${H}) - a) / 40., 0., 1.);
        v = a;
        gl_Position = vec4((((a + d) * cam.z + cam.xy) / res * 2. - 1.) * vec2(1, -1), 0, 1);
    }`;
    const frag = `#version 300 es
    precision highp float;
    in vec2 v; out vec4 o;
    uniform sampler2D img, zone, flow, luci;
    uniform float T, flash, glow, hue, night;
    uniform vec4 lamp[${LAMPS}];  // x, y, reach, strength
    uniform vec3 tone[${LAMPS}];
    uniform vec4 focus; // x, y, radius, amount
    uniform vec4 ufo;   // x, y, length and strength of its beam
    float beam(vec2 p) {
        vec2 g = vec2(-52, 230) * ufo.z, e = vec2(77, 46) * ufo.z;
        float t = p.y / g.y, side = mix(18., e.x, t) - abs(p.x - g.x * t);
        float cone = smoothstep(-1.2, 1.2, side) * step(0., t) * step(t, 1.);
        return max(cone, 1. - smoothstep(.985, 1.015, length((p - g) / e))) * ufo.w;
    }
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    void main() {
        const vec2 S = vec2(${W}, ${H});
        vec3 m = texture(zone, v / S).rgb;
        vec3 f = texture(flow, v / S).rgb;
        vec2 go = (f.rg - .5) * 2.;
        go *= smoothstep(.02, .06, length(go));
        vec2 d = vec2(0);
        // sea
        d += m.r * vec2(sin(v.y * .045 + T * 1.5 + sin(v.x * .01)) * 2.6 + sin(v.y * .011 - T * .7) * 4., sin(v.x * .03 + T * 1.2) * 2.4);
        // wind in the leaves
        float gust = noise(v * .0022 - vec2(T * .28, T * .06));
        d += m.g * (.35 + gust * 1.3) * vec2(sin(T * 1.7 + v.x * .012 + v.y * .015) * 4.2, cos(T * 1.4 + v.x * .017) * 1.7);
        // sky
        d += m.b * vec2(sin(T * .32 + v.y * .008) * 6., cos(T * .27 + v.x * .006) * 5.);
        // surf along the beach
        if (f.b < .02) d -= go * (sin(T * .75 + v.x * .0035 - v.y * .002) * .5 + .32) * 24.;
        vec3 c = texture(img, (v + d) / S).rgb;
        // smoke and waterfalls: two copies drift and take turns
        float p = fract(T * .22), q = fract(p + .5);
        vec3 c1 = texture(img, (v + d - go * 70. * (p - .5)) / S).rgb;
        vec3 c2 = texture(img, (v + d - go * 70. * (q - .5)) / S).rgb;
        c = mix(c, mix(c1, c2, abs(1. - 2. * p)), f.b);
        // light on the water
        float w = sin(v.x * .021 + sin(v.y * .03 + T * .6) * 2. + T * .5) * sin(v.y * .047 + sin(v.x * .017 - T * .4) * 2. - T * .3);
        c += m.r * smoothstep(.87, .93, w) * vec3(.13, .17, .17);
        // shadows of passing clouds
        float n = noise(v * .0013 - vec2(T * .035, T * .012)) * .7 + noise(v * .003 - vec2(T * .05, 0)) * .3;
        c *= 1. - (1. - m.b) * .15 * smoothstep(.55, .66, n);
        float ray = beam(v - ufo.xy);
        c = mix(c, vec3(c.r + (1. - c.r) * .13, c.g + (1. - c.g) * .4, c.b * .9 - .02), ray);
        // the bear changes colour
        if (hue != 0. && length((v - vec2(1622, 492)) / vec2(78, 112)) < 1. && c.r > c.g * 1.18 && c.b > c.g * 1.02) {
            float a = hue, l = dot(c, vec3(.33)); vec3 k = vec3(.57735);
            c = c * cos(a) + cross(k, c) * sin(a) + k * dot(k, c) * (1. - cos(a));
            c = max(c, 0.);
        }
        if (night > 0.) {
            vec2 u = v / S;
            vec3 l = texture(luci, u).rgb;
            float own = textureLod(luci, u, 0.).b;  // every window has its own moment
            vec3 halo = textureLod(luci, u, 3.).rgb * .25 + textureLod(luci, u, 4.5).rgb * .45 + textureLod(luci, u, 6.).rgb * .7;
            float sky = m.b * smoothstep(.06, .2, c.b - c.r);
            vec3 pale = mix(vec3(dot(c, vec3(.3, .55, .15))), c, .86);
            vec3 k = pale * mix(vec3(.28, .35, .56), vec3(.1, .17, .38) + .08 * (v.y / 500.), sky) + vec3(.004, .01, .03);
            k += m.r * smoothstep(.9, .96, w) * vec3(.16, .2, .26);
            vec3 shine = vec3(1., .62, .27) * halo.r * 1.5 + vec3(.3, .85, 1.) * halo.g * 1.1;
            for (int i = 0; i < ${LAMPS}; i++) {
                vec2 a = (v - lamp[i].xy) / lamp[i].z;
                shine += tone[i] * lamp[i].w * exp(-dot(a, a));
            }
            shine += ray * vec3(.3, .72, .55);
            k += (c + .06) * shine;
            float on = step(.25 + .7 * own, night) * step(.1, sin(T * .13 + own * 90.) * .5 + .5);
            k = mix(k, vec3(1., .8, .4) * (.82 + .22 * noise(v * .06)), l.r * on);
            k = mix(k, vec3(.62, .95, 1.) * (.78 + .2 * sin(T * .9 + v.x * .02)), l.g * .8);
            // stars
            vec2 g = v / 44., cell = floor(g);
            float h = hash(cell);
            vec2 at = vec2(hash(cell + 7.), hash(cell + 19.)) * .7 + .15;
            float star = smoothstep(1., .3, length(g - at) * 44. / (1.4 + 2.6 * h * h)) * step(.45, h);
            k += sky * star * (.65 + .35 * sin(T * (1. + h * 2.) + h * 60.));
            c = mix(c, k, night);
        }
        c += flash * vec3(.5, .55, .6) * exp(-dot(v - vec2(180, 60), v - vec2(180, 60)) / 160000.);
        c += glow * vec3(.5, .16, .02) * exp(-dot(v - vec2(1975, 150), v - vec2(1975, 150)) / 30000.);
        // the chosen place stays in full colour
        float out_ = smoothstep(.95, 1.35, length((v - focus.xy) / focus.z)) * focus.w;
        c = mix(c, mix(vec3(dot(c, vec3(.3, .55, .15))), mix(vec3(1), vec3(.03, .05, .1), night), .45), out_ * .62);
        o = vec4(c, 1);
    }`;

    let gl, prog, U = {}, count = 0, ready = false;
    const sprites = new Image(), letters = new Image();
    const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

    // The drawing is the heavy one: how much of it has arrived, from 0 to 1
    let arrived = 0;
    const picture = (async () => {
        const src = 'imgs/disegno.webp';
        try {
            const answer = await fetch(src), size = +answer.headers.get('content-length'), reader = answer.body.getReader(), parts = [];
            if (!answer.ok) throw new Error(answer.status);
            for (let got = 0, part; !(part = await reader.read()).done;) {
                parts.push(part.value);
                got += part.value.length;
                if (size) arrived = Math.min(1, got / size);
            }
            return await load(URL.createObjectURL(new Blob(parts, { type: 'image/webp' })));
        } catch (e) {
            return load(src);
        } finally {
            arrived = 1;
        }
    })();

    function shader(type, code) {
        const s = gl.createShader(type);
        gl.shaderSource(s, code);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        return s;
    }

    function texture(unit, image, mip) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
        if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    }

    async function init() {
        const [img, zone, flow, luci] = await Promise.all([picture, ...['zone', 'correnti', 'luci'].map(n => load(`imgs/${n}.webp`))]);
        sprites.src = 'imgs/figure.webp';
        letters.src = 'imgs/lettere.webp';
        await Promise.all([sprites.decode(), letters.decode()]);
        darken(sprites, nightSprites);
        darken(letters, nightLetters);
        light(letters, litLetters);
        gl = glCanvas.getContext('webgl2', { antialias: false, alpha: false });
        if (!gl) throw new Error('WebGL 2 missing');
        prog = gl.createProgram();
        gl.attachShader(prog, shader(gl.VERTEX_SHADER, vert));
        gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, frag));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
        gl.useProgram(prog);
        for (const n of ['A', 'B', 'C', 'cam', 'res', 'T', 'flash', 'glow', 'hue', 'focus', 'img', 'zone', 'flow', 'luci', 'night', 'lamp', 'tone', 'ufo']) U[n] = gl.getUniformLocation(prog, n);

        const step = 12, nx = W / step, ny = H / step, pos = [], idx = [];
        for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) pos.push(x * step, y * step);
        for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
            const i = y * (nx + 1) + x;
            idx.push(i, i + 1, i + nx + 1, i + 1, i + nx + 2, i + nx + 1);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW);
        count = idx.length;
        const a = gl.getAttribLocation(prog, 'a');
        gl.enableVertexAttribArray(a);
        gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
        texture(0, img, true);
        texture(1, zone);
        texture(2, flow);
        gl.uniform1i(U.img, 0);
        gl.uniform1i(U.zone, 1);
        gl.uniform1i(U.flow, 2);
        texture(3, luci, true);
        gl.uniform1i(U.luci, 3);

        const A = [], C = [];
        for (const n of names) {
            const [x, y, rx, ry, reach, px, py] = actors[n];
            A.push(x, y, rx, ry);
            C.push(px, py, reach, 0);
        }
        gl.uniform4fv(U.A, A);
        gl.uniform4fv(U.C, C);
        ready = true;
    }

    // Lights that move or flicker: x, y, reach, strength, colour
    const beside = (n, d) => where[n] ? [where[n][0] + cos(heading[n]) * d, where[n][1] + sin(heading[n]) * d] : [0, 0];
    function lamps() {
        const f = since('fuoco', 3) < 0 ? 0 : 0.8, e = since('vulcano', 6), c = since('tempo', 3), z = since('razzo', 6), p = pulse();
        const [ux, uy, , long] = ship(), spark = p > 0 && p < 1 ? along(wire, p) : null, blink = sin(T * 9) * 0.1 + sin(T * 23) * 0.06;
        return [
            [2355, 900, 150, 1.5 + blink * 2 + f, 1, 0.5, 0.18],
            [1975, 150, 150, 0.7 + 0.25 * sin(T * 2.3) + (e < 0 ? 0 : 2 * (1 - e / 6)), 1, 0.32, 0.1],
            [...beside('auto', 85), 75, where.auto ? 1.5 : 0, 1, 0.9, 0.6],
            [...beside('blu', 62), 60, where.blu ? 1.5 : 0, 1, 0.9, 0.6],
            [ux - 52 * long, uy + 230 * long, 95 * long, 0.7 + 0.2 * sin(T * 3), 0.5, 1, 0.8],
            [405, 530, 90, 1 + 0.3 * sin(T * 2.2) + (c < 0 ? 0 : 1), 1, 0.35, 0.8],
            [3777, 230, 150, z < 0 ? 0 : 2.2 * (1 - z / 6), 1, 0.7, 0.4],
            [...(spark || [0, 0]).slice(0, 2), 90, spark ? 1.7 : 0, 1, 0.92, 0.45],
            ...Object.values(finds).filter(f => f.lamp).map(f => { const [x, y] = f.at(); const [r, k, ...tone] = f.lamp(); return [x, y, r, k, ...tone]; })
        ];
    }

    const motion = new Float32Array(N * 4);
    function drawMap() {
        names.forEach((n, i) => motion.set(actors[n][7](), i * 4));
        gl.viewport(0, 0, glCanvas.width, glCanvas.height);
        gl.clearColor(...paper, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(U.night, night);
        if (night > 0) {
            const l = lamps();
            gl.uniform4fv(U.lamp, l.flatMap(a => a.slice(0, 4)));
            gl.uniform3fv(U.tone, l.flatMap(a => a.slice(4)));
        }
        const [ux, uy, , long, strong] = ship();
        gl.uniform4f(U.ufo, ux, uy, long, strong);
        gl.uniform4fv(U.B, motion);
        gl.uniform4f(U.cam, view.w / 2 - cam.x * cam.z, view.h / 2 - cam.y * cam.z, cam.z, 0);
        gl.uniform2f(U.res, view.w, view.h);
        gl.uniform1f(U.T, T % 3600);
        const b = mod(T, 11);
        gl.uniform1f(U.flash, b < 0.12 || (b > 0.2 && b < 0.3) ? 1 : 0);
        const e = since('vulcano', 6);
        gl.uniform1f(U.glow, 0.25 + 0.2 * sin(T * 2.3) + (e < 0 ? 0 : 0.8 * (1 - e / 6)));
        const h = since('orso', 5);
        gl.uniform1f(U.hue, h < 0 ? 0 : h / 5 * PI * 2);
        gl.uniform4f(U.focus, focus.x, focus.y, focus.r, focus.a);
        gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
    }

    /* ---- Things that travel, and sparks, rain, puffs ---- */

    const cells = { auto: [0, 0, 109, 84], blu: [109, 0, 65, 54], aereo: [174, 0, 84, 56], strega: [258, 0, 98, 101], gabbiano: [356, 0, 79, 94], ufo: [435, 0, 125, 77], razzo: [560, 0, 91, 160] };
    const where = {};   // where each traveller is now, to be able to click it
    const heading = { auto: PI, blu: 0 };

    // At night what is not a light takes the colours of the night
    const DIM = [0.36, 0.43, 0.64], shades = {};
    function shade(color) {
        const k = Math.round(night * 16);
        if (!k) return color;
        const key = color + k;
        if (!shades[key]) {
            const h = color.length === 4 ? color.replace(/[0-9a-f]/gi, '$&$&') : color, n = parseInt(h.slice(1), 16);
            shades[key] = `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v * mix(1, DIM[i], k / 16))).join()})`;
        }
        return shades[key];
    }
    const nightSprites = document.createElement('canvas'), nightLetters = document.createElement('canvas'), litLetters = document.createElement('canvas');
    function darken(image, copy) {
        const c = copy.getContext('2d');
        copy.width = image.naturalWidth;
        copy.height = image.naturalHeight;
        c.drawImage(image, 0, 0);
        c.globalCompositeOperation = 'multiply';
        c.fillStyle = `rgb(${DIM.map(v => Math.round(v * 280)).join()})`;
        c.fillRect(0, 0, copy.width, copy.height);
        c.globalCompositeOperation = 'destination-in';
        c.drawImage(image, 0, 0);
    }
    // The writing of whoever is talking: the same ink, lit up
    function light(image, copy) {
        const c = copy.getContext('2d');
        copy.width = image.naturalWidth;
        copy.height = image.naturalHeight;
        c.drawImage(image, 0, 0);
        c.globalCompositeOperation = 'source-atop';
        c.fillStyle = `rgba(255, 255, 255, ${LIT})`;
        c.fillRect(0, 0, copy.width, copy.height);
    }
    const LIT = 0.58;
    const lit = color => { const n = parseInt(color.slice(1), 16); return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(mix(v, 255, LIT * night))).join()})`; };
    function cut(u, v, w, h, x, y) {
        ctx.drawImage(sprites, u, v, w, h, x, y, w, h);
        if (!night) return;
        ctx.globalAlpha = night;
        ctx.drawImage(nightSprites, u, v, w, h, x, y, w, h);
        ctx.globalAlpha = 1;
    }
    function headlights(x, y, a, size) {
        if (!night) return;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = night * 0.5;
        ctx.translate(x, y);
        ctx.rotate(a);
        const g = ctx.createLinearGradient(0, 0, size, 0);
        g.addColorStop(0, '#ffe9a8');
        g.addColorStop(1, '#ffe9a800');
        ctx.fillStyle = g;
        ctx.beginPath();
        polygon(0, -5, size, -size * 0.3, size, size * 0.3, 0, 5);
        ctx.fill();
        ctx.restore();
    }

    function sprite(name, x, y, turn = 0, sx = 1, sy = 1) {
        const [u, v, w, h] = cells[name];
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(turn);
        ctx.scale(sx, sy);
        cut(u, v, w, h, -w / 2, -h / 2);
        ctx.restore();
        where[name] = [x, y];
    }

    function polygon(...p) {
        ctx.moveTo(p[0], p[1]);
        for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
        ctx.closePath();
    }
    // Draw only outside the given shapes (what stands in front)
    function behind(shapes, draw) {
        ctx.save();
        for (const s of shapes) {
            ctx.beginPath();
            ctx.rect(-100, -100, W + 200, H + 200);
            polygon(...s);
            ctx.clip('evenodd');
        }
        draw();
        ctx.restore();
    }
    function along(path, t) {
        let L = 0;
        const d = path.slice(1).map((p, i) => { const l = Math.hypot(p[0] - path[i][0], p[1] - path[i][1]); L += l; return l; });
        let s = clamp(t, 0, 1) * L;
        for (let i = 0; i < d.length; i++) {
            if (s <= d[i] || i === d.length - 1) {
                const [a, b] = path[i], [c, e] = path[i + 1], k = s / d[i];
                return [mix(a, c, k), mix(b, e, k), Math.atan2(e - b, c - a)];
            }
            s -= d[i];
        }
    }
    function puff(x, y, r, color, alpha, light) {
        if (alpha <= 0 || r <= 0) return;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = light ? color : shade(color);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 7);
        ctx.fill();
        ctx.globalAlpha = 1;
    }
    // Endless stream: n particles, each living `life` seconds
    function stream(n, life, draw) {
        for (let i = 0; i < n; i++) {
            const t = T / life + i / n, k = Math.floor(t);
            draw(t - k, rnd(i * 7.3 + k * 1.7), rnd(i * 3.1 + k * 4.9), i);
        }
    }

    const redRoad = [[1790, 1420], [1690, 1382], [1570, 1332], [1480, 1295], [1364, 1245], [1250, 1195], [1150, 1130], [1050, 1070], [960, 985], [890, 940], [760, 922], [600, 930], [450, 946], [300, 962], [200, 966]];
    const redFront = [[1716, 1270, 2000, 1200, 2000, 1500, 1700, 1500, 1700, 1420, 1722, 1400], [765, 800, 868, 800, 870, 935, 890, 1000, 905, 1050, 800, 1050, 775, 1000], [352, 900, 368, 900, 382, 1012, 364, 1012], [100, 850, 268, 905, 262, 1010, 100, 1010], [1618, 1300, 1634, 1300, 1645, 1420, 1628, 1420]];
    function redCar() {
        const t = mod(T + 11, 30) / 22;
        if (t > 1) { where.auto = null; return; }
        const [x, y, a] = along(redRoad, t);
        const turn = clamp(mod(a - 3.55 + PI, 2 * PI) - PI, -0.5, 0.3), up = hop('auto', 20) - Math.abs(sin(T * 11)) * 1.2;
        behind(redFront, () => {
            for (let i = 1; i < 6; i++) {
                const [u, v] = along(redRoad, t - i * 0.012);
                puff(u + 34, v + 22 - i * 3, 5 + i * 1.6, '#e4e4de', 0.75 - i * 0.12);
            }
            ctx.globalAlpha = 0.28;
            ctx.fillStyle = '#33352f';
            ctx.beginPath();
            ctx.ellipse(x + 14, y + 22, 46, 14, 0.4 + turn, 0, 7);
            ctx.fill();
            ctx.globalAlpha = 1;
            heading.auto = a;
            headlights(x + cos(a) * 44, y + sin(a) * 44 + 6, a, 150);
            sprite('auto', x, y - 4 + up, turn);
        });
    }

    const blueRoad = [[2380, 958], [2430, 924], [2500, 897], [2580, 888], [2660, 904], [2740, 934], [2820, 932], [2900, 902], [2985, 850], [3070, 792]];
    const LIGHTS = 24;
    function blueCar() {
        const c = mod(T, LIGHTS);
        const stop = 0.735;
        const t = c < 9 ? (1 - Math.pow(1 - c / 9, 1.6)) * stop : c < 13 ? stop : stop + Math.pow((c - 13) / 4, 1.5) * (1 - stop);
        const [x, y, a] = along(blueRoad, t);
        if (c < 17) behind([[2150, 850, 2380, 915, 2412, 926, 2440, 952, 2480, 1000, 2480, 1050, 2150, 1050], [2968, 700, 2968, 826, 3020, 842, 3090, 802, 3090, 700], [2992, 800, 3012, 800, 3012, 888, 2992, 888], [2960, 800, 2985, 800, 2985, 842, 2960, 842]], () => {
            ctx.globalAlpha = 0.28;
            ctx.fillStyle = '#33352f';
            ctx.beginPath();
            ctx.ellipse(x + 12, y + 14, 32, 10, -0.5, 0, 7);
            ctx.fill();
            ctx.globalAlpha = 1;
            heading.blu = a;
            headlights(x + cos(a) * 30, y + sin(a) * 30 + 4, a, 120);
            sprite('blu', x, y - 3 + hop('blu', 16), clamp(a + 0.53, -0.2, 0.9) * 0.8);
        });
        else where.blu = null;
        // traffic light
        const on = c > 12.6 && c < 20 ? 2 : c >= 20 && c < 21.5 ? 1 : 0;
        [[2969.5, 815, '#ff3b24'], [2969, 824.5, '#ffd23c'], [2968.5, 832.5, '#7dea3f']].forEach(([X, Y, color], i) => {
            puff(X, Y, 4.6, i === on ? color : '#26282a', i === on ? 1 : 0.62, i === on);
            if (i === on) puff(X, Y, 11 + night * 3, color, 0.25, true);
        });
    }

    // Where the plane is at any moment: x, y, or nothing when it is away. Touched, it dives and loops
    const FLIGHT = 42;
    function route(t) {
        const f = mod(t + 14, 48);
        if (f > FLIGHT) return null;
        const e = events.aereo === undefined ? -1 : t - events.aereo, s = e < 0 || e > LOOP ? 0 : e;
        const a = 2 * PI * soft((s - 0.7) / (LOOP - 1.4)), low = soft(s / 1.3) * soft((LOOP - s) / 1.3);
        return [800 + f * 85 + sin(a) * 78, 62 + sin(f * 0.52) * 16 + low * 105 - (1 - cos(a)) * 62];
    }
    const LOOP = 4.6;
    const ridge = [-100, -100, 890, -100, 915, 0, 943, 20, 985, 50, 1010, 82, 1040, 55, 1065, 38, 1085, 25, 1110, 30, 1135, 48, 1165, 64, 1205, 105, 1240, 122, 1240, 500, -100, 500];
    function plane() {
        const turn = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
        behind([ridge], () => {
            // the smoke stays where the plane left it, and thins out
            const LIFE = 5.5, STEP = 0.04, first = Math.floor(T / STEP), color = shade('#f3f7ee');
            ctx.fillStyle = color;
            ctx.beginPath();
            for (let i = 0; i < LIFE / STEP; i++) {
                const n = first - i, t = n * STEP, age = (T - t) / LIFE, p = route(t), q = route(t + 0.02);
                if (!p || !q || age > 1) continue;
                const a = turn(p, q), r = (2 + 5 * soft(age * 6)) * Math.pow(1 - age, 0.7) * (0.6 + rnd(n) * 0.7);
                const x = p[0] - cos(a) * 41 + (rnd(n + 9) - 0.5) * 20 * age, y = p[1] - sin(a) * 41 + 2 + (rnd(n + 4) - 0.5) * 16 * age - age * 7;
                ctx.moveTo(x + r, y);
                ctx.arc(x, y, r, 0, 2 * PI);
            }
            ctx.fill();
            const p = route(T), q = route(T + 0.02);
            if (!p || !q) { where.aereo = null; return; }
            const a = turn(p, q);
            sprite('aereo', p[0], p[1], a);
            // the propeller
            ctx.globalAlpha = 0.5;
            ctx.beginPath();
            ctx.ellipse(p[0] + cos(a) * 40, p[1] + sin(a) * 40, 3.2, 13 + sin(T * 40) * 4, a, 0, 7);
            ctx.fill();
            ctx.globalAlpha = 1;
        });
    }

    /* ---- The bubbles over the city ---- */

    // where each letter is on its sheet, its centre in the drawing, its ink
    const ink = {
        bolla1: ['#c84835', [0, 0, 35, 58, 2953.5, 328], [37, 0, 38, 51, 2983, 309.5], [77, 0, 42, 44, 3018, 291]],
        bolla2: ['#d09f3b', [121, 0, 43, 45, 3087.5, 158.5], [166, 0, 31, 49, 3116.5, 136.5], [199, 0, 30, 51, 3146, 129.5]],
        bolla3: ['#1a7e9e', [231, 0, 40, 70, 3258, 225]],
        bolla4: ['#b95493', [273, 0, 42, 44, 3409, 170], [317, 0, 46, 62, 3445, 181]],
        bolla5: ['#477b31', [365, 0, 29, 42, 3248.5, 400], [396, 0, 32, 63, 3282, 393.5]]
    };
    const spring = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3) * cos(t * 5.5);
    function bubbles() {
        for (const name in ink) {
            const [color, ...list] = ink[name], t = talking(name), A = actors[name], [dx, dy, , g] = A[7]();
            const cx = list.reduce((s, l) => s + l[4], 0) / list.length, cy = list.reduce((s, l) => s + l[5], 0) / list.length;
            // it thinks: three dots
            if (t > 0.15 && t < 1.3) for (let i = 0; i < 3; i++) {
                const k = soft((t - 0.15 - i * 0.08) * 7) * soft((1.3 - t) * 7);
                puff(cx + dx + (i - 1) * 21, cy + dy - Math.max(0, sin(t * 9 - i * 0.9)) * 9, 6.5 * k, lit(color), 1, true);
            }
            // then it writes, one letter at a time
            list.forEach(([u, v, w, h, x, y], i) => {
                const k = t < 0 ? 1 : t < 0.2 ? 1 - soft(t * 5) : spring((t - 1.2 - i * 0.2) / 0.55);
                if (k <= 0.01) return;
                ctx.save();
                ctx.translate(A[0] + (x - A[0]) * (1 + g) + dx, A[1] + (y - A[1]) * (1 + g) + dy + sin(T * 1.9 + i * 1.1) * 1.6);
                ctx.rotate(sin(T * 1.3 + i * 1.9 + cx) * 0.06 + (1 - k) * 0.5);
                ctx.scale(k, k);
                ctx.drawImage(letters, u, v, w, h, -w / 2, -h / 2, w, h);
                const shine = t < 1 ? 0 : soft((4.2 - t) * 1.4);      // at night the fresh writing stays lit for a while
                for (const [sheet, much] of [[nightLetters, 1], [litLetters, shine]]) if (night * much) {
                    ctx.globalAlpha = night * much;
                    ctx.drawImage(sheet, u, v, w, h, -w / 2, -h / 2, w, h);
                }
                ctx.restore();
            });
        }
        // the message on its way
        const t = mod(T, TALK), i = Math.floor(t / 3), k = t - i * 3 - 2.05;
        if (i > 3 || k < 0 || k > 0.95) return;
        const back = backwards(), path = lines[back ? 3 - i : i];
        for (let j = 5; j >= 0; j--) {
            const m = soft(k / 0.95) - j * 0.05;
            if (m < 0) continue;
            const [x, y] = along(path, back ? 1 - m : m);
            if (!j) puff(x, y, 13, '#fffdf2', 1);
            puff(x, y, j ? 7 - j : 8.5, j ? '#ffb52e' : '#e5341c', 1, true);
        }
    }

    /* ---- The electric fence ---- */

    // A broken line that changes shape many times a second
    function bolt(points, width) {
        ctx.lineJoin = ctx.lineCap = 'round';
        for (const [color, w] of [['#ffb800', width * 2.3], ['#fffce0', width]]) {
            ctx.strokeStyle = color;
            ctx.lineWidth = w;
            ctx.beginPath();
            for (const line of points) line.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p));
            ctx.stroke();
        }
    }
    function halo(x, y, r, k) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, '#fff3a0');
        g.addColorStop(1, '#ffe24a00');
        ctx.globalAlpha = k;
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
        ctx.globalAlpha = 1;
    }
    function fence() {
        const p = pulse(), beat = Math.floor(T * 15);
        if (p > 0 && p < 1) {
            const line = [], long = Math.min(p, 0.13);
            for (let i = 0; i <= 7; i++) {
                const [x, y] = along(wire, p - long + i * long / 7), k = i && i < 7 ? long / 0.13 : 0;
                line.push([x, y + (rnd(beat + i * 3.3) - 0.5) * 34 * k]);
            }
            const [x, y] = line[7];
            halo(x, y, 60, 0.75);
            bolt([line, ...[0, 1, 2].map(i => { const a = rnd(beat + i * 5.1) * 7, l = 16 + rnd(beat + i) * 14; return [[x, y], [x + cos(a + 0.4) * l * 0.5, y + sin(a + 0.4) * l * 0.5], [x + cos(a) * l, y + sin(a) * l]]; })], 3);
            puff(x, y, 7, '#fffce0', 1, true);
        }
        for (let i = 0; i < 3; i++) {
            const t = shock(i);
            if (t < 0) continue;
            const [X, Y] = actors['mucca' + i], y = Y + cow(i);
            if (t < 0.6) {
                const k = 1 - t / 0.6, rays = [];
                halo(X, y, 150, 0.45 * k);
                for (let j = 0; j < 9; j++) {
                    const a = j / 9 * 2 * PI + (rnd(beat + j * 2.7) - 0.5) * 0.5, l = (0.45 + rnd(beat + j * 1.9) * 0.55) * (0.4 + 0.6 * k), n = 0.1 * (j % 2 ? 1 : -1);
                    const at = (b, d) => [X + cos(b) * 66 * d, y + sin(b) * 52 * d];
                    rays.push([at(a, 1), at(a + n, 1 + l * 0.42), at(a - n * 0.7, 1 + l * 0.5), at(a, 1 + l)]);
                }
                bolt(rays, 3.2 * (0.5 + k * 0.5));
            } else for (let j = 0; j < 4; j++) {     // a little smoke from its back
                const k = (t - 0.6 - j * 0.12) / 0.8;
                if (k > 0 && k < 1) puff(X - 24 + j * 16 + sin(k * 5 + j) * 5, y - 36 - k * 46, 4 + k * 8, '#8d918c', 0.55 * (1 - k));
            }
        }
    }

    function witch() {
        const a = T * 0.5 + (since('strega', 4) < 0 ? 0 : ease(since('strega', 4) / 4) * 4 * PI);
        const x = 318 + cos(a) * 175, y = 330 + sin(a) * 46 + sin(T * 1.7) * 6, back = sin(a) < 0;
        const draw = () => {
            for (let i = 1; i < 9; i++) {
                const b = a - i * 0.07;
                puff(318 + cos(b) * 175, 352 + sin(b) * 46 + sin(i * 2) * 3, 7 - i * 0.5, '#e9f1ee', 0.8 - i * 0.09);
            }
            const s = back ? 0.82 : 1;
            sprite('strega', x, y, back ? -0.1 : 0.1, back ? s : -s, s);
        };
        if (back) behind([[305, 168, 335, 270, 362, 368, 380, 386, 372, 600, 262, 600, 262, 390, 248, 372, 275, 280], [433, 246, 478, 400, 470, 550, 420, 550, 410, 400]], draw);
        else draw();
    }

    function gull() {
        const at = t => [620 + sin(t * 0.21) * 520, 1640 + sin(t * 0.34 + 1) * 330];
        const [x, y] = at(T), [u, v] = at(T + 0.1), a = Math.atan2(v - y, u - x);
        const e = since('gabbiano', 2), flap = 0.86 + 0.14 * sin(T * (e < 0 ? 4 : 16));
        ctx.save();
        ctx.translate(x + 40, y + 70);
        ctx.rotate(a);
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = '#06384a';
        ctx.beginPath();
        ctx.ellipse(0, 0, 30, 9, 0, 0, 7);
        ctx.ellipse(0, 0, 9, 38 * flap, 0, 0, 7);
        ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        ctx.scale(1, flap);
        ctx.rotate(0.36);
        cut(356, 0, 79, 94, -39, -47);
        ctx.restore();
        where.gabbiano = [x, y];
    }

    function ufo() {
        const [x, y, a] = ship();
        sprite('ufo', x, y, a);
        for (let i = 0; i < 5; i++) puff(x - 40 + i * 21, y + 20 + sin(i / 4 * PI) * 9, 3, i === mod(Math.floor(T * 5), 5) ? '#fff9b0' : '#d7f070', i === mod(Math.floor(T * 5), 5) ? 1 : night * 0.7, true);
    }

    function rocket() {
        const t = since('razzo', 11);
        let y = 96, x = 3776;
        const f = t < 0 ? 0 : t < 1.2 ? 0 : t < 5 ? Math.pow((t - 1.2) / 3.8, 2.4) : t < 6 ? 1 : Math.pow(1 - (t - 6) / 5, 2);
        x += sin(T * 31) * (t >= 0 && f < 1 ? 2.2 : 0.7);
        y -= f * 520;
        if (t >= 0 && f > 0 && f < 1) {
            ctx.fillStyle = '#f3ead8';     // the trail is lit by the flame
            ctx.beginPath();
            polygon(x - 22, y + 62, x + 22, y + 62, 3802, 190, 3752, 190);
            ctx.fill();
            for (let i = 0; i < 14; i++) {
                const k = i / 14;
                puff(3777 + sin(i * 5 + T * 3) * (18 + k * 16), mix(y + 74, 230, k), 10 + k * 22, i % 3 ? '#dfe9ec' : '#8fb4c4', 0.9);
            }
        }
        sprite('razzo', x, y);
        stream(5, 2.6, (k, a, b) => puff(3700 + a * 160 + (a - 0.5) * k * 50, 250 + b * 60 + k * 30, 5 + k * 13, b > 0.5 ? '#f4efe6' : '#a9c8d6', (1 - k) * 0.7));
    }

    function particles() {
        // volcano
        const e = since('vulcano', 6);
        stream(9, 5, (k, a, b) => puff(1975 + (a - 0.5) * (30 + k * 120), 130 - k * 190, 12 + k * 34, b > 0.5 ? '#b9bcb4' : '#9a9f98', Math.min(k * 5, 1 - k) * 0.6));
        stream(e < 0 ? 9 : 46, e < 0 ? 1.8 : 1.5, (k, a, b) => {
            const p = e < 0 ? 1 : 2.6;
            puff(1975 + (a - 0.5) * 130 * p * k + (a - 0.5) * 40, 150 - (k * 150 * (0.5 + b) - k * k * 170) * p, 2.5 + b * 4 * (e < 0 ? 1 : 1.5), b > 0.6 ? '#ffb52e' : '#f05a28', 1 - k * k, true);
        });
        // houses and camp fire
        stream(4, 4, (k, a) => puff(1816 + k * 40 + a * 8, 706 - k * 80, 6 + k * 11, '#dfe0da', Math.min(k * 6, 1 - k) * 0.75));
        stream(5, 3.6, (k, a) => puff(2350 + sin(k * 6 + a * 6) * 9, 868 - k * 110, 7 + k * 14, '#e3e4df', Math.min(k * 6, 1 - k) * 0.7));
        stream(since('fuoco', 3) < 0 ? 6 : 26, 1.3, (k, a, b) => puff(2355 + (a - 0.5) * 60 * (0.3 + k), 905 - k * (60 + b * 60), 2.6, b > 0.5 ? '#ffd34a' : '#ff7a2c', 1 - k, true));
        // stars
        [[84, 17], [185, 37], [289, 10], [2705, 42], [2660, 132], [2753, 95], [2880, 80]].forEach(([x, y], i) => {
            const s = Math.pow(Math.max(0, sin(T * 1.6 + i * 1.9)), 3) * 19;
            if (s < 1) return;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            for (let j = 0; j < 8; j++) { const r = j % 2 ? s * 0.2 : s, b = j * PI / 4; ctx.lineTo(x + sin(b) * r, y + cos(b) * r); }
            ctx.fill();
        });
        // lightning
        const b = mod(T, 11);
        if (b < 0.12 || (b > 0.2 && b < 0.3)) {
            ctx.strokeStyle = '#fff7b8';
            ctx.lineWidth = 6;
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(156, 14); ctx.lineTo(164, 40); ctx.lineTo(160, 62); ctx.lineTo(172, 70); ctx.lineTo(160, 112);
            ctx.moveTo(172, 70); ctx.lineTo(196, 72); ctx.lineTo(218, 62);
            ctx.stroke();
        }
        // rain
        ctx.save();
        ctx.beginPath();
        polygon(3845, 0, 4200, 0, 4200, 325, 4060, 300, 3960, 330, 3900, 200, 3850, 120);
        ctx.clip();
        ctx.strokeStyle = shade('#d5e8ee');
        ctx.lineCap = 'round';
        ctx.lineWidth = 3.4;
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        for (let i = 0; i < 34; i++) {
            const k = mod(T * (0.55 + rnd(i) * 0.2) + rnd(i + 50), 1), x = 3860 + rnd(i + 9) * 460 - k * 190, y = -40 + k * 400;
            ctx.moveTo(x, y);
            ctx.lineTo(x - 13, y + 26);
        }
        ctx.stroke();
        ctx.restore();
        // magic of the clock
        stream(since('tempo', 3) < 0 ? 4 : 22, 2.4, (k, a, c) => puff(405 + cos(a * 7 + k * 3) * (30 + k * 60), 530 + sin(a * 7 + k * 3) * (30 + k * 60), 3.5 * (1 - k) + 1, c > 0.5 ? '#ff8fd0' : '#ffd6ef', 1 - k, true));
        // rings around what floats
        [[1905, 2028, 40], [1148, 1692, 24], [682, 1196, 40], [112, 1782, 30], [1262, 1728, 34]].forEach(([x, y, r], i) => {
            const k = mod(T * 0.45 + i * 0.31, 1);
            ctx.globalAlpha = (1 - k) * 0.7;
            ctx.strokeStyle = shade('#dff4f6');
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(x, y, r * (0.7 + k), r * 0.42 * (0.7 + k), 0, 0, 7);
            ctx.stroke();
            ctx.globalAlpha = 1;
        });
        // a fish where the sea is touched
        for (const n of ['pesce']) {
            const t = since(n, 1.3);
            if (t < 0 || !fish) continue;
            const k = t / 1.3, x = fish[0] + (k - 0.5) * 150, y = fish[1] - sin(k * PI) * 95;
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(mix(-1, 1, k));
            ctx.fillStyle = shade('#f0672b');
            ctx.beginPath();
            ctx.ellipse(0, 0, 24, 11, 0, 0, 7);
            ctx.moveTo(-18, 0); ctx.lineTo(-38, -13); ctx.lineTo(-33, 0); ctx.lineTo(-38, 13);
            ctx.fill();
            ctx.fillStyle = shade('#f9ece0');
            ctx.beginPath();
            ctx.ellipse(-2, 0, 3.5, 10, 0, 0, 7);
            ctx.fill();
            puff(13, -3, 2.4, '#23262b', 1);
            ctx.restore();
        }
    }
    let fish = null;

    /* ---- Leaves ---- */

    // Colours, then the crowns they come from: x, y, half width, half height
    const GREEN = ['#a9c957', '#cfd96c', '#ecc04a', '#e58f3a'], RED = ['#ecb54c', '#ec7a3c', '#f3dc9c', '#c9d05e'];
    const woods = [
        [GREEN, [2560, 1530, 150, 90], [2840, 1550, 150, 110], [2700, 1600, 200, 60]],
        [GREEN, [3130, 1510, 110, 90], [3400, 1450, 190, 80]],
        [GREEN, [2900, 1900, 150, 80], [3180, 1950, 190, 80], [3500, 1920, 170, 60]],
        [GREEN, [3800, 1670, 110, 100], [3960, 1620, 70, 60]],
        [GREEN, [2040, 320, 180, 90], [1770, 370, 60, 60]],
        [RED, [990, 610, 130, 90], [1290, 600, 210, 80], [1560, 720, 100, 110], [1270, 800, 170, 90]]
    ];
    const woodAt = (x, y) => woods.find(([, ...crowns]) => crowns.some(([a, b, w, h]) => Math.hypot((x - a) / w, (y - b) / h) < 1.15));
    let shaken = null;      // the tree someone touched: x, y, colours

    // One leaf, `t` seconds after it lets go: the wind takes it to the right, it flutters, lands and fades
    function leaf(x, y, t, n, colors, push = 1) {
        const life = 5 + rnd(n) * 2.6, land = life - 1.3, f = Math.min(t, land) / land;
        if (t < 0 || t > life) return;
        const far = (330 + rnd(n + 1) * 330) * push, drop = 110 + rnd(n + 2) * 130;
        // some of them go round once on the way
        const loop = rnd(n + 3) > 0.55 ? 2 * PI * soft((f - 0.25) / 0.35) : 0, r = 34 + rnd(n + 4) * 22;
        const sway = t * (2 + rnd(n + 5)) + n, calmed = 1 - soft((f - 0.8) * 5);
        const px = x + far * (f * f * 0.45 + f * 0.55) + sin(loop) * r, py = y + drop * f * f + cos(sway) * 13 * calmed * soft(f * 4) - 40 * sin(f * PI) - (1 - cos(loop)) * r;
        const size = (0.8 + rnd(n + 6) * 0.45) * soft(t * 3), color = colors[Math.floor(rnd(n + 7) * colors.length)];
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(sin(sway) * 0.7 * calmed + loop + rnd(n + 8) * 6 + f * 3);
        ctx.scale(size, size * (0.5 + 0.5 * Math.abs(cos(sway * 0.8 * calmed + rnd(n + 9)))));
        ctx.globalAlpha = Math.min(1, (life - t) / 0.9);
        ctx.fillStyle = shade(color);
        ctx.beginPath();
        ctx.moveTo(17, 0);
        ctx.bezierCurveTo(8, -13, -9, -14, -14, -3);
        ctx.lineTo(-22, -1);
        ctx.lineTo(-22, 2);
        ctx.lineTo(-14, 3);
        ctx.bezierCurveTo(-9, 14, 8, 13, 17, 0);
        ctx.fill();
        // the half in the shade
        ctx.globalAlpha *= 0.22;
        ctx.fillStyle = '#4a2412';
        ctx.beginPath();
        ctx.moveTo(17, 0);
        ctx.bezierCurveTo(8, 13, -9, 14, -14, 3);
        ctx.quadraticCurveTo(0, 3, 17, 0);
        ctx.fill();
        ctx.restore();
    }
    const GUST = 12;
    function leaves() {
        woods.forEach(([colors, ...crowns], w) => {
            // a gust through each wood now and then, a few leaves in between
            const t = T + w * 4.3, now = Math.floor(t / GUST);
            for (let g = now - 1; g <= now; g++) for (let i = 0; i < 20; i++) {
                const n = g * 31.7 + i * 5.3 + w * 77, c = crowns[Math.floor(rnd(n + 20) * crowns.length)], a = rnd(n + 21) * 2 * PI, d = Math.sqrt(rnd(n + 22));
                const born = i < 15 ? rnd(n + 23) * 2.2 + (c[0] - crowns[0][0]) / 400 : 3 + rnd(n + 23) * 8;
                leaf(c[0] + cos(a) * d * c[2], c[1] + sin(a) * d * c[3], t - g * GUST - born, n, colors, i < 15 ? 1 : 0.5);
            }
        });
        const t = since('foglie', 8);
        if (t >= 0 && shaken) for (let i = 0; i < 12; i++) leaf(shaken[0] + (rnd(i + 60) - 0.5) * 110, shaken[1] + (rnd(i + 80) - 0.5) * 80, t - rnd(i + 40) * 0.5, i * 3.7 + 500, shaken[2], 0.55);
    }

    // Only at night: the moon, a shooting star, fireflies
    const meadows = [[3330, 1650, 330, 150], [1500, 1215, 170, 60], [880, 480, 150, 80], [2100, 560, 260, 110], [2620, 1560, 260, 130], [3000, 1960, 260, 90]];
    function nightLife() {
        if (!night) return;
        painted(1568, 52, 70, 'luna', moon);
        const k = mod(T, 13) / 0.9;
        if (k < 1) {
            // a shooting star: one stroke of the brush, thinner at its tail
            const n = Math.floor(T / 13), u = 1150 + rnd(n) * 1500 + k * 330, v = 20 + rnd(n + 5) * 70 + k * 80;
            painted(u, v, 150, '', () => { for (let i = 0; i < 46; i++) dab('#c9d3f2', -i * 2.9, -i * 0.72, 2.6 * (1 - i / 50), 1.9 * (1 - i / 50), 0.25, i + n, (1 - i / 46) * sin(k * PI)); });
        }
        for (let i = 0; i < 60; i++) {
            const m = meadows[i % meadows.length], a = rnd(i) * 7, b = rnd(i + 31) * 7;
            const u = m[0] + sin(T * 0.11 * (1 + rnd(i + 3)) + a) * m[2] * 0.7 + sin(T * 0.5 + b) * m[2] * 0.2;
            const v = m[1] + cos(T * 0.13 * (1 + rnd(i + 8)) + b) * m[3] * 0.7 + sin(T * 0.8 + a) * m[3] * 0.2;
            const on = Math.max(0, sin(T * (0.9 + rnd(i + 12)) + a)) * night;
            if (on > 0.02) { ctx.globalAlpha = on * 0.9; ctx.drawImage(firefly(i % 3), u - 14, v - 14, 28, 28); }
        }
        ctx.globalAlpha = 1;
        for (const id in finds) drawFind(id);
    }

    /* ---- Things to find that are there only at night ---- */

    // They are painted like the rest: uneven edges, dabs and rings of the same few colours, at the resolution
    // of the drawing. Their light is not painted: it is a lamp of the map, so it falls on what is around them.
    const canvases = {};
    function painted(x, y, r, name, draw, alpha = 1) {
        const c = canvases[name] || (canvases[name] = document.createElement('canvas')), side = Math.ceil(r * 2);
        // what does not move is painted once
        const still = name === 'luna';
        if (!still || !c.done) {
            c.width = c.height = side;
            c.done = true;
            const was = ctx;
            ctx = c.getContext('2d');
            ctx.translate(side / 2, side / 2);
            draw();
            ctx = was;
        }
        ctx.save();
        ctx.globalAlpha = night * alpha;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(c, x - side / 2, y - side / 2);
        ctx.restore();
    }
    // A patch of paint: the outline goes near the points, never exactly through them
    function patch(color, points, seed, rough = 1.6, alpha = 1) {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.beginPath();
        let n = seed * 13.7;
        points.forEach(([x, y], i) => {
            const [u, v] = points[(i + 1) % points.length], m = Math.max(1, Math.round(Math.hypot(u - x, v - y) / 4));
            for (let j = 0; j < m; j++) { n++; ctx.lineTo(mix(x, u, j / m) + (rnd(n) - 0.5) * rough, mix(y, v, j / m) + (rnd(n + 0.5) - 0.5) * rough); }
        });
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
    }
    const round = (x, y, a, b, turn = 0, n = 14) => Array.from({ length: n }, (_, i) => { const t = i / n * 2 * PI, u = cos(t) * a, v = sin(t) * b; return [x + u * cos(turn) - v * sin(turn), y + u * sin(turn) + v * cos(turn)]; });
    const dab = (color, x, y, a, b, turn, seed, alpha) => patch(color, round(x, y, a, b, turn), seed, Math.min(a, b) * 0.4, alpha);
    // A stroke of the brush, of uneven width
    function stroke(color, points, width, seed, alpha = 1) {
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha;
        let n = seed * 7.3;
        for (let i = 1; i < points.length; i++) {
            const [x, y] = points[i - 1], [u, v] = points[i], m = Math.max(1, Math.ceil(Math.hypot(u - x, v - y) / (width * 0.35)));
            for (let j = 0; j <= m; j++) { n++; ctx.beginPath(); ctx.arc(mix(x, u, j / m), mix(y, v, j / m), width * (0.38 + rnd(n) * 0.2), 0, 7); ctx.fill(); }
        }
        ctx.globalAlpha = 1;
    }
    const hoop = (color, x, y, a, b, width, seed, alpha) => { const p = round(x, y, a, b, rnd(seed) * 0.6 - 0.3, 16); stroke(color, p.slice(0, 14), width, seed, alpha); };

    function moon() {
        const outer = [], inner = [];
        for (let i = 0; i <= 26; i++) { const a = PI * (0.36 + 1.28 * i / 26); outer.push([cos(a) * 30, sin(a) * 30]); }
        for (let i = 0; i <= 20; i++) { const a = PI * (1.57 - 1.14 * i / 20); inner.push([15 + cos(a) * 24.4, sin(a) * 24.4]); }
        // a broken ring of light, like the rings on the hills
        for (const [r, from, to, seed] of [[45, 2.2, 3.6, 3], [46, 4.1, 4.9, 4], [58, 2.7, 3.5, 5]]) stroke('#6b7cc0', Array.from({ length: 14 }, (_, i) => { const a = mix(from, to, i / 13); return [cos(a) * r, sin(a) * r]; }), 4, seed, 0.35);
        patch('#d9cf9f', [...outer, ...inner], 1, 1.8);
        patch('#efe7c0', [...outer.slice(5, 20).map(([x, y]) => [x * 0.95, y * 0.95]), ...outer.slice(5, 20).reverse().map(([x, y]) => [x * 0.86 + 1, y * 0.9])], 2, 1.6);
        for (const [x, y, a, b] of [[-19, 9, 3.4, 2.6], [-22, -7, 2.4, 3], [-9, 21, 3, 2], [-12, -20, 2.6, 1.8]]) dab('#b7ac84', x, y, a, b, 0.4, x, 0.8);
    }
    const flies = [];
    function firefly(i) {
        if (flies[i]) return flies[i];
        const c = flies[i] = document.createElement('canvas'), was = ctx;
        c.width = c.height = 28;
        ctx = c.getContext('2d');
        ctx.translate(14, 14);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 14);
        g.addColorStop(0, '#b9d86a55');
        g.addColorStop(1, '#b9d86a00');
        ctx.fillStyle = g;
        ctx.fillRect(-14, -14, 28, 28);
        dab('#d3e58c', 0, 0, 3 - i * 0.5, 2, i, i + 1);
        ctx = was;
        return c;
    }

    const people = new Image();     // the characters cut out of the drawing, also used by the experiments
    people.src = 'imgs/attori.webp';
    let nightMouse = null;
    function mouse() {              // the little mouse of the drawing, in the dark
        if (nightMouse || !people.complete || !people.naturalWidth) return nightMouse;
        const c = nightMouse = document.createElement('canvas'), k = c.getContext('2d');
        c.width = 142;
        c.height = 84;
        k.drawImage(people, 765, 429, 142, 84, 0, 0, 142, 84);
        k.globalCompositeOperation = 'source-atop';
        // warm in front, where the light is, and then the colours of the night
        const g = k.createLinearGradient(0, 0, 142, 0);
        for (const [at, color] of [[0, '#c08a4ecc'], [0.35, '#5f5a72b0'], [1, '#20283fcc']]) g.addColorStop(at, color);
        k.globalCompositeOperation = 'multiply';
        k.fillStyle = g;
        k.fillRect(0, 0, 142, 84);
        k.globalCompositeOperation = 'destination-in';
        k.drawImage(people, 765, 429, 142, 84, 0, 0, 142, 84);
        return c;
    }

    const bear = [[0, 0], [27, -7], [48, 5], [70, 17], [76, 40], [112, 43], [118, 15]];
    // at: where it is now · lamp: reach, strength, colour of its light · size: half the side of what is painted
    const finds = {
        tenda: {
            at: () => [885, 128], size: 62, lamp: () => [90, 0.9 + sin(T * 5) * 0.05 + (since('tenda', 3) < 0 ? 0 : 0.5), 1, 0.62, 0.27],
            draw() {
                const t = since('tenda', 3), w = t < 0 ? 0 : sin(t * 9) * 5;
                patch('#0e1420', [[-34, 16], [14, 22], [46, 15], [58, 21], [20, 29], [-24, 24]], 1, 3, 0.7);      // its shadow
                patch('#6e4334', [[4, -25], [21, -6], [39, 14], [12, 19]], 2, 2.2);
                patch('#c4803c', [[4, -25], [12, 19], [-8, 18], [-31, 15]], 3, 2.2);
                patch('#e0a95a', [[1, -14], [6, 17], [-8, 17], [-16, 15]], 4, 2);
                patch('#f1d594', [[1, -5], [4, 17], [-10, 16]], 5, 1.6);
                for (const [x, y, a, b, c] of [[20, 4, 3.4, 2.2, '#8a5a40'], [27, 13, 3, 1.8, '#52323a'], [15, -6, 2, 2.6, '#8a5a40'], [-20, 12, 2.6, 1.8, '#a9692f'], [-9, -1, 2, 2.6, '#a9692f']]) dab(c, x, y, a, b, 0.7, x);
                hoop('#8a5a40', 24, 8, 5, 3, 1.3, 9, 0.6);
                stroke('#e9c78b', [[4, -25], [-13, -4], [-31, 15]], 1.7, 6, 0.8);
                stroke('#3a2530', [[4, -28], [5, -10]], 1.6, 7);
                dab('#4b2a22', -3, 5, 3.4, 3.4, 0, 8);
                patch('#4b2a22', [[-7, 17], [-5, 8], [0, 8], [2, 17]], 9, 1.2);
                if (t >= 0) stroke('#4b2a22', [[0, 10], [6, 3 + w * 0.4]], 2, 10);
                stroke('#8d8372', [[-31, 14], [-42, 20]], 1.2, 11);
                stroke('#8d8372', [[39, 13], [50, 18]], 1.2, 12);
                for (const [x, y] of [[-37, 22], [-20, 22], [31, 21], [44, 20]]) dab('#3d4a3c', x, y, 4, 2, 0.2, x);
            }
        },
        gufo: {
            at: () => [856, 226], size: 40, lamp: () => [26, 0.35, 1, 0.85, 0.3],
            draw() {
                const look = clamp(sin(T * 0.4) * 3, -1, 1) * 1.6, blink = mod(T, 5.3) < 0.16 ? 0.12 : 1, up = hop('gufo', 20);
                stroke('#3a3226', [[-26, 27], [-8, 23], [10, 24], [30, 17]], 4, 1);        // the branch
                stroke('#3a3226', [[12, 23], [19, 30]], 2.4, 2);
                ctx.translate(0, up);
                patch('#2e2a36', [[-12, -19], [-5, -12], [5, -12], [12, -19], [14, -4], [13, 14], [6, 24], [-6, 24], [-13, 14], [-14, -4]], 3, 2.4);
                patch('#47404c', round(0, 11, 7.5, 11), 4, 2);
                for (const [x, y] of [[-3, 6], [3, 7], [0, 12], [-4, 15], [4, 16]]) dab('#6a5f63', x, y, 1.7, 2.3, 0, x + y);
                stroke('#47404c', [[-12, 0], [-11, 13]], 2.2, 5);
                stroke('#201d28', [[12, 0], [11, 14]], 2.6, 6);
                for (const e of [-5.5, 5.5]) {
                    dab('#c9a94a', e, -3, 5, 5 * blink, 0, e + 9);
                    dab('#e8d07a', e - 1, -4, 2.6, 2.4 * blink, 0, e + 12);
                    dab('#15131c', e + look, -3, 2.3, 2.6 * blink, 0, e + 15);
                }
                dab('#a8763a', 0, 2.5, 1.7, 2.8, 0, 7);
                ctx.translate(0, -up);
                for (const x of [-5, 4]) dab('#a8763a', x, 23 + up * 0.7, 3, 1.6, 0, x + 30);
                // leaves in front of it
                for (const [x, y, a, b, c, turn] of [[-17, 16, 8, 5, '#17251f', 0.6], [-22, 24, 9, 6, '#1d3026', -0.3], [18, 25, 8, 4.5, '#17251f', -0.5], [25, 14, 6, 4, '#22382c', 0.8], [-12, 28, 5, 3, '#2b4535', 0.2], [10, 30, 6, 3, '#22382c', 0]]) dab(c, x, y, a, b, turn, x + y);
            }
        },
        fantasma: {
            at: () => { const g = ghost(); return [128 + sin(T * 0.4) * 26, 448 + sin(T * 0.9) * 7 - g * 30]; },
            size: 50, lamp: () => [70, 0.5 * (1 - ghost()), 0.62, 0.75, 1],
            alpha: () => 0.8 * (1 - ghost()),
            draw() {
                const drift = i => sin(T * 1.6 - i * 0.9) * i * 0.9;
                // its tail is a wisp of the same smoke that follows the witch
                for (let i = 0; i < 8; i++) dab(i % 2 ? '#8d9bd0' : '#a7b3df', drift(i) + (i % 3 - 1) * 5, 12 + i * 3.6, 12 - i * 1.25, 5 - i * 0.35, 0.2, i + 1, 0.8 - i * 0.09);
                patch('#b9c3e6', [[-15, 16], [-16, 2], [-15, -9], [-9, -18], [0, -21], [9, -18], [15, -9], [16, 3], [14, 17], [6, 13], [-2, 18], [-9, 13]], 2, 2.4);
                patch('#d5dbf0', [[-11, 4], [-11, -8], [-5, -16], [1, -17], [-4, -8], [-6, 6]], 3, 2.2);
                for (const [x, y, a, b] of [[9, 5, 3, 4], [11, -6, 2, 3], [3, 11, 3.4, 2]]) dab('#93a0d2', x, y, a, b, 0.3, x);
                stroke('#b9c3e6', [[-14, -1], [-21, 3 + sin(T * 2) * 3]], 5, 4);
                stroke('#a7b3df', [[14, 0], [21, 1 - sin(T * 2) * 3]], 5, 5);
                dab('#262d4c', -4.5, -6, 2.4, 3.5, 0.1, 6);
                dab('#262d4c', 5, -6.5, 2.4, 3.7, -0.1, 7);
                dab('#262d4c', 0.5, 2.5, 2.4, 2.8 + Math.max(0, sin(T * 1.1)) * 1.6, 0, 8);
            }
        },
        medusa: {
            at: () => [172 + sin(T * 0.3) * 14, 1985 + sin(T * 0.8) * 9 + hop('medusa', 26)], size: 70, alpha: () => 0.86,
            lamp: () => [120, 0.95 + sin(T * 1.6) * 0.15, 0.25, 0.85, 1],
            draw() {
                const p = sin(T * 1.6), w = 24 - p * 3, h = 20 + p * 3;
                for (let i = 0; i < 7; i++) {
                    const x = (i - 3) * 6.2, line = Array.from({ length: 8 }, (_, j) => [x + sin(T * 2 - j * 0.8 + i) * j * 0.9, 2 + j * (5 + (i % 2) * 1.8)]);
                    stroke(i % 2 ? '#5cb6cf' : '#a76fae', line, i % 2 ? 2 : 3.2, i + 1, 0.85);
                }
                const bell = Array.from({ length: 15 }, (_, i) => { const a = PI + i / 14 * PI; return [cos(a) * w, 4 + sin(a) * h]; });
                patch('#4c9fc0', [...bell, [w * 0.6, 8], [w * 0.2, 5], [-w * 0.2, 9], [-w * 0.6, 6]], 2, 2.2);
                patch('#7cc6d8', bell.map(([x, y]) => [x * 0.72 - 3, y * 0.78 - 1]), 3, 2.4, 0.9);
                for (const [x, y, a, b, c] of [[-9, -8, 5, 2.8, '#c9e9ec'], [8, -5, 3.2, 2.4, '#a76fae'], [0, -2, 2.6, 2, '#a76fae'], [14, 2, 2.4, 1.8, '#a76fae'], [-14, 1, 2.4, 1.8, '#a76fae']]) dab(c, x, y, a, b, -0.4, x);
                // the water above it
                hoop('#3f7bb8', 4, -26, 26, 6, 2, 5, 0.55);
                stroke('#7fb0dc', [[-24, 30], [-10, 27], [4, 29]], 2.6, 6, 0.4);
            }
        },
        orsa: {
            at: () => [1262, 44], size: 90,
            draw() {
                const t = since('orsa', 6), k = t < 0 ? 0 : Math.min(1, t * 2, (6 - t));
                ctx.translate(-59, -18);
                // short strokes of chalk from star to star
                [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]].forEach(([a, b], i) => {
                    const p = f => [mix(bear[a][0], bear[b][0], f), mix(bear[a][1], bear[b][1], f)];
                    for (const f of [0.25, 0.5, 0.75]) stroke('#8f9fd8', [p(f - 0.07), p(f + 0.07)], 1.7, i + f, 0.3 + 0.7 * k);
                });
                bear.forEach(([x, y], i) => {
                    const r = (3.4 + rnd(i) * 1.4 + k) * (0.92 + 0.08 * sin(T * 1.4 + i));
                    dab('#6f80c6', x, y, r * 2.1, r * 1.9, i, i + 1, 0.35);
                    dab('#e4e6f2', x, y, r, r * 0.85, i, i + 2);
                    // the brush pulled away in four directions
                    stroke('#c3caec', [[x - r * 1.9, y], [x + r * 1.9, y]], 1.2, i + 3, 0.7);
                    stroke('#c3caec', [[x, y - r * 1.9], [x, y + r * 1.9]], 1.2, i + 4, 0.7);
                });
            }
        },
        lanterna: {
            at: () => [1196 + sin(T * 0.35) * 40, 662 + hop('lanterna', 20) - Math.abs(sin(T * 6)) * 2], size: 48,
            lamp: () => [70, 0.75 + sin(T * 7) * 0.05, 1, 0.68, 0.28],
            draw() {
                if (cos(T * 0.35) > 0) ctx.scale(-1, 1);        // in the drawing it looks to the left
                const m = mouse();
                dab('#0d1320', 4, 18, 24, 4, 0, 1, 0.55);
                if (m) ctx.drawImage(m, -24, -14, 54, 32);
                stroke('#5a3d2c', [[-9, 8], [-20, -4], [-31, -14], [-31, -6]], 2.4, 2);
                patch('#e6bd62', [[-35, -6], [-27, -6], [-26, 5], [-36, 5]], 3, 1.6);
                dab('#f8e6ae', -31, 0, 2.4, 3.2, 0, 4);
                stroke('#5a3d2c', [[-36, -7], [-26, -7]], 2.2, 5);
                stroke('#5a3d2c', [[-36, 6], [-26, 6]], 1.8, 6);
            }
        }
    };
    function ghost() {      // how much of it has gone through the wall
        const t = since('fantasma', 4);
        return t < 0 ? 0 : t < 0.8 ? soft(t / 0.8) : t < 2.4 ? 1 : 1 - soft((t - 2.4) / 1.2);
    }
    function drawFind(id) {
        const f = finds[id];
        painted(...f.at(), f.size, id, f.draw, f.alpha ? f.alpha() : 1);
    }
    // One of them on its own, for the notebook: `picture` is the drawing, `s` the side of the crop
    function portrait(id, at, s, picture, side) {
        const c = document.createElement('canvas'), k = picture.naturalWidth / W, was = [ctx, night, T];
        c.width = c.height = side;
        ctx = c.getContext('2d');
        const x = clamp(at[0] - s / 2, 0, W - s), y = clamp(at[1] - s / 2, 0, H - s);
        ctx.drawImage(picture, x * k, y * k, s * k, s * k, 0, 0, side, side);
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = '#475a8f';
        ctx.fillRect(0, 0, side, side);
        ctx.globalCompositeOperation = 'source-over';
        ctx.scale(side / s, side / s);
        ctx.translate(-x, -y);
        night = 1;
        T = 1;
        const find = finds[id];
        if (find.lamp) {
            const [u, v] = find.at(), [r, power, ...tone] = find.lamp(), g = ctx.createRadialGradient(u, v, 0, u, v, r), rgb = tone.map(c => Math.round(c * 255)).join();
            g.addColorStop(0, `rgba(${rgb}, ${Math.min(0.4, power * 0.35)})`);
            g.addColorStop(1, `rgba(${rgb}, 0)`);
            ctx.fillStyle = g;
            ctx.fillRect(x, y, s, s);
        }
        try { drawFind(id); } finally { [ctx, night, T] = was; }
        return c;
    }

    function drawRings(dt) {
        for (let i = rings.length - 1; i >= 0; i--) {
            const r = rings[i];
            r.t += dt / r.life;
            if (r.t >= 1) { rings.splice(i, 1); continue; }
            const k = 1 - Math.pow(1 - r.t, 3);
            ctx.globalAlpha = 1 - r.t;
            ctx.strokeStyle = r.color;
            ctx.lineWidth = r.width / cam.z;
            ctx.beginPath();
            ctx.arc(r.x, r.y, r.r * k / cam.z, 0, 7);
            ctx.stroke();
            ctx.globalAlpha = 1;
        }
    }

    function drawOver(dt) {
        const s = view.dpr;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, over.width, over.height);
        const k = cam.z * s;
        ctx.setTransform(k, 0, 0, k, (view.w / 2 - cam.x * cam.z) * s, (view.h / 2 - cam.y * cam.z) * s);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W, H);
        ctx.clip();
        nightLife();
        particles();
        leaves();
        rocket();
        redCar();
        blueCar();
        witch();
        fence();
        bubbles();
        plane();
        ufo();
        gull();
        drawRings(dt);
        ctx.restore();
    }

    /* ---- Moving around ---- */

    const minZoom = () => whole ? Math.min(view.w / W, view.h / H) * 0.97 : Math.max(view.w / W, view.h / H);
    const maxZoom = () => Math.max(1.6, minZoom() * 2);
    // The part of the map under the open sheet may be empty
    function keepInside(least = minZoom()) {
        cam.z = clamp(cam.z, least, maxZoom());
        const hw = view.w / 2 / cam.z, hh = view.h / 2 / cam.z;
        cam.x = clamp(cam.x, Math.min(hw, W / 2), Math.max(W - hw + view.right / cam.z, W / 2));
        cam.y = clamp(cam.y, Math.min(hh, H / 2), Math.max(H - hh + view.bottom / cam.z, H / 2));
    }
    const toMap = (px, py) => [(px - view.w / 2) / cam.z + cam.x, (py - view.h / 2) / cam.z + cam.y];
    const toScreen = (x, y) => [(x - cam.x) * cam.z + view.w / 2, (y - cam.y) * cam.z + view.h / 2];

    function zoomAt(px, py, k) {
        const [x, y] = toMap(px, py);
        flight = null;
        cam.z = clamp(cam.z * k, minZoom(), maxZoom());
        cam.x = x - (px - view.w / 2) / cam.z;
        cam.y = y - (py - view.h / 2) / cam.z;
        keepInside();
    }

    // Bring a place to the middle of the free part of the map
    function flyTo(x, y, size, time = 1.3) {
        const fw = view.w - view.right, fh = view.h - view.bottom;
        const z = clamp(Math.min(fw, fh) / size, minZoom(), maxZoom());
        const to = { x: x + view.right / 2 / z, y: y + view.bottom / 2 / z, z };
        const hw = view.w / 2 / z, hh = view.h / 2 / z;
        to.x = clamp(to.x, Math.min(hw, W / 2), Math.max(W - hw + view.right / z, W / 2));
        to.y = clamp(to.y, Math.min(hh, H / 2), Math.max(H - hh + view.bottom / z, H / 2));
        glide.x = glide.y = 0;
        if (calm) { Object.assign(cam, to); flight = null; return; }
        flight = { from: { ...cam }, to, t: 0, time, dip: clamp(Math.hypot(to.x - cam.x, to.y - cam.y) / 4200, 0, 0.45) };
    }

    function moveCamera(dt) {
        if (flight) {
            flight.t = Math.min(1, flight.t + dt / flight.time);
            const { from, to, dip } = flight, k = ease(flight.t);
            cam.z = Math.exp(mix(Math.log(from.z), Math.log(to.z), k)) * (1 - dip * sin(k * PI));
            cam.x = mix(from.x, to.x, k);
            cam.y = mix(from.y, to.y, k);
            keepInside(Math.min(from.z, minZoom()));
            if (flight.t >= 1) flight = null;
        } else if (Math.hypot(glide.x, glide.y) > 4) {
            cam.x += glide.x * dt;
            cam.y += glide.y * dt;
            const f = Math.exp(-dt * 4.5);
            glide.x *= f;
            glide.y *= f;
            keepInside();
        }
        if (!flight) {      // a sheet was closed: come back from beyond the edge
            const x = cam.x, y = cam.y, k = calm ? 1 : Math.min(1, dt * 14);
            keepInside();
            cam.x = x + (cam.x - x) * k;
            cam.y = y + (cam.y - y) * k;
        }
        const want = focus.on ? 1 : 0;
        focus.a += (want - focus.a) * Math.min(1, dt * 4);
    }

    /* ---- Fingers, mouse, keys ---- */

    const touches = new Map();
    let moved = 0, pinch = 0, last = 0, onTap = null;
    const local = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

    stage.addEventListener('pointerdown', e => {
        if (e.target.closest('button, input')) return;
        stage.setPointerCapture(e.pointerId);
        touches.set(e.pointerId, local(e));
        if (touches.size === 1) moved = 0;
        flight = null;
        glide.x = glide.y = 0;
        pinch = 0;
        last = performance.now();
        stage.classList.add('dragging');
    });
    stage.addEventListener('pointermove', e => {
        if (!touches.has(e.pointerId)) return;
        const p = local(e), q = touches.get(e.pointerId);
        touches.set(e.pointerId, p);
        const now = performance.now(), dt = Math.max(0.004, (now - last) / 1000);
        last = now;
        if (touches.size === 1) {
            const dx = (q[0] - p[0]) / cam.z, dy = (q[1] - p[1]) / cam.z;
            moved += Math.hypot(p[0] - q[0], p[1] - q[1]);
            if (moved < 5) return;
            cam.x += dx;
            cam.y += dy;
            glide.x = mix(glide.x, dx / dt, 0.35);
            glide.y = mix(glide.y, dy / dt, 0.35);
            keepInside();
        } else {
            moved = 99;
            const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
            if (pinch) zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d / pinch);
            pinch = d;
        }
    });
    const lift = e => {
        if (!touches.delete(e.pointerId)) return;
        pinch = 0;
        if (touches.size) return;
        stage.classList.remove('dragging');
        if (performance.now() - last > 80 || calm) glide.x = glide.y = 0;
        if (e.type === 'pointerup' && moved < 5) {
            const [x, y] = toMap(...local(e));
            tap(x, y);
        }
    };
    stage.addEventListener('pointerup', lift);
    stage.addEventListener('pointercancel', lift);
    stage.addEventListener('wheel', e => {
        e.preventDefault();
        const [x, y] = local(e);
        const d = e.deltaMode ? e.deltaY * 16 : e.deltaY;
        zoomAt(x, y, Math.exp(-clamp(d, -90, 90) * (e.ctrlKey ? 0.012 : 0.0028)));
    }, { passive: false });

    // What answers when touched, besides the things to find: name, x, y, radius
    const lively = [
        ['bolla1', 2985, 310, 74], ['bolla2', 3114, 145, 74], ['bolla3', 3257, 225, 62], ['bolla4', 3431, 172, 62], ['bolla5', 3265, 397, 54],
        ['mucca0', 2640, 1277, 62], ['mucca1', 2796, 1310, 60], ['mucca2', 2952, 1262, 60], ['orso', 1622, 492, 95],
        ['vulcano', 1980, 165, 85], ['ufo', 2328, 70, 60], ['razzo', 3776, 110, 80], ['barca', 1335, 1920, 150],
        ['cubo', 440, 1475, 190], ['tempo', 405, 530, 48], ['cappelli', 3345, 1720, 120], ['contadino', 2505, 1290, 48],
        ['albert', 3096, 1250, 48], ['soccorso', 1905, 1970, 65], ['bagnino', 1938, 1590, 55], ['fuoco', 2355, 910, 40],
        ['troia', 3945, 1090, 130], ['nuotatore', 682, 1180, 55], ['boa', 1148, 1668, 34]
    ];

    const lasts = { aereo: LOOP };       // what must finish before it starts again
    function touch(name) {
        if (lasts[name] && since(name, lasts[name]) >= 0) return;
        start(name);
    }
    function tap(x, y) {
        if (onTap && onTap(x, y)) return;
        for (const n of ['auto', 'blu', 'aereo', 'strega', 'gabbiano']) {
            const p = where[n];
            if (p && Math.hypot(p[0] - x, p[1] - y) < Math.max(48, 24 / cam.z)) { touch(n); return; }
        }
        const near = lively.map(l => [l, Math.hypot(l[1] - x, l[2] - y) / l[3]]).filter(l => l[1] < 1).sort((a, b) => a[1] - b[1])[0];
        if (near) {
            touch(near[0][0]);
            listeners.forEach(f => f(near[0][0]));
            return;
        }
        if (sea(x, y)) {
            fish = [x, y];
            start('pesce');
            ring(x, y, 46, '#ffffff', 2);
            return;
        }
        const wood = woodAt(x, y);
        if (wood) {
            shaken = [x, y, wood[0]];
            start('foglie');
        } else ring(x, y, 26, '#ffffff', 2);
    }
    const sea = (x, y) => {
        const c = [[0, 1080], [600, 1090], [850, 1230], [1250, 1420], [1600, 1720], [1850, 1850], [2060, 2100]];
        for (let i = 0; i < c.length - 1; i++) if (x >= c[i][0] && x < c[i + 1][0]) return y > mix(c[i][1], c[i + 1][1], (x - c[i][0]) / (c[i + 1][0] - c[i][0]));
        return false;
    };
    function ring(x, y, r = 60, color = '#e5341c', width = 3, life = 0.8) { rings.push({ x, y, r, color, width, life, t: 0 }); }

    /* ---- Every frame ---- */

    const afterFrame = [];
    let before = 0;
    function resize() {
        const r = stage.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
        if (!r.width || !r.height) return;
        const first = view.w === 1, wide = cam.z <= minZoom() * 1.001;
        Object.assign(view, { w: r.width, h: r.height, dpr });
        for (const c of [glCanvas, over]) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
        if (first || wide) cam.z = minZoom();
        keepInside();
    }
    function frame(now) {
        const dt = Math.min(0.05, (now - before) / 1000);
        before = now;
        T += dt * speed;
        night = calm ? +dark : clamp(night + (dark ? dt : -dt) / 1.6, 0, 1);
        moveCamera(dt);
        if (ready) {
            drawMap();
            drawOver(dt);
        }
        for (const f of afterFrame) f();
        requestAnimationFrame(frame);
    }

    new ResizeObserver(resize).observe(stage);
    resize();

    return {
        W, H, cam, view, focus, calm, flyTo, toScreen, ring, start,
        ready: init(), picture,
        get arrived() { return arrived; },
        run: () => requestAnimationFrame(t => { before = t; frame(t); }),
        whole: (margins = false) => { whole = margins; flyTo(W / 2, H / 2, 1e6, 0.7); },
        night: (on, rgb, now) => { dark = on; paper = rgb; if (now) night = +on; },
        portrait, people,
        get isNight() { return dark; },
        eachFrame: f => afterFrame.push(f),
        onTouch: f => listeners.push(f),
        set onTap(f) { onTap = f; },
        get speed() { return speed; },
        set speed(v) { speed = v; }
    };
})();
