/**
 * Sistema de Control de Stock Real
 * 
 * Funciones:
 * - Verificar stock en tiempo real
 * - Reservar stock temporalmente
 * - Reducir stock al completar compra
 * - Restaurar stock si se cancela
 * - Alertas de stock bajo
 */

import { supabase } from './supabase';

// Configuración
const LOW_STOCK_THRESHOLD = 5;
const STOCK_RESERVATION_MINUTES = 15;

/**
 * Obtiene el stock actual de un producto
 * @param {string|number} productId 
 * @param {string} size - Opcional
 * @param {string} color - Opcional
 * @returns {Promise<{available: number, status: 'in_stock'|'low_stock'|'out_of_stock', reserved: number}>}
 */
export async function getStock(productId, size = null, color = null) {
  try {
    const { data: product, error } = await supabase
      .from('products')
      .select('stock, reserved_stock')
      .eq('id', productId)
      .single();

    if (error || !product) {
      console.error('Error obteniendo stock:', error);
      return { available: 0, status: 'out_of_stock', reserved: 0 };
    }

    let totalStock = 0;
    let reserved = 0;

    // Stock por variantes (talla|color)
    if (typeof product.stock === 'object' && product.stock !== null) {
      if (size && color) {
        const key = `${size}|${color}`;
        totalStock = product.stock[key] ?? 0;
        reserved = product.reserved_stock?.[key] ?? 0;
      } else {
        // Sumar todo el stock disponible
        totalStock = Object.values(product.stock).reduce((sum, qty) => sum + (qty || 0), 0);
        reserved = product.reserved_stock 
          ? Object.values(product.reserved_stock).reduce((sum, qty) => sum + (qty || 0), 0)
          : 0;
      }
    } else if (typeof product.stock === 'number') {
      // Stock simple
      totalStock = product.stock;
      reserved = product.reserved_stock || 0;
    }

    const available = Math.max(0, totalStock - reserved);
    
    let status = 'in_stock';
    if (available <= 0) {
      status = 'out_of_stock';
    } else if (available <= LOW_STOCK_THRESHOLD) {
      status = 'low_stock';
    }

    return { available, status, reserved, total: totalStock };
  } catch (error) {
    console.error('Error en getStock:', error);
    return { available: 0, status: 'out_of_stock', reserved: 0 };
  }
}

/**
 * Verifica si hay stock suficiente para una cantidad
 */
export async function checkStockAvailability(productId, quantity, size = null, color = null) {
  const { available, status } = await getStock(productId, size, color);
  
  return {
    isAvailable: available >= quantity,
    available,
    requested: quantity,
    shortage: Math.max(0, quantity - available),
    status
  };
}

/**
 * Verifica stock de múltiples items (carrito)
 */
export async function checkCartStock(cartItems) {
  const results = [];
  
  for (const item of cartItems) {
    const check = await checkStockAvailability(
      item.id, 
      item.qty, 
      item.size, 
      item.color
    );
    
    results.push({
      ...item,
      ...check
    });
  }
  
  const allAvailable = results.every(r => r.isAvailable);
  const unavailableItems = results.filter(r => !r.isAvailable);
  
  return {
    allAvailable,
    results,
    unavailableItems
  };
}

/**
 * Reduce el stock después de una compra exitosa
 */
export async function reduceStock(productId, quantity, size = null, color = null) {
  try {
    const { data: product, error: fetchError } = await supabase
      .from('products')
      .select('stock')
      .eq('id', productId)
      .single();

    if (fetchError || !product) {
      throw new Error(`Producto no encontrado: ${productId}`);
    }

    let newStock;

    if (typeof product.stock === 'object' && product.stock !== null && size && color) {
      // Stock por variantes
      const key = `${size}|${color}`;
      newStock = { ...product.stock };
      newStock[key] = Math.max(0, (newStock[key] || 0) - quantity);
    } else if (typeof product.stock === 'number') {
      // Stock simple
      newStock = Math.max(0, product.stock - quantity);
    } else {
      throw new Error('Estructura de stock inválida');
    }

    const { error: updateError } = await supabase
      .from('products')
      .update({ stock: newStock, updated_at: new Date().toISOString() })
      .eq('id', productId);

    if (updateError) {
      throw updateError;
    }

    return { success: true, newStock };
  } catch (error) {
    console.error('Error reduciendo stock:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Reduce stock de múltiples items (orden completa)
 */
export async function reduceOrderStock(orderItems) {
  const results = [];
  
  for (const item of orderItems) {
    const result = await reduceStock(
      item.id || item.product_id,
      item.qty || item.quantity,
      item.size,
      item.color
    );
    results.push({ ...item, ...result });
  }
  
  const allSuccess = results.every(r => r.success);
  
  return { allSuccess, results };
}

/**
 * Restaura stock (para cancelaciones)
 */
export async function restoreStock(productId, quantity, size = null, color = null) {
  try {
    const { data: product, error: fetchError } = await supabase
      .from('products')
      .select('stock')
      .eq('id', productId)
      .single();

    if (fetchError || !product) {
      throw new Error(`Producto no encontrado: ${productId}`);
    }

    let newStock;

    if (typeof product.stock === 'object' && product.stock !== null && size && color) {
      const key = `${size}|${color}`;
      newStock = { ...product.stock };
      newStock[key] = (newStock[key] || 0) + quantity;
    } else if (typeof product.stock === 'number') {
      newStock = product.stock + quantity;
    } else {
      throw new Error('Estructura de stock inválida');
    }

    const { error: updateError } = await supabase
      .from('products')
      .update({ stock: newStock, updated_at: new Date().toISOString() })
      .eq('id', productId);

    if (updateError) {
      throw updateError;
    }

    return { success: true, newStock };
  } catch (error) {
    console.error('Error restaurando stock:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Obtiene productos con stock bajo
 */
export async function getLowStockProducts() {
  try {
    const { data: products, error } = await supabase
      .from('products')
      .select('id, name, stock, images');

    if (error) throw error;

    const lowStock = [];

    for (const product of products || []) {
      if (typeof product.stock === 'object' && product.stock !== null) {
        // Verificar cada variante
        for (const [variant, qty] of Object.entries(product.stock)) {
          if (qty <= LOW_STOCK_THRESHOLD) {
            lowStock.push({
              ...product,
              variant,
              quantity: qty,
              status: qty <= 0 ? 'out_of_stock' : 'low_stock'
            });
          }
        }
      } else if (typeof product.stock === 'number') {
        if (product.stock <= LOW_STOCK_THRESHOLD) {
          lowStock.push({
            ...product,
            quantity: product.stock,
            status: product.stock <= 0 ? 'out_of_stock' : 'low_stock'
          });
        }
      }
    }

    return lowStock;
  } catch (error) {
    console.error('Error obteniendo productos con stock bajo:', error);
    return [];
  }
}

/**
 * Formatea el estado del stock para mostrar
 */
export function formatStockStatus(status, quantity) {
  switch (status) {
    case 'in_stock':
      return { text: 'En stock', class: 'text-green-500', icon: '✓' };
    case 'low_stock':
      return { text: `¡Últimas ${quantity} unidades!`, class: 'text-orange-500', icon: '⚠' };
    case 'out_of_stock':
      return { text: 'Agotado', class: 'text-red-500', icon: '✕' };
    default:
      return { text: 'Verificando...', class: 'text-gray-500', icon: '...' };
  }
}




