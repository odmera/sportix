
"use client"

import { useState } from 'react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { addDays, subDays, format } from 'date-fns'
import { es } from 'date-fns/locale'
import { AppointmentDialog } from '@/components/appointment-dialog'
import { CalendarView } from '@/components/calendar-view'
import { profesionales, initialServices, initialAppointments } from '@/lib/placeholder-data'
import type { Appointment, Service } from '@/lib/types'


export default function CalendarioPage2() {
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [isAppointmentDialogOpen, setIsAppointmentDialogOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<{ time: string; date: Date, duration: number } | null>(null);
  
  const [appointments, setAppointments] = useState<Appointment[]>(initialAppointments)
  const [services] = useState<Service[]>(initialServices)

  const handlePrevDay = () => {
    setSelectedDate(prevDate => subDays(prevDate, 1));
  }
  
  const handleNextDay = () => {
    setSelectedDate(prevDate => addDays(prevDate, 1));
  }

  const handleToday = () => {
    setSelectedDate(new Date());
  }

  const openAppointmentDialog = (time: string) => {
    if (selectedDate) {
      const startMinutes = time.split(':').map(Number).reduce((acc, val) => acc * 60 + val, 0);
      let nextAppointmentTime = 23 * 60; // End of day

      const sortedAppointments = [...appointments].sort((a, b) => {
          const timeA = a.time.split(':').map(Number).reduce((acc, val) => acc * 60 + val, 0);
          const timeB = b.time.split(':').map(Number).reduce((acc, val) => acc * 60 + val, 0);
          return timeA - timeB;
      });

      const nextApp = sortedAppointments.find(app => {
          const appTime = app.time.split(':').map(Number).reduce((acc, val) => acc * 60 + val, 0);
          return appTime > startMinutes;
      });

      if (nextApp) {
        nextAppointmentTime = nextApp.time.split(':').map(Number).reduce((acc, val) => acc * 60 + val, 0);
      }
      
      const availableDuration = nextAppointmentTime - startMinutes;

      setSelectedSlot({ time, date: selectedDate, duration: availableDuration });
      setIsAppointmentDialogOpen(true);
    }
  };

  const handleCreateAppointment = (formData: { clientName: string, serviceId: string, notes: string }) => {
    if (!selectedSlot) return;

    const selectedService = services.find(s => s.id === formData.serviceId);
    if (!selectedService) return;
    
    if (selectedService.duration > selectedSlot.duration) {
      alert("Error: El servicio seleccionado no cabe en el horario disponible.");
      return;
    }

    const newAppointment: Appointment = {
      id: crypto.randomUUID(),
      time: selectedSlot.time,
      client: formData.clientName,
      service: selectedService.name,
      duration: selectedService.duration || 30,
      barber: 'Carlos', // This should be dynamic based on selected professional
      barberAvatar: 'https://picsum.photos/seed/barber1/100/100',
    };
    
    setAppointments(prev => [...prev, newAppointment]);
    setIsAppointmentDialogOpen(false);
  };
  
  return (
    <>
    <Card>
        <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div className="mb-4 sm:mb-0">
                <CardTitle className="font-headline">
                    Calendario de Citas
                </CardTitle>
                <CardDescription>
                    Vista de agenda diaria por profesional. Haz clic en un espacio vacío para agendar.
                </CardDescription>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                <Select defaultValue={profesionales[0].id}>
                <SelectTrigger className="w-full sm:w-[200px]">
                    <SelectValue placeholder="Seleccionar profesional" />
                </SelectTrigger>
                <SelectContent>
                    {profesionales.map((profesional) => (
                    <SelectItem key={profesional.id} value={profesional.id}>
                        {profesional.firstName} {profesional.lastName}
                    </SelectItem>
                    ))}
                </SelectContent>
                </Select>
                <div className="flex justify-center gap-2 p-2 border rounded-md">
                    <Button onClick={handlePrevDay} variant="outline" size="icon" className="h-8 w-8">
                        <ArrowLeft className="h-4 w-4" />
                        <span className="sr-only">Día Anterior</span>
                    </Button>
                    <Button onClick={handleToday} variant="outline" className="h-8 px-3">
                        Hoy
                    </Button>
                    <Button onClick={handleNextDay} variant="outline" size="icon" className="h-8 w-8">
                        <ArrowRight className="h-4 w-4" />
                        <span className="sr-only">Día Siguiente</span>
                    </Button>
                </div>
            </div>
            </div>
             <div className="text-center font-semibold text-lg mt-4 font-headline">
                {format(selectedDate, "PPP", { locale: es })}
            </div>
        </CardHeader>
        <CardContent>
            <CalendarView 
              appointments={appointments} 
              onSlotClick={openAppointmentDialog}
            />
        </CardContent>
    </Card>

     <AppointmentDialog
        isOpen={isAppointmentDialogOpen}
        onClose={() => setIsAppointmentDialogOpen(false)}
        slot={selectedSlot}
        services={services}
        onCreateAppointment={handleCreateAppointment}
      />
    </>
  )
}
