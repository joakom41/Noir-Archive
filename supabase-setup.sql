-- ============================================
-- SCRIPT SQL PARA SUPABASE
-- Sistema de Pedidos y Perfiles
-- ============================================

-- 1. Tabla de Perfiles de Usuario
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  phone TEXT,
  address TEXT,
  city TEXT,
  postal_code TEXT,
  country TEXT DEFAULT 'Argentina',
  role TEXT DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Tabla de Pedidos (Orders)
CREATE TABLE IF NOT EXISTS orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
  total DECIMAL(10, 2) NOT NULL,
  subtotal DECIMAL(10, 2),
  shipping_cost DECIMAL(10, 2) DEFAULT 0,
  discount_amount DECIMAL(10, 2) DEFAULT 0,
  discount_code TEXT,
  transfer_discount DECIMAL(10, 2) DEFAULT 0,
  shipping_address JSONB,
  payment_method TEXT,
  payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Tabla de Items de Pedido (Order Items)
CREATE TABLE IF NOT EXISTS order_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  product_price DECIMAL(10, 2) NOT NULL,
  product_image TEXT,
  size TEXT,
  color TEXT,
  quantity INTEGER NOT NULL DEFAULT 1,
  subtotal DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TRIGGERS Y FUNCIONES
-- ============================================

-- Trigger para crear perfil automáticamente al registrarse
-- NOTA: El rol de admin debe asignarse manualmente en la base de datos
-- por motivos de seguridad. Los nuevos usuarios siempre son 'customer'
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, role)
  VALUES (
    NEW.id,
    NEW.email,
    'customer'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Crear trigger si no existe
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Trigger para actualizar updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Aplicar trigger a profiles
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Aplicar trigger a orders
DROP TRIGGER IF EXISTS update_orders_updated_at ON orders;
CREATE TRIGGER update_orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

-- Habilitar RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

-- Función auxiliar para verificar admin sin recursión (SECURITY DEFINER rompe el bucle RLS)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Políticas para PROFILES
CREATE POLICY "Los usuarios pueden ver su propio perfil"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Los usuarios pueden actualizar su propio perfil"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Los admins pueden ver todos los perfiles"
  ON profiles FOR SELECT
  USING ( is_admin() );

-- Políticas para ORDERS
CREATE POLICY "Los usuarios pueden ver sus propios pedidos"
  ON orders FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Los usuarios pueden crear sus propios pedidos"
  ON orders FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Los admins pueden ver todos los pedidos"
  ON orders FOR SELECT
  USING ( is_admin() );

CREATE POLICY "Los usuarios pueden actualizar sus propios pedidos (solo cancelar)"
  ON orders FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id 
    AND status IN ('pending', 'processing')
    AND NEW.status = 'cancelled'
  );

CREATE POLICY "Los admins pueden actualizar pedidos"
  ON orders FOR UPDATE
  USING ( is_admin() );

-- Políticas para ORDER_ITEMS
CREATE POLICY "Los usuarios pueden ver items de sus pedidos"
  ON order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_items.order_id
      AND orders.user_id = auth.uid()
    )
  );

CREATE POLICY "Los usuarios pueden crear items en sus pedidos"
  ON order_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_items.order_id
      AND orders.user_id = auth.uid()
    )
  );

CREATE POLICY "Los admins pueden ver todos los items"
  ON order_items FOR SELECT
  USING ( is_admin() );

-- ============================================
-- 4. Tabla de Suscriptores Newsletter
-- ============================================

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  subscribed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  is_active BOOLEAN DEFAULT TRUE,
  source TEXT DEFAULT 'website',
  unsubscribed_at TIMESTAMP WITH TIME ZONE
);

-- Habilitar RLS para newsletter
ALTER TABLE newsletter_subscribers ENABLE ROW LEVEL SECURITY;

-- Política: Cualquiera puede suscribirse (INSERT público)
CREATE POLICY "Cualquiera puede suscribirse al newsletter"
  ON newsletter_subscribers FOR INSERT
  WITH CHECK (TRUE);

-- Política: Solo admins pueden ver suscriptores
CREATE POLICY "Los admins pueden ver suscriptores"
  ON newsletter_subscribers FOR SELECT
  USING ( is_admin() );

-- Política: Solo admins pueden actualizar suscriptores
CREATE POLICY "Los admins pueden actualizar suscriptores"
  ON newsletter_subscribers FOR UPDATE
  USING ( is_admin() );

-- ============================================
-- TABLA DE NOTIFICACIONES DE STOCK
-- ============================================

-- Tabla para guardar solicitudes de notificación cuando hay stock
CREATE TABLE IF NOT EXISTS stock_notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  product_name TEXT,
  size TEXT,
  color TEXT,
  notified BOOLEAN DEFAULT FALSE,
  notified_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Habilitar RLS
ALTER TABLE stock_notifications ENABLE ROW LEVEL SECURITY;

-- Política: Cualquiera puede solicitar notificación
CREATE POLICY "Cualquiera puede solicitar notificación de stock"
  ON stock_notifications FOR INSERT
  WITH CHECK (TRUE);

-- Política: Solo admins pueden ver notificaciones
CREATE POLICY "Los admins pueden ver notificaciones de stock"
  ON stock_notifications FOR SELECT
  USING ( is_admin() );

-- Política: Solo admins pueden actualizar notificaciones
CREATE POLICY "Los admins pueden actualizar notificaciones de stock"
  ON stock_notifications FOR UPDATE
  USING ( is_admin() );

-- ============================================
-- ÍNDICES PARA MEJOR RENDIMIENTO
-- ============================================

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_newsletter_email ON newsletter_subscribers(email);
CREATE INDEX IF NOT EXISTS idx_newsletter_active ON newsletter_subscribers(is_active);
CREATE INDEX IF NOT EXISTS idx_stock_notif_product ON stock_notifications(product_id);
CREATE INDEX IF NOT EXISTS idx_stock_notif_email ON stock_notifications(email);
CREATE INDEX IF NOT EXISTS idx_stock_notif_notified ON stock_notifications(notified);

-- ============================================
-- DATOS DE EJEMPLO (OPCIONAL)
-- ============================================

-- Insertar perfil para usuario existente (si ya existe)
-- NOTA: Para asignar rol de admin, ejecuta manualmente:
-- UPDATE profiles SET role = 'admin' WHERE email = 'tu_email@ejemplo.com';
INSERT INTO profiles (id, email, role)
SELECT id, email, 'customer'
FROM auth.users
ON CONFLICT (id) DO NOTHING;

-- ============================================
-- VERIFICACIÓN
-- ============================================

-- Ver todas las tablas creadas
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('profiles', 'orders', 'order_items');

-- Ver políticas de RLS
SELECT schemaname, tablename, policyname 
FROM pg_policies 
WHERE tablename IN ('profiles', 'orders', 'order_items');
