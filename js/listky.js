/* Lístky: čisté WebGL2, bez knihovny.
   16 prací jako listy papíru. Jeden stav (0–4) určuje, jak jsou uspořádané:
   0 orbit kolem portrétu, 1 chaos, 2 kolotoč, 3 mřížka, 4 vletí do notebooku. */
(function(){
  var BASE = document.currentScript.src.replace(/js\/listky\.js.*$/, '');
  var N = 16, D = 18.66, FOV = 30 * Math.PI / 180;
  var VS = '#version 300 es\nin vec2 p;uniform mat4 M,P;uniform vec2 S;uniform vec4 C;uniform float B,T;out vec2 uv,q;out float sh;' +
    'void main(){vec2 v=p*S;float w=sin(p.x*3.+p.y*2.+T)*.05;float z=B*(p.x*p.x*1.6+p.y*p.y*.5)*S.x+w*S.x;' +
    'sh=B*p.x*1.9+cos(p.x*3.+p.y*2.+T)*.12;q=v;uv=C.xy+(vec2(p.x,-p.y)+.5)*C.zw;gl_Position=P*M*vec4(v,z,1.);}';
  var FS = '#version 300 es\nprecision highp float;in vec2 uv,q;in float sh;uniform sampler2D X;uniform vec2 S,V;uniform vec4 C;uniform float A,R;out vec4 o;' +
    'vec3 g(vec2 u){return texture(X,clamp(u,C.xy+.002,C.xy+C.zw-.002)).rgb;}' +
    'void main(){vec2 d=abs(q)-S*.5+R;float e=length(max(d,0.))+min(max(d.x,d.y),0.)-R;float a=1.-smoothstep(-fwidth(e),0.,e);if(a<.01)discard;' +
    'vec3 c;if(gl_FrontFacing){vec2 k=V*C.zw;c=vec3(g(uv+k).r,g(uv).g,g(uv-k).b);}else{vec2 m=vec2(2.*C.x+C.z-uv.x,uv.y);c=mix(g(m),vec3(.95,.94,.92),.62);}' +
    'c*=1.-clamp(abs(sh)*.22,0.,.4);c+=clamp(-sh,0.,1.)*.05;a*=A;o=vec4(c*a,a);}';

  function hash(i, k){ var s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }
  function lerp(a, b, t){ return a + (b - a) * t; }
  function clamp(v, a, b){ return v < a ? a : v > b ? b : v; }
  function ease(t){ t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); }

  /* [x, y, z, rx, ry, rz, šířka-násobek, krytí] */
  var target = [0, 0], foot = -3.75;
  function form(k, i, t, W, small, turn){
    var cx = small ? 0 : W * .215, cy = small ? 1.75 : 0, a, s;
    if (k === 0) {
      if (i === 0) return [small ? 0 : -W * .032, small ? 1.3 : 0, 0, 0, Math.sin(t * .5) * .1, 0, small ? Math.min(2.4, 10.6 / W) : 2.35];
      a = (i - 1) / (N - 1) * Math.PI * 2 + t * .16;
      s = .85 + hash(i, 3) * .35;
      var rx = small ? W * .62 : Math.min(W * .37, 6.6), rz = small ? 3.2 : 5;
      var ox = Math.cos(a) * rx * (.9 + hash(i, 1) * .25), oy = Math.sin(a) * (small ? 1.5 : 1.15) + Math.cos(a) * (small ? 1.1 : 1.95) + (hash(i, 2) - .5) * 1.1 + (small ? .75 : .2);
      /* dráha se vyhýbá oběma nadpisům */
      oy += ease((ox + (small ? 1.6 : 0)) / 1.6) * Math.max(0, (small ? .9 : 2.1) - oy);
      oy -= ease((-ox - (small ? 9 : 1.6)) / 1.6) * Math.max(0, oy + 1.1);
      if (small) oy -= ease(-Math.sin(a) * 3) * Math.max(0, oy + .1);   /* na mobilu nezakrývají obličej */
      if (!small && ox < W * .06) { var pz = D / (D - Math.sin(a) * -rz), hh = 1.72 * s * 1.25 * .5 * 1.12, lo = (foot + hh * pz) / pz; if (oy < lo && oy < 1.2) oy = lo; }
      return [ox, oy, Math.sin(a) * -rz,
        Math.sin(t * .4 + i) * .35, Math.cos(a) * .6 + Math.sin(t * .3 + i * 2) * .3, (hash(i, 4) - .5) * .9, s];
    }
    if (k === 1) {
      var bx = (hash(i, 5) - .5) * W * 1.05 + (small ? 0 : W * .07), by = (hash(i, 6) - .5) * 9.6;
      if (!small && bx < W * .02 && Math.abs(by) < 3) by = (by < 0 ? -3.4 : 3.4) + by * .4;   /* místo pro text */
      if (small && by < -.6) by += 4.6;
      by = by < 3 ? by : 2.75 + (by - 3) * .1;   /* nechá volné menu */
      return [bx + Math.sin(t * .5 + i * 1.7) * .3, by + Math.cos(t * .43 + i) * .35, hash(i, 7) * 8 - 5,
        (hash(i, 8) - .5) * 1.7 + Math.sin(t * .3 + i) * .2, (hash(i, 9) - .5) * 1.9 + Math.cos(t * .35 + i) * .25, (hash(i, 10) - .5) * 2.4, .9 + hash(i, 11) * .5];
    }
    if (k === 2) {
      a = i / N * Math.PI * 2 + turn; var r = small ? 2.5 : Math.min(4.5, W * .28);
      return [cx + Math.sin(a) * r, cy - Math.cos(a) * .75, Math.cos(a) * r - r * .55, .1, a > Math.PI ? a - Math.PI * 2 : a, 0, small ? .92 : .96];
    }
    if (k === 3) {
      var g = small ? 1.12 : 1.86, h = small ? 1.38 : 2.2, w = 4; if (!small) cy = -.42;
      return [cx + (i % w - 1.5) * g, cy + (1.5 - Math.floor(i / w)) * h, -.4, 0, 0, 0, small ? .8 : .9];
    }
var z = target; return [z[0] + (hash(i, 12) - .5) * .6, z[1] + (hash(i, 13) - .5) * .35, -.3, 0, .4, -.12, .1];
  }
  function model(f, w){
    var cx = Math.cos(f[3]), sx = Math.sin(f[3]), cy = Math.cos(f[4]), sy = Math.sin(f[4]), cz = Math.cos(f[5]), sz = Math.sin(f[5]);
    /* Ry * Rx * Rz */
    return [cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz, 0,
      -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz, 0,
      sy * cx, -sx, cy * cx, 0, f[0], f[1], f[2], 1];
  }

  window.Deck = function(canvas, opt){
    var gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) return null;
    var self = { s: 4, intro: 0, vis: 1, order: 0, ready: false, dead: false };
    function sh(t, src){ var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    var U = {}; ['M', 'P', 'S', 'C', 'B', 'T', 'X', 'V', 'A', 'R'].forEach(function(n){ U[n] = gl.getUniformLocation(pr, n); });
    var gx = 14, gy = 10, v = [], id = [], x, y;
    for (y = 0; y <= gy; y++) for (x = 0; x <= gx; x++) v.push(x / gx - .5, y / gy - .5);
    for (y = 0; y < gy; y++) for (x = 0; x < gx; x++) { var o = y * (gx + 1) + x; id.push(o, o + 1, o + gx + 1, o + 1, o + gx + 2, o + gx + 1); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(id), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST);

    var aniso = gl.getExtension('EXT_texture_filter_anisotropic'), left = 2;
    function fail(){ if (self.dead) return; self.dead = true; if (opt.onlost) opt.onlost(); }
    function tex(unit, src){
      var im = new Image();
      im.onerror = fail;
      im.onload = function(){
        try {
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
        } catch (e) { return fail(); }
        if (!--left) { self.ready = true; if (opt.onready) opt.onready(); }
      };
      im.src = (window.LISTKY_LOCAL && LISTKY_LOCAL[src]) || BASE + src;
    }
    function load(){ tex(0, opt.deck); tex(1, opt.portrait); }
    if (location.protocol === 'file:' && !window.LISTKY_LOCAL) {
      var sc = document.createElement('script'); sc.src = BASE + 'js/listky-local.js'; sc.onload = load; sc.onerror = fail; document.head.appendChild(sc);
    } else load();

    var W = 1, H = 1, aspect = 1, small = false;
    function size(){
      var r = canvas.getBoundingClientRect(); if (!r.width) return;
      var d = Math.min(window.devicePixelRatio || 1, r.width < 700 ? 1.5 : 1.75);
      W = canvas.width = Math.round(r.width * d); H = canvas.height = Math.round(r.height * d);
      aspect = W / H; small = aspect < .95; gl.viewport(0, 0, W, H);
    }
    size(); window.addEventListener('resize', size);
    self.size = size;
    self.aim = function(p, f){ target = p; if (f !== undefined) foot = f; };

    var mx = 0, my = 0, tx = 0, ty = 0;
    window.addEventListener('pointermove', function(e){ if (e.pointerType === 'touch') return; tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });

    var prev = [], t0 = small ? 2 : opt.t0 || 0;
    self.draw = function(time, dt){
      if (!self.ready || gl.isContextLost()) return;
      var k = 1 - Math.exp(-6 * dt); mx += (tx - mx) * k; my += (ty - my) * k;
      t0 += dt;
      var WW = 10 * aspect, f = 1 / Math.tan(FOV / 2), n = 1, fa = 60;
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (self.vis <= .001) return;
      /* kamera se jemně naklání za kurzorem; v mřížce a na hromádce se uklidní */
      var calm = 1 - clamp(self.s - 2.6, 0, 1), ry = mx * .13 * calm, rx = my * .08 * calm;
      var cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), px = f / aspect, zz = (fa + n) / (n - fa), zw = 2 * fa * n / (n - fa);
      function row(a, b, c, d){ /* pohled: Rx*Ry, posun -D, projekce */
        var X = cy * a + sy * c, Z = -sy * a + cy * c, Y = cx * b - sx * Z, Q = sx * b + cx * Z - D * d;
        return [px * X, f * Y, zz * Q + zw * d, -Q];
      }
      var P = [].concat(row(1, 0, 0, 0), row(0, 1, 0, 0), row(0, 0, 1, 0), row(0, 0, 0, 1));
      gl.uniformMatrix4fv(U.P, false, P); gl.uniform1f(U.R, small ? .09 : .14); gl.uniform1f(U.T, t0);
      var turn = t0 * .22 + self.s * 1.5, a = Math.min(4, Math.floor(self.s)), fr = self.s - a, base = small ? 1.24 : 1.72, list = [], i, j;
      for (i = 0; i < N; i++) {
        /* každá karta vyráží v jinou chvíli */
        var dl = hash(i, 20) * .38, m = ease((fr - dl) / (1 - .38));
        var A = form(a, i, t0, WW, small, turn), B = form(Math.min(4, a + 1), i, t0, WW, small, turn), c = [];
        for (j = 0; j < 7; j++) c[j] = lerp(A[j], B[j], m);
        c[7] = a === 3 ? 1 - Math.pow(m, 6) : fr >= 1 || a > 3 ? 0 : 1; if (self.s >= 4) c[7] = 0;
        var arc = Math.sin(m * Math.PI) * (a > 2 ? .45 : 1); c[2] += arc * 2.2 * (hash(i, 21) - .2); c[5] += arc * (hash(i, 22) - .5) * 1.4;
        if (self.intro < 1) { /* příchod: z hromádky ven */
          var q = ease((self.intro - (i === 0 ? 0 : .12 + hash(i, 23) * .3)) / .58);
          c[0] *= q; c[1] = lerp(small ? 1.15 : 0, c[1], q); c[2] = lerp(-i * .06 - (i ? .3 : 0), c[2], q); c[3] *= q; c[4] *= q; c[5] = lerp(0, c[5], q) + (1 - q) * (i ? (hash(i, 24) - .5) * .3 : 0); c[6] = lerp(i ? 1.7 : c[6] * .8, c[6], q);
        }
        if (opt.mode === 'ring' && i === 0) c[6] = 1;
        list.push([i, c, arc]);
      }
      list.sort(function(p, q){ return p[1][2] - q[1][2]; });
      for (j = 0; j < N; j++) {
        i = list[j][0]; var F = list[j][1], pv = prev[i] || F, vx = clamp((F[0] - pv[0]) / Math.max(dt, .008) * .0004, -.003, .003), vy = clamp((F[1] - pv[1]) / Math.max(dt, .008) * .0004, -.003, .003);
        prev[i] = F;
        var w = base * F[6], big = i === 0;
        gl.uniformMatrix4fv(U.M, false, model(F));
        gl.uniform2f(U.S, w, w * 1.25);
        gl.uniform4f(U.C, big ? 0 : (i % 4) / 4, big ? 0 : Math.floor(i / 4) / 4, big ? 1 : .25, big ? 1 : .25);
        gl.uniform1i(U.X, big ? 1 : 0);
        var near = clamp(self.s - 2.4, 0, 1);
        gl.uniform1f(U.B, (big && self.s < .5 ? 0 : .12 * (1 - near)) + list[j][2] * .3);
        gl.uniform2f(U.V, -vx, vy);
        if (F[7] < .02) continue;
        gl.uniform1f(U.A, self.vis * F[7]);
        gl.drawElements(gl.TRIANGLES, id.length, gl.UNSIGNED_SHORT, 0);
      }
    };
    canvas.addEventListener('webglcontextlost', function(e){ e.preventDefault(); self.dead = true; if (opt.onlost) opt.onlost(); });
    return self;
  };
})();
