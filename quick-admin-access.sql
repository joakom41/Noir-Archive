-- ============================================
-- ACCESO RÁPIDO AL PANEL DE ADMIN
-- ============================================
-- Ejecuta estos comandos UNO POR UNO en Supabase SQL Editor

-- PASO 1: Ver todos tus usuarios
SELECT id, email, created_at FROM auth.users;

-- PASO 2: Ver perfiles existentes
SELECT id, email, role FROM profiles;

-- PASO 3: Si la tabla profiles no existe o está vacía, ejecuta esto:
-- (Reemplaza 'tu_email@ejemplo.com' con el email que viste en el paso 1)

-- Opción A: Crear o actualizar tu perfil como admin
INSERT INTO profiles (id, email, role)
SELECT 
  id, 
  email, 
  'admin'
FROM auth.users
WHERE email = 'tu_email@ejemplo.com'
ON CONFLICT (id) 
DO UPDATE SET role = 'admin';

-- Opción B: Hacer admin al primer usuario registrado
INSERT INTO profiles (id, email, role)
SELECT 
  id, 
  email, 
  'admin'
FROM auth.users
ORDER BY created_at ASC
LIMIT 1
ON CONFLICT (id) 
DO UPDATE SET role = 'admin';

-- PASO 4: Verificar que el cambio se aplicó
SELECT 
  u.email,
  p.role,
  u.created_at
FROM auth.users u
LEFT JOIN profiles p ON u.id = p.id;

-- PASO 5: Si ves tu email con role = 'admin', ¡listo!
-- Cierra sesión y vuelve a iniciar sesión en tu aplicación

-- ============================================
-- SOLUCIÓN DE PROBLEMAS COMUNES
-- ============================================

-- Problema: "relation profiles does not exist"
-- Solución: La tabla no existe. Ejecuta primero supabase-setup.sql

-- Problema: "new row violates row-level security policy"
-- Solución: Deshabilita temporalmente RLS
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;

-- Luego inserta tu admin
INSERT INTO profiles (id, email, role)
SELECT id, email, 'admin'
FROM auth.users
WHERE email = 'tu_email@ejemplo.com'
ON CONFLICT (id) DO UPDATE SET role = 'admin';

-- Y vuelve a habilitar RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Problema: "No puedo ver mi perfil en la query"
-- Solución: Crea el perfil manualmente con tu UUID
INSERT INTO profiles (id, email, role) 
VALUES (
  'tu-user-id-uuid-aqui',
  'tu_email@ejemplo.com',
  'admin'
)
ON CONFLICT (id) DO UPDATE SET role = 'admin';

-- Para obtener tu UUID:
SELECT id FROM auth.users WHERE email = 'tu_email@ejemplo.com';

