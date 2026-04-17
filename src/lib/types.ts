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

// Compatibilidad
export type TeamMember = ClubMember;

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
  rivalLogo?: string;
  fieldId: string;
  fieldName?: string;
  leagueId: string;
  leagueName?: string;
  type: string;
  result?: string;
  goals_for?: number;
  goals_against?: number;
  status: 'upcoming' | 'played' | 'cancelled';
  win?: boolean;
  club_id: string;
  rsvp_confirmed?: number;
  rsvp_total?: number;
  goalscorers?: string;
}

export interface MatchPlayerStats {
  id?: string;
  match_id: string;
  player_id: string;
  goals: number;
  assists: number;
  yellow_card: boolean;
  red_card: boolean;
  saves?: number;
  goals_conceded?: number;
}

// Re-exporting legacy names for compatibility
export type Appointment = any;
export type Service = any;
export type Sale = any;
export type Voucher = any;