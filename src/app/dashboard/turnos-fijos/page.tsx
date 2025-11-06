
"use client"

import { useState, useRef } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { useToast } from "@/hooks/use-toast"
import { Badge } from "@/components/ui/badge"
import { Trash2, ChevronDown } from "lucide-react"

import { profesionales, initialServices, initialRecurringAppointments } from "@/lib/placeholder-data"
import type { RecurringAppointment } from "@/lib/types"


const daysOfWeek = [
    { id: 'MO', label: 'Lunes', short: 'L' },
    { id: 'TU', label: 'Martes', short: 'M' },
    { id: 'WE', label: 'Miércoles', short: 'X' },
    { id: 'TH', label: 'Jueves', short: 'J' },
    { id: 'FR', label: 'Viernes', short: 'V' },
    { id: 'SA', label: 'Sábado', short: 'S' },
    { id: 'SU', label: 'Domingo', short: 'D' },
]

export default function TurnosFijosPage() {
  const [recurringAppointments, setRecurringAppointments] = useState<RecurringAppointment[]>(initialRecurringAppointments)
  const [selectedDays, setSelectedDays] = useState<string[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { toast } = useToast()
  const formRef = useRef<HTMLFormElement>(null)

  const handleRegister = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    // This is a demo, so we just show a toast
    setTimeout(() => {
        toast({
            title: "Turno Fijo Registrado (Demo)",
            description: "La nueva cita recurrente ha sido guardada.",
        });
        setIsSubmitting(false);
        formRef.current?.reset();
        setSelectedDays([]);
    }, 1000);
  };
  
  const handleDelete = (id: string) => {
    // Demo delete
     toast({
        title: "Turno Fijo Eliminado (Demo)",
        description: "La cita recurrente ha sido eliminada del sistema.",
        variant: "destructive"
    });
  }
  
  const handleDayToggle = (dayId: string) => {
    setSelectedDays(prevDays => 
      prevDays.includes(dayId) 
        ? prevDays.filter(d => d !== dayId) 
        : [...prevDays, dayId]
    );
  };

  const formatDays = (days: string[]) => {
    return days.map(dayId => daysOfWeek.find(d => d.id === dayId)?.short).join(', ');
  }
  
  const selectedDaysText = () => {
    if (selectedDays.length === 0) return "Seleccionar días";
    if (selectedDays.length === daysOfWeek.length) return "Todos los días";
    if (selectedDays.length > 3) return `${selectedDays.length} días seleccionados`;
    return selectedDays.map(dayId => daysOfWeek.find(d => d.id === dayId)?.label).join(', ');
  }


  const getProfessionalName = (professionalId: string) => {
    const professional = profesionales.find(b => b.id === professionalId)
    return professional ? `${professional.first_name} ${professional.last_name}` : 'N/A'
  }

  const getServiceName = (serviceId: string) => {
    return initialServices?.find(s => s.id === serviceId)?.name || 'N/A'
  }


  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="md:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Registrar Turno Fijo</CardTitle>
            <CardDescription>
              Crea una cita recurrente para un cliente fiel.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form ref={formRef} onSubmit={handleRegister} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="clientName">Nombre del Cliente</Label>
                <Input id="clientName" name="clientName" placeholder="Ej: Juan Pérez" required disabled={isSubmitting} />
              </div>
              <div className="space-y-2">
                <Label>Profesional</Label>
                <Select name="professionalId" required disabled={isSubmitting}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona un profesional" />
                  </SelectTrigger>
                  <SelectContent>
                    {profesionales?.map(p => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.first_name} {p.last_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
               <div className="space-y-2">
                <Label>Servicio</Label>
                <Select name="serviceId" required disabled={isSubmitting}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona un servicio" />
                  </SelectTrigger>
                  <SelectContent>
                    {initialServices?.map(s => (
                       s.enabled && <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="startTime">Hora de Inicio</Label>
                <Input id="startTime" name="startTime" type="time" required disabled={isSubmitting} />
              </div>
              <div className="space-y-3">
                <Label>Días de la Semana (Opción 1: Botones)</Label>
                <div className="flex items-center justify-between rounded-lg border p-2">
                    {daysOfWeek.map((day) => (
                        <Button
                          key={day.id}
                          type="button"
                          variant={selectedDays.includes(day.id) ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => handleDayToggle(day.id)}
                          aria-label={`Toggle ${day.label}`}
                          className="h-10 w-10"
                          disabled={isSubmitting}
                        >
                          {day.short}
                        </Button>
                    ))}
                </div>
              </div>
              
              <div className="space-y-3">
                <Label>Días de la Semana (Opción 2: Dropdown)</Label>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="outline" className="w-full justify-between" disabled={isSubmitting}>
                            <span>{selectedDaysText()}</span>
                            <ChevronDown className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-full min-w-[var(--radix-dropdown-menu-trigger-width)]">
                        <DropdownMenuLabel>Selecciona los días</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        {daysOfWeek.map(day => (
                            <DropdownMenuCheckboxItem
                                key={day.id}
                                checked={selectedDays.includes(day.id)}
                                onSelect={(e) => e.preventDefault()} // Prevents dropdown from closing
                                onCheckedChange={() => handleDayToggle(day.id)}
                            >
                                {day.label}
                            </DropdownMenuCheckboxItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>
              </div>


              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? "Registrando..." : "Registrar Turno Fijo"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
      <div className="md:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Lista de Turnos Fijos</CardTitle>
            <CardDescription>
              Gestiona todas las citas recurrentes de tu negocio.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {recurringAppointments.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Profesional</TableHead>
                      <TableHead>Servicio</TableHead>
                      <TableHead>Hora</TableHead>
                      <TableHead>Días</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recurringAppointments.map((turn) => (
                      <TableRow key={turn.id}>
                        <TableCell className="font-medium">{turn.client_name}</TableCell>
                        <TableCell>{getProfessionalName(turn.professional_id)}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{getServiceName(turn.service_id)}</Badge>
                        </TableCell>
                         <TableCell className="font-mono">{turn.start_time}</TableCell>
                        <TableCell>{formatDays(turn.days_of_week)}</TableCell>
                        <TableCell className="text-right">
                           <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(turn.id)}>
                              <Trash2 className="h-4 w-4" />
                              <span className="sr-only">Eliminar</span>
                            </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="flex flex-col items-center justify-center gap-4 text-center text-muted-foreground p-8 border-2 border-dashed rounded-lg">
                    <p>No hay turnos fijos registrados todavía.</p>
                </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
