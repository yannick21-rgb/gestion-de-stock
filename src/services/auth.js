// Authentification — Supabase Auth (e-mail / mot de passe + profil local).
// Les comptes sont créés par le gérant (Supabase Dashboard ou script admin).
// Les mots de passe ne sont jamais stockés dans l'application.

import { supabase } from './supabase.js';

const NETWORK_MESSAGE =
  "Impossible de joindre le serveur. Vérifiez votre connexion Internet puis réessayez.";

const friendlyAuthError = (error, fallback = "Erreur d'authentification.") => {
  if (!error) return fallback;
  const message = String(error.message || error.error_description || '');
  if (/Failed to fetch|Network request failed|fetch failed|Load failed|NetworkError|ECONNREFUSED|ETIMEDOUT/i.test(message)) {
    return NETWORK_MESSAGE;
  }
  if (/Invalid login credentials/i.test(message)) {
    return 'Identifiant ou mot de passe incorrect';
  }
  if (/Email not confirmed/i.test(message)) {
    return 'Adresse e-mail non confirmée.';
  }
  if (/Request rate limit/i.test(message)) {
    return 'Trop de tentatives. Réessayez dans quelques minutes.';
  }
  if (/User already registered|already been registered/i.test(message)) {
    return 'Un compte existe déjà avec cet e-mail.';
  }
  return message || fallback;
};

export const resolveLoginEmail = async (identifier) => {
  const cleaned = String(identifier || '').trim();
  if (!cleaned) return null;
  const { data, error } = await supabase.rpc('email_for_login', { p_identifier: cleaned });
  if (error) throw new Error(friendlyAuthError(error, 'Connexion impossible.'));
  return data || null;
};

export const login = async (identifier, password) => {
  try {
    const email = await resolveLoginEmail(identifier);
    if (!email) {
      return { success: false, message: 'Identifiant ou mot de passe incorrect' };
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      return { success: false, message: friendlyAuthError(error, 'Identifiant ou mot de passe incorrect') };
    }
    return { success: true, user: data.user, session: data.session };
  } catch (error) {
    return { success: false, message: friendlyAuthError(error, 'Connexion impossible.') };
  }
};

export const getCurrentUser = async () => {
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data?.user ?? null;
};

export const getCurrentProfile = async () => {
  const user = await getCurrentUser();
  if (!user) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, role, created_at')
    .eq('id', user.id)
    .maybeSingle();
  if (error || !data) {
    return {
      id: user.id,
      username: user.user_metadata?.username || String(user.email || 'Utilisateur').split('@')[0],
      role: 'employe',
    };
  }
  return data;
};

export const getAdminUsername = async () => {
  const profile = await getCurrentProfile();
  return profile?.username || null;
};

export const changePassword = async (currentPassword, newPassword) => {
  const user = await getCurrentUser();
  if (!user?.email) {
    return { success: false, message: 'Session expirée. Reconnectez-vous.' };
  }
  if (!currentPassword) {
    return { success: false, message: 'Le mot de passe actuel est requis' };
  }
  if (!newPassword || newPassword.length < 6) {
    return { success: false, message: 'Le nouveau mot de passe doit contenir au moins 6 caractères' };
  }
  const verify = await supabase.auth.signInWithPassword({ email: user.email, password: currentPassword });
  if (verify.error) {
    return { success: false, message: 'Mot de passe actuel incorrect' };
  }
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    return { success: false, message: friendlyAuthError(error, 'Modification impossible.') };
  }
  return { success: true };
};

export const changeUsername = async (currentPassword, newUsername) => {
  const user = await getCurrentUser();
  if (!user?.email) {
    return { success: false, message: 'Session expirée. Reconnectez-vous.' };
  }
  if (!currentPassword) {
    return { success: false, message: 'Le mot de passe actuel est requis' };
  }
  const cleaned = String(newUsername || '').trim();
  if (!cleaned) {
    return { success: false, message: "Le nouvel identifiant est requis" };
  }
  const verify = await supabase.auth.signInWithPassword({ email: user.email, password: currentPassword });
  if (verify.error) {
    return { success: false, message: 'Mot de passe actuel incorrect' };
  }
  const { data, error } = await supabase
    .from('profiles')
    .update({ username: cleaned })
    .eq('id', user.id)
    .select('id, username, role')
    .maybeSingle();
  if (error) {
    if (String(error.code) === '23505') {
      return { success: false, message: 'Cet identifiant est déjà utilisé' };
    }
    return { success: false, message: friendlyAuthError(error, 'Modification impossible.') };
  }
  if (!data) return { success: false, message: 'Profil introuvable' };
  return { success: true, profile: data };
};

export const clearSession = async () => {
  await supabase.auth.signOut();
};

export const isSessionActive = async () => {
  const { data } = await supabase.auth.getSession();
  return !!data?.session;
};

// Conservé pour compatibilité : la session est désormais gérée par Supabase.
export const setSessionActive = async () => true;
export const setupAdminAccount = async () => true;
