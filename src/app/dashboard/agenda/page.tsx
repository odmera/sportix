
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
import { profesionales, scheduleSlots } from '@/lib/placeholder-data'
import { Clock, User, ArrowLeft, ArrowRight } from 'lucide-react'
import { addDays, subDays, format } from 'date-fns'
import { es } from 'date-fns/locale'

export default function AgendaPage() {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date())

  const handlePrevDay = () => {
    setSelectedDate(prevDate => subDays(prevDate || new Date(), 1));
  }
  
  const handleNextDay = () => {
    setSelectedDate(prevDate => addDays(prevDate || new Date(), 1));
  }

  const handleToday = () => {
    setSelectedDate(new Date());
  }

  return (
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
             <div className="grid grid-cols-1 gap-4 text-sm">
                {scheduleSlots.map((slot) => (
                  <div key={slot.time} className="grid grid-cols-[80px_1fr] items-center gap-4 border-b pb-4 last:border-b-0">
                    <div className="flex items-center gap-2 text-muted-foreground">
                       <Clock className="h-4 w-4" />
                       <span className="font-semibold">{slot.time}</span>
                    </div>
                    {slot.appointment ? (
                       <Card className="bg-secondary/50">
                         <CardContent className="p-3">
                            <div className="flex justify-between items-center">
                              <div>
                                <p className="font-semibold flex items-center gap-2"><User className="h-4 w-4" /> {slot.appointment.client}</p>
                                <p className="text-muted-foreground text-xs pl-6">{slot.appointment.service}</p>
                              </div>
                              <Badge variant="destructive">Ocupado</Badge>
                            </div>
                         </CardContent>
                       </Card>
                    ) : (
                      <div className="flex items-center justify-between rounded-lg border border-dashed border-gray-300 p-3">
                        <span className="text-muted-foreground">Disponible</span>
                        <Button variant="outline" size="sm">Agendar</Button>
                      </div>
                    )}
                  </div>
                ))}
             </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
