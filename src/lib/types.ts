
export interface Appointment {
  id: string;
  date: string; // ISO date string
  time: string;
  duration: number; // Duration in minutes
  client: string;
  service: string;
  professionalId: string;
  barberAvatar?: string;
  barber: string; // Keep for compatibility if needed, but professionalId is preferred
  status: 'pending' | 'paid';
}

export interface Service {
    id: string;
    name: string;
    price: number;
    duration: number; // Duration in minutes
    enabled?: boolean;
}

export interface TeamMember {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  roleId?: string;
  member_function: 'PROFESIONAL_SERVICIOS' | 'PERSONAL_ADMINISTRATIVO';
}
