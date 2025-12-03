-- ============================================
-- SCRIPT PARA CONFIGURAR STOCK DE PRODUCTOS
-- ============================================
-- Ejecuta este script en el SQL Editor de Supabase

-- PASO 1: Ver la estructura actual de tus productos
SELECT id, name, stock, sizes, colors 
FROM products 
LIMIT 5;

-- PASO 2: Si el campo 'stock' es de tipo INTEGER, necesitas cambiarlo a JSONB
-- Primero, crea una nueva columna temporal
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS stock_jsonb JSONB;

-- PASO 3: Migrar stock simple a formato de objeto
-- Este UPDATE crea el stock para todas las combinaciones de talla/color
UPDATE products
SET stock_jsonb = (
  SELECT jsonb_object_agg(
    combo, 
    COALESCE((products.stock)::int, 10) -- Usa el stock existente o 10 por defecto
  )
  FROM (
    SELECT 
      CONCAT(size_elem::text, '|', color_elem::text) as combo
    FROM 
      jsonb_array_elements_text(COALESCE(sizes, '[]'::jsonb)) as size_elem,
      jsonb_array_elements_text(COALESCE(colors, '[]'::jsonb)) as color_elem
  ) combos
)
WHERE 
  sizes IS NOT NULL 
  AND colors IS NOT NULL
  AND jsonb_array_length(sizes) > 0
  AND jsonb_array_length(colors) > 0;

-- PASO 4: Para productos sin tallas/colores (stock simple)
-- Dejar el stock como número simple
-- (No hacer nada, el código manejará ambos casos)

-- PASO 5: Verificar el resultado
SELECT 
  id, 
  name, 
  stock as stock_original,
  stock_jsonb as stock_nuevo,
  sizes,
  colors
FROM products
LIMIT 5;

-- PASO 6: Si todo se ve bien, reemplaza la columna stock con stock_jsonb
-- CUIDADO: Esto es irreversible, asegúrate de hacer un backup primero
/*
ALTER TABLE products DROP COLUMN stock;
ALTER TABLE products RENAME COLUMN stock_jsonb TO stock;
*/

-- ============================================
-- CONFIGURACIÓN MANUAL PARA UN PRODUCTO ESPECÍFICO
-- ============================================
-- Si prefieres configurar manualmente un producto:

-- Ejemplo 1: Producto con tallas y colores
UPDATE products
SET stock = '{
  "S|Negro": 10,
  "M|Negro": 15,
  "L|Negro": 8,
  "S|Blanco": 12,
  "M|Blanco": 20,
  "L|Blanco": 5
}'::jsonb
WHERE name = 'Nombre de tu producto';

-- Ejemplo 2: Configurar stock para TODOS los productos con un valor por defecto
UPDATE products
SET stock_jsonb = '{
  "S|Negro": 10,
  "M|Negro": 10,
  "L|Negro": 10,
  "XL|Negro": 10
}'::jsonb
WHERE name LIKE '%campera%'; -- Ajusta el filtro según tus productos

-- ============================================
-- VERIFICACIÓN FINAL
-- ============================================
-- Verifica que el stock esté correctamente formateado
SELECT 
  id,
  name,
  stock,
  stock_jsonb,
  stock_jsonb->'M|Negro' as stock_m_negro,
  sizes,
  colors
FROM products;


