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
    duration: 60, // in minutes
    client: 'Juan Pérez',
    service: 'Corte de Caballero',
    barber: 'Carlos',
    barberAvatar: PlaceHolderImages.find(img => img.id === 'barber-1')?.imageUrl,
  },
  {
    id: '2',
    time: '11:30',
    duration: 30,
    client: 'Pedro Ramirez',
    service: 'Afeitado Clásico',
    barber: 'Carlos',
    barberAvatar: PlaceHolderImages.find(img => img.id === 'barber-1')?.imageUrl,
  },
  {
    id: '3',
    time: '14:00',
    duration: 90,
    client: 'Luis García',
    service: 'Corte y Tinte',
    barber: 'Carlos',
    barberAvatar: PlaceHolderImages.find(img => img.id === 'barber-1')?.imageUrl,
  },
    {
    id: '4',
    time: '16:00',
    duration: 30,
    client: 'Andrés Gómez',
    service: 'Corte de Niño',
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
    { id: '1', name: 'Corte de Caballero', price: 20.00, duration: 30 },
    { id: '2', name: 'Afeitado Clásico', price: 15.00, duration: 30 },
    { id: '3', name: 'Corte y Barba', price: 30.00, duration: 45 },
    { id: '4', name: 'Tinte de Cabello', price: 40.00, duration: 90 },
    { id: '5', name: 'Tratamiento Facial', price: 25.00, duration: 45 },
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
const timeToMinutes = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

const minutesToTime = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
};

export const generateScheduleSlots = () => {
  const startOfDay = timeToMinutes('09:00');
  const endOfDay = timeToMinutes('18:00');
  const slots = [];

  // Sort appointments by time
  const sortedAppointments = [...appointments].sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));

  let currentTime = startOfDay;

  sortedAppointments.forEach(app => {
    const appStart = timeToMinutes(app.time);
    const appEnd = appStart + app.duration;

    // Add available slot before the appointment
    if (appStart > currentTime) {
      slots.push({
        time: minutesToTime(currentTime),
        type: 'available',
        duration: appStart - currentTime,
      });
    }

    // Add the appointment
    slots.push({
      time: app.time,
      type: 'appointment',
      appointment: app,
      duration: app.duration,
    });

    currentTime = appEnd;
  });

  // Add final available slot at the end of the day
  if (currentTime < endOfDay) {
    slots.push({
      time: minutesToTime(currentTime),
      type: 'available',
      duration: endOfDay - currentTime,
    });
  }
  
  // A bit of a hack to only show the available slots that make sense
  const finalSlots: any[] = [];
  slots.forEach(slot => {
    if (slot.type === 'appointment') {
      finalSlots.push(slot);
    } else {
      // For available slots, break them down into 30 min chunks for display
      let availableTime = slot.time;
      let remainingDuration = slot.duration;
      while(remainingDuration > 0) {
        finalSlots.push({ time: availableTime, type: 'available_chunk' });
        const currentMinutes = timeToMinutes(availableTime);
        availableTime = minutesToTime(currentMinutes + 30);
        remainingDuration -= 30;
      }
    }
  });


  return finalSlots;
};

export const scheduleSlots = generateScheduleSlots;
