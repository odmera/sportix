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
  nickname?: string;
  shirt_number?: number;
  preferred_foot?: 'Derecho' | 'Zurdo' | 'Ambidiestro';
  position: PlayerPosition;
  position_secondary?: PlayerPosition;
  doc_type: string;
  doc_num: string;
  birth_date?: string;
  height?: number;
  weight?: number;
  email?: string;
  phone?: string;
  health_provider?: string;
  blood_type?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  medical_notes?: string;
  photo_url?: string;
  enabled: boolean;
  club_id: string;
  team_id: string; 
  status: 'Activo' | 'Lesionado' | 'Suspendido';
  // Campos de rendimiento
  attendance_rate?: number;
  yellow_cards?: number;
  red_cards?: number;
  matches_played?: number;
}

export interface Field {
  id: string;
  name: string;
  city: string;
  location: string;
  field_type?: string;
  google_maps_link?: string;
  club_id: string;
  enabled: boolean;
}

export interface League {
  id: string;
  name: string;
  season_year: string;
  tournament_status: 'En curso' | 'Finalizado' | 'Archivada';
  standings_link?: string;
  official_link?: string;
  admin_link?: string;
  club_id: string;
  enabled: boolean;
}

export interface Opponent {
  id: string;
  name: string;
  logo_url?: string;
  club_id: string;
  enabled: boolean;
}

export interface Match {
  id: string;
  teamId: string;
  date: string;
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

// --- Entidades Financieras ---

export interface Raffle {
  id: string;
  name: string;
  draw_date: string;
  price_per_number: number;
  total_numbers: number;
  prize: string;
  prize_2?: string;
  prize_3?: string;
  prize_cost?: number;
  status: 'active' | 'finished';
  club_id: string;
  team_id?: string;
  winner_number?: string;
}

export interface RaffleNumber {
  id: string;
  raffle_id: string;
  number: string;
  status: 'available' | 'reserved' | 'paid';
  buyer_name?: string;
  buyer_phone?: string;
  seller_id?: string;
  seller_name?: string;
}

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

// Re-exporting legacy names for compatibility
export type Appointment = any;
export type Service = any;
export type Sale = any;
export type Voucher = any;
