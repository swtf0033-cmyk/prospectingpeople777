// Raíz PP · configuración.
// Mientras SUPABASE_URL esté vacío, todo corre en MODO DEMO: los datos se guardan solo en este
// navegador y los paneles muestran clientas de ejemplo. Para pasar a datos reales, Sebas crea el
// proyecto aparte en Supabase, corre supabase/esquema.sql y pega aquí la URL y la llave "anon public"
// (Project Settings > API). La llave anon es pública por diseño: la protección la dan las políticas
// del esquema. Nunca pegar aquí la llave "service_role".
window.RAIZ_CONFIG = {
  SUPABASE_URL: "https://zobxnnijqnehltodwdhm.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_wH6qaCa-04tobKV5NQQsNw_TOql_fLB",
  // WhatsApp de Mariana (Colombia), solo dígitos con indicativo. Lo dio Sebas el 24 dic 2026.
  WHATSAPP_MARIANA: "573234164820",
  INSTAGRAM: "@by_marianne66",
};
