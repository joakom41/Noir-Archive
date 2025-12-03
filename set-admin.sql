-- ============================================
-- SCRIPT PARA CONFIGURAR USUARIO COMO ADMIN
-- ============================================
-- Ejecuta este script en el SQL Editor de Supabase
-- Reemplaza 'tu_email@ejemplo.com' con tu email real

-- Opción 1: Configurar admin por email
UPDATE profiles 
SET role = 'admin' 
WHERE email = 'tu_email@ejemplo.com';

-- Opción 2: Ver todos los usuarios disponibles
-- Ejecuta esto primero si no sabes tu email exacto:
-- SELECT id, email, role FROM profiles;

-- Opción 3: Configurar el primer usuario registrado como admin
-- UPDATE profiles 
-- SET role = 'admin' 
-- WHERE id = (SELECT id FROM profiles ORDER BY created_at ASC LIMIT 1);

-- Verificar que el cambio se aplicó correctamente
SELECT id, email, role, created_at 
FROM profiles 
WHERE role = 'admin';


