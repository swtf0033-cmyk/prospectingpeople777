// Raíz PP · contenido. Textos y fuentes tomados de la Guía web de los 7 dolores (pedido 12, ya verificada).
// Aquí no se inventan cifras: cada dato lleva su fuente de la guía entre corchetes.
(function () {
  const FUENTES = {
    1: "AAD, cuidado del cabello", 2: "AAD, hábitos que dañan el cabello", 3: "AAD, cabello rizado y afro",
    4: "AAD, peinados que tiran", 5: "Gavazzoni Dias, Int J Trichology 2015", 6: "Gavazzoni Dias y cols., Int J Trichology 2014",
    8: "Lee y cols., Annals of Dermatology 2011", 9: "Punyani y cols., Skin Appendage Disorders 2021",
    10: "Zhou y cols., J Cosmet Sci 2011", 11: "FDA, alisadores con formaldehído", 14: "BBC Mundo, oct 2025",
    15: "Trendencias, jul 2026", 16: "Que.es, jun 2026", "16b": "¡Hola!, feb 2026",
  };

  // estado de la hebra animada para cada dolor (ver hebra.js)
  const DOLORES = [
    null,
    { n: 1, corto: "Frizz", titulo: "Se me esponja: el frizz", pregunta: "¿Tu cabello se esponja o se encrespa?", hebra: "frizz",
      dato: "Cuando la capa de afuera de la hebra está levantada o reseca, toma humedad del aire y se esponja.", fuente: 5,
      consejos: { liso: ["Acondicionador de medios a puntas, y seca apretando con toalla o camiseta, sin frotar.", 1],
                  rizado: ["Acondicionador espeso en todo el largo y crema sin enjuague; desenreda solo mojado, por secciones.", 3] },
      tarea: "En el próximo lavado, seca apretando, sin frotar." },
    { n: 2, corto: "Caída", titulo: "Se me cae el cabello", pregunta: "¿Sientes que se te cae más cabello de lo normal?", hebra: "caida",
      dato: "Perder algo de cabello cada día es normal: lo que ves en la ducha es cabello que ya se iba a soltar. Si se cae de repente o a mechones, ve al dermatólogo.", fuente: 16,
      consejos: { todos: ["Champú en la raíz, y nada de colas o trenzas apretadas: tirar del cabello lo daña.", 4],
                  graso: ["Si tu cuero es graso, puedes lavarlo a diario.", 1] },
      tarea: "Revisa si tus peinados aprietan: si duelen, están muy apretados." },
    { n: 3, corto: "Puntas abiertas", titulo: "Las puntas se me abren", pregunta: "¿Tus puntas se abren o se ven secas?", hebra: "puntas",
      dato: "La punta es la parte más vieja de la hebra. Una punta abierta no se repara: solo se corta; los productos la pegan por un tiempo.", fuente: 14,
      consejos: { todos: ["Acondicionador siempre, protector antes de la plancha y peine de dientes anchos, empezando por las puntas.", 2],
                  rizado: ["Cubre bien las puntas con acondicionador en cada lavado.", 4] },
      tarea: "Marca en tu calendario el próximo corte de puntas." },
    { n: 4, corto: "Grasa", titulo: "Se me engrasa rápido", pregunta: "¿Se te engrasa rápido, al día o al segundo día?", hebra: "grasa",
      dato: "El cuero cabelludo produce grasa natural; en el cabello liso esa grasa baja más rápido por la hebra y se nota antes.", fuente: 5,
      consejos: { graso: ["Lavar a diario está bien: champú solo en la raíz y acondicionador solo en las puntas.", 1],
                  todos: ["El champú seco sirve entre lavados, pero no lo reemplaza: varios días seguidos puede dar picazón.", 14] },
      tarea: "Esta semana, champú solo en la raíz." },
    { n: 5, corto: "Sin brillo", titulo: "Se ve opaco, sin brillo", pregunta: "¿Lo ves opaco, sin brillo?", hebra: "opaco",
      dato: "El brillo depende de qué tan lisa está la cutícula: si está levantada, la luz rebota para todos lados.", fuente: 6,
      consejos: { todos: ["Acondicionador después de cada lavado y nada de agua muy caliente, que lo reseca.", 2],
                  rizado: ["Aceite o crema sin enjuague.", 3] },
      tarea: "En el próximo lavado, enjuaga con agua tibia, no hirviendo." },
    { n: 6, corto: "Calor", titulo: "El calor me lo quema", pregunta: "¿Usas plancha o secador y lo sientes quemado?", hebra: "calor",
      dato: "El calor alto levanta y rompe la cutícula. En laboratorio, el secador a unos 15 cm y en movimiento dañó menos.", fuente: 8,
      consejos: { todos: ["Protector antes del calor, secador a distancia y en movimiento, y la plancha en la temperatura más baja que te funcione.", 10],
                  tinte: ["Si está teñido, el calor lo daña más rápido: cuídalo el doble.", 2] },
      tarea: "La próxima vez, protector antes de la plancha o el secador." },
    { n: 7, corto: "Procesado", titulo: "Tinturado o alisado, ya no es el mismo", pregunta: "¿Desde el tinte o el alisado tu cabello ya no es el mismo?", hebra: "procesado",
      dato: "El tinte y la decoloración abren la cutícula para meter o sacar color: el cabello queda más poroso y frágil.", fuente: 5,
      consejos: { todos: ["Acondicionador hidratante siempre, menos calor y retoques más espaciados.", 2],
                  alisado: ["Los alisados con formaldehído pueden irritar los ojos: revisa la etiqueta y pregunta en el salón.", 11] },
      tarea: "Anota cuándo fue tu último tinte o alisado." },
  ];

  const PRODUCTOS = {
    repolarizador: { nombre: "Repolarizador Frutos Rojos", uso: "En el paso del acondicionador.", foto: "img/productos/repolarizador.jpg" },
    chocolaterapia: { nombre: "Chocolaterapia Mágica", uso: "Mascarilla, en el paso del acondicionador.", foto: "img/productos/chocolaterapia.jpg" },
    tonico: { nombre: "Tónico de Cebolla Morada y Romero", uso: "En la raíz. No reemplaza la consulta con el dermatólogo.", foto: "img/productos/tonico.jpg" },
    magia: { nombre: "Magia Capilar", uso: "Unas gotas en las puntas.", foto: "img/productos/magia.jpg" },
    termoprotector: { nombre: "Termoprotector Capilar", uso: "Antes de la plancha o el secador.", foto: "img/productos/termoprotector.jpg" },
    cacao: { nombre: "Cacao y Macadamia", uso: "El paso antes del champú.", foto: null },
  };

  // Paquetes: propuesta de Cleo en la pizarra (24 dic), sin precios. El rosadito va como base en todos
  // (Sebas: "el principal es el rosadito"). Se supone que el rosadito es el Repolarizador Frutos Rojos: CONFIRMAR.
  const PAQUETES = {
    rescate_frizz: { nombre: "Rescate del frizz", dolores: [1, 5], productos: ["repolarizador", "chocolaterapia"],
      voz: "Tu cabello pide calma y brillo. Empezamos por cerrar la cutícula y nutrir de medios a puntas." },
    raiz_fuerte: { nombre: "Raíz fuerte", dolores: [2, 4], productos: ["repolarizador", "tonico"],
      voz: "Vamos a cuidar tu raíz con calma. Y recuerda: el lavado no hace que se caiga; la rutina es la que manda.",
      // grasa (dolor 4): Sebas pidió "júntalos": el Tónico va junto con la rutina, que es lo primero
      vozPor: { 4: "Para la grasa, primero la rutina: champú solo en la raíz y acondicionador solo en las puntas, aunque laves a diario. Y el tónico para cuidar tu raíz." } },
    puntas_calor: { nombre: "Puntas y calor", dolores: [3, 6], productos: ["repolarizador", "magia", "termoprotector"],
      voz: "Tus puntas han aguantado mucho calor. Las protegemos antes de la plancha y las consentimos cada día." },
    procesado: { nombre: "Cabello procesado", dolores: [7], productos: ["repolarizador", "chocolaterapia", "cacao"],
      voz: "Tu cabello ha pasado por mucho y merece volver a sentirse suave. Hidratación siempre y menos calor." },
    equilibrio: { nombre: "Rutina rosadita", dolores: [], productos: ["repolarizador"],
      voz: "¡Tu cabello está en equilibrio! Lo mantenemos así con mi favorito." },
  };
  const PAQUETE_DE_DOLOR = { 0: "equilibrio", 1: "rescate_frizz", 5: "rescate_frizz", 2: "raiz_fuerte", 4: "raiz_fuerte", 3: "puntas_calor", 6: "puntas_calor", 7: "procesado" };

  const OPCIONES = {
    origen: [["reel", "Un reel de Mariana"], ["amiga", "Me lo pasó una amiga"], ["otra", "Otra forma"]],
    forma: [["liso", "Liso"], ["ondulado", "Ondulado"], ["rizado", "Rizado"], ["afro", "Afro"]],
    cuero: [["graso", "Ya se ve graso"], ["normal", "Normal"], ["seco", "Seco o tirante"]],
    procesos: [["tinte", "Tinte"], ["decoloracion", "Decoloración"], ["alisado", "Alisado o keratina"], ["calor", "Plancha o secador seguido"], ["ninguno", "Nada de eso"]],
    cuidado: [["super", "Champú y acondicionador del súper"], ["mascarillas", "Mascarillas"], ["aceites", "Aceites o cremas"], ["salon", "Productos de salón"], ["caseros", "Remedios caseros"], ["poco", "Casi nada, la verdad"]],
    proceso_con: [["salon", "Sí, en un salón"], ["estilista", "Sí, con una estilista"], ["yo", "Me lo hago yo"], ["no", "No, nunca"]],
    frecuencia: [[0, "Nunca"], [1, "A veces"], [2, "Siempre"]],
  };
  const etiqueta = (grupo, v) => (OPCIONES[grupo].find((o) => o[0] === v) || [v, v])[1];

  // ---- diagnóstico ----
  // Puntaje = respuesta (0 nunca, 1 a veces, 2 siempre) + un empujón pequeño por lo que contó en la pantalla 3.
  // El empujón solo desempata: nunca vuelve principal un dolor que ella marcó "Nunca".
  function diagnosticar(r) {
    const d = r.dolores || {};
    const proc = r.procesos || [];
    const rizada = r.forma === "rizado" || r.forma === "afro";
    const empujon = { 1: rizada ? 0.4 : 0, 2: 0, 3: proc.includes("calor") ? 0.3 : 0, 4: r.cuero === "graso" ? 0.4 : 0,
      5: 0, 6: proc.includes("calor") ? 0.4 : 0, 7: proc.some((p) => ["tinte", "decoloracion", "alisado"].includes(p)) ? 0.5 : 0 };
    const puntos = {};
    for (let i = 1; i <= 7; i++) { const v = +d[i] || 0; puntos[i] = v === 0 ? 0 : v + empujon[i]; }
    const orden = [1, 2, 3, 4, 5, 6, 7].filter((i) => puntos[i] > 0).sort((a, b) => puntos[b] - puntos[a] || a - b);
    const principal = orden[0] || 0;
    const tipo = [r.forma ? etiqueta("forma", r.forma) : null, r.cuero ? "cuero " + etiqueta("cuero", r.cuero).toLowerCase().replace("ya se ve ", "") : null,
      proc.filter((p) => p !== "ninguno" && p !== "calor").map((p) => etiqueta("procesos", p).toLowerCase())[0] ? "con " + proc.filter((p) => p !== "ninguno" && p !== "calor").map((p) => etiqueta("procesos", p).toLowerCase()).join(" y ") : null]
      .filter(Boolean).join(" · ");
    // tres consejos: los dos del dolor principal que le tocan, y uno del segundo dolor
    const elegir = (n) => {
      const c = DOLORES[n].consejos, out = [];
      if (rizada && c.rizado) out.push(c.rizado); else if (!rizada && c.liso) out.push(c.liso);
      if (r.cuero === "graso" && c.graso) out.push(c.graso);
      if (proc.includes("tinte") && c.tinte) out.push(c.tinte);
      if (proc.includes("alisado") && c.alisado) out.push(c.alisado);
      if (c.todos) out.push(c.todos);
      return out;
    };
    let consejos = [];
    if (principal) {
      consejos = elegir(principal).slice(0, 2);
      for (const n of orden.slice(1)) { const extra = elegir(n)[0]; if (extra && consejos.length < 3) consejos.push(extra); }
      if (consejos.length < 3) for (const x of elegir(principal).slice(2)) if (consejos.length < 3) consejos.push(x);
    } else {
      consejos = [DOLORES[5].consejos.todos, DOLORES[3].consejos.todos, DOLORES[6].consejos.todos];
    }
    const paquete = PAQUETE_DE_DOLOR[principal];
    return { principal, orden, puntos, tipo, consejos: consejos.map(([t, f]) => ({ texto: t, fuente: FUENTES[f] })),
      tarea: principal ? DOLORES[principal].tarea : "Esta semana, enjuaga con agua tibia y usa acondicionador en cada lavado.", paquete };
  }

  window.RAIZ = { DOLORES, PRODUCTOS, PAQUETES, PAQUETE_DE_DOLOR, OPCIONES, FUENTES, etiqueta, diagnosticar };
})();
