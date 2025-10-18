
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
import { profesionales, services, scheduleSlots as getScheduleSlots } from '@/lib/placeholder-data'
import { Clock, User, ArrowLeft, ArrowRight, PlusCircle } from 'lucide-react'
import { addDays, subDays, format } from 'date-fns'
import { es } from 'date-fns/locale'
import { AppointmentDialog } from '@/components/appointment-dialog'

export default function AgendaPage() {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date())
  const [isAppointmentDialogOpen, setIsAppointmentDialogOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<{ time: string; date: Date } | null>(null);

  const scheduleSlots = getScheduleSlots()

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
      setSelectedSlot({ time, date: selectedDate });
      setIsAppointmentDialogOpen(true);
    }
  };


  const formatDuration = (minutes: number) => {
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
                    <div key={index} className="flex gap-4 border-b pb-2 last:border-b-0">
                      <div className="w-20 text-right text-muted-foreground">
                         <span className="font-semibold">{slot.time}</span>
                      </div>
                      <div className="flex-1">
                        {slot.type === 'appointment' && slot.appointment ? (
                           <Card className="bg-secondary/50 -mt-2">
                             <CardContent className="p-3" style={{ minHeight: `${slot.duration ? (slot.duration/30 * 4) : 4}rem` }}>
                                <div className="flex justify-between items-start">
                                  <div>
                                    <p className="font-semibold flex items-center gap-2"><User className="h-4 w-4 text-primary" /> {slot.appointment.client}</p>
                                    <p className="text-muted-foreground text-xs pl-6">{slot.appointment.service}</p>
                                  </div>
                                  <div className="text-right">
                                    <Badge variant="destructive">Ocupado</Badge>
                                    <p className="text-xs text-muted-foreground mt-1">{formatDuration(slot.duration || 0)}</p>
                                  </div>
                                </div>
                             </CardContent>
                           </Card>
                        ) : (
                          <div className="flex items-center justify-between rounded-lg border border-dashed border-gray-300 p-3 -mt-2 h-14">
                            <span className="text-muted-foreground">Disponible</span>
                            <Button variant="outline" size="sm" onClick={() => openAppointmentDialog(slot.time)}><PlusCircle className="h-4 w-4 mr-2" />Agendar</Button>
                          </div>
                        )}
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
      />
    </>
  )
}
