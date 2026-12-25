// Raíz PP · cómo hablarle a cada clienta: el guion de mensajes y preguntas de Mariana y el seguimiento por clienta.
// Misma interfaz en los dos modos:
//   - Supabase: tablas de supabase/conversaciones.sql.
//   - Demo: localStorage de este navegador ("raiz_demo_conv").
// Requiere js/datos.js cargado antes.
(function () {
  const D = window.RAIZ_DATOS, CFG = window.RAIZ_CONFIG || {}, DEMO = D.DEMO;
  const sb = !DEMO && window.supabase ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY) : null;
  const guardarLocal = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const leerLocal = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const ahora = () => new Date().toISOString();

  const ETAPAS = { abrir: "Saludar", conocer: "Conocerla", proponer: "Proponer", cerrar: "Cerrar la venta", seguir: "Seguimiento" };
  // mismo guion que siembra conversaciones.sql
  const GUION = [
    [10, "abrir", "mensaje", "Saludo", "Hola {nombre}, soy Mariana de Marianne66. Vi que hiciste mi test de los 7 dolores, ¡gracias por tomarte el tiempo!"],
    [20, "conocer", "pregunta", "Confirmar lo que le molesta", "Me salió que lo que más te molesta es {dolor}. ¿Es así? ¿Desde cuándo te pasa?"],
    [30, "conocer", "pregunta", "Qué ha probado", "¿Qué has usado hasta ahora para eso? Así no te recomiendo algo que ya probaste."],
    [40, "proponer", "mensaje", "Consejo sin comprar nada", "Te dejo algo para esta semana, sin comprar nada: {tarea}"],
    [50, "proponer", "mensaje", "Su rutina", "Para tu caso yo armaría la rutina {paquete}. ¿Quieres que te cuente qué trae y cómo se usa?"],
    [60, "cerrar", "pregunta", "Ofrecerle el pedido", "¿Te la aparto? Te la puedo llevar o la recoges, como te quede mejor."],
    [70, "cerrar", "pregunta", "Si tiene dudas", "¿Qué te frena un poquito? Cuéntame con confianza y te ayudo a decidir."],
    [80, "seguir", "mensaje", "Si no responde (3 días)", "Hola {nombre}, ¿pudiste probar el consejo que te dejé? Quedo pendiente por si quieres tu rutina."],
    [90, "seguir", "pregunta", "Después de que compra", "{nombre}, ¿cómo te ha ido con la rutina? Cuéntame qué has notado en tu cabello."],
  ];

  // una sola siembra aunque se pidan el guion y las conversaciones a la vez
  let sembrando = null;
  async function baseDemo() {
    const b = leerLocal("raiz_demo_conv", null);
    if (b) return b;
    if (!sembrando) sembrando = sembrar().finally(() => { sembrando = null; });
    return sembrando;
  }
  async function sembrar() {
    let b;
    const pasos = GUION.map(([orden, etapa, tipo, titulo, texto]) => ({ id: D.uuid(), orden, etapa, tipo, titulo, texto, activo: true, creado: ahora(), actualizado: ahora() }));
    // conversaciones de ejemplo con las clientas que ya "le escribió" o "compró"
    const conv = {}, clientas = await D.clientas(), hoy = new Date();
    // clientas de prueba: cada una con su avance exacto
    clientas.filter((c) => c.prueba).forEach((c) => {
      const t = c.prueba, hechos = Math.min(t.avance, pasos.length), marca = {};
      if (!hechos && !t.nota) return;
      pasos.slice(0, hechos).forEach((p, j) => { marca[p.id] = D.iso(new Date(hoy.getTime() - (hechos - j) * 864e5)); });
      conv[c.id] = { respuesta_id: c.id, pasos: marca, ultimo_paso: hechos ? pasos[hechos - 1].id : null, nota: t.nota || null,
        volver: t.volver || null, volver_el: t.volver === "si" ? D.iso(new Date(hoy.getTime() + (t.dias || 0) * 864e5)) : null, actualizado: ahora() };
    });
    clientas.filter((c) => !c.prueba && c.estado !== "nueva").slice(0, 10).forEach((c, i) => {
      const hechos = c.estado === "compro" ? 6 : 1 + (i % 4), marca = {};
      pasos.slice(0, hechos).forEach((p, j) => { marca[p.id] = D.iso(new Date(hoy.getTime() - (hechos - j + i) * 864e5)); });
      conv[c.id] = { respuesta_id: c.id, pasos: marca, ultimo_paso: pasos[hechos - 1].id,
        nota: ["Le encantó el consejo, quedó de contarme", "Dice que lo piensa y me avisa", "Preguntó si hay envío a su ciudad", "Ya compró, feliz con la rutina"][i % 4],
        volver: i % 5 === 3 ? "no" : "si", volver_el: i % 5 === 3 ? null : D.iso(new Date(hoy.getTime() + ((i % 3) - 1) * 864e5)), actualizado: ahora() };
    });
    b = { pasos, conv };
    guardarLocal("raiz_demo_conv", b);
    return b;
  }

  const API = {
    ETAPAS,
    // reemplaza {nombre}, {dolor}, {paquete}, {tarea} con los datos de la clienta
    llenar(texto, datos) { return String(texto || "").replace(/\{(nombre|dolor|paquete|tarea)\}/g, (m, k) => (datos[k] ? datos[k] : m)); },

    async pasos() {
      if (DEMO) return (await baseDemo()).pasos.slice().sort((a, b) => a.orden - b.orden);
      const { data, error } = await sb.from("guion_pasos").select("*").order("orden"); if (error) throw error; return data;
    },
    async guardarPaso(id, datos) {
      const fila = {};
      ["orden", "etapa", "tipo", "titulo", "texto", "activo"].forEach((k) => { if (k in datos) fila[k] = datos[k]; });
      if ("titulo" in fila) { fila.titulo = String(fila.titulo).trim().slice(0, 80); if (!fila.titulo) throw new Error("falta el título"); }
      if ("texto" in fila) { fila.texto = String(fila.texto).trim().slice(0, 1000); if (!fila.texto) throw new Error("falta el texto"); }
      if (DEMO) {
        const b = await baseDemo();
        if (id) Object.assign(b.pasos.find((p) => p.id === id), fila, { actualizado: ahora() });
        else b.pasos.push({ id: D.uuid(), orden: 0, etapa: "conocer", tipo: "mensaje", activo: true, creado: ahora(), ...fila, actualizado: ahora() });
        guardarLocal("raiz_demo_conv", b); return;
      }
      const { error } = id ? await sb.from("guion_pasos").update({ ...fila, actualizado: ahora() }).eq("id", id) : await sb.from("guion_pasos").insert(fila);
      if (error) throw error;
    },

    async conversaciones() {
      if (DEMO) return Object.values((await baseDemo()).conv);
      const { data, error } = await sb.from("conversaciones").select("*").limit(2000); if (error) throw error; return data;
    },
    // guarda solo lo que cambió; crea la fila si es la primera vez
    async guardarConversacion(respuesta_id, cambios) {
      const fila = { respuesta_id, actualizado: ahora() };
      ["pasos", "ultimo_paso", "nota", "volver", "volver_el"].forEach((k) => { if (k in cambios) fila[k] = cambios[k] === "" ? null : cambios[k]; });
      if ("nota" in fila && fila.nota) fila.nota = String(fila.nota).slice(0, 600);
      if (DEMO) {
        const b = await baseDemo();
        b.conv[respuesta_id] = { respuesta_id, pasos: {}, ultimo_paso: null, nota: null, volver: null, volver_el: null, ...(b.conv[respuesta_id] || {}), ...fila };
        guardarLocal("raiz_demo_conv", b); return b.conv[respuesta_id];
      }
      const { data, error } = await sb.from("conversaciones").upsert(fila, { onConflict: "respuesta_id" }).select().single();
      if (error) throw error; return data;
    },
  };
  window.RAIZ_CONV = API;
})();
