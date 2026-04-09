
-- ==========================================================
-- SCRIPT DE CREACIÓN DE TABLAS: RIFAS Y RECAUDOS (PAGOS)
-- ==========================================================

-- 1. TABLA: rifas (raffles)
-- Almacena la configuración de cada sorteo organizado por el club o equipo.
CREATE TABLE raffles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE, -- ID del club dueño de la rifa
  team_id UUID REFERENCES teams(id) ON DELETE SET NULL, -- Opcional: ID del equipo que organiza (si no es de todo el club)
  name TEXT NOT NULL, -- Nombre descriptivo de la rifa
  price_per_number NUMERIC(12,2) NOT NULL, -- Precio de cada boleta/número
  total_numbers INT NOT NULL DEFAULT 100, -- Cantidad de números (ej: 100 para 00-99)
  prize TEXT NOT NULL, -- Descripción del premio
  draw_date DATE, -- Fecha en que se realizará el sorteo
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'finished', 'cancelled')), -- Estado del sorteo
  created_at TIMESTAMPTZ DEFAULT now() -- Fecha de creación automática
);

-- 2. TABLA: rifa_numeros (raffle_numbers)
-- Almacena el estado individual de cada número de una rifa.
CREATE TABLE raffle_numbers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  raffle_id UUID NOT NULL REFERENCES raffles(id) ON DELETE CASCADE, -- Vínculo con la rifa
  number TEXT NOT NULL, -- Guardamos como texto para permitir números como '00' o '05'
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'reserved', 'paid')), -- Estado del número
  buyer_name TEXT, -- Nombre de quien compra la boleta
  buyer_phone TEXT, -- Teléfono de contacto del comprador
  seller_id UUID REFERENCES players(id) ON DELETE SET NULL, -- Opcional: Jugador que vendió el número (para premios al vendedor)
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (raffle_id, number) -- Asegura que un número no se venda dos veces en la misma rifa
);

-- 3. TABLA: collection_events (Antes 'event')
-- Define un motivo de recaudo específico (Uniformes, Inscripciones, etc.)
CREATE TABLE collection_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  team_id UUID REFERENCES teams(id) ON DELETE SET NULL, -- Opcional: Si el recaudo es solo para un equipo
  name TEXT NOT NULL, -- Nombre del evento (ej: "Pago Uniforme 2024")
  description TEXT, -- Detalles adicionales sobre el cobro
  amount_required NUMERIC(12,2) NOT NULL, -- Monto total que debe pagar cada jugador habilitado
  deadline DATE, -- Fecha límite para completar el pago
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'closed')), -- Para cerrar el recaudo una vez finalice
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. TABLA: event_payments (pagos_eventos)
-- Registro de cada transacción o abono realizado por los jugadores para un evento.
CREATE TABLE event_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES collection_events(id) ON DELETE CASCADE, -- El evento al que abona
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE, -- El jugador que realiza el pago
  amount_paid NUMERIC(12,2) NOT NULL, -- El monto que está pagando en esta transacción (permite abonos)
  payment_date DATE DEFAULT CURRENT_DATE, -- Fecha en que se recibe el dinero
  notes TEXT, -- Observaciones (ej: "Pagó por transferencia", "Abono de la mitad")
  created_at TIMESTAMPTZ DEFAULT now()
);

-- COMENTARIOS DE SEGURIDAD (OPCIONAL - RLS):
-- Habilitar RLS para que solo usuarios del club vean sus propios datos.
ALTER TABLE raffles ENABLE ROW LEVEL SECURITY;
ALTER TABLE raffle_numbers ENABLE ROW LEVEL SECURITY;
ALTER TABLE collection_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_payments ENABLE ROW LEVEL SECURITY;
