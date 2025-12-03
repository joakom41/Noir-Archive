import { createClient } from '@supabase/supabase-js';

/**
 * Crear cliente de Supabase para el servidor (SSR)
 * Este cliente tiene acceso a las cookies de Astro
 */
export function createServerClient(context) {
  const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Faltan las variables de entorno de Supabase');
  }

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false, // No persistir en el servidor
      autoRefreshToken: false,
      detectSessionInUrl: false,
      flowType: 'pkce'
    },
    global: {
      headers: {
        // Pasar el token de acceso desde las cookies
        Authorization: `Bearer ${getAccessTokenFromCookies(context)}`
      }
    }
  });
}

/**
 * Extraer el token de acceso desde las cookies de Astro
 */
function getAccessTokenFromCookies(context) {
  // Supabase guarda el token en una cookie con este formato
  const authCookie = context.cookies.get('sb-access-token');
  
  if (authCookie) {
    return authCookie.value;
  }

  // Intentar con el nombre legacy
  const cookies = context.cookies.getAll();
  for (const cookie of cookies) {
    if (cookie.name.includes('sb-') && cookie.name.includes('auth-token')) {
      try {
        const parsed = JSON.parse(cookie.value);
        if (parsed.access_token) {
          return parsed.access_token;
        }
      } catch (e) {
        // No es JSON, continuar
      }
    }
  }

  return null;
}


