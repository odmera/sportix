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

export interface Player {
  id: string;
  first_name: string;
  last_name: string;
  number: number;
  position: 'Portero' | 'Defensa' | 'Mediocentro' | 'Delantero';
  birth_date?: string;
  phone?: string;
  photo_url?: string;
  enabled: boolean;
  club_id: string;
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
