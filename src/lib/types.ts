export interface UserProfile {
  name: string;
  logoUrl?: string;
  primaryColor?: string;
  accentColor?: string;
}

export interface ClubMember {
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

export interface Team {
  id: string;
  name: string;
  category: string;
  level: string;
  age_category: string;
  identity_color: string;
  club_id: string;
  logo_url?: string;
  created_at?: string;
}

export type PlayerPosition = 
  | 'Portero' 
  | 'Defensa' 
  | 'Lateral' 
  | 'Mediocentro' 
  | 'Volante Mixto' 
  | 'Volante Creación' 
  | 'Extremo' 
  | 'Delantero';

export type StaffRole = 
  | 'DIRECTOR_TECNICO' 
  | 'ASISTENTE_TECNICO' 
  | 'DELEGADO' 
  | 'COMMUNITY_MANAGER';

export interface StaffAssignment {
  id: string;
  team_id: string;
  member_id: string;
  member_name: string;
  role: StaffRole;
  enabled: boolean;
}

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
  attendance_rate?: number;
  yellow_cards?: number;
  red_cards?: number;
  matches_played?: number;
  // Campos de Hoja de Vida
  cv_bio?: string;
  cv_achievements?: string;
  cv_videos?: string[];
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
  team_id: string;
  date: string | null;
  rival_id: string;
  field_id: string | null;
  league_id: string;
  club_id: string;
  match_type: string;
  status: 'upcoming' | 'played' | 'cancelled';
  goals_for?: number;
  goals_against?: number;
  win?: boolean;
  is_walkover?: boolean;
  goalscorers?: string;
  created_at?: string;
  // Campos unidos (Joins)
  rival_name?: string;
  rival_logo?: string;
  field_name?: string;
  league_name?: string;
  team_name?: string;
  team_color?: string;
  rsvp_confirmed?: number;
  rsvp_total?: number;
}

export interface MatchCallup {
  id: string;
  match_id: string;
  player_id: string;
  status: 'pending' | 'confirmed' | 'declined';
  note?: string;
  created_at?: string;
}

export interface MatchPlayerStats {
  id?: string;
  match_id: string;
  player_id: string;
  attendance_status?: 'present' | 'absent' | 'excused';
  goals: number;
  assists: number;
  yellow_card: boolean;
  red_card: boolean;
  saves?: number;
  goals_conceded?: number;
}

export interface MatchLineup {
  id: string;
  match_id: string;
  player_id: string;
  position_key: string;
  is_starter: boolean;
}

// Re-exporting aliases for backward compatibility (Sport Management Only)
export type CollectionEvent = any;
export type EventPayment = any;
export type Raffle = any;
export type RaffleNumber = any;