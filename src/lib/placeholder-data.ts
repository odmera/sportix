import { PlaceHolderImages } from './placeholder-images';

export const salesData = [
  { time: '10:00', sales: 40 },
  { time: '11:00', sales: 30 },
  { time: '12:00', sales: 50 },
  { time: '13:00', sales: 70 },
  { time: '14:00', sales: 45 },
  { time: '15:00', sales: 60 },
  { time: '16:00', sales: 80 },
];

export const appointments = [
  {
    id: '1',
    time: '10:00',
    client: 'Juan Pérez',
    service: 'Corte de Caballero',
    barber: 'Carlos',
    barberAvatar: PlaceHolderImages.find(img => img.id === 'barber-1')?.imageUrl,
  },
  {
    id: '2',
    time: '11:30',
    client: 'Pedro Ramirez',
    service: 'Afeitado Clásico',
    barber: 'Carlos',
    barberAvatar: PlaceHolderImages.find(img => img.id === 'barber-1')?.imageUrl,
  },
  {
    id: '3',
    time: '14:00',
    client: 'Luis García',
    service: 'Corte y Barba',
    barber: 'Carlos',
    barberAvatar: PlaceHolderImages.find(img => img.id === 'barber-1')?.imageUrl,
  },
    {
    id: '4',
    time: '16:00',
    client: 'Andrés Gómez',
    service: 'Corte de Pelo',
    barber: 'Carlos',
    barberAvatar: PlaceHolderImages.find(img => img.id === 'barber-1')?.imageUrl,
  },
];

export const professionalPerformance = [
  { name: 'Carlos', services: 12, avatar: PlaceHolderImages.find(img => img.id === 'barber-1')?.imageUrl },
  { name: 'Miguel', services: 9, avatar: PlaceHolderImages.find(img => img.id === 'barber-2')?.imageUrl },
  { name: 'Javier', services: 7, avatar: PlaceHolderImages.find(img => img.id === 'barber-3')?.imageUrl },
];

export const lowStockItems = [
  { name: 'Cera para peinar', stock: 5 },
  { name: 'Aceite para barba', stock: 3 },
  { name: 'Tónico capilar', stock: 8 },
];

export const profesionales = [
  { id: '1', firstName: 'Carlos', lastName: 'Ruiz', email: 'carlos.ruiz@email.com', phone: '111-222-3333' },
  { id: '2', firstName: 'Miguel', lastName: 'Gomez', email: 'miguel.gomez@email.com', phone: '444-555-6666' },
  { id: '3', firstName: 'Javier', lastName: 'Diaz', email: 'javier.diaz@email.com', phone: '777-888-9999' },
];

export const services = [
    { id: '1', name: 'Corte de Caballero', price: 20.00 },
    { id: '2', name: 'Afeitado Clásico', price: 15.00 },
    { id: '3', name: 'Corte y Barba', price: 30.00 },
    { id: '4', name: 'Tinte de Cabello', price: 40.00 },
    { id: '5', name: 'Tratamiento Facial', price: 25.00 },
];

export const recentTransactions = [
    { id: 'tx1', dateTime: new Date().toISOString(), barberId: '1', serviceId: '1', amount: 20.00 },
    { id: 'tx2', dateTime: new Date().toISOString(), barberId: '2', serviceId: '2', amount: 15.00 },
    { id: 'tx3', dateTime: new Date().toISOString(), barberId: '1', serviceId: '3', amount: 30.00 },
];

export const roles = [
    { id: '1', name: 'Cajero', permissions: ['/dashboard', '/dashboard/caja'] },
    { id: '2', name: 'Gerente', permissions: ['/dashboard', '/dashboard/caja', '/dashboard/profesionales', '/dashboard/servicios', '/dashboard/inventario'] },
    { id: '3', name: 'Admin', permissions: ['/dashboard', '/dashboard/agenda', '/dashboard/profesionales', '/dashboard/servicios', '/dashboard/caja', '/dashboard/inventario', '/dashboard/usuarios', '/dashboard/configuracion'] },
];

export const users = [
    { id: 'user1', name: 'Ana Lopez', email: 'ana.lopez@email.com', roleId: '1' },
    { id: 'user2', name: 'Luis Martin', email: 'luis.martin@email.com', roleId: '2' },
];

// Mocks for the new schedule design
const generateTimeSlots = (startHour: number, endHour: number, interval: number) => {
  const slots = [];
  for (let hour = startHour; hour < endHour; hour++) {
    for (let minute = 0; minute < 60; minute += interval) {
      const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      slots.push(time);
    }
  }
  return slots;
};

const daySlots = generateTimeSlots(9, 18, 30); // 9:00 AM to 5:30 PM

const placeholderAppointments = [
  {
    id: '1',
    time: '10:00',
    client: 'Juan Pérez',
    service: 'Corte de Caballero',
    barber: 'Carlos',
    barberAvatar: PlaceHolderImages.find(img => img.id === 'barber-1')?.imageUrl,
  },
  {
    id: '2',
    time: '11:30',
    client: 'Pedro Ramirez',
    service: 'Afeitado Clásico',
    barber: 'Carlos',
    barberAvatar: PlaceHolderImages.find(img => img.id === 'barber-1')?.imageUrl,
  },
  {
    id: '3',
    time: '14:00',
    client: 'Luis García',
    service: 'Corte y Barba',
    barber: 'Carlos',
    barberAvatar: PlaceHolderImages.find(img => img.id === 'barber-1')?.imageUrl,
  },
    {
    id: '4',
    time: '16:00',
    client: 'Andrés Gómez',
    service: 'Corte de Pelo',
    barber: 'Carlos',
    barberAvatar: PlaceHolderImages.find(img => img.id === 'barber-1')?.imageUrl,
  },
];


export const scheduleSlots = daySlots.map(time => {
  const appointment = placeholderAppointments.find(app => app.time === time);
  return {
    time,
    appointment: appointment || null,
  };
});
