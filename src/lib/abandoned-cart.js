/**
 * Sistema de Carrito Abandonado
 * 
 * Funcionalidades:
 * - Detecta cuando el usuario deja productos en el carrito
 * - Guarda timestamp de última actividad
 * - Prepara datos para envío de email recordatorio
 * - Genera código de descuento para recuperación
 */

const CART_KEY = 'cart';
const CART_ACTIVITY_KEY = 'cart_activity';
const ABANDONED_THRESHOLD = 60 * 60 * 1000; // 1 hora en ms
const REMINDER_SENT_KEY = 'cart_reminder_sent';

/**
 * Registra actividad del carrito
 */
export function trackCartActivity() {
  const cart = getCart();
  if (cart.length === 0) {
    localStorage.removeItem(CART_ACTIVITY_KEY);
    return;
  }

  const activity = {
    timestamp: Date.now(),
    itemCount: cart.length,
    totalValue: cart.reduce((sum, item) => sum + (item.price * item.qty), 0),
    items: cart.map(item => ({
      id: item.id,
      name: item.name,
      price: item.price,
      qty: item.qty,
      size: item.size,
      color: item.color,
      image: item.image
    }))
  };

  localStorage.setItem(CART_ACTIVITY_KEY, JSON.stringify(activity));
}

/**
 * Obtiene el carrito actual
 */
function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) || '[]');
  } catch {
    return [];
  }
}

/**
 * Verifica si el carrito está abandonado
 */
export function isCartAbandoned() {
  const activityStr = localStorage.getItem(CART_ACTIVITY_KEY);
  if (!activityStr) return false;

  try {
    const activity = JSON.parse(activityStr);
    const timeSinceActivity = Date.now() - activity.timestamp;
    const cart = getCart();
    
    return cart.length > 0 && timeSinceActivity > ABANDONED_THRESHOLD;
  } catch {
    return false;
  }
}

/**
 * Obtiene datos del carrito abandonado
 */
export function getAbandonedCartData() {
  const activityStr = localStorage.getItem(CART_ACTIVITY_KEY);
  if (!activityStr) return null;

  try {
    const activity = JSON.parse(activityStr);
    const cart = getCart();
    
    if (cart.length === 0) return null;

    return {
      items: cart,
      itemCount: cart.length,
      totalValue: cart.reduce((sum, item) => sum + (item.price * item.qty), 0),
      abandonedAt: new Date(activity.timestamp).toISOString(),
      hoursSinceAbandoned: Math.floor((Date.now() - activity.timestamp) / (60 * 60 * 1000))
    };
  } catch {
    return null;
  }
}

/**
 * Genera un código de descuento único para recuperación
 */
export function generateRecoveryCode(userEmail) {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `VUELVE${random}${timestamp.slice(-4)}`;
}

/**
 * Prepara los datos para enviar email de carrito abandonado
 */
export function prepareAbandonedCartEmail(userEmail, userName = '') {
  const cartData = getAbandonedCartData();
  if (!cartData) return null;

  const recoveryCode = generateRecoveryCode(userEmail);
  const discountPercent = 5; // 5% de descuento para primera compra

  return {
    to: userEmail,
    subject: `${userName ? userName + ', t' : 'T'}e olvidaste algo en tu carrito 🛒`,
    template: 'abandoned_cart',
    data: {
      userName: userName || 'Hola',
      items: cartData.items.map(item => ({
        name: item.name,
        size: item.size || 'Única',
        color: item.color || 'Original',
        price: formatPrice(item.price),
        qty: item.qty,
        image: item.image,
        subtotal: formatPrice(item.price * item.qty)
      })),
      totalItems: cartData.itemCount,
      subtotal: formatPrice(cartData.totalValue),
      discountCode: recoveryCode,
      discountPercent: discountPercent,
      discountAmount: formatPrice(cartData.totalValue * (discountPercent / 100)),
      finalTotal: formatPrice(cartData.totalValue * (1 - discountPercent / 100)),
      cartUrl: `${typeof window !== 'undefined' ? window.location.origin : ''}/checkout?recovery=${recoveryCode}`,
      expiresIn: '24 horas'
    }
  };
}

function formatPrice(amount) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS'
  }).format(amount);
}

/**
 * Verifica si ya se envió recordatorio
 */
export function wasReminderSent() {
  const sent = localStorage.getItem(REMINDER_SENT_KEY);
  if (!sent) return false;
  
  try {
    const { timestamp } = JSON.parse(sent);
    // Si han pasado más de 24 horas, permitir nuevo recordatorio
    return Date.now() - timestamp < 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

/**
 * Marca que se envió el recordatorio
 */
export function markReminderSent() {
  localStorage.setItem(REMINDER_SENT_KEY, JSON.stringify({
    timestamp: Date.now()
  }));
}

/**
 * Limpia datos de carrito abandonado (cuando completa la compra)
 */
export function clearAbandonedCartData() {
  localStorage.removeItem(CART_ACTIVITY_KEY);
  localStorage.removeItem(REMINDER_SENT_KEY);
}

/**
 * Muestra popup de retención cuando el usuario intenta irse
 */
export function initExitIntent(callback) {
  let triggered = false;
  
  document.addEventListener('mouseout', (e) => {
    if (triggered) return;
    
    // Solo en desktop, cuando el mouse sale por arriba (hacia la X del navegador)
    if (e.clientY <= 0 && window.innerWidth > 768) {
      const cart = getCart();
      if (cart.length > 0) {
        triggered = true;
        callback(getAbandonedCartData());
      }
    }
  });

  // En mobile, detectar cuando el usuario cambia de tab
  document.addEventListener('visibilitychange', () => {
    if (triggered) return;
    
    if (document.hidden) {
      const cart = getCart();
      if (cart.length > 0) {
        trackCartActivity(); // Guardar estado actual
      }
    }
  });
}

