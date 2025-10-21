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
import { initialAppointments, profesionales } from '@/lib/placeholder-data'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { addDays, subDays, format } from 'date-fns'
import { es } from 'date-fns/locale'
import { CalendarView } from '@/components/calendar-view'
import { AppointmentDialog } from '@/components/appointment-dialog'
import { services } from '@/lib/placeholder-data'

export default function Calendario2Page() {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date())
  const [isAppointmentDialogOpen, setIsAppointmentDialogOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<{ time: string; date: Date, duration: number } | null>(null);

  const handlePrevDay = () => {
    setSelectedDate(prevDate => subDays(prevDate || new Date(), 1));
  }
  
  const handleNextDay = () => {
    setSelectedDate(prevDate => addDays(prevDate || new Date(), 1));
  }

  const handleToday = () => {
    setSelectedDate(new Date());
  }

  const openAppointmentDialog = (time: string) => {
    if (selectedDate) {
      // For this simplified view, we assume a default max duration or calculate it simply.
      // In a real app, this would be more complex.
      setSelectedSlot({ time, date: selectedDate, duration: 120 });
      setIsAppointmentDialogOpen(true);
    }
  };

  const handleCreateAppointment = () => {
    // Logic to create appointment, for now just close the dialog
    setIsAppointmentDialogOpen(false);
  }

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
                <div className='mb-4 sm:mb-0'>
                  <CardTitle className="font-headline">
                    Agenda para {selectedDate ? format(selectedDate, "PPP", { locale: es }) : '...'}
                  </CardTitle>
                  <CardDescription>
                    Vista de calendario semanal por horas.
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
            <CardContent className="space-y-4 overflow-auto h-[60vh] pr-4">
              <CalendarView appointments={initialAppointments} onSlotClick={openAppointmentDialog} />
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
    </>
  )
}
