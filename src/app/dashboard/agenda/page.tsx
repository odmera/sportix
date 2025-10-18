
"use client"

import { useState } from 'react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Calendar } from '@/components/ui/calendar'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { profesionales, initialServices, initialAppointments } from '@/lib/placeholder-data'
import { User, ArrowLeft, ArrowRight, PlusCircle, Trash2 } from 'lucide-react'
import { addDays, subDays, format } from 'date-fns'
import { es } from 'date-fns/locale'
import { AppointmentDialog } from '@/components/appointment-dialog'
import type { Appointment, Service } from '@/lib/types'

const timeToMinutes = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

const minutesToTime = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
};

interface Slot {
    time: string;
    type: 'appointment' | 'available';
    duration: number;
    appointment?: Appointment;
}


const fillAvailableSlots = (appointmentSlots: Slot[]): Slot[] => {
    const businessDayStart = timeToMinutes('08:00');
    const businessDayEnd = timeToMinutes('23:00');
    const allSlots: Slot[] = [...appointmentSlots];

    // 1. Add gap before the first appointment
    if (appointmentSlots.length > 0) {
        const firstAppStart = timeToMinutes(appointmentSlots[0].time);
        if (firstAppStart > businessDayStart) {
            allSlots.push({
                time: minutesToTime(businessDayStart),
                type: 'available',
                duration: firstAppStart - businessDayStart
            });
        }
    } else {
        // If no appointments, add one big available slot for the whole day
        allSlots.push({
            time: minutesToTime(businessDayStart),
            type: 'available',
            duration: businessDayEnd - businessDayStart
        });
    }

    // 2. Add gaps between appointments
    for (let i = 0; i < appointmentSlots.length - 1; i++) {
        const currentApp = appointmentSlots[i];
        const nextApp = appointmentSlots[i + 1];
        const currentAppEnd = timeToMinutes(currentApp.time) + currentApp.duration;
        const nextAppStart = timeToMinutes(nextApp.time);

        if (nextAppStart > currentAppEnd) {
            allSlots.push({
                time: minutesToTime(currentAppEnd),
                type: 'available',
                duration: nextAppStart - currentAppEnd
            });
        }
    }

    // 3. Add gap after the last appointment
    if (appointmentSlots.length > 0) {
        const lastApp = appointmentSlots[appointmentSlots.length - 1];
        const lastAppEnd = timeToMinutes(lastApp.time) + lastApp.duration;

        if (businessDayEnd > lastAppEnd) {
            allSlots.push({
                time: minutesToTime(lastAppEnd),
                type: 'available',
                duration: businessDayEnd - lastAppEnd
            });
        }
    }

    return allSlots.sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));
}


export default function AgendaPage() {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date())
  const [isAppointmentDialogOpen, setIsAppointmentDialogOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<{ time: string; date: Date, duration: number } | null>(null);
  
  const [appointments, setAppointments] = useState<Appointment[]>(initialAppointments)
  const [services] = useState<Service[]>(initialServices)
  const [appointmentToCancel, setAppointmentToCancel] = useState<Appointment | null>(null);

  // Regenerate slots whenever appointments change
  const scheduleSlots = (() => {
      // 1. Always start with sorted appointments
      const sortedAppointments = [...appointments].sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));

      // 2. Create appointment slots first
      const appointmentSlots: Slot[] = sortedAppointments.map(app => ({
          time: app.time,
          type: 'appointment',
          appointment: app,
          duration: app.duration || 30,
      }));

      // 3. Fill in the gaps with available slots
      return fillAvailableSlots(appointmentSlots);
  })();


  const handlePrevDay = () => {
    setSelectedDate(prevDate => subDays(prevDate || new Date(), 1));
  }
  
  const handleNextDay = () => {
    setSelectedDate(prevDate => addDays(prevDate || new Date(), 1));
  }

  const handleToday = () => {
    setSelectedDate(new Date());
  }
  
  const openAppointmentDialog = (time: string, duration: number) => {
    if (selectedDate) {
      setSelectedSlot({ time, date: selectedDate, duration });
      setIsAppointmentDialogOpen(true);
    }
  };

  const handleCreateAppointment = (formData: { clientName: string, serviceId: string, notes: string }) => {
    if (!selectedSlot) return;

    const selectedService = services.find(s => s.id === formData.serviceId);
    if (!selectedService) return;
    
    // Validation: Check if the service fits in the selected slot
    if (selectedService.duration > selectedSlot.duration) {
      // This should ideally not happen due to the dialog filtering, but as a safeguard:
      alert("Error: El servicio seleccionado no cabe en el horario disponible.");
      return;
    }

    const newAppointment: Appointment = {
      id: crypto.randomUUID(),
      time: selectedSlot.time,
      client: formData.clientName,
      service: selectedService.name,
      duration: selectedService.duration || 30,
      barber: 'Carlos', // Hardcoded for demo
      barberAvatar: 'https://picsum.photos/seed/barber1/100/100',
    };
    
    // This is the key: just add the new appointment. The `scheduleSlots` logic will handle sorting and recalculating.
    const updatedAppointments = [...appointments, newAppointment];

    setAppointments(updatedAppointments);
    setIsAppointmentDialogOpen(false);
  };
  
  const handleCancelAppointment = (appointment: Appointment) => {
    setAppointmentToCancel(appointment);
  }

  const handleConfirmCancelAppointment = () => {
    if (!appointmentToCancel) return;
    setAppointments(prev => prev.filter(app => app.id !== appointmentToCancel.id));
    setAppointmentToCancel(null);
  }


  const formatDuration = (minutes: number) => {
    if (!minutes) return ''
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h > 0 ? `${h}h ` : ''}${m > 0 ? `${m}min` : ''}`.trim();
  };

  return (
    <>
      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-1">
          <Card>
            <CardContent className="p-0">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={setSelectedDate}
                className="rounded-md"
                locale={es}
              />
            </CardContent>
             <div className="flex justify-center gap-2 p-2 border-t">
                <Button onClick={handlePrevDay} variant="outline" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-1" />
                  Anterior
                </Button>
                <Button onClick={handleToday} variant="outline" size="sm">
                  Hoy
                </Button>
                <Button onClick={handleNextDay} variant="outline" size="sm">
                  Siguiente
                  <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
          </Card>
        </div>
        <div className="md:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                <div className="mb-4 sm:mb-0">
                  <CardTitle className="font-headline">
                    Agenda para {selectedDate ? format(selectedDate, "PPP", { locale: es }) : '...'}
                  </CardTitle>
                  <CardDescription>
                    Revisa y gestiona las citas del día seleccionado.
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
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
               <div className="flex flex-col gap-2 text-sm">
                  {scheduleSlots.map((slot, index) => (
                    <div key={`${slot.time}-${index}`} className="flex gap-4 border-b pb-2 last:border-b-0">
                      <div className="w-20 text-right text-muted-foreground">
                         <span className="font-semibold">{slot.time}</span>
                      </div>
                      <div className="flex-1">
                        {slot.type === 'appointment' && slot.appointment ? (
                           <Card className="bg-secondary/50 -mt-2 group relative">
                             <CardContent className="p-3" style={{ minHeight: `${slot.duration ? (slot.duration/30 * 3) + 1 : 4}rem` }}>
                                <div className="flex justify-between items-start">
                                  <div>
                                    <p className="font-semibold flex items-center gap-2"><User className="h-4 w-4 text-primary" /> {slot.appointment.client}</p>
                                    <p className="text-muted-foreground text-xs pl-6">{slot.appointment.service}</p>
                                  </div>
                                  <div className="text-right">
                                    <Badge variant="destructive">Ocupado</Badge>
                                    <p className="text-xs text-muted-foreground mt-1">{formatDuration(slot.duration)}</p>
                                  </div>
                                </div>
                                <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleCancelAppointment(slot.appointment!)}>
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                    <span className="sr-only">Cancelar Cita</span>
                                  </Button>
                                </div>
                             </CardContent>
                           </Card>
                        ) : slot.type === 'available' ? (
                          <div className="flex items-center justify-between rounded-lg border border-dashed border-gray-300 p-3 -mt-2" style={{ minHeight: `${slot.duration ? (slot.duration/30 * 3) + 1 : 4}rem` }}>
                            <div className="flex flex-col">
                              <span className="text-muted-foreground font-medium">Disponible</span>
                              <span className="text-xs text-muted-foreground">{formatDuration(slot.duration)}</span>
                            </div>
                            <Button variant="outline" size="sm" onClick={() => openAppointmentDialog(slot.time, slot.duration)}><PlusCircle className="h-4 w-4 mr-2" />Agendar</Button>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ))}
               </div>
            </CardContent>
          </Card>
        </div>
      </div>
      
      <AppointmentDialog
        isOpen={isAppointmentDialogOpen}
        onClose={() => setIsAppointmentDialogOpen(false)}
        slot={selectedSlot}
        services={services}
        onCreateAppointment={handleCreateAppointment}
      />
      
      <AlertDialog open={!!appointmentToCancel} onOpenChange={(open) => !open && setAppointmentToCancel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. Esto cancelará permanentemente la cita de <span className="font-bold">{appointmentToCancel?.client}</span> para el servicio de <span className="font-bold">{appointmentToCancel?.service}</span>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setAppointmentToCancel(null)}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmCancelAppointment} className="bg-destructive hover:bg-destructive/90">Confirmar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

    