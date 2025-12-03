# 📦 Configuración de Stock - Guía Completa

## Problema Identificado

Has encontrado dos problemas relacionados:
1. ❌ El botón "Añadir al carrito" no funciona
2. ❌ Al seleccionar talla/color en el modal, siempre dice "sin stock"

## Causa

El sistema espera que el campo `stock` en la base de datos esté estructurado de una forma específica cuando los productos tienen tallas y colores.

---

## ✅ Solución Implementada

He modificado el código para que sea **más flexible** y maneje 3 casos:

1. **Productos sin tallas ni colores** → Stock simple (número)
2. **Productos con tallas/colores** → Stock por variante (objeto JSON)
3. **Productos sin stock definido** → Asume disponibilidad ilimitada

---

## 🔧 Configuración en Supabase

### Opción 1: Configuración Rápida (Temporal)

Si quieres probar rápidamente, configura el stock como número simple:

```sql
-- Dar stock de 100 unidades a todos los productos
UPDATE products SET stock = 100;

-- O solo a productos específicos
UPDATE products 
SET stock = 50 
WHERE name LIKE '%campera%';
```

### Opción 2: Configuración Completa (Recomendada)

Para productos con tallas y colores, usa este formato:

```sql
-- Ejemplo: Configurar stock para una campera
UPDATE products
SET stock = '{
  "S|Negro": 10,
  "M|Negro": 15,
  "L|Negro": 8,
  "XL|Negro": 5,
  "S|Blanco": 12,
  "M|Blanco": 20,
  "L|Blanco": 7,
  "XL|Blanco": 3
}'::jsonb
WHERE name = 'Campera Adidas Originals';
```

**Formato de la clave**: `"TALLA|COLOR"` (tal cual aparece en los arrays `sizes` y `colors`)

---

## 📋 Pasos para Configurar

### Paso 1: Verificar la estructura actual

```sql
SELECT 
  id, 
  name, 
  stock, 
  sizes, 
  colors 
FROM products 
LIMIT 5;
```

### Paso 2: Verificar el tipo de columna

```sql
SELECT 
  column_name, 
  data_type 
FROM information_schema.columns 
WHERE table_name = 'products' 
AND column_name = 'stock';
```

### Paso 3A: Si `stock` es INTEGER

Opción simple - dar stock numérico:
```sql
UPDATE products SET stock = 100;
```

### Paso 3B: Si `stock` es JSONB (Recomendado)

Configurar stock por variante:

```sql
-- Para cada producto, crea combinaciones de talla/color
UPDATE products
SET stock = '{
  "S|Negro": 10,
  "M|Negro": 15,
  "L|Negro": 12,
  "XL|Negro": 8
}'::jsonb
WHERE id = 'tu-product-id';
```

### Paso 4: Verificar que funciona

```sql
SELECT 
  name,
  stock,
  stock->'M|Negro' as stock_m_negro,
  sizes,
  colors
FROM products;
```

---

## 🎯 Casos de Uso

### Caso 1: Producto Simple (sin variantes)

```sql
-- Remera básica sin tallas ni colores
UPDATE products
SET 
  stock = 50,
  sizes = NULL,
  colors = NULL
WHERE name = 'Remera Básica';
```

### Caso 2: Solo Tallas

```sql
UPDATE products
SET stock = '{
  "S|": 10,
  "M|": 15,
  "L|": 12
}'::jsonb
WHERE name = 'Producto con solo tallas';
```

### Caso 3: Tallas y Colores (Completo)

```sql
UPDATE products
SET stock = '{
  "S|Negro": 5,
  "M|Negro": 10,
  "L|Negro": 8,
  "S|Blanco": 7,
  "M|Blanco": 12,
  "L|Blanco": 6
}'::jsonb
WHERE name = 'Producto completo';
```

---

## 🔍 Troubleshooting

### Problema: "No encuentra stock en ninguna combinación"

**Solución**: Verifica que las claves del objeto stock coincidan **exactamente** con las tallas y colores del producto.

```sql
-- Ver qué tallas y colores tiene el producto
SELECT name, sizes, colors FROM products WHERE id = 'tu-id';

-- Ejemplo de resultado:
-- sizes: ["S", "M", "L"]
-- colors: ["Negro", "Blanco"]

-- El stock debe tener estas claves EXACTAS:
-- "S|Negro", "M|Negro", "L|Negro"
-- "S|Blanco", "M|Blanco", "L|Blanco"
```

### Problema: "El botón sigue sin funcionar"

1. Abre la consola del navegador (F12)
2. Busca errores en rojo
3. Verifica que `window.catalogProducts` esté definido

```javascript
// En la consola del navegador:
console.log(window.catalogProducts);
```

### Problema: "Stock es NULL"

```sql
-- Si el stock está en NULL, configúralo
UPDATE products 
SET stock = 100 
WHERE stock IS NULL;
```

---

## ✨ Mejoras Implementadas

El código ahora:
- ✅ Maneja stock simple (número)
- ✅ Maneja stock por variantes (objeto JSON)
- ✅ Asume disponibilidad si no hay stock definido
- ✅ Muestra mensajes claros en el modal
- ✅ Valida stock antes de agregar al carrito

---

## 📝 Ejemplo Completo

```sql
-- 1. Ver productos actuales
SELECT id, name, stock, sizes, colors FROM products;

-- 2. Configurar stock para producto con variantes
UPDATE products
SET stock = '{
  "S|Negro": 10,
  "M|Negro": 15,
  "L|Negro": 12,
  "XL|Negro": 8,
  "S|Blanco": 7,
  "M|Blanco": 14,
  "L|Blanco": 10,
  "XL|Blanco": 5
}'::jsonb,
sizes = '["S", "M", "L", "XL"]'::jsonb,
colors = '["Negro", "Blanco"]'::jsonb
WHERE name LIKE '%campera%';

-- 3. Verificar
SELECT 
  name,
  stock->'M|Negro' as stock_m_negro,
  sizes,
  colors
FROM products
WHERE name LIKE '%campera%';
```

---

## 🚀 Próximos Pasos

1. Ejecuta el script SQL `fix-product-stock.sql`
2. Recarga tu aplicación
3. Prueba añadir productos al carrito
4. Selecciona diferentes tallas/colores en el modal
5. Verifica que el stock se muestra correctamente

Si sigues teniendo problemas, revisa la consola del navegador para ver errores específicos.


