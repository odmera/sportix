export interface UserProfile {
  name: string;
  logoUrl?: string;
  primaryColor?: string;
  accentColor?: string;
}

export interface TeamMember {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  role_id?: string;
  member_function: 'PERSONAL_ADMINISTRATIVO' | 'PROFESIONAL_SERVICIOS';
  enabled: boolean;
  user_id?: string;
  club_id: string;
}

// --- Entidades de Fútbol Amateur ---

export type PlayerPosition = 
  | 'Portero' 
  | 'Defensa' 
  | 'Lateral' 
  | 'Mediocentro' 
  | 'Volante Mixto' 
  | 'Volante Creación' 
  | 'Extremo' 
  | 'Delantero';

export interface Player {
  id: string;
  first_name: string;
  last_name: string;
  nickname?: string; // Nuevo campo: Apodo
  number?: number;
  position: PlayerPosition;
  position_secondary?: PlayerPosition;
  doc_type: string;
  doc_num: string;
  birth_date?: string;
  height?: number;
  weight?: number;
  email?: string;
  phone?: string;
  health_provider?: string; // EPS
  blood_type?: string; // RH
  photo_url?: string;
  enabled: boolean;
  club_id: string;
  team_id: string; 
  status: 'Activo' | 'Lesionado' | 'Suspendido';
  // Campos de rendimiento (Mock)
  attendance_rate?: number;
  yellow_cards?: number;
  red_cards?: number;
  matches_played?: number;
  // Campos específicos de portero
  clean_sheets?: number;
  penalties_saved?: number;
  penalties_conceded?: number;
}

export interface Field {
  id: string;
  name: string;
  city: string;
  location: string;
  club_id?: string;
}

export interface League {
  id: string;
  name: string;
  club_id?: string;
}

export interface Opponent {
  id: string;
  name: string;
  club_id?: string;
}

export interface Match {
  id: string;
  teamId: string;
  date: string; // ISO String
  rivalId: string;
  rivalName?: string;
  fieldId: string;
  fieldName?: string;
  leagueId: string;
  leagueName?: string;
  type: string;
  result?: string;
  status: 'upcoming' | 'played' | 'cancelled';
  win?: boolean;
  club_id: string;
}

export interface CallUp {
  id: string;
  match_id: string;
  match_rival?: string;
  match_date?: string;
  player_ids: string[];
  notes?: string;
  created_at: string;
  club_id: string;
}

// --- Entidades Financieras ---

export interface Raffle {
  id: string;
  name: string;
  draw_date: string;
  price_per_number: number;
  total_numbers: number;
  prize: string;
  status: 'active' | 'finished';
  club_id: string;
  team_id?: string; // ID del equipo responsable (opcional)
}

export interface RaffleNumber {
  id: string;
  raffle_id: string;
  number: string;
  status: 'available' | 'reserved' | 'paid';
  buyer_name?: string;
  buyer_phone?: string;
  seller_id?: string; // Player ID who sold it
  seller_name?: string;
}

// Nuevas interfaces para el sistema de recaudos por evento
export interface CollectionEvent {
  id: string;
  name: string;
  deadline: string;
  amount_required: number;
  description: string;
  status: 'active' | 'closed';
  club_id: string;
  team_id?: string;
}

export interface EventPayment {
  id: string;
  event_id: string;
  player_id: string;
  player_name: string;
  amount_paid: number;
  status: 'paid' | 'pending';
  date?: string;
}

export interface Payment {
  id: string;
  player_id: string;
  player_name: string;
  amount: number;
  date: string;
  type: 'Inscripción' | 'Mensualidad' | 'Uniforme' | 'Otro';
  status: 'Pagado' | 'Pendiente';
  concept: string;
  club_id: string;
}

// Interfaces antiguas mantenidas para compatibilidad
export interface Appointment {
  id: string;
  start_time: string;
  duration: number;
  client_name: string;
  service_id: string;
  professional_id: string;
  status: string;
  price: number;
  club_id: string;
}

export interface Service {
    id: string;
    name: string;
    price: number;
    duration: number;
    enabled?: boolean;
    club_id: string;
}

export interface Sale {
    id: string;
    created_at: string;
    professional_id: string;
    service_id: string;
    amount: number;
    payment_method: string;
    club_id: string;
}

export interface Voucher {
  id: string;
  club_id: string;
  professional_id: string;
  amount: number;
  reason?: string;
  status: 'pending' | 'approved' | 'rejected' | 'voided';
  created_at: string;
}
