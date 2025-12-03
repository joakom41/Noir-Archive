# 🔐 Solución Rápida - Acceso al Panel de Admin

## ⚠️ Problema
Te redirige al login o al inicio cuando intentas acceder a `/admin`

## ✅ Solución en 5 Pasos

### Paso 1: Verifica que estás logueado
1. Ve a [http://localhost:4321](http://localhost:4321)
2. En la esquina superior derecha, deberías ver tu nombre/email
3. Si dice "Iniciar sesión", primero inicia sesión

### Paso 2: Encuentra tu email
Anota el email con el que iniciaste sesión (lo necesitarás para el siguiente paso)

### Paso 3: Ve a Supabase
1. Abre [https://supabase.com](https://supabase.com)
2. Selecciona tu proyecto
3. Haz clic en **SQL Editor** (icono de base de datos en el menú lateral)

### Paso 4: Ejecuta este comando SQL

**IMPORTANTE**: Reemplaza `tu_email@ejemplo.com` con TU EMAIL REAL

```sql
-- Actualizar tu usuario a admin
UPDATE profiles 
SET role = 'admin' 
WHERE email = 'tu_email@ejemplo.com';
```

Haz clic en **RUN** (o presiona Ctrl+Enter)

### Paso 5: Verificar
Ejecuta este comando para confirmar:

```sql
SELECT id, email, role FROM profiles WHERE role = 'admin';
```

Deberías ver tu email con `role = 'admin'`

### Paso 6: Recarga tu aplicación
1. En tu navegador, ve a [http://localhost:4321/admin](http://localhost:4321/admin)
2. Si seguía logueado, puede que necesites cerrar sesión y volver a iniciar sesión
3. Ahora deberías poder acceder al panel de admin

---

## 🔍 ¿No sabes tu email?

Si no recuerdas con qué email te registraste:

```sql
-- Ver todos los usuarios
SELECT id, email, role, created_at FROM profiles ORDER BY created_at DESC;
```

Busca tu email en la lista y úsalo en el UPDATE del Paso 4.

---

## 🚨 ¿La tabla profiles está vacía?

Si el SELECT no muestra nada, ejecuta:

```sql
-- Ver usuarios en auth.users
SELECT id, email FROM auth.users;
```

Si ves usuarios ahí pero no en `profiles`, ejecuta:

```sql
-- Crear perfiles para usuarios existentes
INSERT INTO profiles (id, email, role)
SELECT id, email, 'customer'
FROM auth.users
ON CONFLICT (id) DO NOTHING;

-- Luego actualiza tu usuario a admin
UPDATE profiles 
SET role = 'admin' 
WHERE email = 'tu_email@ejemplo.com';
```

---

## ✅ Resultado Esperado

Después de estos pasos:
- ✅ Podrás acceder a [http://localhost:4321/admin](http://localhost:4321/admin)
- ✅ Verás el panel completo con Dashboard, Productos, Usuarios, Pedidos
- ✅ En la navbar verás tu nombre (no "Iniciar sesión")

---

## 🐛 Si todavía no funciona

Abre la consola del navegador (F12) y busca errores. Luego comparte el error específico.

