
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
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  roleId?: string;
  member_function: 'PROFESIONAL_SERVICIOS' | 'PERSONAL_ADMINISTRATIVO';
  enabled: boolean;
}

export interface Sale {
    id: string;
    created_at: string;
    professional_id: string;
    service_id: string;
    amount: number;
    duration?: number;
    payment_method: 'efectivo' | 'tarjeta' | 'transferencia';
}

export interface Voucher {
  id: string;
  professionalId: string;
  professionalName: string;
  amount: number;
  reason?: string;
  status: 'pending' | 'approved' | 'rejected';
  processedBy?: string; // Name of admin/cashier
  createdAt: string; // ISO String
}
