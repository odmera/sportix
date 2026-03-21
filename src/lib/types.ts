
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
}

export interface Match {
  id: string;
  date: string; // ISO String
  rival: string;
  location: string;
  type: 'Liga' | 'Amistoso' | 'Torneo';
  result?: string; // Ej: "2-1"
  status: 'Programado' | 'Jugado' | 'Cancelado';
}

export interface CallUp {
  id: string;
  match_id: string;
  match_rival?: string;
  match_date?: string;
  player_ids: string[];
  notes?: string;
  created_at: string;
}

// Interfaces antiguas mantenidas para compatibilidad durante la migración si es necesario
export interface Appointment {
  id: string;
  start_time: string;
  duration: number;
  client_name: string;
  service_id: string;
  professional_id: string;
  status: string;
  price: number;
}

export interface Service {
    id: string;
    name: string;
    price: number;
    duration: number;
    enabled?: boolean;
}

export interface Sale {
    id: string;
    created_at: string;
    professional_id: string;
    service_id: string;
    amount: number;
    payment_method: string;
}

export interface Voucher {
  id: string;
  establishment_id: string;
  professional_id: string;
  amount: number;
  reason?: string;
  status: 'pending' | 'approved' | 'rejected' | 'voided';
  created_at: string;
}
