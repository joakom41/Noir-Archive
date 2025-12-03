# 🔐 Configuración de Administrador

## Problema
Si al intentar acceder a `/admin` te redirige al login o al inicio, es porque tu usuario aún no tiene permisos de administrador.

## Solución Rápida

### Paso 1: Accede a Supabase
1. Ve a [https://supabase.com](https://supabase.com)
2. Inicia sesión en tu proyecto
3. Ve a la sección **SQL Editor** (icono de base de datos en el menú lateral)

### Paso 2: Ejecuta el Script SQL
Copia y pega este código en el SQL Editor (reemplaza `tu_email@ejemplo.com` con el email que usaste para registrarte):

```sql
UPDATE profiles 
SET role = 'admin' 
WHERE email = 'tu_email@ejemplo.com';
```

### Paso 3: Verifica el Cambio
Ejecuta este query para confirmar que el cambio se aplicó:

```sql
SELECT id, email, role, created_at 
FROM profiles 
WHERE role = 'admin';
```

Deberías ver tu usuario con `role = 'admin'`.

### Paso 4: Recarga la Aplicación
1. Cierra sesión en tu aplicación (si estás logueado)
2. Vuelve a iniciar sesión
3. Ahora deberías poder acceder a `/admin` sin problemas

---

## Alternativas

### Opción A: No sabes tu email exacto
Si no recuerdas el email con el que te registraste, primero ejecuta:

```sql
SELECT id, email, role FROM profiles;
```

Esto te mostrará todos los usuarios. Busca tu email y luego usa el UPDATE con ese email.

### Opción B: Configurar el primer usuario como admin
Si eres el primer usuario registrado:

```sql
UPDATE profiles 
SET role = 'admin' 
WHERE id = (SELECT id FROM profiles ORDER BY created_at ASC LIMIT 1);
```

---

## ⚠️ Importante

- Solo usuarios con `role = 'admin'` en la tabla `profiles` pueden acceder al panel de administrador
- Por seguridad, los nuevos usuarios se registran como `customer` por defecto
- Debes configurar manualmente el rol de admin en la base de datos
- No compartas acceso de admin con usuarios no confiables

---

## Verificación

Después de ejecutar el script, verifica que funciona:

1. ✅ Inicia sesión en tu aplicación
2. ✅ Ve a [http://localhost:4321/admin](http://localhost:4321/admin)
3. ✅ Deberías ver el panel de administrador (no redirigir)
4. ✅ En la navbar debería aparecer tu nombre en lugar de "Iniciar sesión"

Si aún tienes problemas, revisa la consola del navegador para ver errores.


