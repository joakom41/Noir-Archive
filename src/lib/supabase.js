import { createClient } from '@supabase/supabase-js';

// Usar variables de entorno de forma compatible con SSR y cliente
const supabaseUrl = typeof import.meta !== 'undefined' && import.meta.env
  ? import.meta.env.PUBLIC_SUPABASE_URL
  : process.env.PUBLIC_SUPABASE_URL;

const supabaseAnonKey = typeof import.meta !== 'undefined' && import.meta.env
  ? import.meta.env.PUBLIC_SUPABASE_ANON_KEY
  : process.env.PUBLIC_SUPABASE_ANON_KEY;

// Validar que las variables de entorno estén definidas
if (!supabaseUrl) {
  throw new Error(
    'SUPABASE ERROR: PUBLIC_SUPABASE_URL no está definida. ' +
    'Por favor, configura esta variable en tu archivo .env'
  );
}

if (!supabaseAnonKey) {
  throw new Error(
    'SUPABASE ERROR: PUBLIC_SUPABASE_ANON_KEY no está definida. ' +
    'Por favor, configura esta variable en tu archivo .env'
  );
}

// Configurar cliente con persistencia de sesión
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});
