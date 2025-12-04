/**
 * Auth State Manager
 * Persiste el estado de autenticación entre navegaciones
 */

const AUTH_KEY = 'noir_auth_state';
const USER_KEY = 'noir_user_data';

/**
 * Guarda el estado de autenticación en localStorage
 */
export function saveAuthState(isLoggedIn, userData = null) {
  try {
    localStorage.setItem(AUTH_KEY, JSON.stringify({ isLoggedIn, timestamp: Date.now() }));
    if (userData) {
      localStorage.setItem(USER_KEY, JSON.stringify(userData));
    } else {
      localStorage.removeItem(USER_KEY);
    }
  } catch (e) {
    console.error('Error saving auth state:', e);
  }
}

/**
 * Obtiene el estado de autenticación de localStorage
 */
export function getAuthState() {
  try {
    const state = localStorage.getItem(AUTH_KEY);
    if (!state) return { isLoggedIn: false, userData: null };
    
    const parsed = JSON.parse(state);
    const userData = localStorage.getItem(USER_KEY);
    
    return {
      isLoggedIn: parsed.isLoggedIn || false,
      userData: userData ? JSON.parse(userData) : null,
      timestamp: parsed.timestamp
    };
  } catch (e) {
    console.error('Error getting auth state:', e);
    return { isLoggedIn: false, userData: null };
  }
}

/**
 * Limpia el estado de autenticación (logout)
 */
export function clearAuthState() {
  try {
    localStorage.removeItem(AUTH_KEY);
    localStorage.removeItem(USER_KEY);
  } catch (e) {
    console.error('Error clearing auth state:', e);
  }
}

/**
 * Sincroniza el estado con Supabase
 * Busca el nombre en este orden:
 * 1. profiles.full_name (tabla de Supabase) - SIEMPRE intenta primero
 * 2. user_metadata.name (metadata de auth)
 * 3. email (último recurso)
 */
export async function syncAuthWithSupabase(supabase) {
  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (error) {
      console.error('Error getting session:', error);
      clearAuthState();
      return { isLoggedIn: false, user: null };
    }
    
    if (session?.user) {
      let displayName = null;
      
      // SIEMPRE intentar obtener nombre del perfil en Supabase primero
      try {
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', session.user.id)
          .single();
        
        if (!profileError && profile?.full_name) {
          displayName = profile.full_name;
        }
      } catch (e) {
        // Silently handle profile fetch errors
      }
      
      // Si no hay nombre en perfil, intentar user_metadata
      if (!displayName && session.user.user_metadata?.name) {
        displayName = session.user.user_metadata.name;
      }
      
      // Fallback al email solo si no hay nombre
      if (!displayName) {
        displayName = session.user.email?.split('@')[0] || 'User';
      }
      
      const userData = {
        id: session.user.id,
        email: session.user.email,
        name: displayName
      };
      
      saveAuthState(true, userData);
      return { isLoggedIn: true, user: userData };
    } else {
      clearAuthState();
      return { isLoggedIn: false, user: null };
    }
  } catch (e) {
    console.error('Error syncing auth:', e);
    return { isLoggedIn: false, user: null };
  }
}

/**
 * Actualiza la UI del navbar basado en el estado de auth
 */
export function updateNavbarUI(isLoggedIn, userName = null) {
  // Desktop auth section
  const authSection = document.getElementById('auth-section');
  const userDisplay = document.getElementById('user-display');
  
  // Mobile menu
  const mobileAuthLink = document.querySelector('#mobile-menu a[href="/auth"], #mobile-menu a[href="/profile"]');
  
  if (authSection) {
    if (isLoggedIn && userName) {
      authSection.innerHTML = `
        <a href="/profile" class="flex items-center gap-2 text-[9px] lg:text-[10px] uppercase tracking-[0.25em] hover:opacity-70 transition-opacity">
          <span class="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
          <span id="user-display">${userName.toUpperCase()}</span>
        </a>
      `;
    } else {
      authSection.innerHTML = `
        <a href="/auth" id="auth-trigger" class="text-[9px] lg:text-[10px] uppercase tracking-[0.25em] hover:opacity-70 transition-opacity">
          User Access
        </a>
      `;
    }
  }
  
  // Update mobile menu auth link
  if (mobileAuthLink) {
    if (isLoggedIn) {
      mobileAuthLink.href = '/profile';
      mobileAuthLink.textContent = userName?.toUpperCase() || 'PROFILE';
    } else {
      mobileAuthLink.href = '/auth';
      mobileAuthLink.textContent = 'USER ACCESS';
    }
  }
  
  // Dispatch event for other components
  window.dispatchEvent(new CustomEvent('auth-state-changed', { 
    detail: { isLoggedIn, userName } 
  }));
}

