// Raíz PP · capa de datos. Dos modos con la misma interfaz:
//   - Supabase (cuando config.js tiene URL y llave anon): usa supabase-js v2 (cargado antes desde jsDelivr).
//   - Demo (config vacía): todo vive en localStorage de este navegador, con clientas de ejemplo para los paneles.
(function () {
  const CFG = window.RAIZ_CONFIG || {};
  const DEMO = !CFG.SUPABASE_URL || !CFG.SUPABASE_ANON_KEY;
  const sb = !DEMO && window.supabase ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY) : null;

  // ---------- utilidades ----------
  const guardarLocal = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const leerLocal = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)));
  const lunes = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const iso = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };

  // ---------- clientas de ejemplo (modo demo), deterministas ----------
  function semillaDemo(ahoraMs) {
    let a = 66; const rnd = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const pick = (arr, pesos) => { if (!pesos) return arr[Math.floor(rnd() * arr.length)];
      let r = rnd() * pesos.reduce((s, p) => s + p, 0); for (let i = 0; i < arr.length; i++) { r -= pesos[i]; if (r < 0) return arr[i]; } return arr[arr.length - 1]; };
    const varios = (arr, min, max) => { const n = min + Math.floor(rnd() * (max - min + 1)), c = arr.slice(), out = [];
      while (out.length < n && c.length) out.push(c.splice(Math.floor(rnd() * c.length), 1)[0]); return out; };
    const hex = (n) => Array.from({ length: n }, () => Math.floor(rnd() * 16).toString(16)).join("");
    const nombres = ["Laura", "Daniela", "Valentina", "Camila", "Paola", "Andrea", "Natalia", "Carolina", "Juliana", "Sara", "Manuela", "Luisa", "Diana",
      "Marcela", "Tatiana", "Viviana", "Alejandra", "Lina", "Catalina", "Mariana", "Paula", "Ximena", "Yuliana", "Sofía", "Isabel", "Mónica"];
    const lista = [];
    for (let i = 0; i < 26; i++) {
      const creado = ahoraMs - Math.floor(rnd() * 28 * 864e5);
      const origen = pick(["reel", "amiga", "otra"], [6, 3, 1]);
      const forma = pick(["liso", "ondulado", "rizado", "afro"], [3, 4, 3, 1]);
      const cuero = pick(["graso", "normal", "seco"], [3, 4, 2]);
      let procesos = varios(["tinte", "decoloracion", "alisado", "calor"], 0, 2); if (!procesos.length) procesos = ["ninguno"];
      const dolores = {}; for (let n = 1; n <= 7; n++) dolores[n] = pick([0, 1, 2], [3, 4, 3]);
      const r = { id: `${hex(8)}-${hex(4)}-4${hex(3)}-${pick(["8", "9", "a", "b"])}${hex(3)}-${hex(12)}`, creado: new Date(creado).toISOString(),
        nombre: nombres[i] + " (ejemplo)", whatsapp: "300" + String(Math.floor(rnd() * 1e7)).padStart(7, "0"),
        ciudad: pick(["Medellín", "Rionegro", "Envigado", "Bogotá", "Cali", "Itagüí", "Sabaneta", "Marinilla"]), origen,
        reel: origen === "reel" ? pick(["R03", "R04", "R05", "R06", "R07", "R13"]) : null, permiso: true, forma, cuero, procesos,
        cuidado: varios(["super", "mascarillas", "aceites", "salon", "caseros", "poco"], 1, 3), cuidado_nota: null,
        proceso_con: pick(["salon", "estilista", "yo", "no"]), proceso_nota: null, dolores };
      const dx = RAIZ.diagnosticar(r);
      Object.assign(r, { dolor_principal: dx.principal, tipo: dx.tipo, paquete: dx.paquete, termino: rnd() < 0.8 });
      r.pidio_resultado_en = r.termino && rnd() < 0.7 ? new Date(creado + 3e5).toISOString() : null;
      r.estado = r.pidio_resultado_en ? pick(["compro", "le_escribi", "nueva"], [25, 45, 30]) : "nueva";
      r.estado_en = r.estado === "nueva" ? null : new Date(creado + 864e5).toISOString();
      lista.push(r);
    }
    return lista.sort((x, y) => Date.parse(y.creado) - Date.parse(x.creado));
  }
  // ---------- clientas de prueba: un tipo de cabello distinto y un avance distinto en «Cómo hablarle» ----------
  // Las mismas que trae supabase/clientas_prueba.sql para la base real. «avance» = pasos del guion ya tachados.
  const PRUEBAS = [
    { n: 1, nombre: "Prueba 1 · Frizz · sin empezar", forma: "rizado", cuero: "normal", procesos: ["ninguno"], dolores: { 1: 2, 5: 1 }, estado: "nueva", avance: 0 },
    { n: 2, nombre: "Prueba 2 · Caída · 1 paso", forma: "liso", cuero: "normal", procesos: ["ninguno"], dolores: { 2: 2, 4: 1 }, estado: "le_escribi", avance: 1, volver: "si", dias: 0, nota: "Le mandé el saludo, no ha respondido" },
    { n: 3, nombre: "Prueba 3 · Puntas · 2 pasos", forma: "ondulado", cuero: "seco", procesos: ["calor"], dolores: { 3: 2, 6: 1 }, estado: "le_escribi", avance: 2, volver: "si", dias: 3, nota: "Me contó que se plancha todos los días" },
    { n: 4, nombre: "Prueba 4 · Grasa · 3 pasos", forma: "liso", cuero: "graso", procesos: ["ninguno"], dolores: { 4: 2, 2: 1 }, estado: "le_escribi", avance: 3, volver: "si", dias: -2, nota: "Quedé de escribirle y se me pasó" },
    { n: 5, nombre: "Prueba 5 · Sin brillo · 5 pasos", forma: "ondulado", cuero: "normal", procesos: ["ninguno"], dolores: { 5: 2, 1: 1 }, estado: "le_escribi", avance: 5, volver: "no", nota: "Dice que por ahora no, que más adelante" },
    { n: 6, nombre: "Prueba 6 · Calor · 6 pasos", forma: "liso", cuero: "normal", procesos: ["calor", "tinte"], dolores: { 6: 2, 3: 1 }, estado: "le_escribi", avance: 6, volver: "", nota: "Le pasé el precio, lo está pensando" },
    { n: 7, nombre: "Prueba 7 · Procesado · 8 pasos", forma: "liso", cuero: "seco", procesos: ["tinte", "alisado"], dolores: { 7: 2, 3: 1 }, estado: "le_escribi", avance: 8, volver: "si", dias: 7, nota: "Me pidió el link de pago para la quincena" },
    { n: 8, nombre: "Prueba 8 · Equilibrio · guion completo", forma: "afro", cuero: "normal", procesos: ["ninguno"], dolores: {}, estado: "compro", avance: 99, volver: "si", dias: 15, nota: "Ya compró; preguntarle cómo le fue" },
    { n: 9, nombre: "Prueba 9 · Test sin terminar", forma: "ondulado", cuero: "graso", procesos: ["decoloracion"], dolores: { 7: 1 }, estado: "nueva", avance: 0, termino: false },
  ];
  function clientasPrueba(ahoraMs) {
    return PRUEBAS.map((t) => {
      const creado = ahoraMs - t.n * 36e5, termino = t.termino !== false;
      const r = { id: `00000000-0000-4000-8000-${String(t.n).padStart(12, "0")}`, creado: new Date(creado).toISOString(), nombre: t.nombre,
        whatsapp: "300000000" + t.n, ciudad: "Medellín", origen: "reel", reel: "R04", permiso: true, forma: t.forma, cuero: t.cuero, procesos: t.procesos,
        cuidado: ["super"], cuidado_nota: null, proceso_con: "yo", proceso_nota: null, dolores: t.dolores };
      const dx = RAIZ.diagnosticar(r);
      return Object.assign(r, { dolor_principal: dx.principal, tipo: dx.tipo, paquete: dx.paquete, termino,
        pidio_resultado_en: termino ? new Date(creado + 3e5).toISOString() : null, estado: t.estado,
        estado_en: t.estado === "nueva" ? null : new Date(creado + 6e5).toISOString(), prueba: t });
    });
  }
  function baseDemo() {
    let b = leerLocal("raiz_demo_db", null);
    if (!b) {
      const ahora = Date.now(), clientas = clientasPrueba(ahora).concat(semillaDemo(ahora)), visitas = [], folleto = {};
      clientas.forEach((c, i) => { visitas.push({ sesion: c.id, reel: c.reel, creado: c.creado }); });
      for (let i = 0; i < 22; i++) visitas.push({ sesion: "v" + i, reel: ["R04", "R07", "R13", null][i % 4], creado: new Date(ahora - (i * 1.2 + 0.3) * 864e5).toISOString() });
      for (let w = 0; w < 5; w++) folleto[iso(lunes(ahora - w * 7 * 864e5))] = [21, 17, 14, 9, 6][w];
      b = { clientas, visitas, folleto };
      guardarLocal("raiz_demo_db", b);
    }
    return b;
  }

  // ---------- interfaz común ----------
  const API = {
    DEMO, uuid, lunes, iso,

    async visita(sesion, reel) {
      if (DEMO) { const b = baseDemo(); b.visitas.push({ sesion, reel, creado: new Date().toISOString() }); guardarLocal("raiz_demo_db", b); return; }
      try { await sb.from("visitas").insert({ sesion, reel }); } catch (e) {}
    },

    // la clienta guarda o completa sus respuestas (solo funciona con permiso = true)
    async guardar(id, datos) {
      if (DEMO) {
        const b = baseDemo(); let c = b.clientas.find((x) => x.id === id);
        if (!c) { if (!datos.permiso) return; c = { id, creado: new Date().toISOString(), estado: "nueva", estado_en: null, procesos: [], cuidado: [], dolores: {} }; b.clientas.unshift(c); }
        const { pidio_resultado, ...resto } = datos; Object.assign(c, resto);
        if (pidio_resultado && !c.pidio_resultado_en) c.pidio_resultado_en = new Date().toISOString();
        guardarLocal("raiz_demo_db", b); return;
      }
      const { error } = await sb.rpc("guardar_respuesta", { p_id: id, p_datos: datos });
      if (error) throw error;
    },

    // ---- paneles ----
    async entrar(email, clave) {
      if (DEMO) { guardarLocal("raiz_demo_sesion", { email: email || "demo" }); return { ok: true }; }
      const { error } = await sb.auth.signInWithPassword({ email, password: clave });
      return error ? { ok: false, error: "El correo o la clave no coinciden." } : { ok: true };
    },
    async sesion() {
      if (DEMO) return leerLocal("raiz_demo_sesion", null);
      const { data } = await sb.auth.getSession(); return data.session ? { email: data.session.user.email } : null;
    },
    // qué rol tiene quien entró ('duena', 'agencia' o null si nadie le asignó uno en perfiles)
    async rol() {
      if (DEMO) return "duena";
      const { data, error } = await sb.rpc("mi_rol"); if (error) throw error; return data || null;
    },
    async salir() { if (DEMO) { try { localStorage.removeItem("raiz_demo_sesion"); } catch (e) {} return; } await sb.auth.signOut(); },

    async clientas() {
      if (DEMO) return baseDemo().clientas.filter((c) => c.permiso);
      const { data, error } = await sb.from("respuestas").select("*").order("creado", { ascending: false }).limit(1000);
      if (error) throw error; return data;
    },
    async marcarEstado(id, estado) {
      if (DEMO) { const b = baseDemo(), c = b.clientas.find((x) => x.id === id); if (c) { c.estado = estado; c.estado_en = new Date().toISOString(); } guardarLocal("raiz_demo_db", b); return; }
      const { error } = await sb.rpc("marcar_estado", { p_id: id, p_estado: estado }); if (error) throw error;
    },
    async embudo(desde, hasta) {
      if (DEMO) {
        const b = baseDemo(), semanas = [];
        for (let s = lunes(desde); s <= lunes(hasta); s = new Date(s.getTime() + 7 * 864e5)) semanas.push(iso(s));
        const sem = (f) => iso(lunes(f));
        return semanas.map((s) => {
          const cs = b.clientas.filter((c) => c.permiso && sem(c.creado) === s);
          return { semana: s, comentaron: b.folleto[s] || 0, abrieron: new Set(b.visitas.filter((v) => sem(v.creado) === s).map((v) => v.sesion)).size,
            dejaron_datos: cs.length, terminaron: cs.filter((c) => c.termino).length, pidieron_resultado: cs.filter((c) => c.pidio_resultado_en).length,
            contactadas: cs.filter((c) => c.estado === "le_escribi" || c.estado === "compro").length, compraron: cs.filter((c) => c.estado === "compro").length };
        });
      }
      const { data, error } = await sb.rpc("embudo", { p_desde: iso(desde), p_hasta: iso(hasta) }); if (error) throw error; return data;
    },
    async visitasPorReel(desde) {
      if (DEMO) return baseDemo().visitas.filter((v) => Date.parse(v.creado) >= +desde);
      const { data, error } = await sb.from("visitas").select("sesion, reel, creado").gte("creado", new Date(desde).toISOString()).limit(5000);
      if (error) throw error; return data;
    },
    async guardarFolleto(semana, comentarios) {
      if (DEMO) { const b = baseDemo(); b.folleto[semana] = comentarios; guardarLocal("raiz_demo_db", b); return; }
      const { error } = await sb.from("folleto_semana").upsert({ semana, comentarios, actualizado: new Date().toISOString() }); if (error) throw error;
    },
    reiniciarDemo() { try { localStorage.removeItem("raiz_demo_db"); } catch (e) {} },
  };
  window.RAIZ_DATOS = API;
})();
