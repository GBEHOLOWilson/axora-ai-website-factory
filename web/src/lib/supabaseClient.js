// lib/supabaseClient.js
//
// Client Supabase côté navigateur. Utilise uniquement la clé "anon" (clé
// publique, conçue pour être exposée côté client — c'est Row Level Security,
// pas le secret de la clé, qui protège les données ; voir
// supabase/migrations/0001_generations.sql). La clé "service_role" (qui
// contourne RLS) n'est volontairement jamais utilisée côté frontend.

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!isSupabaseConfigured) {
  // eslint-disable-next-line no-console
  console.warn(
    "REACT_APP_SUPABASE_URL / REACT_APP_SUPABASE_ANON_KEY manquants — l'authentification et l'historique ne fonctionneront pas. Voir web/.env.example.",
  );
}

// createClient() jette une exception si l'URL est vide — on utilise une URL
// factice valide quand la config manque, pour que le reste de l'app (landing
// page publique notamment) continue de fonctionner. isSupabaseConfigured
// permet aux écrans qui en ont besoin (login/signup/historique) de détecter
// l'absence de config et d'afficher un message clair plutôt qu'une page blanche.
export const supabase = createClient(
  supabaseUrl || "https://placeholder.supabase.co",
  supabaseAnonKey || "placeholder-anon-key",
);
