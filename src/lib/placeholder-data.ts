
import { PlaceHolderImages } from './placeholder-images';
import type { Appointment, Service, TeamMember, Voucher } from './types';
import { subDays, addDays, formatISO, subHours } from 'date-fns';

const today = new Date();

export const salesData = [
  { time: '10:00', sales: 40 },
  { time: '11:00', sales: 30 },
  { time: '12:00', sales: 50 },
  { time: '13:00', sales: 70 },
  { time: '14:00', sales: 45 },
  { time: '15:00', sales: 60 },
  { time: '16:00', sales: 80 },
];

export const initialAppointments: Appointment[] = [
  {
    id: '1',
    professionalId: '1',
    date: today.toISOString(),
    time: '10:00',
    duration: 60, // in minutes
    client: 'Juan Pérez',
    service: 'Corte de Caballero',
    barber: 'Carlos Ruiz',
    barberAvatar: PlaceHolderImages.find(img => img.id === 'barber-1')?.imageUrl,
    status: 'pending',
  },
  {
    id: '2',
    professionalId: '1',
    date: today.toISOString(),
    time: '11:30',
    duration: 30,
    client: 'Pedro Ramirez',
    service: 'Afeitado Clásico',
    barber: 'Carlos Ruiz',
    barberAvatar: PlaceHolderImages.find(img => img.id === 'barber-1')?.imageUrl,
    status: 'pending',
  },
  {
    id: '3',
    professionalId: '2',
    date: today.toISOString(),
    time: '14:00',
    duration: 90,
    client: 'Luis García',
    service: 'Corte y Tinte',
    barber: 'Miguel Gomez',
    barberAvatar: PlaceHolderImages.find(img => img.id === 'barber-2')?.imageUrl,
    status: 'pending',
  },
    {
    id: '4',
    professionalId: '1',
    date: addDays(today, 1).toISOString(), // Cita para mañana
    time: '16:00',
    duration: 30,
    client: 'Andrés Gómez',
    service: 'Corte de Niño',
    barber: 'Carlos Ruiz',
    barberAvatar: PlaceHolderImages.find(img => img.id === 'barber-1')?.imageUrl,
    status: 'pending',
  },
   {
    id: '5',
    professionalId: '3',
    date: subDays(today, 1).toISOString(), // Cita para ayer
    time: '09:00',
    duration: 45,
    client: 'Jorge Campos',
    service: 'Corte y Barba',
    barber: 'Javier Diaz',
    barberAvatar: PlaceHolderImages.find(img => img.id === 'barber-3')?.imageUrl,
    status: 'pending',
  },
   {
    id: '6',
    professionalId: '2',
    date: today.toISOString(),
    time: '08:00',
    duration: 45,
    client: 'Sara Connor',
    service: 'Corte y Barba',
    barber: 'Miguel Gomez',
    barberAvatar: PlaceHolderImages.find(img => img.id === 'barber-2')?.imageUrl,
    status: 'pending',
  },
];

export const professionalPerformance = [
  { name: 'Carlos Ruiz', services: 12, avatar: PlaceHolderImages.find(img => img.id === 'barber-1')?.imageUrl },
  { name: 'Miguel Gomez', services: 9, avatar: PlaceHolderImages.find(img => img.id === 'barber-2')?.imageUrl },
  { name: 'Javier Diaz', services: 7, avatar: PlaceHolderImages.find(img => img.id === 'barber-3')?.imageUrl },
];

export const lowStockItems = [
  { name: 'Cera para peinar', stock: 5 },
  { name: 'Aceite para barba', stock: 3 },
  { name: 'Tónico capilar', stock: 8 },
];

// Renamed from 'profesionales' to 'teamMembers' and added optional roleId
export const teamMembers: TeamMember[] = [
  { id: '1', first_name: 'Carlos', last_name: 'Ruiz', email: 'carlos.ruiz@email.com', phone: '111-222-3333', roleId: '3', member_function: 'PROFESIONAL_SERVICIOS', enabled: true },
  { id: '2', first_name: 'Miguel', last_name: 'Gomez', email: 'miguel.gomez@email.com', phone: '444-555-6666', roleId: '3', member_function: 'PROFESIONAL_SERVICIOS', enabled: true },
  { id: '3', first_name: 'Javier', last_name: 'Diaz', email: 'javier.diaz@email.com', phone: '777-888-9999', roleId: '3', member_function: 'PROFESIONAL_SERVICIOS', enabled: true },
  { id: 'user1', first_name: 'Ana', last_name: 'Lopez', email: 'ana.lopez@email.com', roleId: '1', member_function: 'PERSONAL_ADMINISTRATIVO', enabled: true },
  { id: 'user2', first_name: 'Luis', last_name: 'Martin', email: 'luis.martin@email.com', roleId: '2', member_function: 'PERSONAL_ADMINISTRATIVO', enabled: false },
];

// Compatibility alias
export const profesionales = teamMembers;


export const initialServices: Service[] = [
    { id: '1', name: 'Corte de Caballero', price: 20000, duration: 30, enabled: true },
    { id: '2', name: 'Afeitado Clásico', price: 15000, duration: 30, enabled: true },
    { id: '3', name: 'Corte y Barba', price: 30000, duration: 45, enabled: true },
    { id: '4', name: 'Tinte de Cabello', price: 40000, duration: 90, enabled: true },
    { id: '5', name: 'Tratamiento Facial', price: 25000, duration: 45, enabled: false },
];

export const recentTransactions = [
    { id: 'tx1', dateTime: new Date().toISOString(), barberId: '1', serviceId: '1', amount: 20000 },
    { id: 'tx2', dateTime: new Date().toISOString(), barberId: '2', serviceId: '2', amount: 15000 },
    { id: 'tx3', dateTime: new Date().toISOString(), barberId: '1', serviceId: '3', amount: 30000 },
];


export const initialVouchers: Voucher[] = [
  {
    id: 'v1',
    professionalId: '1',
    professionalName: 'Carlos Ruiz',
    amount: 20000,
    reason: 'Almuerzo',
    status: 'approved',
    processedBy: 'Ana Lopez',
    createdAt: formatISO(subHours(new Date(), 1)),
  },
  {
    id: 'v2',
    professionalId: '2',
    professionalName: 'Miguel Gomez',
    amount: 15000,
    reason: 'Transporte',
    status: 'pending',
    createdAt: formatISO(subHours(new Date(), 2)),
  },
  {
    id: 'v3',
    professionalId: '3',
    professionalName: 'Javier Diaz',
    amount: 25000,
    reason: 'Adelanto',
    status: 'rejected',
    processedBy: 'Ana Lopez',
    createdAt: formatISO(subDays(new Date(), 1)),
  },
  {
    id: 'v4',
    professionalId: '1',
    professionalName: 'Carlos Ruiz',
    amount: 10000,
    status: 'approved',
    processedBy: 'Ana Lopez',
    createdAt: formatISO(subDays(new Date(), 1)),
  },
];


// Note: The logic for generating the schedule is now handled within the AgendaPage component
// to allow for dynamic updates. These exports are kept for other pages that might use them.
export const appointments = initialAppointments;
export const services = initialServices;
