
export interface Appointment {
  id: string;
  time: string;
  duration?: number;
  client: string;
  service: string;
  barber: string;
  barberAvatar?: string;
}

export interface Service {
    id: string;
    name: string;
    price: number;
    duration: number;
    enabled: boolean;
}

    