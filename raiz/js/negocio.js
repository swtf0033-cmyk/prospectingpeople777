// Raíz PP · el negocio de Mariana: pedidos, créditos y abonos, inventario, mejores clientas y descuentos.
// Misma interfaz en los dos modos:
//   - Supabase: tablas y funciones de supabase/negocio.sql (el stock y la plata solo se mueven por funciones).
//   - Demo: localStorage de este navegador ("raiz_demo_negocio"), con las mismas reglas que el SQL.
// Requiere js/datos.js cargado antes.
(function () {
  const D = window.RAIZ_DATOS, CFG = window.RAIZ_CONFIG || {}, DEMO = D.DEMO;
  const sb = !DEMO && window.supabase ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY) : null;
  const guardarLocal = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const leerLocal = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const hoy = () => D.iso(new Date());
  const ahora = () => new Date().toISOString();
  const soloDigitos = (s) => String(s || "").replace(/\D/g, "").slice(0, 20) || null;
  const falla = (m) => { const e = new Error(m); e.mensaje = m; throw e; };

  const CATALOGO = [
    ["Repolarizador Frutos Rojos", "producto"], ["Chocolaterapia Mágica", "producto"], ["Tónico de Cebolla Morada y Romero", "producto"],
    ["Termoprotector Capilar", "producto"], ["Magia Capilar", "producto"], ["Cacao y Macadamia", "producto"],
    ["Shampoo Romero y Ortiga", "producto"], ["Acondicionador Aguacate y Vitaminas", "producto"],
    ["Shampoo Coco, Fresas y Almendras", "producto"], ["Acondicionador Coco, Keratina y Almendras", "producto"],
    ["Cepillo de bambú mini", "accesorio"], ["Cepillo masajeador capilar", "accesorio"], ["Cepillo pulidor Clean Look", "accesorio"],
    ["Scrunchies de satín", "accesorio"], ["Toalla de microfibra", "accesorio"],
  ];

  // ---------- demo: datos de ejemplo deterministas (los precios son de EJEMPLO, no los de Mariana) ----------
  // una sola siembra aunque se pidan varias cosas a la vez (pedidos, productos y descuentos cargan en paralelo)
  let sembrando = null;
  async function baseDemo() {
    const b = leerLocal("raiz_demo_negocio", null);
    if (b) return b;
    if (!sembrando) sembrando = sembrar().finally(() => { sembrando = null; });
    return sembrando;
  }
  async function sembrar() {
    let b;
    let a = 23; const rnd = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const precios = [42000, 38000, 35000, 32000, 36000, 39000, 30000, 30000, 31000, 31000, 18000, 22000, 25000, 15000, 20000];
    const stock = [9, 6, 2, 7, 4, 0, 8, 5, 3, 6, 5, 1, 4, 12, 3];
    b = { productos: [], pedidos: [], items: [], pagos: [], movimientos: [], descuentos: [], seq: { pedido: 0, item: 0, pago: 0, mov: 0, desc: 0 } };
    CATALOGO.forEach(([nombre, categoria], i) => b.productos.push({ id: D.uuid(), nombre, categoria, precio: precios[i], stock: 0, minimo: 3, activo: true, creado: ahora(), actualizado: ahora() }));
    b.descuentos.push({ id: ++b.seq.desc, desde: 100000, porcentaje: 5, activo: true, creado: ahora() });
    b.descuentos.push({ id: ++b.seq.desc, desde: 200000, porcentaje: 10, activo: true, creado: ahora() });
    // stock de arranque + ventas de las últimas 5 semanas a clientas de ejemplo
    b.productos.forEach((p, i) => demo.ajustarStock(b, p.id, stock[i] + 14, "entrada", "Inventario inicial (ejemplo)"));
    const clientas = (await D.clientas()).filter((c) => c.whatsapp).slice(0, 9);
    for (let k = 0; k < 16; k++) {
      const c = clientas[Math.floor(rnd() * Math.min(clientas.length, k < 8 ? 4 : 9))];
      const n = 1 + Math.floor(rnd() * 3), items = [];
      for (let j = 0; j < n; j++) { const p = b.productos[Math.floor(rnd() * 10)]; if (!items.find((x) => x.producto_id === p.id)) items.push({ producto_id: p.id, cantidad: 1 + Math.floor(rnd() * 2) }); }
      const dias = Math.floor(35 - k * 2.1 - rnd() * 2), fecha = D.iso(Date.now() - dias * 864e5);
      const r = demo.crearPedido(b, { cliente_nombre: c.nombre, cliente_whatsapp: c.whatsapp, respuesta_id: c.id, items, fecha,
        entrega: ["domicilio", "recoge", "envio"][Math.floor(rnd() * 3)], direccion: null });
      const ped = b.pedidos.find((x) => x.id === r.id);
      const fiado = rnd() < 0.45;
      if (!fiado) demo.registrarPago(b, ped.id, ped.total, rnd() < 0.5 ? "nequi" : "efectivo");
      else { const ab = Math.round((ped.total * (0.2 + rnd() * 0.4)) / 1000) * 1000; if (ab > 0) demo.registrarPago(b, ped.id, ab, "efectivo"); ped.vence = D.iso(Date.parse(fecha) + 30 * 864e5); }
      if (dias > 4) demo.cambiarEstado(b, ped.id, "entregado"); else if (dias > 2) demo.cambiarEstado(b, ped.id, "listo");
    }
    // recuento final para que el ejemplo quede con algunos productos por acabarse
    b.productos.forEach((p, i) => { const d = stock[i] - p.stock; if (d) demo.ajustarStock(b, p.id, d, "ajuste", "Recuento (ejemplo)"); });
    guardarLocal("raiz_demo_negocio", b);
    return b;
  }

  // reglas de las funciones SQL, en JS para el modo demo
  const demo = {
    ajustarStock(b, id, delta, motivo, nota, pedido) {
      const p = b.productos.find((x) => x.id === id); if (!p) falla("producto no encontrado");
      p.stock += delta; p.actualizado = ahora();
      b.movimientos.push({ id: ++b.seq.mov, producto_id: id, delta, motivo, pedido_id: pedido || null, nota: nota || null, creado: ahora() });
      return p.stock;
    },
    crearPedido(b, p) {
      if (!p.items || !p.items.length) falla("el pedido necesita al menos un producto");
      if (!String(p.cliente_nombre || "").trim()) falla("falta el nombre de la clienta");
      let subtotal = 0; const lineas = [];
      for (const it of p.items) {
        const cant = +it.cantidad; if (!(cant >= 1 && cant <= 999)) falla("cantidad no válida");
        const pr = b.productos.find((x) => x.id === it.producto_id); if (!pr) falla("producto no encontrado");
        const precio = it.precio != null && it.precio !== "" ? +it.precio : pr.precio || 0; if (precio < 0) falla("precio no válido");
        lineas.push({ pr, cant, precio }); subtotal += cant * precio;
      }
      const tramo = p.sin_descuento ? null : b.descuentos.filter((d) => d.activo && d.desde <= subtotal).sort((x, y) => y.desde - x.desde)[0];
      const pct = tramo ? tramo.porcentaje : 0, desc = Math.floor((subtotal * pct) / 100), total = subtotal - desc;
      const abono = +p.abono || 0; if (abono > total) falla("el abono es mayor que el total");
      const id = D.uuid(), ped = { id, numero: ++b.seq.pedido, creado: ahora(), actualizado: ahora(), cliente_nombre: String(p.cliente_nombre).trim().slice(0, 80),
        cliente_whatsapp: soloDigitos(p.cliente_whatsapp), respuesta_id: p.respuesta_id || null, estado: "pendiente", entrega: p.entrega || "domicilio",
        direccion: p.direccion || null, fecha_entrega: p.fecha_entrega || null, entregado_en: null, fecha: p.fecha || hoy(), vence: p.vence || null,
        notas: p.notas || null, subtotal, descuento_pct: pct, descuento: desc, total };
      b.pedidos.push(ped);
      lineas.forEach(({ pr, cant, precio }) => { b.items.push({ id: ++b.seq.item, pedido_id: id, producto_id: pr.id, nombre: pr.nombre, cantidad: cant, precio }); demo.ajustarStock(b, pr.id, -cant, "venta", null, id); });
      if (abono > 0) demo.registrarPago(b, id, abono, p.metodo || "efectivo");
      return { id, numero: ped.numero, total, descuento_pct: pct, respuesta_id: ped.respuesta_id };
    },
    cambiarEstado(b, id, e) {
      const p = b.pedidos.find((x) => x.id === id); if (!p) falla("pedido no encontrado"); if (p.estado === "cancelado") falla("el pedido está cancelado");
      p.estado = e; p.actualizado = ahora(); p.entregado_en = e === "entregado" ? p.entregado_en || ahora() : null;
    },
    registrarPago(b, id, monto, metodo, nota) {
      const p = b.pedidos.find((x) => x.id === id); if (!p) falla("pedido no encontrado"); if (p.estado === "cancelado") falla("el pedido está cancelado");
      monto = Math.round(+monto); if (!(monto > 0)) falla("el monto debe ser mayor que cero");
      const pagado = b.pagos.filter((g) => g.pedido_id === id && !g.anulado).reduce((s, g) => s + g.monto, 0);
      if (pagado + monto > p.total) falla("el pago es mayor que lo que se debe");
      b.pagos.push({ id: ++b.seq.pago, pedido_id: id, monto, metodo: metodo || "efectivo", nota: nota || null, creado: ahora(), anulado: false, anulado_en: null });
    },
  };

  // errores de Supabase → frase para Mariana
  function traducir(error) {
    const m = (error && (error.mensaje || error.message)) || "";
    if (/sin permiso|permission|row-level/i.test(m)) return "Tu usuario no tiene permiso para hacer esto.";
    if (/mayor que lo que se debe/.test(m)) return "Ese abono es mayor que lo que debe.";
    if (/abono es mayor/.test(m)) return "Lo que pagó hoy es mayor que el total.";
    if (/al menos un producto/.test(m)) return "Agrega al menos un producto.";
    if (/falta el nombre/.test(m)) return "Escribe el nombre de la clienta.";
    if (/cancelado/.test(m)) return "Ese pedido está cancelado.";
    if (/cantidad/.test(m)) return "Revisa las cantidades.";
    if (/Failed to fetch|NetworkError/i.test(m)) return "No hay internet. Intenta de nuevo.";
    return "No se pudo guardar. Intenta de nuevo.";
  }
  async function rpc(nombre, args) { const { data, error } = await sb.rpc(nombre, args); if (error) throw error; return data; }
  async function enDemo(fn) { const b = await baseDemo(); const r = fn(b); guardarLocal("raiz_demo_negocio", b); return r; }

  const N = {
    traducir,
    async productos() {
      if (DEMO) return (await baseDemo()).productos.slice().sort((x, y) => x.nombre.localeCompare(y.nombre, "es"));
      const { data, error } = await sb.from("productos").select("*").order("nombre"); if (error) throw error; return data;
    },
    async crearProducto(p) {
      const fila = { nombre: String(p.nombre || "").trim().slice(0, 80), categoria: p.categoria || "producto", precio: p.precio === "" || p.precio == null ? null : Math.round(+p.precio), minimo: +p.minimo || 0, activo: true };
      if (!fila.nombre) falla("falta el nombre");
      if (DEMO) return enDemo((b) => { b.productos.push({ id: D.uuid(), stock: 0, creado: ahora(), actualizado: ahora(), ...fila }); });
      const { error } = await sb.from("productos").insert(fila); if (error) throw error;
    },
    async editarProducto(id, campos) {
      const ok = {}; ["nombre", "categoria", "precio", "minimo", "activo"].forEach((k) => { if (k in campos) ok[k] = campos[k]; });
      if ("precio" in ok) ok.precio = ok.precio === "" || ok.precio == null ? null : Math.round(+ok.precio);
      if (DEMO) return enDemo((b) => { const p = b.productos.find((x) => x.id === id); Object.assign(p, ok, { actualizado: ahora() }); });
      const { error } = await sb.from("productos").update({ ...ok, actualizado: ahora() }).eq("id", id); if (error) throw error;
    },
    async ajustarStock(id, delta, motivo, nota) {
      delta = Math.round(+delta); if (!delta) return;
      if (DEMO) return enDemo((b) => demo.ajustarStock(b, id, delta, motivo || "entrada", nota));
      return rpc("ajustar_stock", { p_producto: id, p_delta: delta, p_motivo: motivo || "entrada", p_nota: nota || null });
    },

    async pedidos() {
      if (DEMO) { const b = await baseDemo(); return b.pedidos.map((p) => ({ ...p, pedido_items: b.items.filter((i) => i.pedido_id === p.id), pagos: b.pagos.filter((g) => g.pedido_id === p.id) })); }
      const { data, error } = await sb.from("pedidos").select("*, pedido_items(*), pagos(*)").order("fecha", { ascending: false }).order("creado", { ascending: false }).limit(2000);
      if (error) throw error; return data;
    },
    async crearPedido(p) {
      if (DEMO) {
        const r = await enDemo((b) => demo.crearPedido(b, p));
        if (r.respuesta_id) await D.marcarEstado(r.respuesta_id, "compro");
        return r;
      }
      return rpc("crear_pedido", { p });
    },
    async cambiarEstadoPedido(id, estado) {
      if (DEMO) return enDemo((b) => demo.cambiarEstado(b, id, estado));
      return rpc("cambiar_estado_pedido", { p_id: id, p_estado: estado });
    },
    async cancelarPedido(id, nota) {
      if (DEMO) return enDemo((b) => {
        const p = b.pedidos.find((x) => x.id === id); if (!p || p.estado === "cancelado") return;
        b.items.filter((i) => i.pedido_id === id && i.producto_id).forEach((i) => demo.ajustarStock(b, i.producto_id, i.cantidad, "cancelacion", nota, id));
        p.estado = "cancelado"; p.actualizado = ahora(); if (nota) p.notas = [p.notas, "Cancelado: " + nota].filter(Boolean).join(" · ").slice(0, 400);
      });
      return rpc("cancelar_pedido", { p_id: id, p_nota: nota || null });
    },
    async editarPedido(id, campos) {
      const ok = {}; ["cliente_nombre", "cliente_whatsapp", "entrega", "direccion", "fecha_entrega", "fecha", "vence", "notas"].forEach((k) => { if (k in campos) ok[k] = campos[k] === "" ? null : campos[k]; });
      if ("cliente_whatsapp" in ok) ok.cliente_whatsapp = soloDigitos(ok.cliente_whatsapp);
      if (DEMO) return enDemo((b) => { Object.assign(b.pedidos.find((x) => x.id === id), ok, { actualizado: ahora() }); });
      const { error } = await sb.from("pedidos").update({ ...ok, actualizado: ahora() }).eq("id", id); if (error) throw error;
    },
    async registrarPago(pedido, monto, metodo, nota) {
      if (DEMO) return enDemo((b) => demo.registrarPago(b, pedido, monto, metodo, nota));
      return rpc("registrar_pago", { p_pedido: pedido, p_monto: Math.round(+monto), p_metodo: metodo || "efectivo", p_nota: nota || null });
    },
    async anularPago(id) {
      if (DEMO) return enDemo((b) => { const g = b.pagos.find((x) => x.id === id); if (g && !g.anulado) { g.anulado = true; g.anulado_en = ahora(); } });
      return rpc("anular_pago", { p_id: id });
    },

    async descuentos() {
      if (DEMO) return (await baseDemo()).descuentos.slice().sort((x, y) => x.desde - y.desde);
      const { data, error } = await sb.from("descuentos").select("*").order("desde"); if (error) throw error; return data;
    },
    async guardarDescuento(id, desde, porcentaje, activo = true) {
      const fila = { desde: Math.round(+desde), porcentaje: Math.round(+porcentaje), activo };
      if (!(fila.desde > 0)) falla("monto no válido"); if (!(fila.porcentaje >= 1 && fila.porcentaje <= 90)) falla("porcentaje no válido");
      if (DEMO) return enDemo((b) => { if (id) Object.assign(b.descuentos.find((x) => x.id === id), fila); else b.descuentos.push({ id: ++b.seq.desc, creado: ahora(), ...fila }); });
      const { error } = id ? await sb.from("descuentos").update(fila).eq("id", id) : await sb.from("descuentos").insert(fila); if (error) throw error;
    },
    reiniciarDemo() { try { localStorage.removeItem("raiz_demo_negocio"); } catch (e) {} },

    // ---------- cálculos (los mismos en los dos modos) ----------
    pagado: (p) => (p.pagos || []).filter((g) => !g.anulado).reduce((s, g) => s + g.monto, 0),
    saldo: (p) => (p.estado === "cancelado" ? 0 : Math.max(0, p.total - N.pagado(p))),
    // el rango que le toca a un subtotal (el más alto que alcance)
    tramo: (descuentos, subtotal) => descuentos.filter((d) => d.activo && d.desde <= subtotal).sort((x, y) => y.desde - x.desde)[0] || null,
    // agrupa por clienta (WhatsApp si hay, si no el nombre) para cobros y mejores clientas
    porClienta(pedidos) {
      const m = new Map();
      for (const p of pedidos) {
        if (p.estado === "cancelado") continue;
        const k = p.cliente_whatsapp || "n:" + p.cliente_nombre.trim().toLowerCase();
        const c = m.get(k) || { clave: k, nombre: p.cliente_nombre, whatsapp: p.cliente_whatsapp, total: 0, pedidos: 0, saldo: 0, ultimo: null, conSaldo: [], vence: null };
        c.total += p.total; c.pedidos += 1; c.saldo += N.saldo(p);
        if (!c.ultimo || p.fecha > c.ultimo) { c.ultimo = p.fecha; c.nombre = p.cliente_nombre; }
        if (N.saldo(p) > 0) { c.conSaldo.push(p); if (p.vence && (!c.vence || p.vence < c.vence)) c.vence = p.vence; }
        m.set(k, c);
      }
      return [...m.values()];
    },
  };
  window.RAIZ_NEGOCIO = N;
})();
