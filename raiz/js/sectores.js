// Raíz PP · sectores y marcas del embudo de Prospecting People (panel de la agencia).
// Para desbloquear un sector: ponerle al menos una marca en "marcas".
// "conectada: true" = sus datos ya llegan a este Supabase (test, visitas, comentarios). Hoy solo Marianne66.
// Nada de cifras aquí: los números salen de la base de datos, nunca se escriben a mano.
window.RAIZ_SECTORES = [
  { id: "belleza", nombre: "Belleza", icono: "belleza", marcas: [
    { id: "marianne66", nombre: "Marianne66", quien: "Mariana", ig: "@by_marianne66", conectada: true },
    { id: "natalie", nombre: "Natalie", quien: "Natalie", ig: "", estado: "Pronto" },
  ] },
  { id: "salud", nombre: "Salud y bienestar", icono: "salud", marcas: [
    { id: "pp", nombre: "Prospecting People", quien: "Prospecting People", ig: "@prospecting_people", estado: "Sin embudo conectado" },
  ] },
  { id: "filosofia", nombre: "Filosofía", icono: "filosofia", marcas: [
    { id: "inamovible", nombre: "Inamovible", quien: "Inamovible", ig: "@inamo.vible", estado: "Sin embudo conectado" },
  ] },
  { id: "fitness", nombre: "Fitness y deporte", icono: "fitness", marcas: [] },
  { id: "moda", nombre: "Moda", icono: "moda", marcas: [] },
  { id: "gastronomia", nombre: "Gastronomía", icono: "gastronomia", marcas: [] },
  { id: "educacion", nombre: "Educación", icono: "educacion", marcas: [] },
  { id: "hogar", nombre: "Hogar", icono: "hogar", marcas: [] },
  { id: "mascotas", nombre: "Mascotas", icono: "mascotas", marcas: [] },
];
