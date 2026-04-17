
import { PlaceHolderImages } from './placeholder-images';
import type { ClubMember } from './types';

// Datos compartidos por la plataforma de gestión deportiva

export const professionalPerformance = [
  { name: 'Jean PI', services: 12, avatar: PlaceHolderImages.find(img => img.id === 'barber-1')?.imageUrl },
  { name: 'Jefferson Arango', services: 9, avatar: PlaceHolderImages.find(img => img.id === 'barber-2')?.imageUrl },
  { name: 'Oscar Mera', services: 7, avatar: PlaceHolderImages.find(img => img.id === 'barber-3')?.imageUrl },
];

export const clubMembers: ClubMember[] = [
  { id: '1', first_name: 'Jean', last_name: 'PI', email: 'jean.pi@email.com', phone: '111-222-3333', role_id: '3', member_function: 'PROFESIONAL_SERVICIOS', enabled: true, club_id: '' },
  { id: '2', first_name: 'Jefferson', last_name: 'Arango', email: 'jefferson.arango@email.com', phone: '444-555-6666', role_id: '3', member_function: 'PROFESIONAL_SERVICIOS', enabled: true, club_id: '' },
  { id: '3', first_name: 'Oscar', last_name: 'Mera', email: 'oscar.mera@email.com', phone: '777-888-9999', role_id: '3', member_function: 'PROFESIONAL_SERVICIOS', enabled: true, club_id: '' },
  { id: 'user1', first_name: 'Ana', last_name: 'Lopez', email: 'ana.lopez@email.com', role_id: '1', member_function: 'PERSONAL_ADMINISTRATIVO', enabled: true, club_id: '' },
];
