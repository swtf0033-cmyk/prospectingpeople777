// Raíz PP · la hebra en vectores (canvas), hermana de la de los reels "La Hebra".
// new Hebra(canvas, { estado, intensidad }) — estado: sano | frizz | caida | puntas | grasa | opaco | calor | procesado | revisando
// intensidad 0..1 (0 = sana, 1 = el dolor en pleno). Se puede cambiar en vivo con .set({...}); la transición es suave.
// Determinista: el "azar" sale de un hash fijo, no de Math.random.
(function () {
  const TONOS = ["#3d1878", "#6a36b8", "#9d7ad6"];
  const LUZ = "#efe6ff";
  const h1 = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const mezcla = (a, b, k) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const c = (s) => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k);
    return `rgb(${c(16)},${c(8)},${c(0)})`; };
  const quieto = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  class Hebra {
    constructor(canvas, op = {}) {
      this.c = canvas; this.g = canvas.getContext("2d");
      this.estado = op.estado || "sano"; this.k = op.intensidad ?? 0; this.kVis = this.k;
      this.N = op.hebras || 38; this.t0 = null; this.vivo = true;
      this.ajustar = this.ajustar.bind(this); this.cuadro = this.cuadro.bind(this);
      this.ajustar(); addEventListener("resize", this.ajustar);
      if (quieto) { this.kVis = this.k; this.pintar(2.0); } else requestAnimationFrame(this.cuadro);
    }
    set(op) { if (op.estado && op.estado !== this.estado) { this.estado = op.estado; this.kVis = 0; }
      if (op.intensidad !== undefined) this.k = op.intensidad; if (quieto) { this.kVis = this.k; this.pintar(2.0); } }
    parar() { this.vivo = false; removeEventListener("resize", this.ajustar); }
    ajustar() { const r = this.c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
      this.W = Math.max(1, r.width); this.H = Math.max(1, r.height);
      this.c.width = Math.round(this.W * d); this.c.height = Math.round(this.H * d); this.g.setTransform(d, 0, 0, d, 0, 0);
      if (quieto) this.pintar(2.0); }
    cuadro(ms) { if (!this.vivo) return; if (this.t0 === null) this.t0 = ms; const t = (ms - this.t0) / 1000;
      this.kVis += (this.k - this.kVis) * 0.08; this.pintar(t); requestAnimationFrame(this.cuadro); }

    pintar(t) {
      const { g, W, H } = this, e = this.estado, k = this.kVis;
      g.clearRect(0, 0, W, H);
      const cx = W / 2, top = H * 0.1, largo = H * 0.78, ancho = Math.min(W * 0.34, H * 0.2);
      const opaco = e === "opaco" ? k : 0;
      // ---- calor: ondas que suben a los lados ----
      if (e === "calor" && k > 0.02) {
        for (let i = 0; i < 6; i++) { const lado = i % 2 ? 1 : -1, x0 = cx + lado * (ancho * 0.9 + 14 + (i >> 1) * 12), fase = t * 2 + i;
          g.beginPath(); for (let y = H * 0.92; y > H * 0.3; y -= 6) { const yy = y - ((t * 40 + i * 30) % 60); g.lineTo(x0 + Math.sin(yy / 14 + fase) * 5, yy); }
          g.strokeStyle = `rgba(214,120,150,${0.35 * k})`; g.lineWidth = 2.2; g.lineCap = "round"; g.stroke(); }
      }
      // ---- hebras ----
      for (let s = 0; s < this.N; s++) {
        const u = s / (this.N - 1) - 0.5, r1 = h1(s + 1), r2 = h1(s + 50), mechon = Math.floor(s / 6);
        let tono = TONOS[(s * 7 + mechon) % 3];
        if (opaco) tono = mezcla(tono.length === 7 ? tono : "#6a36b8", "#a9a3b5", 0.75 * opaco);
        // caída: algunas hebras se sueltan y bajan en ciclo
        let suelta = 0, caidaY = 0, alfa = 1;
        if (e === "caida" && r1 < 0.12 + 0.18 * k) { const ciclo = ((t * 0.35 + r2) % 1); suelta = ciclo; caidaY = ciclo * ciclo * H * 0.5; alfa = 1 - ciclo; }
        const largoS = largo * (0.86 + 0.14 * r2) * (e === "puntas" ? 1 - 0.06 * k * r1 : 1);
        const pts = [];
        const PASOS = 26;
        for (let i = 0; i <= PASOS; i++) {
          const p = i / PASOS;
          const abre = (e === "grasa" ? 0.55 + 0.45 * Math.min(1, p / 0.45 + (1 - k)) : 1);
          let x = cx + u * ancho * (0.25 + 1.1 * Math.pow(p, 0.7)) * abre;
          x += Math.sin(p * 3.1 + t * 0.9 + mechon * 0.4) * 10 * p;                  // vaivén suave
          if (e === "frizz") x += k * (3 + 15 * Math.pow(p, 0.8)) * Math.sin(p * (13 + (mechon % 3) * 2) + mechon * 1.7 + t * 1.6);
          if (e === "procesado") x += k * 3 * Math.sin(p * 40 + r1 * 9) * p;
          if (e === "calor") x += k * 4 * Math.sin(p * 30 + r1 * 7 + t * 3) * Math.pow(p, 2);
          let y = top + p * largoS + caidaY + (suelta ? Math.sin(t + s) * 8 * suelta : 0);
          pts.push([x + (suelta ? u * 40 * suelta : 0), y, p]);
        }
        g.globalAlpha = alfa;
        // trazo afinado en 4 tramos
        for (let tr = 0; tr < 4; tr++) {
          const a = Math.floor(tr * PASOS / 4), b = Math.floor((tr + 1) * PASOS / 4);
          g.beginPath(); g.moveTo(pts[a][0], pts[a][1]);
          for (let i = a + 1; i <= b; i++) { const m = pts[i - 1], q = pts[i]; g.quadraticCurveTo(m[0], m[1], (m[0] + q[0]) / 2, (m[1] + q[1]) / 2); }
          g.lineTo(pts[b][0], pts[b][1]);
          let col = tono;
          if (e === "grasa" && tr < 2) col = "#2a0f55";
          if (e === "procesado" && k > 0.05) col = tr % 2 ? mezcla("#b27fd8", "#d8b6a0", k * 0.7) : tono;
          if (e === "calor" && tr === 3) col = mezcla(TONOS[1], "#c9785f", 0.7 * k);
          if (e === "grasa" && tr < 2) { g.strokeStyle = col; g.globalAlpha = alfa * (0.6 + 0.4 * k); } else { g.strokeStyle = col; }
          g.lineWidth = (3.4 - tr * 0.65) * (e === "opaco" ? 1 - 0.15 * opaco : 1);
          g.lineCap = "round"; g.stroke(); g.globalAlpha = alfa;
        }
        // puntas abiertas: la punta se parte en dos
        if (e === "puntas" && k > 0.05 && r2 < 0.35 + 0.5 * k) {
          const [x, y] = pts[PASOS], [xa, ya] = pts[PASOS - 3];
          const dx = x - xa, dy = y - ya, L = 14 + 10 * k;
          g.strokeStyle = mezcla(TONOS[2], "#d9cde6", 0.5); g.lineWidth = 1.3;
          for (const lado of [-1, 1]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx * 0.6 + lado * L * 0.45, y + dy * 0.6 + L * 0.5); g.stroke(); }
        }
        // procesado: hebras quebradas
        if (e === "procesado" && k > 0.3 && r1 > 0.86) {
          // una punta quebrada que se sale de la hebra (antes era un hueco con clearRect: se veía como un cuadro blanco)
          const [x, y] = pts[Math.floor(PASOS * 0.7)], lado = r1 > 0.93 ? 1 : -1;
          g.save(); g.lineWidth = 1.4; g.strokeStyle = "#c9a3c4";
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + lado * 7, y + 3); g.lineTo(x + lado * 11, y + 9); g.stroke(); g.restore();
        }
        g.globalAlpha = 1;
      }
      // ---- brillo que baja (se apaga con opaco y con el dolor) ----
      const brillo = e === "opaco" ? 1 - opaco : e === "sano" || e === "revisando" ? 1 : 1 - 0.6 * k;
      if (brillo > 0.05) {
        const yb = top + ((t * 0.22) % 1.3) * largo;
        const grad = g.createLinearGradient(0, yb - 40, 0, yb + 40);
        grad.addColorStop(0, "rgba(255,255,255,0)"); grad.addColorStop(0.5, `rgba(255,255,255,${0.42 * brillo})`); grad.addColorStop(1, "rgba(255,255,255,0)");
        g.save(); g.globalCompositeOperation = "source-atop"; g.fillStyle = grad; g.fillRect(0, yb - 40, W, 80); g.restore();
      }
      // ---- grasa: brillo pegajoso en la raíz ----
      if (e === "grasa" && k > 0.05) {
        g.save(); g.globalCompositeOperation = "source-atop";
        const gg = g.createRadialGradient(cx, top + largo * 0.18, 4, cx, top + largo * 0.18, ancho * 0.9);
        gg.addColorStop(0, `rgba(250,230,150,${0.45 * k})`); gg.addColorStop(1, "rgba(250,230,150,0)");
        g.fillStyle = gg; g.fillRect(0, 0, W, H); g.restore();
      }
      // ---- frizz: pelitos sueltos ----
      if (e === "frizz" && k > 0.05) {
        g.strokeStyle = `rgba(106,54,184,${0.55 * k})`; g.lineWidth = 1.1;
        for (let i = 0; i < 22; i++) { const p = 0.25 + 0.7 * h1(i + 9), lado = i % 2 ? 1 : -1;
          const x = cx + lado * ancho * (0.3 + 1.0 * p) * (0.9 + 0.3 * h1(i)), y = top + p * largo, w = Math.sin(t * 2 + i) * 3;
          g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + lado * 8, y - 8 + w, x + lado * 4, y - 14, x + lado * 14, y - 18 - w); g.stroke(); }
      }
      // ---- liga de tela arriba ----
      g.fillStyle = "#cbb4ff"; g.beginPath(); g.ellipse(cx, top, ancho * 0.36, 9, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#8060a6"; g.lineWidth = 2; g.stroke();
      // ---- revisando: lupa de luz que baja ----
      if (e === "revisando") {
        const yl = top + (0.5 + 0.5 * Math.sin(t * 1.6)) * largo * 0.9, xl = cx + Math.sin(t * 1.1) * ancho * 0.5;
        const gl = g.createRadialGradient(xl, yl, 6, xl, yl, 64); gl.addColorStop(0, "rgba(255,255,255,0.55)"); gl.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = gl; g.beginPath(); g.arc(xl, yl, 64, 0, Math.PI * 2); g.fill();
        g.strokeStyle = "#8060a6"; g.lineWidth = 4; g.beginPath(); g.arc(xl, yl, 34, 0, Math.PI * 2); g.stroke();
        g.beginPath(); g.moveTo(xl + 24, yl + 24); g.lineTo(xl + 46, yl + 46); g.lineWidth = 7; g.lineCap = "round"; g.stroke();
      }
    }
  }
  window.Hebra = Hebra;
})();
