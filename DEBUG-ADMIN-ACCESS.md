# 🔍 Debug: Acceso al Panel de Admin

## Cambios Realizados

He agregado **logs detallados** para ver exactamente qué está pasando. Ahora podrás ver en la consola por qué no puedes acceder.

---

## 🚀 Paso a Paso para Solucionar

### Paso 1: Ver los Logs en la Terminal

1. **Detén el servidor de desarrollo** (Ctrl+C)
2. **Inicia el servidor nuevamente**:
   ```bash
   npm run dev
   ```
3. **Mantén la terminal visible** - aquí aparecerán los logs

### Paso 2: Intentar Acceder al Admin

1. Abre tu navegador en `http://localhost:4321/admin`
2. **Mira la TERMINAL** (no la consola del navegador)
3. Verás mensajes como estos:

```
[ADMIN PAGE] Session: tu_email@ejemplo.com
[ADMIN PAGE] Profile: { role: 'customer' } Error: null
[ADMIN PAGE] Is admin? false
[ADMIN PAGE] User is not admin, redirecting to /
```

---

## 📋 Diagnóstico según los Logs

### Caso 1: "No session, redirecting to /auth"

**Problema**: No estás logueado

**Solución**:
1. Ve a `/auth`
2. Inicia sesión con tu cuenta
3. Vuelve a intentar acceder a `/admin`

---

### Caso 2: "Profile: null Error: {...}"

**Problema**: Tu perfil no existe en la tabla `profiles`

**Solución** - Ejecuta en Supabase:

```sql
-- Ver tu usuario
SELECT id, email FROM auth.users;

-- Crear tu perfil como admin
INSERT INTO profiles (id, email, role)
SELECT id, email, 'admin'
FROM auth.users
WHERE email = 'TU_EMAIL_AQUI@ejemplo.com'
ON CONFLICT (id) DO UPDATE SET role = 'admin';
```

---

### Caso 3: "Profile: { role: 'customer' } ... Is admin? false"

**Problema**: Tu perfil existe pero tiene rol de 'customer'

**Solución** - Ejecuta en Supabase:

```sql
-- Cambiar tu rol a admin
UPDATE profiles 
SET role = 'admin' 
WHERE email = 'TU_EMAIL_AQUI@ejemplo.com';

-- Verificar
SELECT email, role FROM profiles WHERE email = 'TU_EMAIL_AQUI@ejemplo.com';
```

---

### Caso 4: Error de RLS (Row Level Security)

**Síntomas**: 
```
Error: new row violates row-level security policy
```

**Solución Temporal** - Ejecuta en Supabase:

```sql
-- Deshabilitar RLS temporalmente
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;

-- Crear/actualizar tu perfil
INSERT INTO profiles (id, email, role)
SELECT id, email, 'admin'
FROM auth.users
WHERE email = 'TU_EMAIL_AQUI@ejemplo.com'
ON CONFLICT (id) DO UPDATE SET role = 'admin';

-- Volver a habilitar RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
```

---

## 🎯 Script SQL Todo-en-Uno

Copia y pega esto en Supabase SQL Editor (reemplaza el email):

```sql
-- 1. Ver tu información
SELECT 
  u.id,
  u.email as "Tu Email",
  u.created_at as "Fecha Registro",
  p.role as "Rol Actual"
FROM auth.users u
LEFT JOIN profiles p ON u.id = p.id
WHERE u.email = 'TU_EMAIL_AQUI@ejemplo.com';

-- 2. Si el rol es NULL o 'customer', ejecuta esto:
INSERT INTO profiles (id, email, role)
SELECT id, email, 'admin'
FROM auth.users
WHERE email = 'TU_EMAIL_AQUI@ejemplo.com'
ON CONFLICT (id) 
DO UPDATE SET role = 'admin';

-- 3. Verificar que funcionó
SELECT 
  u.email,
  p.role,
  CASE 
    WHEN p.role = 'admin' THEN '✅ LISTO PARA ADMIN'
    ELSE '❌ NECESITA ROL ADMIN'
  END as "Estado"
FROM auth.users u
LEFT JOIN profiles p ON u.id = p.id
WHERE u.email = 'TU_EMAIL_AQUI@ejemplo.com';
```

---

## 🔄 Después de Ejecutar el SQL

1. **Cierra sesión** en tu aplicación
2. **Vuelve a iniciar sesión**
3. Ve a `/admin`
4. **Revisa los logs en la terminal**:
   - Debería decir: `[ADMIN PAGE] Is admin? true`
   - Ya no debería redirigir

---

## 🆘 Si Nada Funciona

### Opción A: Acceso Temporal Sin BD

Edita `src/pages/admin.astro` línea 19, cambia:

```javascript
const isAdmin = profile?.role === 'admin' || 
                session.user.user_metadata?.role === 'admin';
```

Por:

```javascript
const isAdmin = true; // ⚠️ SOLO PARA DESARROLLO
```

**IMPORTANTE**: Esto es **INSEGURO**, úsalo solo en desarrollo local y reviértelo después.

### Opción B: Verificar que la Tabla Existe

```sql
-- Ver si la tabla profiles existe
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name = 'profiles';

-- Si NO aparece nada, ejecuta el archivo supabase-setup.sql completo
```

---

## 📝 Checklist Final

- [ ] El servidor está corriendo (`npm run dev`)
- [ ] Estoy viendo los logs en la terminal
- [ ] Estoy logueado en la aplicación
- [ ] Ejecuté el SQL para asignarme rol admin
- [ ] Cerré y volví a iniciar sesión
- [ ] Los logs dicen `Is admin? true`
- [ ] ¡Puedo acceder a /admin!

---

## 💡 Ejemplo Completo

```bash
# Terminal
npm run dev

# Navegador: ir a /auth → iniciar sesión
# Terminal muestra:
[ADMIN PAGE] Session: juan@ejemplo.com
[ADMIN PAGE] Profile: { role: 'customer' }
[ADMIN PAGE] Is admin? false

# Supabase SQL Editor:
UPDATE profiles SET role = 'admin' WHERE email = 'juan@ejemplo.com';

# Navegador: cerrar sesión → volver a iniciar sesión
# Navegador: ir a /admin

# Terminal muestra:
[ADMIN PAGE] Session: juan@ejemplo.com  
[ADMIN PAGE] Profile: { role: 'admin' }
[ADMIN PAGE] Is admin? true

# ✅ ¡Funciona!
```

---

## 📞 Información para Soporte

Si sigues teniendo problemas, copia y envía:

1. Los logs de tu terminal cuando intentas acceder
2. El resultado de este SQL:
   ```sql
   SELECT email, role FROM profiles;
   ```
3. Tu sistema operativo y versión de Node

---

¡Con estos logs detallados podrás ver exactamente qué está fallando! 🔍

