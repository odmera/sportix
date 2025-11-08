

export interface Appointment {
  id: string;
  start_time: string; // ISO datetime string
  duration: number; // Duration in minutes
  client_name: string;
  service_id: string;
  professional_id: string;
  establishment_id: string;
  created_by: string;
  notes?: string;
  status: 'confirmada' | 'atendida' | 'cancelada' | 'no_asistio';
  price: number;
  
  // Nuevos campos para manejar anulaciones de turnos fijos
  overrides_recurring_appointment_id?: string | null;
  is_cancellation?: boolean;

  // Campo opcional para el frontend
  is_recurring?: boolean;
  recurring_appointment_id?: string; // Para saber qué regla generó esta cita virtual
  
  // Optional fields for display, can be derived
  service?: string; // service name
  professional_name?: string; // professional name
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
  role_id?: string;
  member_function: 'PROFESIONAL_SERVICIOS' | 'PERSONAL_ADMINISTRATIVO';
  enabled: boolean;
  user_id?: string;
}

export interface Sale {
    id: string;
    created_at: string;
    professional_id: string;
    service_id: string;
    amount: number;
    duration?: number;
    payment_method: 'efectivo' | 'tarjeta' | 'transferencia';
    appointment_id?: string | null;
}

export interface Voucher {
  id: string;
  establishment_id: string;
  professional_id: string;
  amount: number;
  reason?: string;
  status: 'pending' | 'approved' | 'rejected' | 'voided';
  processed_by?: string; // User ID of admin/cashier
  created_at: string; // ISO String
  processed_at?: string; // ISO String
}

export interface ProfessionalFinancials {
    id: string;
    name: string;
    avatar: string;
    sales: number;
    vouchers: number;
    net: number;
}

export interface RecurringAppointment {
  id: string;
  establishment_id: string;
  professional_id: string;
  client_name: string;
  service_id: string;
  start_time: string; // e.g., "10:00:00"
  recurrence_rule: string; // RRULE string, e.g., "FREQ=WEEKLY;BYDAY=MO,WE,FR"
  start_date: string; // ISO date string
  end_date?: string | null; // ISO date string
  created_by: string;
  enabled: boolean;
}
