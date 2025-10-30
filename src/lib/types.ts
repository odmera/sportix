
export interface Appointment {
  id: string;
  time: string;
  duration: number; // Duration in minutes
  client: string;
  service: string;
  barber: string;
  barberAvatar?: string;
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
