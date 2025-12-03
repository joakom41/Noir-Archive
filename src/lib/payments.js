/**
 * Sistema de Pagos Integrado
 * Soporta: MercadoPago y Stripe
 * 
 * Configuración en .env:
 * - MERCADOPAGO_PUBLIC_KEY
 * - MERCADOPAGO_ACCESS_TOKEN
 * - STRIPE_PUBLIC_KEY
 * - STRIPE_SECRET_KEY
 */

// Configuración de MercadoPago
export const mercadoPagoConfig = {
  publicKey: import.meta.env.PUBLIC_MERCADOPAGO_KEY || '',
  locale: 'es-AR',
};

// Configuración de Stripe
export const stripeConfig = {
  publicKey: import.meta.env.PUBLIC_STRIPE_KEY || '',
};

/**
 * Formatea el precio para mostrar
 */
export function formatPrice(amount, currency = 'ARS') {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: currency,
  }).format(amount);
}

/**
 * Calcula el total del carrito
 */
export function calculateCartTotal(items, shipping = 0) {
  const subtotal = items.reduce((sum, item) => sum + (item.price * item.qty), 0);
  return {
    subtotal,
    shipping,
    total: subtotal + shipping,
  };
}

/**
 * Genera los items para MercadoPago
 */
export function formatItemsForMercadoPago(cartItems) {
  return cartItems.map(item => ({
    id: String(item.id),
    title: `${item.name} - ${item.size || ''} ${item.color || ''}`.trim(),
    description: `Talla: ${item.size || 'N/A'}, Color: ${item.color || 'N/A'}`,
    picture_url: item.image,
    category_id: 'fashion',
    quantity: item.qty,
    currency_id: 'ARS',
    unit_price: item.price,
  }));
}

/**
 * Métodos de pago disponibles
 */
export const paymentMethods = [
  {
    id: 'card',
    name: 'Tarjeta de Crédito/Débito',
    icon: '💳',
    brands: ['visa', 'mastercard', 'amex', 'naranja', 'cabal'],
  },
  {
    id: 'mercadopago',
    name: 'MercadoPago',
    icon: '🔵',
    description: 'Paga con tu cuenta de MercadoPago',
  },
  {
    id: 'transfer',
    name: 'Transferencia Bancaria',
    icon: '🏦',
    description: 'CBU/Alias - Pago manual',
  },
  {
    id: 'cash',
    name: 'Efectivo',
    icon: '💵',
    description: 'Rapipago, Pago Fácil',
  },
];

