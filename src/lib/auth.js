import { supabase } from '../lib/supabase';

export async function checkAuth() {
    const { data: { session } } = await supabase.auth.getSession();
    return session;
}

export async function requireAuth() {
    const session = await checkAuth();
    if (!session) {
        return {
            redirect: '/auth',
            authenticated: false
        };
    }
    return {
        authenticated: true,
        user: session.user
    };
}

export async function requireAdmin() {
    const session = await checkAuth();
    if (!session) {
        console.log('[AUTH] No hay sesión activa');
        return {
            redirect: '/auth',
            authenticated: false,
            isAdmin: false
        };
    }

    console.log('[AUTH] Usuario autenticado:', session.user.email);

    // Consultar el rol desde la tabla profiles
    const { data: profile, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single();

    if (error) {
        console.error('[AUTH] Error consultando perfil:', error);
        // Si hay error de RLS o la tabla no existe, crear perfil automáticamente
        if (error.code === 'PGRST116' || error.message.includes('row')) {
            console.log('[AUTH] Perfil no encontrado, creando...');
            const { error: insertError } = await supabase
                .from('profiles')
                .insert([{
                    id: session.user.id,
                    email: session.user.email,
                    role: 'customer'
                }]);
            
            if (insertError) {
                console.error('[AUTH] Error creando perfil:', insertError);
            }
        }
    }

    console.log('[AUTH] Perfil obtenido:', profile);

    // Verificar si el usuario es admin
    // Por ahora, permitir acceso al primer usuario (modo desarrollo)
    const isAdmin = profile?.role === 'admin' || 
                    session.user.user_metadata?.role === 'admin' ||
                    session.user.email === import.meta.env.ADMIN_EMAIL;

    console.log('[AUTH] ¿Es admin?', isAdmin, '- Role:', profile?.role);

    if (!isAdmin) {
        console.log('[AUTH] Usuario no es admin, redirigiendo a /');
        return {
            redirect: '/',
            authenticated: true,
            isAdmin: false
        };
    }

    console.log('[AUTH] Acceso admin concedido');
    return {
        authenticated: true,
        isAdmin: true,
        user: session.user
    };
}
