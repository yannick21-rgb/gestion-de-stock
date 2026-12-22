// Edge Function « admin-users » — gestion de l'équipe par le gérant.
// Vérifie le JWT de l'appelant, contrôle que son profil a le rôle « gerant »,
// puis utilise la clé service_role (injectée par Supabase) pour créer,
// modifier ou supprimer des comptes Auth. La clé service_role ne quitte
// jamais le serveur.

import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

const normalizeRole = (value: unknown) => (value === 'gerant' ? 'gerant' : 'employe');

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Méthode non autorisée' }, 405);

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceRoleKey) {
      return json({ error: 'Configuration serveur manquante' }, 500);
    }

    const authHeader = req.headers.get('Authorization') || '';
    if (!authHeader.startsWith('Bearer ')) {
      return json({ error: 'Authentification requise' }, 401);
    }
    const token = authHeader.slice('Bearer '.length).trim();

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: authData, error: authError } = await admin.auth.getUser(token);
    const caller = authData?.user;
    if (authError || !caller) return json({ error: 'Session invalide ou expirée' }, 401);

    const { data: callerProfile, error: callerError } = await admin
      .from('profiles')
      .select('role')
      .eq('id', caller.id)
      .maybeSingle();
    if (callerError) return json({ error: callerError.message }, 500);
    if (callerProfile?.role !== 'gerant') {
      return json({ error: 'Action réservée au gérant' }, 403);
    }

    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return json({ error: 'Requête invalide' }, 400);
    }
    const action = String(body?.action || '');

    if (action === 'list') {
      const { data: profiles, error } = await admin
        .from('profiles')
        .select('id, username, role, created_at')
        .order('created_at', { ascending: true });
      if (error) return json({ error: error.message }, 500);

      const { data: usersData, error: usersError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
      if (usersError) return json({ error: usersError.message }, 500);
      const emails = new Map<string, string | null>();
      (usersData?.users || []).forEach((u: { id: string; email?: string | null }) => {
        emails.set(u.id, u.email ?? null);
      });

      const users = (profiles || []).map((p: { id: string; username: string; role: string; created_at: string }) => ({
        ...p,
        email: emails.get(p.id) || null,
      }));
      return json({ users });
    }

    if (action === 'create') {
      const username = String(body?.username || '').trim().toLowerCase();
      const password = String(body?.password || '');
      const role = normalizeRole(body?.role);
      if (!/^[a-z0-9._-]{2,32}$/.test(username)) {
        return json({ error: 'Identifiant invalide (2 à 32 caractères : lettres, chiffres, . _ -)' }, 400);
      }
      if (password.length < 6) {
        return json({ error: 'Le mot de passe doit contenir au moins 6 caractères' }, 400);
      }

      const { data: existing } = await admin
        .from('profiles')
        .select('id')
        .ilike('username', username)
        .maybeSingle();
      if (existing) return json({ error: 'Cet identifiant est déjà utilisé' }, 409);

      const email = username + '@akwa.local';
      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { username },
      });
      if (createError) {
        const message = /already|exists|registered/i.test(createError.message)
          ? 'Cet identifiant est déjà utilisé'
          : createError.message;
        return json({ error: message }, 400);
      }
      const newId = created?.user?.id;
      if (!newId) return json({ error: 'Création impossible' }, 500);

      // Le trigger handle_new_user crée le profil en « employe » : on applique
      // le rôle demandé juste après.
      if (role === 'gerant') {
        const { error: roleError } = await admin.from('profiles').update({ role }).eq('id', newId);
        if (roleError) return json({ error: roleError.message }, 500);
      }
      const { data: profile } = await admin
        .from('profiles')
        .select('id, username, role, created_at')
        .eq('id', newId)
        .maybeSingle();
      return json({ user: { ...(profile || { id: newId, username, role }), email } });
    }

    if (action === 'set_role') {
      const userId = String(body?.userId || '');
      const role = normalizeRole(body?.role);
      if (!userId) return json({ error: 'Utilisateur requis' }, 400);
      if (userId === caller.id && role !== 'gerant') {
        return json({ error: 'Vous ne pouvez pas retirer votre propre rôle de gérant' }, 400);
      }
      const { data: target } = await admin.from('profiles').select('id, role').eq('id', userId).maybeSingle();
      if (!target) return json({ error: 'Utilisateur introuvable' }, 404);
      if (target.role === 'gerant' && role !== 'gerant') {
        const { count } = await admin
          .from('profiles')
          .select('id', { count: 'exact', head: true })
          .eq('role', 'gerant');
        if ((count || 0) <= 1) return json({ error: 'Il doit rester au moins un gérant' }, 400);
      }
      const { error } = await admin.from('profiles').update({ role }).eq('id', userId);
      if (error) return json({ error: error.message }, 500);
      return json({ ok: true });
    }

    if (action === 'reset_password') {
      const userId = String(body?.userId || '');
      const password = String(body?.password || '');
      if (!userId) return json({ error: 'Utilisateur requis' }, 400);
      if (password.length < 6) {
        return json({ error: 'Le mot de passe doit contenir au moins 6 caractères' }, 400);
      }
      const { error } = await admin.auth.admin.updateUserById(userId, { password });
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    if (action === 'delete') {
      const userId = String(body?.userId || '');
      if (!userId) return json({ error: 'Utilisateur requis' }, 400);
      if (userId === caller.id) {
        return json({ error: 'Vous ne pouvez pas supprimer votre propre compte' }, 400);
      }
      const { data: target } = await admin.from('profiles').select('id, role').eq('id', userId).maybeSingle();
      if (!target) return json({ error: 'Utilisateur introuvable' }, 404);
      if (target.role === 'gerant') {
        const { count } = await admin
          .from('profiles')
          .select('id', { count: 'exact', head: true })
          .eq('role', 'gerant');
        if ((count || 0) <= 1) return json({ error: 'Il doit rester au moins un gérant' }, 400);
      }
      const { error } = await admin.auth.admin.deleteUser(userId);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    return json({ error: 'Action inconnue' }, 400);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Erreur serveur' }, 500);
  }
});
