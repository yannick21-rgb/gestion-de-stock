// Gestion de l'équipe (gérant uniquement) via l'Edge Function `admin-users`.
// La création de comptes Auth nécessite la clé service_role, qui reste côté
// serveur dans l'Edge Function.

import { supabase } from './supabase.js';

const NETWORK_MESSAGE =
  "Impossible de joindre le serveur. Vérifiez votre connexion Internet puis réessayez.";

const callAdminUsers = async (body) => {
  try {
    const { data, error } = await supabase.functions.invoke('admin-users', { body });
    if (error) {
      let message = error.message || 'Action impossible.';
      try {
        if (typeof error.context?.json === 'function') {
          const payload = await error.context.json();
          if (payload?.error) message = payload.error;
        }
      } catch {
        // Réponse d'erreur non JSON : on garde le message d'origine.
      }
      if (/Failed to fetch|Network request failed|fetch failed/i.test(message)) message = NETWORK_MESSAGE;
      if (/Failed to send a request to the Edge Function/i.test(message)) {
        message = "La fonction de gestion d'équipe n'est pas disponible. Réessayez plus tard.";
      }
      if (/non-2xx status code/i.test(message) && !/réservé|invalide|introuvable|utilisé|gérant|mot de passe/i.test(message)) {
        message = "Action impossible. Vérifiez vos droits et réessayez.";
      }
      return { success: false, message };
    }
    if (data?.error) return { success: false, message: data.error };
    return { success: true, ...(data || {}) };
  } catch (error) {
    return {
      success: false,
      message: error?.message || 'Action impossible. Réessayez.',
    };
  }
};

export const listUsers = async () => {
  const result = await callAdminUsers({ action: 'list' });
  if (!result.success) {
    return { success: false, message: result.message, users: [] };
  }
  return { success: true, users: result.users || [] };
};

export const createUser = async ({ username, password, role }) =>
  callAdminUsers({ action: 'create', username, password, role });

export const setUserRole = async (userId, role) =>
  callAdminUsers({ action: 'set_role', userId, role });

export const resetUserPassword = async (userId, password) =>
  callAdminUsers({ action: 'reset_password', userId, password });

export const deleteUser = async (userId) =>
  callAdminUsers({ action: 'delete', userId });
