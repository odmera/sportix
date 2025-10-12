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
    time: '14:00',
    client: 'Juan Pérez',
    service: 'Corte de Caballero',
    barber: 'Carlos',
    barberAvatar: PlaceHolderImages.find(img => img.id === 'barber-1')?.imageUrl,
  },
  {
    id: '2',
    time: '14:30',
    client: 'Pedro Ramirez',
    service: 'Afeitado Clásico',
    barber: 'Miguel',
    barberAvatar: PlaceHolderImages.find(img => img.id === 'barber-2')?.imageUrl,
  },
  {
    id: '3',
    time: '15:00',
    client: 'Luis García',
    service: 'Corte y Barba',
    barber: 'Javier',
    barberAvatar: PlaceHolderImages.find(img => img.id === 'barber-3')?.imageUrl,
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

export const barberPerformance = [
  { name: 'Carlos', services: 12, avatar: PlaceHolderImages.find(img => img.id === 'barber-1')?.imageUrl },
  { name: 'Miguel', services: 9, avatar: PlaceHolderImages.find(img => img.id === 'barber-2')?.imageUrl },
  { name: 'Javier', services: 7, avatar: PlaceHolderImages.find(img => img.id === 'barber-3')?.imageUrl },
];

export const lowStockItems = [
  { name: 'Cera para peinar', stock: 5 },
  { name: 'Aceite para barba', stock: 3 },
  { name: 'Tónico capilar', stock: 8 },
];
