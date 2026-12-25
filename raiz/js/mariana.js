// Raíz PP · panel de Mariana: clientas del test + su negocio (pedidos, cobros, stock, mejores clientas, descuentos).
(async function () {
  const { DOLORES, PAQUETES, etiqueta } = RAIZ, D = RAIZ_DATOS, N = RAIZ_NEGOCIO, C = RAIZ_CONV;
  const $ = (id) => document.getElementById(id), app = $("app");
  if (D.DEMO) { $("demo").hidden = false; document.body.classList.add("con-demo"); }
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const plata = (n) => "$" + Math.round(n || 0).toLocaleString("es-CO");
  const fechaTs = (s) => new Date(s).toLocaleDateString("es-CO", { day: "numeric", month: "short" });
  const fechaDia = (s) => (s ? new Date(s + "T12:00:00").toLocaleDateString("es-CO", { day: "numeric", month: "short" }) : "");
  const hoy = () => D.iso(new Date());
  const sinEjemplo = (s) => String(s || "").replace(/\s*\(ejemplo\)$/, "");
  const wa = (num, msg) => `https://wa.me/57${encodeURIComponent(String(num || "").replace(/\D/g, "").replace(/^57(?=\d{10}$)/, ""))}?text=${encodeURIComponent(msg)}`;
  const leer = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

  const ESTADOS = { nueva: "Nueva", le_escribi: "Le escribí", compro: "Compró" };
  const EST_PED = { pendiente: "Por preparar", listo: "Listo", entregado: "Entregado", cancelado: "Cancelado" };
  const ENTREGA = { domicilio: "Domicilio", recoge: "La recoge", envio: "Envío" };
  const METODO = { efectivo: "Efectivo", nequi: "Nequi", transferencia: "Transferencia", otro: "Otro" };
  const ICON = {
    clientas: '<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    pedidos: '<path d="M6 7h12l-1 13H7L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
    cobros: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M7 9.5v5M17 9.5v5"/>',
    stock: '<path d="M4 8l8-4 8 4-8 4-8-4Z"/><path d="M4 8v8l8 4 8-4V8"/><path d="M12 12v8"/>',
    mejores: '<path d="M12 4l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.4 7.2 18.9l.9-5.4L4.2 9.7l5.4-.8L12 4Z"/>',
    descuentos: '<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  };
  const PESTANAS = [["clientas", "Clientas"], ["pedidos", "Pedidos"], ["cobros", "Cobros"], ["stock", "Stock"], ["mejores", "Mejores"], ["descuentos", "Descuentos"]];

  let rol = null, puede = false, todas = [], pedidos = [], productos = [], descuentos = [], faltaNegocio = false;
  let guion = [], convs = {}, faltaConv = false;
  let tab = leer("raiz_tab", "clientas"); if (!PESTANAS.some(([k]) => k === tab)) tab = "clientas";
  const f = { estado: null, dolor: null, texto: "", hoy: false, ped: "abiertos", pedTexto: "", stock: "todos", rango: "todo" };

  // ---------- entrar ----------
  function pantallaEntrar(err) {
    quitarNav();
    app.innerHTML = `<section class="entrar">
      <div class="ojo">Raíz · tu panel</div><h1 style="margin-top:6px">Hola, Mariana</h1>
      <p class="sub">Aquí ves a tus clientas, tus pedidos, lo que te deben y tu stock.</p>
      <form id="f">
        ${D.DEMO ? "" : `<div class="campo"><label for="em">Tu correo</label><input id="em" type="email" autocomplete="username" required></div>`}
        <div class="campo"><label for="cl">Tu clave</label><input id="cl" type="password" autocomplete="current-password" ${D.DEMO ? 'placeholder="En demo, cualquier clave"' : "required"}></div>
        ${err ? `<div class="campo"><div class="error">${esc(err)}</div></div>` : ""}
        <button class="btn ancho" style="margin-top:8px">Entrar</button>
      </form></section>`;
    $("f").onsubmit = async (e) => { e.preventDefault(); const r = await D.entrar($("em") ? $("em").value.trim() : "", $("cl").value); r.ok ? cargar() : pantallaEntrar(r.error); };
  }
  function aviso(titulo, texto) {
    quitarNav();
    app.innerHTML = `${cabecera("Tu panel")}<div class="vacio"><b>${esc(titulo)}</b>${esc(texto)}<br><button class="btn" id="otra">Intentar de nuevo</button></div>`;
    ligarCabecera(); $("otra").onclick = cargar;
  }
  const cabecera = (t) => `<div class="barra-sup"><div><div class="ojo">Raíz · tu panel</div><h2 style="margin-top:2px">${esc(t)}</h2></div><button class="enlace" id="salir">Salir</button></div>`;
  function ligarCabecera() { $("salir").onclick = async () => { await D.salir(); pantallaEntrar(); }; }

  async function cargar() {
    // Sin rol en "perfiles", Supabase no deja ver ninguna fila: se dice claro en vez de mostrar listas vacías.
    try { rol = await D.rol(); } catch (e) { return aviso("No pude conectarme", "Revisa tu internet e intenta de nuevo."); }
    if (rol !== "duena" && rol !== "agencia") return aviso("Tu usuario todavía no tiene permiso", "Entraste bien, pero falta activar tu cuenta. Escríbele a la agencia para que la active.");
    puede = rol === "duena";
    try { todas = await D.clientas(); } catch (e) { return aviso("No pude traer tus clientas", "Revisa tu internet e intenta de nuevo."); }
    await Promise.all([cargarNegocio(), cargarConv()]);
    pintar();
  }
  async function cargarNegocio() {
    try { [pedidos, productos, descuentos] = await Promise.all([N.pedidos(), N.productos(), N.descuentos()]); faltaNegocio = false; }
    catch (e) {
      // si todavía no se corrió negocio.sql, las tablas no existen
      faltaNegocio = /does not exist|Could not find|PGRST205|42P01|schema cache/i.test((e && (e.message || e.code)) || "");
      pedidos = []; productos = []; descuentos = [];
      if (!faltaNegocio) flota("No pude traer pedidos y stock. Revisa tu internet.");
    }
  }
  const esFaltaTabla = (e) => /does not exist|Could not find|PGRST205|42P01|schema cache/i.test((e && (e.message || e.code)) || "");
  async function cargarConv() {
    try { const [g, cs] = await Promise.all([C.pasos(), C.conversaciones()]); guion = g; convs = {}; cs.forEach((x) => (convs[x.respuesta_id] = x)); faltaConv = false; }
    catch (e) { guion = []; convs = {}; faltaConv = esFaltaTabla(e); if (!faltaConv) flota("No pude traer tus conversaciones. Revisa tu internet."); }
  }
  const recargar = async () => { await cargarNegocio(); pintar(); };

  // ---------- cuentas para el panel ----------
  const stockBajo = () => productos.filter((p) => p.activo && p.stock <= p.minimo);
  const porCobrar = () => pedidos.reduce((s, p) => s + N.saldo(p), 0);
  const abiertos = () => pedidos.filter((p) => p.estado === "pendiente" || p.estado === "listo");
  const vencido = (p) => p.vence && p.vence < hoy() && N.saldo(p) > 0;

  // ---------- armazón: cabecera + pestañas ----------
  function quitarNav() { const n = document.querySelector(".nav"); if (n) n.remove(); }
  function pintarNav() {
    quitarNav();
    const puntos = { pedidos: abiertos().length, cobros: N.porClienta(pedidos).filter((c) => c.saldo > 0).length, stock: stockBajo().length };
    const nav = document.createElement("nav"); nav.className = "nav"; nav.setAttribute("aria-label", "Secciones");
    nav.innerHTML = PESTANAS.map(([k, t]) => `<button data-tab="${k}" ${tab === k ? 'aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>${t}${puntos[k] ? `<span class="punto" aria-label="${puntos[k]} pendientes">${puntos[k]}</span>` : ""}</button>`).join("");
    nav.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => { tab = b.dataset.tab; guardar("raiz_tab", tab); pintar(); window.scrollTo(0, 0); }));
    // en computador va debajo de la cabecera; en celular el CSS la fija abajo
    app.querySelector(".barra-sup").after(nav);
  }
  function pintar() {
    const titulos = { clientas: "Tus clientas", pedidos: "Pedidos", cobros: "Lo que te deben", stock: "Tu stock", mejores: "Mejores clientas", descuentos: "Descuentos" };
    app.innerHTML = cabecera(titulos[tab]) + (puede ? "" : `<div class="solo-ver">Estás viendo como agencia: puedes mirar todo, pero solo Mariana anota y cambia.</div>`) + `<div id="vista"></div>`;
    ligarCabecera(); pintarNav();
    if (tab !== "clientas" && faltaNegocio) {
      $("vista").innerHTML = `<div class="vacio"><b>Falta un paso para usar esta parte</b>La agencia tiene que activar pedidos, cobros y stock en la base de datos (archivo negocio.sql).</div>`;
      return;
    }
    ({ clientas: vClientas, pedidos: vPedidos, cobros: vCobros, stock: vStock, mejores: vMejores, descuentos: vDescuentos })[tab]();
  }

  // ---------- hoja (detalle / formulario) ----------
  function hoja(html, alCerrar) {
    const capa = document.createElement("div");
    capa.className = "detalle"; capa.setAttribute("role", "dialog"); capa.setAttribute("aria-modal", "true");
    capa.innerHTML = `<div class="hoja"><button class="cerrar" aria-label="Cerrar">×</button>${html}</div>`;
    document.body.appendChild(capa); document.body.classList.add("hoja-abierta");
    const tecla = (e) => { if (e.key === "Escape") cerrar(); };
    function cerrar(sinPintar) { document.removeEventListener("keydown", tecla); capa.remove(); if (!document.querySelector(".detalle")) document.body.classList.remove("hoja-abierta"); if (!sinPintar) (alCerrar || pintar)(); }
    document.addEventListener("keydown", tecla);
    capa.onclick = (e) => { if (e.target === capa) cerrar(); };
    capa.querySelector(".cerrar").onclick = () => cerrar();
    capa.querySelector(".cerrar").focus();
    capa.cerrar = cerrar; capa.q = (s) => capa.querySelector(s); capa.qa = (s) => capa.querySelectorAll(s);
    return capa;
  }
  function errorEn(capa, donde, t) { const p = document.createElement("p"); p.className = "error"; p.setAttribute("role", "alert"); p.textContent = t; (capa.q(donde) || capa.q(".hoja")).after(p); setTimeout(() => p.remove(), 4500); }
  function flota(t) { const p = document.createElement("div"); p.className = "aviso-flota"; p.setAttribute("role", "status"); p.textContent = t; document.body.appendChild(p); setTimeout(() => p.remove(), 3200); }
  // botón con confirmación dentro de la página (el navegador no muestra confirm())
  function conConfirmar(capa, boton, pregunta, siTexto, accion) {
    boton.onclick = () => {
      const caja = document.createElement("div"); caja.className = "confirma";
      caja.innerHTML = `${pregunta}<div class="accion"><button class="btn" data-si>${siTexto}</button><button class="btn borde" data-no>No</button></div>`;
      boton.after(caja); boton.hidden = true;
      caja.querySelector("[data-no]").onclick = () => { caja.remove(); boton.hidden = false; };
      caja.querySelector("[data-si]").onclick = async () => { caja.querySelector("[data-si]").disabled = true; await accion(caja); };
    };
  }

  // =====================================================================
  // CLIENTAS (las del test)
  // =====================================================================
  function vClientas() {
    const cuenta = (e) => todas.filter((c) => (c.estado || "nueva") === e).length;
    $("vista").innerHTML = `
      <div class="resumen">${Object.entries(ESTADOS).map(([k, t]) => `<button data-e="${k}" aria-pressed="${f.estado === k}"><b>${cuenta(k)}</b><span>${t}</span></button>`).join("")}</div>
      ${tocanHoy().length || f.hoy ? `<button class="aviso-caja toca ${f.hoy ? "activo" : ""}" id="hoy"><b>${tocanHoy().length === 1 ? "Hoy te toca hablarle a 1 clienta" : `Hoy te toca hablarle a ${tocanHoy().length} clientas`}</b><p>${f.hoy ? "Estás viendo solo esas. Toca para verlas todas." : "Toca para ver solo esas."}</p></button>` : ""}
      <p class="pista">Toca un número o un dolor para ver solo esas clientas.</p>
      <div class="filtros" role="group" aria-label="Filtrar por dolor"><button data-d="" aria-pressed="${!f.dolor}">Todos</button>${[1, 2, 3, 4, 5, 6, 7].map((n) => `<button data-d="${n}" aria-pressed="${f.dolor === n}">${DOLORES[n].corto}</button>`).join("")}</div>
      <input class="buscar" id="buscar" type="search" placeholder="Buscar por nombre o ciudad" value="${esc(f.texto)}" aria-label="Buscar por nombre o ciudad">
      <div class="conteo" id="conteo"></div>
      <div class="lista" id="lista"></div>`;
    app.querySelectorAll("[data-e]").forEach((b) => (b.onclick = () => { f.estado = f.estado === b.dataset.e ? null : b.dataset.e; pintar(); }));
    if ($("hoy")) $("hoy").onclick = () => { f.hoy = !f.hoy; pintar(); };
    app.querySelectorAll("[data-d]").forEach((b) => (b.onclick = () => { f.dolor = b.dataset.d ? +b.dataset.d : null; pintar(); }));
    $("buscar").oninput = (e) => { f.texto = e.target.value; listaClientas(); };
    listaClientas();
  }
  function listaClientas() {
    const t = f.texto.toLowerCase().trim(), quitar = () => { f.estado = null; f.dolor = null; f.texto = ""; f.hoy = false; pintar(); };
    const hoyIds = new Set(tocanHoy().map((c) => c.id));
    const l = todas.filter((c) => (!f.estado || (c.estado || "nueva") === f.estado) && (!f.dolor || c.dolor_principal === f.dolor)
      && (!t || (c.nombre || "").toLowerCase().includes(t) || (c.ciudad || "").toLowerCase().includes(t)) && (!f.hoy || hoyIds.has(c.id)));
    const hayFiltro = !!(f.estado || f.dolor || t || f.hoy);
    $("conteo").innerHTML = todas.length ? `<span>${l.length === 1 ? "1 clienta" : l.length + " clientas"}${hayFiltro ? " con este filtro" : ""}</span>${hayFiltro ? `<button id="quitar">Quitar filtros</button>` : ""}` : "";
    if ($("quitar")) $("quitar").onclick = quitar;
    if (!todas.length) { $("lista").innerHTML = `<div class="vacio"><b>Todavía no hay clientas</b>Cuando alguien haga tu test de los 7 dolores, aparece aquí.</div>`; return; }
    if (!l.length) { $("lista").innerHTML = `<div class="vacio"><b>Ninguna con este filtro</b>Prueba con otro dolor o quita los filtros para verlas todas.<br><button class="btn borde" id="quitar2">Ver todas</button></div>`; $("quitar2").onclick = quitar; return; }
    $("lista").innerHTML = l.map((c) => `
      <button class="fila" data-id="${esc(c.id)}">
        <span class="ini">${esc((c.nombre || "?").trim()[0] || "?")}</span>
        <span><b>${esc(c.nombre || "Sin nombre")}</b><small>${esc(c.ciudad || "")} · ${c.dolor_principal ? esc(DOLORES[c.dolor_principal].corto) : c.termino ? "En equilibrio" : "No terminó el test"}</small><small>${fechaTs(c.creado)}${c.pidio_resultado_en ? " · pidió su resultado" : ""}</small>${pistaSeguimiento(c)}</span>
        <span class="pill ${c.estado || "nueva"}">${ESTADOS[c.estado || "nueva"]}</span>
      </button>`).join("");
    $("lista").querySelectorAll(".fila").forEach((b) => (b.onclick = () => detalleClienta(todas.find((c) => c.id === b.dataset.id))));
  }
  function comprasDe(c) { const w = String(c.whatsapp || "").replace(/\D/g, ""); return pedidos.filter((p) => p.estado !== "cancelado" && (p.respuesta_id === c.id || (w && p.cliente_whatsapp === w))); }
  function detalleClienta(c) {
    const dx = c.dolores && Object.keys(c.dolores).length ? c.dolores : null;
    const lista = (g, arr) => (arr || []).map((v) => etiqueta(g, v)).join(", ") || "—";
    const msg = `Hola ${sinEjemplo(c.nombre)}, soy Mariana. Vi tu test de los 7 dolores` + (c.dolor_principal ? ` y lo que más te molesta es ${DOLORES[c.dolor_principal].corto.toLowerCase()}.` : ".") + " ¿Te cuento cómo empezar?";
    const compras = comprasDe(c), total = compras.reduce((s, p) => s + p.total, 0), debe = compras.reduce((s, p) => s + N.saldo(p), 0);
    const capa = hoja(`
      <div class="ojo">${fechaTs(c.creado)} · ${c.origen === "reel" ? "Vino de un reel" + (c.reel ? " (" + esc(c.reel) + ")" : "") : esc(etiqueta("origen", c.origen))}</div>
      <h2 style="margin-top:4px">${esc(c.nombre)}</h2>
      <p class="sub" style="margin:2px 0 0;font-size:15px">${esc(c.ciudad)}${c.whatsapp ? " · +57 " + esc(c.whatsapp) : ""}</p>
      <div class="segmentos" id="seg">${Object.entries(ESTADOS).map(([k, t]) => `<button data-e="${k}" aria-pressed="${(c.estado || "nueva") === k}" ${puede ? "" : "disabled"}>${t}</button>`).join("")}</div>
      <div class="dos-botones">
        ${c.whatsapp ? `<a class="btn wa" href="${wa(c.whatsapp, msg)}" target="_blank" rel="noopener">Escribirle por WhatsApp</a>` : ""}
        ${faltaConv ? "" : `<button class="btn morado" id="hablar">Cómo hablarle<small>${resumenConv(c)}</small></button>`}
      </div>
      ${puede && !faltaNegocio ? `<button class="btn ancho claro" id="anotar">Anotarle un pedido</button>` : ""}
      ${compras.length ? `<div class="aviso-caja"><b>Te ha comprado ${plata(total)}</b><p>${compras.length === 1 ? "1 pedido" : compras.length + " pedidos"}${debe ? ` · <span class="debe">te debe ${plata(debe)}</span>` : " · está al día"}</p></div>` : ""}
      <h3>Su diagnóstico</h3>
      <dl>
        <dt>Dolor principal</dt><dd><b>${c.dolor_principal ? esc(DOLORES[c.dolor_principal].titulo) : c.termino ? "Ninguno: en equilibrio" : "No terminó el test"}</b></dd>
        <dt>Tipo</dt><dd>${esc(c.tipo || "—")}</dd>
        <dt>Paquete</dt><dd>${c.paquete && PAQUETES[c.paquete] ? esc(PAQUETES[c.paquete].nombre) : "—"}</dd>
      </dl>
      ${dx ? `<h3>Sus 7 dolores</h3><div class="mini">${[1, 2, 3, 4, 5, 6, 7].map((n) => { const v = dx[n]; return `<div><span>${DOLORES[n].corto}</span><span style="display:grid;grid-template-columns:1fr 64px;gap:8px;align-items:center"><span style="background:var(--lila-c);border-radius:999px;overflow:hidden"><i class="s${v ?? 0}" style="width:${v === undefined ? 0 : [12, 55, 100][v]}%"></i></span><small style="color:var(--suave)">${v === undefined ? "—" : etiqueta("frecuencia", v)}</small></span></div>`; }).join("")}</div>` : ""}
      <h3>Su cabello y su historia</h3>
      <dl>
        <dt>Forma</dt><dd>${esc(c.forma ? etiqueta("forma", c.forma) : "—")}</dd>
        <dt>Cuero cabelludo</dt><dd>${esc(c.cuero ? etiqueta("cuero", c.cuero) : "—")}</dd>
        <dt>Le hace</dt><dd>${esc(lista("procesos", c.procesos))}</dd>
        <dt>Lo ha cuidado con</dt><dd>${esc(lista("cuidado", c.cuidado))}${c.cuidado_nota ? `<br><i>“${esc(c.cuidado_nota)}”</i>` : ""}</dd>
        <dt>Procesos con alguien</dt><dd>${esc(c.proceso_con ? etiqueta("proceso_con", c.proceso_con) : "—")}${c.proceso_nota ? `<br><i>“${esc(c.proceso_nota)}”</i>` : ""}</dd>
      </dl>`);
    capa.qa("#seg button").forEach((b) => (b.onclick = async () => {
      try { await D.marcarEstado(c.id, b.dataset.e); c.estado = b.dataset.e; capa.qa("#seg button").forEach((x) => x.setAttribute("aria-pressed", x === b)); }
      catch (err) { errorEn(capa, ".segmentos", "No se pudo guardar. Intenta de nuevo."); }
    }));
    if (capa.q("#anotar")) capa.q("#anotar").onclick = () => { capa.cerrar(true); nuevoPedido({ cliente_nombre: c.nombre, cliente_whatsapp: c.whatsapp, respuesta_id: c.id }); };
    if (capa.q("#hablar")) capa.q("#hablar").onclick = () => { capa.cerrar(true); conversacion(c, () => detalleClienta(c)); };
  }

  // =====================================================================
  // CÓMO HABLARLE (guion de mensajes + seguimiento de cada clienta)
  // =====================================================================
  const activosG = () => guion.filter((p) => p.activo).sort((a, b) => a.orden - b.orden);
  function estadoConv(c) {
    const cv = convs[c.id] || null, ps = activosG(), marca = (cv && cv.pasos) || {};
    const hechos = ps.filter((p) => marca[p.id]), sigue = ps.find((p) => !marca[p.id]) || null;
    const ultimo = cv && cv.ultimo_paso ? guion.find((p) => p.id === cv.ultimo_paso) : null;
    const toca = !!(cv && cv.volver === "si" && cv.volver_el && cv.volver_el <= hoy());
    return { cv, ps, marca, hechos, sigue, ultimo, toca };
  }
  const tocanHoy = () => (faltaConv ? [] : todas.filter((c) => estadoConv(c).toca));
  function resumenConv(c) {
    const e = estadoConv(c);
    if (!e.ps.length) return "Arma tu guion";
    if (!e.hechos.length) return "Sin empezar";
    return `${e.hechos.length} de ${e.ps.length}${e.sigue ? " · va en " + C.ETAPAS[e.sigue.etapa].toLowerCase() : " · guion completo"}`;
  }
  function pistaSeguimiento(c) {
    if (faltaConv) return "";
    const e = estadoConv(c); if (!e.cv) return "";
    if (e.toca) return `<small class="debe">${e.cv.volver_el < hoy() ? "Quedaste de hablarle el " + fechaDia(e.cv.volver_el) : "Hoy le toca que le hables"}</small>`;
    if (e.cv.volver === "si" && e.cv.volver_el) return `<small>Le vuelves a hablar el ${fechaDia(e.cv.volver_el)}</small>`;
    if (e.cv.volver === "no") return `<small>No le vuelves a hablar</small>`;
    return e.hechos.length ? `<small>${resumenConv(c)}</small>` : "";
  }
  // cómo se dice cada dolor dentro de un mensaje ("lo que más te molesta es …")
  const DOLOR_FRASE = ["el cuidado del día a día", "el frizz", "la caída", "las puntas abiertas", "la grasa", "la falta de brillo", "el daño por calor", "el daño del tinte o el alisado"];
  function datosDe(c) {
    let tarea = "";
    try { tarea = RAIZ.diagnosticar(c).tarea || ""; } catch (e) {}
    tarea = tarea ? tarea[0].toLowerCase() + tarea.slice(1) : "";
    return { nombre: sinEjemplo(c.nombre).split(" ")[0], dolor: DOLOR_FRASE[c.dolor_principal || 0],
      // el guion ya dice «la rutina {paquete}»: «Rutina rosadita» queda «la rutina rosadita», no «la rutina Rutina rosadita»
      paquete: c.paquete && PAQUETES[c.paquete] ? PAQUETES[c.paquete].nombre.replace(/^rutina\s+/i, "") : "", tarea };
  }

  function conversacion(c, alCerrar) {
    const e = estadoConv(c), datos = datosDe(c), cv = e.cv || {};
    const pct = e.ps.length ? Math.round((e.hechos.length / e.ps.length) * 100) : 0;
    let volver = cv.volver || "";
    const grupos = Object.keys(C.ETAPAS).map((k) => [k, e.ps.filter((p) => p.etapa === k)]).filter(([, l]) => l.length);
    // Pasos en orden: solo se puede tachar el siguiente; los demás quedan con candado hasta tachar el anterior.
    const anteriorDe = (p) => { const i = e.ps.indexOf(p); return i > 0 ? e.ps[i - 1] : null; };
    const CANDADO = `<span class="candado" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></span>`;
    const pasoHTML = (p) => {
      const hecho = e.marca[p.id], sigue = e.sigue && e.sigue.id === p.id, bloq = !hecho && !sigue, texto = C.llenar(p.texto, datos);
      if (bloq) {
        const ant = anteriorDe(p);
        return `<div class="paso-g bloq" data-bloq="${p.id}">
        <div class="marca-g">${CANDADO}<span><b>${esc(p.titulo)}</b><small>Se desbloquea cuando taches «${esc(ant ? ant.titulo : "el paso anterior")}»</small></span></div>
      </div>`;
      }
      return `<div class="paso-g ${hecho ? "hecho" : ""} ${sigue ? "sigue" : ""}">
        <label class="marca-g"><input type="checkbox" data-check="${p.id}" ${hecho ? "checked" : ""} ${puede ? "" : "disabled"}>
          <span><b>${esc(p.titulo)}</b><small>${p.tipo === "pregunta" ? "Pregunta" : "Mensaje"}${hecho ? " · lo hiciste el " + fechaDia(hecho) : " · sigue este"}</small></span></label>
        <p class="texto-g">${esc(texto)}</p>
        ${hecho ? "" : `<div class="accion">${c.whatsapp ? `<a class="btn wa chico" data-wa="${p.id}" href="${wa(c.whatsapp, texto)}" target="_blank" rel="noopener">Enviar por WhatsApp</a>` : ""}<button class="btn borde chico" data-copiar="${p.id}">Copiar</button></div>`}
      </div>`;
    };
    const capa = hoja(`
      <div class="ojo">Cómo hablarle</div><h2 style="margin-top:4px">${esc(c.nombre)}</h2>
      <div class="avance"><div class="riel"><i style="width:${pct}%"></i></div>
        <small>${e.ps.length ? `${e.hechos.length} de ${e.ps.length} pasos` : "Todavía no hay pasos en tu guion"}${e.sigue ? ` · <b>va en: ${esc(C.ETAPAS[e.sigue.etapa])}</b>` : e.ps.length ? " · <b>guion completo</b>" : ""}</small></div>
      ${e.ultimo ? `<div class="aviso-caja" style="border-left-color:var(--morado)"><b>La vez pasada: ${esc(e.ultimo.titulo)}</b><p>${e.marca[e.ultimo.id] ? "El " + fechaDia(e.marca[e.ultimo.id]) + ". " : ""}${cv.nota ? "«" + esc(cv.nota) + "»" : ""}</p></div>` : ""}
      <h3>Dónde quedó</h3>
      <textarea id="nota" class="nota-g" maxlength="600" rows="3" placeholder="Ej.: le gustó el consejo y me pidió el precio de la rutina" ${puede ? "" : "disabled"}>${esc(cv.nota || "")}</textarea>
      <h3>¿Le vuelves a hablar?</h3>
      <div class="segmentos" id="volver">${[["si", "Sí"], ["no", "No"], ["", "Aún no sé"]].map(([k, t]) => `<button data-v="${k}" aria-pressed="${volver === k}" ${puede ? "" : "disabled"}>${t}</button>`).join("")}</div>
      <div class="campo" id="campoFecha" ${volver === "si" ? "" : "hidden"}><label for="vel">¿Qué día?</label><input id="vel" type="date" value="${esc(cv.volver_el || "")}" ${puede ? "" : "disabled"}></div>
      ${puede ? `<button class="btn ancho" id="guardarConv">Guardar dónde quedó</button>` : ""}
      <h3>Tu guion</h3>
      <p class="pista">Ve paso a paso: tacha cada uno cuando lo hagas y se abre el siguiente. «Enviar por WhatsApp» abre el mensaje ya escrito con sus datos y lo tacha solo.</p>
      ${grupos.map(([k, l]) => `<div class="etapa-g">${esc(C.ETAPAS[k])}</div>${l.map(pasoHTML).join("")}`).join("") || `<div class="vacio"><b>Tu guion está vacío</b>Agrega tus mensajes y preguntas con «Editar mi guion».</div>`}
      ${puede ? `<button class="btn claro ancho" id="editarGuion" style="margin-top:20px">Editar mi guion</button><p class="pista">El guion es el mismo para todas tus clientas; los nombres y su dolor se cambian solos.</p>` : ""}`, alCerrar);
    const q = capa.q, reabrir = () => { capa.cerrar(true); conversacion(c, alCerrar); };
    const guardarC = async (cambios, msg) => {
      try { convs[c.id] = await C.guardarConversacion(c.id, cambios); if (msg) flota(msg); return true; }
      catch (err) { errorEn(capa, ".avance", N.traducir(err)); return false; }
    };
    // marcar un paso: si es el primero, la clienta pasa a "Le escribí"
    const marcar = async (id, si) => {
      if (si && !e.marca[id] && !(e.sigue && e.sigue.id === id)) return false; // con candado
      const marca = { ...e.marca }; if (si) marca[id] = marca[id] || hoy(); else delete marca[id];
      const ult = activosG().filter((p) => marca[p.id]).sort((a, b) => (marca[a.id] || "").localeCompare(marca[b.id] || "") || a.orden - b.orden).pop();
      const ok = await guardarC({ pasos: marca, ultimo_paso: ult ? ult.id : null });
      if (ok && si && (c.estado || "nueva") === "nueva") { try { await D.marcarEstado(c.id, "le_escribi"); c.estado = "le_escribi"; } catch (err) {} }
      return ok;
    };
    capa.qa("[data-check]").forEach((i) => (i.onchange = async () => { if (await marcar(i.dataset.check, i.checked)) reabrir(); else i.checked = !i.checked; }));
    capa.qa("[data-wa]").forEach((a) => (a.onclick = () => { if (puede && !e.marca[a.dataset.wa]) marcar(a.dataset.wa, true).then((ok) => ok && reabrir()); }));
    capa.qa("[data-copiar]").forEach((b) => (b.onclick = async () => {
      const texto = C.llenar(guion.find((p) => p.id === b.dataset.copiar).texto, datos);
      try { await navigator.clipboard.writeText(texto); flota("Mensaje copiado"); }
      catch (err) { const t = b.closest(".paso-g").querySelector(".texto-g"); const r = document.createRange(); r.selectNodeContents(t); const s = getSelection(); s.removeAllRanges(); s.addRange(r); flota("Mantén presionado para copiar"); }
    }));
    capa.qa("#volver button").forEach((b) => (b.onclick = () => { volver = b.dataset.v; capa.qa("#volver button").forEach((x) => x.setAttribute("aria-pressed", x === b)); q("#campoFecha").hidden = volver !== "si"; if (volver === "si" && !q("#vel").value) q("#vel").value = D.iso(Date.now() + 3 * 864e5); }));
    if (q("#guardarConv")) q("#guardarConv").onclick = async () => {
      if (volver === "si" && !q("#vel").value) return errorEn(capa, "#campoFecha", "Escoge el día en que le vuelves a hablar.");
      if (await guardarC({ nota: q("#nota").value.trim(), volver: volver || null, volver_el: volver === "si" ? q("#vel").value : null }, "Guardado")) reabrir();
    };
    if (q("#editarGuion")) q("#editarGuion").onclick = () => { capa.cerrar(true); editarGuion(() => conversacion(c, alCerrar)); };
  }

  function editarGuion(alCerrar) {
    const todos = guion.slice().sort((a, b) => a.orden - b.orden);
    const capa = hoja(`
      <div class="ojo">Tu guion</div><h2 style="margin-top:4px">Editar mensajes y preguntas</h2>
      <p class="pista" style="font-size:15px">El orden es el camino para llevarla a la venta. Usa las flechas para moverlos.</p>
      <div class="lista" style="margin-top:14px">${todos.map((p, i) => `<div class="tramo ${p.activo ? "" : "apagado"}"><div style="min-width:0"><b style="font-size:19px">${esc(p.titulo)}</b><small style="display:block;color:var(--suave)">${esc(C.ETAPAS[p.etapa])} · ${p.tipo === "pregunta" ? "Pregunta" : "Mensaje"}${p.activo ? "" : " · oculto"}</small></div>
        <div class="accion">${p.activo ? `<button class="enlace" data-sube="${i}" ${i ? "" : "disabled"} aria-label="Subir">↑</button><button class="enlace" data-baja="${i}" ${i < todos.length - 1 ? "" : "disabled"} aria-label="Bajar">↓</button>` : ""}<button class="enlace" data-editar="${p.id}">Editar</button><button class="enlace" data-activo="${p.id}">${p.activo ? "Ocultar" : "Mostrar"}</button></div></div>`).join("")}</div>
      <button class="btn ancho" id="nuevoPaso" style="margin-top:18px">+ Agregar un paso</button>`, alCerrar);
    const reabrir = async (msg) => { await cargarConv(); capa.cerrar(true); if (msg) flota(msg); editarGuion(alCerrar); };
    const mover = async (i, j) => {
      const l = todos.slice(); [l[i], l[j]] = [l[j], l[i]];
      try { for (const [k, p] of l.entries()) if (p.orden !== (k + 1) * 10) await C.guardarPaso(p.id, { orden: (k + 1) * 10 }); await reabrir(); }
      catch (err) { errorEn(capa, ".lista", N.traducir(err)); }
    };
    capa.qa("[data-sube]").forEach((b) => (b.onclick = () => mover(+b.dataset.sube, +b.dataset.sube - 1)));
    capa.qa("[data-baja]").forEach((b) => (b.onclick = () => mover(+b.dataset.baja, +b.dataset.baja + 1)));
    capa.qa("[data-activo]").forEach((b) => (b.onclick = async () => { const p = guion.find((x) => x.id === b.dataset.activo); try { await C.guardarPaso(p.id, { activo: !p.activo }); await reabrir(p.activo ? "Paso oculto" : "Paso visible"); } catch (err) { errorEn(capa, ".lista", N.traducir(err)); } }));
    capa.qa("[data-editar]").forEach((b) => (b.onclick = () => { capa.cerrar(true); fichaPaso(guion.find((x) => x.id === b.dataset.editar), () => editarGuion(alCerrar)); }));
    capa.q("#nuevoPaso").onclick = () => { capa.cerrar(true); fichaPaso(null, () => editarGuion(alCerrar)); };
  }

  function fichaPaso(p, alCerrar) {
    const capa = hoja(`
      <div class="ojo">${p ? "Editar paso" : "Paso nuevo"}</div><h2 style="margin-top:4px">${p ? esc(p.titulo) : "Agregar un paso"}</h2>
      <div class="form-grid" style="margin-top:16px">
        <div class="campo todo"><label for="gt">Título (solo lo ves tú)</label><input id="gt" maxlength="80" value="${esc(p ? p.titulo : "")}" placeholder="Ej.: Preguntar por su rutina"></div>
        <div class="campo"><label for="ge">Etapa</label><select id="ge">${Object.entries(C.ETAPAS).map(([k, t]) => `<option value="${k}" ${(p ? p.etapa : "conocer") === k ? "selected" : ""}>${t}</option>`).join("")}</select></div>
        <div class="campo"><label for="gy">Tipo</label><select id="gy"><option value="mensaje">Mensaje</option><option value="pregunta" ${p && p.tipo === "pregunta" ? "selected" : ""}>Pregunta</option></select></div>
        <div class="campo todo"><label for="gx">Lo que le escribes</label><textarea id="gx" class="nota-g" rows="5" maxlength="1000">${esc(p ? p.texto : "")}</textarea>
          <span class="ayuda">Toca para poner sus datos: ${["nombre", "dolor", "paquete", "tarea"].map((k) => `<button class="chip-g" data-pon="${k}">{${k}}</button>`).join(" ")}</span></div>
      </div>
      <button class="btn ancho" id="gp">${p ? "Guardar paso" : "Agregar paso"}</button>`, alCerrar);
    const q = capa.q;
    capa.qa("[data-pon]").forEach((b) => (b.onclick = () => { const t = q("#gx"), k = `{${b.dataset.pon}}`, a = t.selectionStart ?? t.value.length; t.value = t.value.slice(0, a) + k + t.value.slice(t.selectionEnd ?? a); t.focus(); t.selectionStart = t.selectionEnd = a + k.length; }));
    q("#gp").onclick = async () => {
      const datos = { titulo: q("#gt").value, etapa: q("#ge").value, tipo: q("#gy").value, texto: q("#gx").value };
      if (!datos.titulo.trim()) return errorEn(capa, "#gp", "Ponle un título.");
      if (!datos.texto.trim()) return errorEn(capa, "#gp", "Escribe el mensaje o la pregunta.");
      if (!p) datos.orden = (Math.max(0, ...guion.map((x) => x.orden)) + 10);
      try { await C.guardarPaso(p ? p.id : null, datos); await cargarConv(); capa.cerrar(); flota(p ? "Paso guardado" : "Paso agregado"); }
      catch (err) { errorEn(capa, "#gp", N.traducir(err)); }
    };
  }

  // =====================================================================
  // PEDIDOS
  // =====================================================================
  function vPedidos() {
    const mes = hoy().slice(0, 7), vendido = pedidos.filter((p) => p.estado !== "cancelado" && (p.fecha || "").startsWith(mes)).reduce((s, p) => s + p.total, 0);
    const bajo = stockBajo().length, debe = porCobrar();
    $("vista").innerHTML = `
      <div class="resumen cuatro">
        <div><b class="plata">${plata(vendido)}</b><span>Vendido este mes</span></div>
        <button data-ir="cobros" class="${debe ? "alerta" : ""}"><b class="plata">${plata(debe)}</b><span>Te deben</span></button>
        <button data-f="abiertos" aria-pressed="${f.ped === "abiertos"}"><b>${abiertos().length}</b><span>Por entregar</span></button>
        <button data-ir="stock" class="${bajo ? "alerta" : ""}"><b>${bajo}</b><span>Con poco stock</span></button>
      </div>
      ${puede ? `<div class="accion"><button class="btn" id="nuevo">+ Anotar pedido</button></div>` : ""}
      <div class="filtros" role="group" aria-label="Filtrar pedidos">${[["abiertos", "Por entregar"], ["entregado", "Entregados"], ["debe", "Con saldo"], ["cancelado", "Cancelados"], ["todos", "Todos"]].map(([k, t]) => `<button data-f="${k}" aria-pressed="${f.ped === k}">${t}</button>`).join("")}</div>
      <input class="buscar" id="buscar" type="search" placeholder="Buscar por clienta o número de pedido" value="${esc(f.pedTexto)}" aria-label="Buscar pedidos">
      <div class="conteo" id="conteo"></div>
      <div class="lista" id="lista"></div>`;
    app.querySelectorAll("[data-f]").forEach((b) => (b.onclick = () => { f.ped = b.dataset.f; pintar(); }));
    app.querySelectorAll("[data-ir]").forEach((b) => (b.onclick = () => { tab = b.dataset.ir; guardar("raiz_tab", tab); pintar(); }));
    if ($("nuevo")) $("nuevo").onclick = () => nuevoPedido();
    $("buscar").oninput = (e) => { f.pedTexto = e.target.value; listaPedidos(); };
    listaPedidos();
  }
  function listaPedidos() {
    const t = f.pedTexto.toLowerCase().trim().replace(/^#/, "");
    const filtro = { abiertos: (p) => p.estado === "pendiente" || p.estado === "listo", entregado: (p) => p.estado === "entregado", debe: (p) => N.saldo(p) > 0, cancelado: (p) => p.estado === "cancelado", todos: () => true }[f.ped];
    const l = pedidos.filter(filtro).filter((p) => !t || p.cliente_nombre.toLowerCase().includes(t) || String(p.numero) === t)
      .sort((a, b) => (b.fecha || "").localeCompare(a.fecha || "") || (b.numero || 0) - (a.numero || 0));
    $("conteo").innerHTML = pedidos.length ? `<span>${l.length === 1 ? "1 pedido" : l.length + " pedidos"}</span>${f.ped !== "todos" || t ? `<button id="quitar">Ver todos</button>` : ""}` : "";
    if ($("quitar")) $("quitar").onclick = () => { f.ped = "todos"; f.pedTexto = ""; pintar(); };
    if (!pedidos.length) { $("lista").innerHTML = `<div class="vacio"><b>Todavía no has anotado pedidos</b>${puede ? "Toca «Anotar pedido» cada vez que vendas. De ahí salen tus cobros, tu stock y tus mejores clientas." : "Cuando Mariana anote ventas, aparecen aquí."}</div>`; return; }
    if (!l.length) { $("lista").innerHTML = `<div class="vacio"><b>Ninguno aquí</b>${f.ped === "abiertos" ? "No tienes pedidos por entregar." : "Prueba con otro filtro."}</div>`; return; }
    $("lista").innerHTML = l.map((p) => {
      const n = (p.pedido_items || []).reduce((s, i) => s + i.cantidad, 0), s = N.saldo(p);
      return `<button class="fila sin-ini" data-id="${esc(p.id)}">
        <span><b>#${p.numero} · ${esc(p.cliente_nombre)}</b><small>${fechaDia(p.fecha)} · ${n === 1 ? "1 producto" : n + " productos"} · ${ENTREGA[p.entrega] || ""}${p.descuento_pct ? ` · ${p.descuento_pct}% menos` : ""}</small>${s ? `<small class="debe">Debe ${plata(s)}${vencido(p) ? " · ya venció" : p.vence ? " · paga antes del " + fechaDia(p.vence) : ""}</small>` : ""}</span>
        <span class="der"><b>${plata(p.total)}</b><span class="pill ${p.estado}">${EST_PED[p.estado]}</span></span>
      </button>`;
    }).join("");
    $("lista").querySelectorAll(".fila").forEach((b) => (b.onclick = () => detallePedido(b.dataset.id)));
  }

  function detallePedido(id, alCerrar) {
    const p = pedidos.find((x) => x.id === id); if (!p) return;
    const pagado = N.pagado(p), saldo = N.saldo(p), cancel = p.estado === "cancelado";
    const nombre = sinEjemplo(p.cliente_nombre).split(" ")[0];
    const msgListo = `Hola ${nombre}, soy Mariana. Tu pedido ya está listo` + (p.entrega === "recoge" ? ", ¿cuándo pasas por él?" : p.entrega === "envio" ? " y sale hoy por envío." : ", ¿te queda bien que te lo lleve hoy?") + (saldo ? ` El saldo es de ${plata(saldo)}.` : "");
    const msgSaldo = `Hola ${nombre}, soy Mariana. Te escribo con cariño por el saldo de tu pedido #${p.numero}: quedan ${plata(saldo)}. ¿Cuándo te queda bien abonarlo? Gracias por tu confianza.`;
    const capa = hoja(`
      <div class="ojo">Pedido #${p.numero} · ${fechaDia(p.fecha)}</div>
      <h2 style="margin-top:4px">${esc(p.cliente_nombre)}</h2>
      <p class="sub" style="margin:2px 0 0;font-size:15px">${p.cliente_whatsapp ? "+57 " + esc(p.cliente_whatsapp) + " · " : ""}${ENTREGA[p.entrega]}${p.direccion ? " · " + esc(p.direccion) : ""}${p.fecha_entrega ? " · entregar el " + fechaDia(p.fecha_entrega) : ""}</p>
      ${cancel ? `<div class="aviso-caja"><b>Pedido cancelado</b><p>El stock de sus productos ya volvió al inventario.</p></div>`
        : `<div class="segmentos" id="seg">${["pendiente", "listo", "entregado"].map((k) => `<button data-e="${k}" aria-pressed="${p.estado === k}" ${puede ? "" : "disabled"}>${EST_PED[k]}</button>`).join("")}</div>`}
      ${(p.estado === "pendiente" || p.estado === "listo") && p.cliente_whatsapp ? `<a class="btn ancho wa" href="${wa(p.cliente_whatsapp, msgListo)}" target="_blank" rel="noopener">Avisarle por WhatsApp que está listo</a>` : ""}
      <h3>Lo que llevó</h3>
      <table class="cuenta">
        ${(p.pedido_items || []).map((i) => `<tr><td>${esc(i.nombre)}<small>${i.cantidad} × ${plata(i.precio)}</small></td><td>${plata(i.cantidad * i.precio)}</td></tr>`).join("")}
        ${p.descuento ? `<tr class="suma"><td>Subtotal</td><td>${plata(p.subtotal)}</td></tr><tr class="suma"><td>Descuento ${p.descuento_pct}%</td><td>− ${plata(p.descuento)}</td></tr>` : ""}
        <tr class="total"><td>Total</td><td>${plata(p.total)}</td></tr>
        <tr class="suma"><td>Pagado</td><td>${plata(pagado)}</td></tr>
        ${!cancel ? `<tr class="saldo"><td>${saldo ? "Te debe" : "Está pago"}</td><td class="${saldo ? "debe" : ""}">${saldo ? plata(saldo) : "✓"}</td></tr>` : ""}
      </table>
      ${p.vence && saldo ? `<p class="pista ${vencido(p) ? "debe" : ""}">${vencido(p) ? "El plazo para pagar venció el " : "Quedó de pagar antes del "}${fechaDia(p.vence)}.</p>` : ""}
      ${!cancel && saldo && puede ? `<h3>Anotar un abono</h3>
        <div class="form-grid">
          <div class="campo"><label for="ab">Cuánto abonó</label><div class="plata-in"><input id="ab" inputmode="numeric" placeholder="0"></div></div>
          <div class="campo"><label for="me">Cómo pagó</label><select id="me">${Object.entries(METODO).map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}</select></div>
        </div>
        <div class="accion" style="margin-top:0"><button class="btn" id="abonar">Anotar abono</button><button class="btn borde" id="todo">Pagó todo (${plata(saldo)})</button></div>` : ""}
      ${!cancel && saldo && p.cliente_whatsapp ? `<a class="btn ancho borde" style="margin-top:12px" href="${wa(p.cliente_whatsapp, msgSaldo)}" target="_blank" rel="noopener">Recordarle el saldo por WhatsApp</a>` : ""}
      ${(p.pagos || []).length ? `<h3>Pagos</h3>${p.pagos.slice().sort((a, b) => a.creado.localeCompare(b.creado)).map((g) => `<div class="pago-linea ${g.anulado ? "anulado" : ""}"><span>${fechaTs(g.creado)} · ${METODO[g.metodo] || g.metodo}${g.anulado ? " · anulado" : ""}</span><span>${plata(g.monto)} ${!g.anulado && puede && !cancel ? `<button data-anular="${g.id}">Anular</button>` : ""}</span></div>`).join("")}` : ""}
      ${p.notas ? `<h3>Notas</h3><p style="margin:6px 0 0">${esc(p.notas)}</p>` : ""}
      ${puede && !cancel ? `<button class="btn claro ancho" id="abrirDatos" style="margin-top:22px">Editar entrega, dirección o plazo</button>
        <div id="datos" hidden><h3>Datos de entrega y cobro</h3>
        <div class="form-grid">
          <div class="campo"><label for="en">Entrega</label><select id="en">${Object.entries(ENTREGA).map(([k, t]) => `<option value="${k}" ${p.entrega === k ? "selected" : ""}>${t}</option>`).join("")}</select></div>
          <div class="campo"><label for="fe">Fecha de entrega</label><input id="fe" type="date" value="${esc(p.fecha_entrega || "")}"></div>
          <div class="campo todo"><label for="di">Dirección</label><input id="di" value="${esc(p.direccion || "")}" maxlength="200"></div>
          <div class="campo"><label for="ve">Paga antes del</label><input id="ve" type="date" value="${esc(p.vence || "")}"></div>
          <div class="campo"><label for="wh">WhatsApp</label><input id="wh" inputmode="tel" value="${esc(p.cliente_whatsapp || "")}" maxlength="20"></div>
          <div class="campo todo"><label for="no">Notas</label><input id="no" value="${esc(p.notas || "")}" maxlength="400"></div>
        </div>
        <button class="btn ancho" id="guardarDatos">Guardar cambios</button></div>
        <button class="btn borde ancho" id="cancelar" style="margin-top:22px;color:var(--rojo)">Cancelar este pedido</button>` : ""}`, alCerrar);

    const volver = async (msg) => { await cargarNegocio(); capa.cerrar(true); if (msg) flota(msg); detallePedido(id, alCerrar); };
    capa.qa("#seg button").forEach((b) => (b.onclick = async () => {
      try { await N.cambiarEstadoPedido(id, b.dataset.e); await volver(b.dataset.e === "entregado" ? "Marcado como entregado" : ""); } catch (e) { errorEn(capa, ".segmentos", N.traducir(e)); }
    }));
    const abonar = async (monto) => {
      try { await N.registrarPago(id, monto, capa.q("#me").value); await volver("Abono anotado: " + plata(monto)); } catch (e) { errorEn(capa, "#abonar", N.traducir(e)); }
    };
    if (capa.q("#abonar")) {
      capa.q("#abonar").onclick = () => { const v = +String(capa.q("#ab").value).replace(/\D/g, ""); v > 0 ? abonar(v) : errorEn(capa, "#abonar", "Escribe cuánto abonó."); };
      capa.q("#todo").onclick = () => abonar(saldo);
    }
    capa.qa("[data-anular]").forEach((b) => conConfirmar(capa, b, "¿Anular este pago? Queda anotado como anulado y el saldo vuelve a subir.", "Sí, anular", async () => {
      try { await N.anularPago(+b.dataset.anular); await volver("Pago anulado"); } catch (e) { errorEn(capa, ".cuenta", N.traducir(e)); }
    }));
    if (capa.q("#abrirDatos")) capa.q("#abrirDatos").onclick = () => { capa.q("#datos").hidden = false; capa.q("#abrirDatos").hidden = true; capa.q("#en").focus(); };
    if (capa.q("#guardarDatos")) capa.q("#guardarDatos").onclick = async () => {
      try { await N.editarPedido(id, { entrega: capa.q("#en").value, fecha_entrega: capa.q("#fe").value, direccion: capa.q("#di").value.trim(), vence: capa.q("#ve").value, cliente_whatsapp: capa.q("#wh").value, notas: capa.q("#no").value.trim() }); await volver("Cambios guardados"); }
      catch (e) { errorEn(capa, "#guardarDatos", N.traducir(e)); }
    };
    if (capa.q("#cancelar")) conConfirmar(capa, capa.q("#cancelar"), "¿Cancelar el pedido? Sus productos vuelven al stock." + (pagado ? ` Ya pagó ${plata(pagado)}: si le devuelves la plata, anula esos pagos.` : ""), "Sí, cancelar", async () => {
      try { await N.cancelarPedido(id, ""); await volver("Pedido cancelado"); } catch (e) { errorEn(capa, "#cancelar", N.traducir(e)); }
    });
  }

  function nuevoPedido(pre = {}) {
    const activos = productos.filter((p) => p.activo);
    if (!activos.length) { flota("Primero agrega tus productos en Stock."); tab = "stock"; guardar("raiz_tab", tab); return pintar(); }
    const cant = {}, precio = {};
    // nombres para sugerir: clientas del test y de pedidos anteriores
    const conocidas = new Map();
    todas.forEach((c) => c.nombre && conocidas.set(c.nombre, { whatsapp: c.whatsapp, respuesta_id: c.id }));
    pedidos.forEach((p) => !conocidas.has(p.cliente_nombre) && conocidas.set(p.cliente_nombre, { whatsapp: p.cliente_whatsapp, respuesta_id: p.respuesta_id }));
    let respuesta_id = pre.respuesta_id || null;
    const capa = hoja(`
      <div class="ojo">Nuevo pedido</div><h2 style="margin-top:4px">Anotar una venta</h2>
      <div class="form-grid" style="margin-top:16px">
        <div class="campo"><label for="cn">Clienta</label><input id="cn" list="conocidas" autocomplete="off" maxlength="80" value="${esc(pre.cliente_nombre || "")}" placeholder="Nombre"></div>
        <div class="campo"><label for="cw">WhatsApp</label><input id="cw" inputmode="tel" maxlength="20" value="${esc(pre.cliente_whatsapp || "")}" placeholder="300 000 0000"></div>
      </div>
      <datalist id="conocidas">${[...conocidas.keys()].map((n) => `<option value="${esc(n)}">`).join("")}</datalist>
      <h3 style="margin-top:6px">Productos</h3>
      <input class="buscar" id="bp" type="search" placeholder="Buscar producto" aria-label="Buscar producto">
      <div class="prods" id="prods"></div>
      <div id="totales"></div>
      <h3>Entrega</h3>
      <div class="form-grid" style="margin-top:10px">
        <div class="campo"><label for="fv">Fecha de la venta</label><input id="fv" type="date" value="${hoy()}"></div>
        <div class="campo"><label for="en">Entrega</label><select id="en">${Object.entries(ENTREGA).map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}</select></div>
        <div class="campo todo"><label for="di">Dirección</label><input id="di" maxlength="200" placeholder="Si es a domicilio o envío"></div>
        <div class="campo"><label for="fe">Fecha de entrega</label><input id="fe" type="date"></div>
        <div class="campo"><label for="no">Notas</label><input id="no" maxlength="400" placeholder="Opcional"></div>
      </div>
      <h3>Pago</h3>
      <div class="form-grid" style="margin-top:10px">
        <div class="campo"><label for="ab">Cuánto pagó hoy</label><div class="plata-in"><input id="ab" inputmode="numeric" placeholder="0 si es fiado"></div></div>
        <div class="campo"><label for="me">Cómo pagó</label><select id="me">${Object.entries(METODO).map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}</select></div>
        <div class="campo todo" id="campoVence"><label for="ve">Si queda debiendo, paga antes del</label><input id="ve" type="date"><span class="ayuda">Opcional. Sirve para recordarle a tiempo.</span></div>
      </div>
      <button class="btn ancho" id="guardarPedido" style="margin-top:6px">Guardar pedido</button>`);
    const q = capa.q;
    const pintarProds = () => {
      const t = q("#bp").value.toLowerCase().trim();
      const l = activos.filter((p) => !t || p.nombre.toLowerCase().includes(t) || cant[p.id]);
      q("#prods").innerHTML = l.map((p) => { const n = cant[p.id] || 0, sinPrecio = p.precio == null;
        return `<div class="prod ${n ? "elegido" : ""}"><div><b>${esc(p.nombre)}</b>
          <small>${sinPrecio ? "Sin precio" : plata(p.precio)} · ${p.stock <= 0 ? "" : "quedan " + p.stock}</small>${n > p.stock ? `<small class="ojo-stock"> ${p.stock <= 0 ? "Sin stock" : "Solo quedan " + p.stock}: anótalo igual y recuenta después</small>` : p.stock <= 0 ? `<small class="ojo-stock">Sin stock</small>` : ""}
          ${n && sinPrecio ? `<div class="plata-in precio-in"><input data-precio="${p.id}" inputmode="numeric" placeholder="Precio" value="${precio[p.id] || ""}" aria-label="Precio de ${esc(p.nombre)}"></div>` : ""}</div>
          <div class="paso-n"><button data-menos="${p.id}" aria-label="Uno menos">−</button><span>${n}</span><button data-mas="${p.id}" aria-label="Uno más">+</button></div></div>`; }).join("") || `<p class="pista">No hay productos con ese nombre.</p>`;
      q("#prods").querySelectorAll("[data-mas]").forEach((b) => (b.onclick = () => { cant[b.dataset.mas] = Math.min(999, (cant[b.dataset.mas] || 0) + 1); pintarProds(); }));
      q("#prods").querySelectorAll("[data-menos]").forEach((b) => (b.onclick = () => { cant[b.dataset.menos] = Math.max(0, (cant[b.dataset.menos] || 0) - 1); if (!cant[b.dataset.menos]) delete cant[b.dataset.menos]; pintarProds(); }));
      q("#prods").querySelectorAll("[data-precio]").forEach((i) => (i.oninput = () => { precio[i.dataset.precio] = i.value.replace(/\D/g, ""); pintarTotales(); }));
      pintarTotales();
    };
    let sinDesc = false;
    const pintarTotales = () => {
      const sub = Object.entries(cant).reduce((s, [id, n]) => { const p = activos.find((x) => x.id === id); return s + n * (p.precio != null ? p.precio : +precio[id] || 0); }, 0);
      const tr = sinDesc ? null : N.tramo(descuentos, sub), d = tr ? Math.floor((sub * tr.porcentaje) / 100) : 0, total = sub - d;
      const prox = descuentos.filter((x) => x.activo && x.desde > sub).sort((a, b) => a.desde - b.desde)[0];
      q("#totales").innerHTML = `
        <table class="cuenta">${d || sinDesc ? `<tr class="suma"><td>Subtotal</td><td>${plata(sub)}</td></tr>` : ""}${d ? `<tr class="suma"><td>Descuento ${tr.porcentaje}% (desde ${plata(tr.desde)})</td><td>− ${plata(d)}</td></tr>` : ""}<tr class="total"><td>Total</td><td>${plata(total)}</td></tr></table>
        ${prox && sub > 0 && !sinDesc ? `<p class="pista">Si suma ${plata(prox.desde - sub)} más, le toca ${prox.porcentaje}% de descuento.</p>` : ""}
        ${tr || sinDesc ? `<label class="marcar"><input type="checkbox" id="sd" ${sinDesc ? "checked" : ""}> Esta vez sin descuento</label>` : ""}`;
      if (q("#sd")) q("#sd").onchange = (e) => { sinDesc = e.target.checked; pintarTotales(); };
      q("#guardarPedido").textContent = total ? "Guardar pedido · " + plata(total) : "Guardar pedido";
      return total;
    };
    q("#bp").oninput = pintarProds;
    q("#guardarPedido").onclick = guardarPedido;
    q("#cn").oninput = () => { const c = conocidas.get(q("#cn").value); respuesta_id = c ? c.respuesta_id : null; if (c && c.whatsapp && !q("#cw").value) q("#cw").value = c.whatsapp; };
    async function guardarPedido() {
      const items = Object.entries(cant).map(([id, n]) => { const p = activos.find((x) => x.id === id); return { producto_id: id, cantidad: n, ...(p.precio == null ? { precio: +precio[id] || null } : {}) }; });
      if (!q("#cn").value.trim()) return errorEn(capa, "#cn", "Escribe el nombre de la clienta.");
      if (!items.length) return errorEn(capa, "#prods", "Agrega al menos un producto con el botón +.");
      if (items.some((i) => "precio" in i && !(i.precio > 0))) return errorEn(capa, "#prods", "Ponle precio a los productos que no tienen.");
      const b = q("#guardarPedido"); b.disabled = true;
      try {
        const r = await N.crearPedido({ cliente_nombre: q("#cn").value.trim(), cliente_whatsapp: q("#cw").value, respuesta_id, items, sin_descuento: sinDesc,
          fecha: q("#fv").value || hoy(), entrega: q("#en").value, direccion: q("#di").value.trim(), fecha_entrega: q("#fe").value, notas: q("#no").value.trim(),
          abono: +String(q("#ab").value).replace(/\D/g, "") || 0, metodo: q("#me").value, vence: q("#ve").value });
        if (respuesta_id) { const c = todas.find((x) => x.id === respuesta_id); if (c) c.estado = "compro"; }
        capa.cerrar(true); tab = "pedidos"; guardar("raiz_tab", tab); f.ped = "todos"; await recargar(); flota(`Pedido #${r.numero} anotado`);
      } catch (e) { b.disabled = false; errorEn(capa, "#guardarPedido", N.traducir(e)); }
    }
    pintarProds();
  }

  // =====================================================================
  // COBROS (fiado)
  // =====================================================================
  function vCobros() {
    const cs = N.porClienta(pedidos).filter((c) => c.saldo > 0)
      .sort((a, b) => (+(b.vence && b.vence < hoy()) - +(a.vence && a.vence < hoy())) || b.saldo - a.saldo);
    const total = cs.reduce((s, c) => s + c.saldo, 0), vencidas = cs.filter((c) => c.vence && c.vence < hoy()).length;
    $("vista").innerHTML = `
      <div class="resumen">
        <div class="${total ? "alerta" : ""}"><b class="plata">${plata(total)}</b><span>Te deben en total</span></div>
        <div><b>${cs.length}</b><span>${cs.length === 1 ? "Clienta debe" : "Clientas deben"}</span></div>
        <div class="${vencidas ? "alerta" : ""}"><b>${vencidas}</b><span>Ya pasó su plazo</span></div>
      </div>
      <p class="pista">Primero salen las que ya pasaron su plazo y luego las que más deben. Toca una para ver sus pedidos y anotar abonos.</p>
      <div class="lista" id="lista"></div>`;
    if (!cs.length) { $("lista").innerHTML = `<div class="vacio"><b>Nadie te debe</b>${pedidos.length ? "Todos tus pedidos están pagos." : "Cuando anotes un pedido fiado, aquí ves cuánto te deben."}</div>`; return; }
    $("lista").innerHTML = cs.map((c, i) => `<button class="fila" data-i="${i}">
        <span class="ini">${esc(c.nombre.trim()[0] || "?")}</span>
        <span><b>${esc(c.nombre)}</b><small>${c.conSaldo.length === 1 ? "1 pedido con saldo" : c.conSaldo.length + " pedidos con saldo"}${c.vence ? (c.vence < hoy() ? ` · <span class="debe">venció el ${fechaDia(c.vence)}</span>` : " · paga antes del " + fechaDia(c.vence)) : ""}</small></span>
        <span class="der"><b class="debe">${plata(c.saldo)}</b>${c.vence && c.vence < hoy() ? `<span class="pill vencido">Vencido</span>` : ""}</span></button>`).join("");
    $("lista").querySelectorAll(".fila").forEach((b) => (b.onclick = () => detalleDeuda(cs[+b.dataset.i])));
  }
  function detalleDeuda(c) {
    const nombre = sinEjemplo(c.nombre).split(" ")[0];
    const msg = `Hola ${nombre}, soy Mariana. Te escribo con cariño por el saldo pendiente: ${c.conSaldo.length === 1 ? `de tu pedido #${c.conSaldo[0].numero} quedan` : "en total quedan"} ${plata(c.saldo)}. ¿Cuándo te queda bien abonarlo? Gracias por tu confianza.`;
    const capa = hoja(`
      <div class="ojo">Lo que te debe</div><h2 style="margin-top:4px">${esc(c.nombre)}</h2>
      <p style="font-family:var(--titulo);font-size:34px;color:var(--rojo);margin:6px 0 0">${plata(c.saldo)}</p>
      ${c.whatsapp ? `<a class="btn ancho wa" style="margin-top:12px" href="${wa(c.whatsapp, msg)}" target="_blank" rel="noopener">Recordarle por WhatsApp</a>` : `<p class="pista">No tiene WhatsApp anotado. Agrégalo en el pedido para poder escribirle.</p>`}
      <h3>Pedidos con saldo</h3>
      <div class="lista">${c.conSaldo.map((p) => `<button class="fila sin-ini" data-id="${esc(p.id)}"><span><b>#${p.numero} · ${fechaDia(p.fecha)}</b><small>Total ${plata(p.total)} · pagado ${plata(N.pagado(p))}${p.vence ? " · paga antes del " + fechaDia(p.vence) : ""}</small></span><span class="der"><b class="debe">${plata(N.saldo(p))}</b><small>${puede ? "Abonar ›" : "Ver ›"}</small></span></button>`).join("")}</div>`);
    capa.qa("[data-id]").forEach((b) => (b.onclick = () => { capa.cerrar(true); detallePedido(b.dataset.id); }));
  }

  // =====================================================================
  // STOCK
  // =====================================================================
  function vStock() {
    const bajo = stockBajo();
    const filtro = { todos: (p) => p.activo, poco: (p) => p.activo && p.stock <= p.minimo, accesorio: (p) => p.activo && p.categoria === "accesorio", inactivos: (p) => !p.activo }[f.stock];
    const l = productos.filter(filtro).sort((a, b) => (+(b.stock <= b.minimo) - +(a.stock <= a.minimo)) || a.nombre.localeCompare(b.nombre, "es"));
    const unidades = productos.filter((p) => p.activo).reduce((s, p) => s + Math.max(0, p.stock), 0);
    const valor = productos.filter((p) => p.activo && p.precio != null).reduce((s, p) => s + Math.max(0, p.stock) * p.precio, 0);
    $("vista").innerHTML = `
      <div class="resumen">
        <div><b>${unidades}</b><span>Unidades</span></div>
        <div><b class="plata">${plata(valor)}</b><span>Valen a precio de venta</span></div>
        <button data-f="poco" class="${bajo.length ? "alerta" : ""}" aria-pressed="${f.stock === "poco"}"><b>${bajo.length}</b><span>Con poco stock</span></button>
      </div>
      ${bajo.length ? `<div class="aviso-caja"><b>${bajo.length === 1 ? "1 producto está por acabarse" : bajo.length + " productos están por acabarse"}</b><p>${bajo.slice(0, 6).map((p) => `${esc(p.nombre)} (${p.stock <= 0 ? "agotado" : "quedan " + p.stock})`).join(" · ")}${bajo.length > 6 ? " · …" : ""}</p></div>` : ""}
      ${productos.some((p) => p.activo && p.precio == null) ? `<div class="aviso-caja" style="border-left-color:var(--morado)"><b>Hay productos sin precio</b><p>Tócalos para ponerles precio. Así el pedido calcula el total solo.</p></div>` : ""}
      ${puede ? `<div class="accion"><button class="btn" id="nuevoProd">+ Producto nuevo</button></div>` : ""}
      <div class="filtros" role="group" aria-label="Filtrar productos">${[["todos", "Todos"], ["poco", "Poco stock"], ["accesorio", "Accesorios"], ["inactivos", "Ya no los vendo"]].map(([k, t]) => `<button data-f="${k}" aria-pressed="${f.stock === k}">${t}</button>`).join("")}</div>
      <div class="lista" id="lista"></div>`;
    app.querySelectorAll("[data-f]").forEach((b) => (b.onclick = () => { f.stock = f.stock === b.dataset.f && b.dataset.f !== "todos" ? "todos" : b.dataset.f; pintar(); }));
    if ($("nuevoProd")) $("nuevoProd").onclick = () => fichaProducto(null);
    if (!productos.length) { $("lista").innerHTML = `<div class="vacio"><b>No hay productos todavía</b>Agrega tus productos para llevar el stock.</div>`; return; }
    $("lista").innerHTML = l.length ? l.map((p) => {
      const est = !p.activo ? ["inactivo", "Ya no lo vendo"] : p.stock < 0 ? ["agotado", "Recontar"] : p.stock === 0 ? ["agotado", "Agotado"] : p.stock <= p.minimo ? ["poco", "Poco"] : ["bien", "Bien"];
      return `<button class="fila sin-ini" data-id="${esc(p.id)}"><span><b>${esc(p.nombre)}</b><small>${p.precio == null ? '<span class="debe">Sin precio</span>' : plata(p.precio)} · avisa con ${p.minimo} o menos</small></span>
        <span class="der"><b>${p.stock}</b><span class="pill ${est[0]}">${est[1]}</span></span></button>`;
    }).join("") : `<div class="vacio"><b>Ninguno aquí</b>${f.stock === "poco" ? "Todo tu stock está bien." : "Prueba con otro filtro."}</div>`;
    $("lista").querySelectorAll(".fila").forEach((b) => (b.onclick = () => fichaProducto(productos.find((p) => p.id === b.dataset.id))));
  }
  function fichaProducto(p) {
    const nuevo = !p, ro = !puede;
    const capa = hoja(`
      <div class="ojo">${nuevo ? "Producto nuevo" : p.categoria === "accesorio" ? "Accesorio" : "Producto"}</div>
      <h2 style="margin-top:4px">${nuevo ? "Agregar producto" : esc(p.nombre)}</h2>
      ${nuevo ? "" : `<p style="font-family:var(--titulo);font-size:44px;color:var(--profundo);margin:6px 0 0;line-height:1">${p.stock} <span style="font-size:20px;color:var(--suave)">${p.stock === 1 ? "unidad" : "unidades"}</span></p>`}
      ${!nuevo && !ro ? `<h3>Mover stock</h3>
        <div class="form-grid" style="margin-top:10px">
          <div class="campo"><label for="en">Entró mercancía</label><input id="en" inputmode="numeric" placeholder="¿Cuántas llegaron?"></div>
          <div class="campo"><label for="rc">O recontar: tengo</label><input id="rc" inputmode="numeric" placeholder="${p.stock}"></div>
          <div class="campo todo"><label for="nt">Nota (opcional)</label><input id="nt" maxlength="200" placeholder="Ej.: pedido al proveedor, se dañó una"></div>
        </div>
        <button class="btn ancho" id="mover">Guardar stock</button>
        <p class="pista">Cada venta lo baja sola y cada pedido cancelado lo devuelve.</p>` : ""}
      <h3>${nuevo ? "Datos" : "Datos del producto"}</h3>
      <div class="form-grid" style="margin-top:10px">
        <div class="campo todo"><label for="pn">Nombre</label><input id="pn" maxlength="80" value="${esc(p ? p.nombre : "")}" ${ro ? "disabled" : ""}></div>
        <div class="campo"><label for="pp">Precio de venta</label><div class="plata-in"><input id="pp" inputmode="numeric" value="${p && p.precio != null ? p.precio : ""}" placeholder="Sin precio" ${ro ? "disabled" : ""}></div></div>
        <div class="campo"><label for="pm">Avisar cuando queden</label><input id="pm" inputmode="numeric" value="${p ? p.minimo : 3}" ${ro ? "disabled" : ""}></div>
        <div class="campo todo"><label for="pc">Tipo</label><select id="pc" ${ro ? "disabled" : ""}><option value="producto">Producto</option><option value="accesorio" ${p && p.categoria === "accesorio" ? "selected" : ""}>Accesorio</option></select></div>
      </div>
      ${ro ? "" : `<button class="btn claro ancho" id="guardarProd">${nuevo ? "Agregar producto" : "Guardar datos"}</button>
      ${nuevo ? `<p class="pista">Empieza en 0 unidades. Luego anota cuántas tienes con «Entró mercancía».</p>` : `<button class="btn borde ancho" id="activo" style="margin-top:18px">${p.activo ? "Ya no lo vendo (ocultar)" : "Volver a venderlo"}</button>`}`}`);
    const q = capa.q, num = (s) => String(s).replace(/\D/g, "");
    if (q("#mover")) q("#mover").onclick = async () => {
      const en = num(q("#en").value), rc = num(q("#rc").value), nota = q("#nt").value.trim();
      try {
        if (en) await N.ajustarStock(p.id, +en, "entrada", nota);
        else if (rc !== "") { const d = +rc - p.stock; if (!d) return errorEn(capa, "#mover", "Ese número es el que ya tienes."); await N.ajustarStock(p.id, d, "ajuste", nota || "Recuento"); }
        else return errorEn(capa, "#mover", "Escribe cuántas llegaron o cuántas tienes.");
        await cargarNegocio(); capa.cerrar(true); flota("Stock guardado"); fichaProducto(productos.find((x) => x.id === p.id));
      } catch (e) { errorEn(capa, "#mover", N.traducir(e)); }
    };
    if (q("#guardarProd")) q("#guardarProd").onclick = async () => {
      const datos = { nombre: q("#pn").value.trim(), precio: num(q("#pp").value), minimo: +num(q("#pm").value) || 0, categoria: q("#pc").value };
      if (!datos.nombre) return errorEn(capa, "#guardarProd", "Escribe el nombre.");
      try { nuevo ? await N.crearProducto(datos) : await N.editarProducto(p.id, datos); capa.cerrar(true); await recargar(); flota(nuevo ? "Producto agregado" : "Datos guardados"); }
      catch (e) { errorEn(capa, "#guardarProd", N.traducir(e)); }
    };
    if (q("#activo")) q("#activo").onclick = async () => {
      try { await N.editarProducto(p.id, { activo: !p.activo }); capa.cerrar(true); await recargar(); flota(p.activo ? "Lo ocultaste de tus pedidos" : "Volvió a tus productos"); }
      catch (e) { errorEn(capa, "#activo", N.traducir(e)); }
    };
  }

  // =====================================================================
  // MEJORES CLIENTAS
  // =====================================================================
  function vMejores() {
    const desde = { mes: hoy().slice(0, 7) + "-01", tres: D.iso(Date.now() - 90 * 864e5), todo: "" }[f.rango];
    const cs = N.porClienta(pedidos.filter((p) => !desde || (p.fecha || "") >= desde)).sort((a, b) => b.total - a.total);
    const max = cs[0] ? cs[0].total : 1, total = cs.reduce((s, c) => s + c.total, 0);
    const top3 = cs.slice(0, 3).reduce((s, c) => s + c.total, 0);
    $("vista").innerHTML = `
      <div class="filtros" role="group" aria-label="Periodo">${[["mes", "Este mes"], ["tres", "Últimos 3 meses"], ["todo", "Desde siempre"]].map(([k, t]) => `<button data-r="${k}" aria-pressed="${f.rango === k}">${t}</button>`).join("")}</div>
      ${cs.length >= 3 && total ? `<div class="aviso-caja"><b>Tus 3 mejores clientas suman el ${Math.round((top3 / total) * 100)}% de lo vendido</b><p>Cuídalas: una nota de gracias o un detalle en su próximo pedido.</p></div>` : ""}
      <div class="lista" id="lista"></div>`;
    app.querySelectorAll("[data-r]").forEach((b) => (b.onclick = () => { f.rango = b.dataset.r; pintar(); }));
    if (!cs.length) { $("lista").innerHTML = `<div class="vacio"><b>Todavía no hay ventas en este periodo</b>El ranking sale de los pedidos que anotas.</div>`; return; }
    $("lista").innerHTML = cs.slice(0, 50).map((c, i) => `<button class="fila" data-i="${i}">
        <span class="ini ${i < 3 ? "oro" : ""}">${i + 1}</span>
        <span><b>${esc(c.nombre)}</b><small>${c.pedidos === 1 ? "1 pedido" : c.pedidos + " pedidos"} · última compra ${fechaDia(c.ultimo)}${c.saldo ? ` · <span class="debe">debe ${plata(c.saldo)}</span>` : ""}</small><span class="barra"><i style="width:${Math.max(4, Math.round((c.total / max) * 100))}%"></i></span></span>
        <span class="der"><b>${plata(c.total)}</b></span></button>`).join("");
    $("lista").querySelectorAll(".fila").forEach((b) => (b.onclick = () => detalleMejor(cs[+b.dataset.i], +b.dataset.i + 1)));
  }
  function detalleMejor(c, puesto) {
    const nombre = sinEjemplo(c.nombre).split(" ")[0];
    const msg = `Hola ${nombre}, soy Mariana. Solo quería darte las gracias por confiar en mis productos. Eres de mis clientas más especiales. ¡Un abrazo!`;
    const suyos = pedidos.filter((p) => p.estado !== "cancelado" && (c.whatsapp ? p.cliente_whatsapp === c.whatsapp : "n:" + p.cliente_nombre.trim().toLowerCase() === c.clave)).sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""));
    const capa = hoja(`
      <div class="ojo">Puesto ${puesto} · ${f.rango === "mes" ? "este mes" : f.rango === "tres" ? "últimos 3 meses" : "desde siempre"}</div><h2 style="margin-top:4px">${esc(c.nombre)}</h2>
      <p style="font-family:var(--titulo);font-size:34px;color:var(--profundo);margin:6px 0 0">${plata(c.total)}</p>
      <p class="pista">${c.pedidos === 1 ? "1 pedido" : c.pedidos + " pedidos"} · promedio ${plata(c.total / c.pedidos)} por pedido</p>
      ${c.whatsapp ? `<a class="btn ancho wa" style="margin-top:12px" href="${wa(c.whatsapp, msg)}" target="_blank" rel="noopener">Agradecerle por WhatsApp</a>` : ""}
      <h3>Todos sus pedidos</h3>
      <div class="lista">${suyos.map((p) => `<button class="fila sin-ini" data-id="${esc(p.id)}"><span><b>#${p.numero} · ${fechaDia(p.fecha)}</b><small>${(p.pedido_items || []).map((i) => esc(i.nombre) + (i.cantidad > 1 ? " ×" + i.cantidad : "")).join(", ")}</small></span><span class="der"><b>${plata(p.total)}</b></span></button>`).join("")}</div>`);
    capa.qa("[data-id]").forEach((b) => (b.onclick = () => { capa.cerrar(true); detallePedido(b.dataset.id); }));
  }

  // =====================================================================
  // DESCUENTOS
  // =====================================================================
  function vDescuentos() {
    const act = descuentos.filter((d) => d.activo), apag = descuentos.filter((d) => !d.activo);
    const ej = act.length ? Math.round((act[act.length - 1].desde * 1.1) / 1000) * 1000 : 0, tej = N.tramo(descuentos, ej);
    $("vista").innerHTML = `
      <p class="pista" style="font-size:15px;margin-top:14px">Cuando un pedido llega al monto, el descuento se pone solo. Si alcanza varios rangos, toca el más alto. Al anotar un pedido puedes quitarlo esa vez.</p>
      <div class="lista" id="lista" style="margin-top:14px"></div>
      ${tej ? `<div class="aviso-caja" style="border-left-color:var(--morado)"><b>Ejemplo</b><p>Un pedido de ${plata(ej)} queda en ${plata(ej - Math.floor((ej * tej.porcentaje) / 100))} (${tej.porcentaje}% menos).</p></div>` : ""}
      ${puede ? `<h3 style="margin-top:24px">Agregar un rango</h3>
        <div class="form-grid" style="margin-top:10px">
          <div class="campo"><label for="dd">Desde (monto del pedido)</label><div class="plata-in"><input id="dd" inputmode="numeric" placeholder="100.000"></div></div>
          <div class="campo"><label for="dp">Descuento (%)</label><input id="dp" inputmode="numeric" placeholder="5" maxlength="2"></div>
        </div>
        <button class="btn" id="agregar">Agregar rango</button>` : ""}`;
    const fila = (d) => `<div class="tramo ${d.activo ? "" : "apagado"}"><div><b>Desde ${plata(d.desde)}</b><small style="display:block;color:var(--suave)">${d.porcentaje}% de descuento${d.activo ? "" : " · no se está usando"}</small></div>
      ${puede ? `<div class="accion">${d.activo ? `<button class="enlace" data-editar="${d.id}">Editar</button><button class="enlace" data-apagar="${d.id}">Quitar</button>` : `<button class="enlace" data-prender="${d.id}">Volver a usar</button>`}</div>` : ""}</div>`;
    $("lista").innerHTML = act.length ? act.map(fila).join("") + apag.map(fila).join("") : `<div class="vacio"><b>No tienes rangos de descuento</b>${puede ? "Agrega uno abajo, por ejemplo: desde $100.000, 5%." : ""}</div>` + apag.map(fila).join("");
    const num = (s) => String(s).replace(/\D/g, "");
    const guardarD = async (id, desde, pct, activo, donde) => { try { await N.guardarDescuento(id, desde, pct, activo); await recargar(); flota("Descuentos guardados"); } catch (e) { const p = document.createElement("p"); p.className = "error"; p.textContent = /porcentaje/.test(e.message) ? "El descuento va de 1% a 90%." : /monto/.test(e.message) ? "Escribe desde qué monto." : N.traducir(e); (donde || $("lista")).after(p); setTimeout(() => p.remove(), 4000); } };
    if ($("agregar")) $("agregar").onclick = () => guardarD(null, num($("dd").value), num($("dp").value), true, $("agregar"));
    app.querySelectorAll("[data-apagar]").forEach((b) => (b.onclick = () => { const d = descuentos.find((x) => x.id === +b.dataset.apagar); guardarD(d.id, d.desde, d.porcentaje, false); }));
    app.querySelectorAll("[data-prender]").forEach((b) => (b.onclick = () => { const d = descuentos.find((x) => x.id === +b.dataset.prender); guardarD(d.id, d.desde, d.porcentaje, true); }));
    app.querySelectorAll("[data-editar]").forEach((b) => (b.onclick = () => {
      const d = descuentos.find((x) => x.id === +b.dataset.editar);
      const capa = hoja(`<div class="ojo">Rango de descuento</div><h2 style="margin-top:4px">Editar</h2>
        <div class="form-grid" style="margin-top:16px">
          <div class="campo"><label for="ed">Desde</label><div class="plata-in"><input id="ed" inputmode="numeric" value="${d.desde}"></div></div>
          <div class="campo"><label for="ep">Descuento (%)</label><input id="ep" inputmode="numeric" value="${d.porcentaje}" maxlength="2"></div>
        </div><button class="btn ancho" id="gd">Guardar</button><p class="pista">Los pedidos ya anotados no cambian.</p>`);
      capa.q("#gd").onclick = async () => { capa.cerrar(true); await guardarD(d.id, num(capa.q("#ed").value), num(capa.q("#ep").value), true); };
    }));
  }

  (await D.sesion()) ? cargar() : pantallaEntrar();
})();
