// Configuration publique Supabase (projet « gestion-de-stock », Akwa Informatique).
//
// La clé `anon` est conçue pour être embarquée dans l'application cliente :
// l'accès aux données est protégé par l'authentification + les politiques RLS.
// La clé `service_role` ne doit JAMAIS apparaître dans ce dépôt ni dans l'app.
//
// On peut surcharger ces valeurs avec des variables d'environnement Expo :
//   EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY

export const SUPABASE_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://xcmmkypxmxizwsavxxnd.supabase.co';

export const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjbW1reXB4bXhpendzYXZ4eG5kIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc4NTAwMDgsImV4cCI6MjExMzQyNjAwOH0.CGkVeMb-moY6NsNuhPCzgFOP_uj1FKcWRKEiKE-oRfg';
