

"use client"

import { useState, useRef, useEffect } from "react"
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
import { RRule } from 'rrule'
import { subDays, startOfDay } from 'date-fns'
import { createClient } from "@/lib/supabase/client"
import { useUserSession } from "@/contexts/user-role-context"
import { Skeleton } from "@/components/ui/skeleton"

import type { RecurringAppointment, TeamMember, Service } from "@/lib/types"


const daysOfWeek = [
    { id: RRule.MO, label: 'Lunes', short: 'L' },
    { id: RRule.TU, label: 'Martes', short: 'M' },
    { id: RRule.WE, label: 'Miércoles', short: 'X' },
    { id: RRule.TH, label: 'Jueves', short: 'J' },
    { id: RRule.FR, label: 'Viernes', short: 'V' },
    { id: RRule.SA, label: 'Sábado', short: 'S' },
    { id: RRule.SU, label: 'Domingo', short: 'D' },
]

const timeToMinutes = (time: string): number => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
};


export default function TurnosFijosPage() {
  const { toast } = useToast()
  const supabase = createClient()
  const formRef = useRef<HTMLFormElement>(null)
  const { establishmentId } = useUserSession()

  const [recurringAppointments, setRecurringAppointments] = useState<RecurringAppointment[]>([])
  const [professionals, setProfessionals = useState<TeamMember[]>([])
  const [services, setServices] = useState<Service[]>([])

  const [selectedDays, setSelectedDays] = useState<number[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoading, setIsLoading] = useState(true)


  useEffect(() => {
    const fetchInitialData = async () => {
        if (!establishmentId) {
          setIsLoading(false);
          return;
        };

        setIsLoading(true);

        const { data: membersData, error: membersError } = await supabase
          .from('team_members')
          .select('*')
          .eq('establishment_id', establishmentId)
          .eq('member_function', 'PROFESIONAL_SERVICIOS')
          .eq('enabled', true);
        if (membersError) toast({ variant: 'destructive', title: 'Error', description: 'No se pudieron cargar los profesionales.' });
        else setProfessionals(membersData as TeamMember[]);

        const { data: servicesData, error: servicesError } = await supabase
          .from('services')
          .select('*')
          .eq('establishment_id', establishmentId)
          .eq('enabled', true);
        if (servicesError) toast({ variant: 'destructive', title: 'Error', description: 'No se pudieron cargar los servicios.' });
        else setServices(servicesData as Service[]);
        
        const { data: recurringData, error: recurringError } = await supabase
          .from('recurring_appointments')
          .select('*')
          .eq('establishment_id', establishmentId)
          .eq('enabled', true);
        if (recurringError) toast({ variant: 'destructive', title: 'Error', description: 'No se pudieron cargar los turnos fijos.' });
        else setRecurringAppointments(recurringData as RecurringAppointment[]);

        setIsLoading(false);
    }
    fetchInitialData();
  }, [establishmentId, supabase, toast])


  const handleRegister = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!establishmentId) {
      toast({ variant: "destructive", title: "Error", description: "ID de establecimiento no encontrado." });
      return;
    }
    if (selectedDays.length === 0) {
      toast({ variant: "destructive", title: "Error", description: "Debes seleccionar al menos un día de la semana." });
      return;
    }
    
    const formData = new FormData(event.currentTarget);
    const professionalId = formData.get('professionalId') as string;
    const serviceId = formData.get('serviceId') as string;
    const startTime = formData.get('startTime') as string;

    const selectedService = services.find(s => s.id === serviceId);
    if (!selectedService) {
        toast({ variant: "destructive", title: "Error", description: "Servicio no válido." });
        return;
    }

    // --- Validation Logic ---
    const newStartTimeMinutes = timeToMinutes(startTime);
    const newDuration = selectedService.duration || 30; // Default to 30 if no duration
    const newEndTimeMinutes = newStartTimeMinutes + newDuration;

    const professionalAppointments = recurringAppointments.filter(app => app.professional_id === professionalId);

    for (const existingApp of professionalAppointments) {
        const existingRule = RRule.fromString(existingApp.recurrence_rule);
        const existingDays = existingRule.options.byweekday || [];

        const overlappingDays = selectedDays.filter(day => existingDays.includes(day));

        if (overlappingDays.length > 0) {
            const existingService = services.find(s => s.id === existingApp.service_id);
            const existingDuration = existingService?.duration || 30;
            const existingStartTimeMinutes = timeToMinutes(existingApp.start_time);
            const existingEndTimeMinutes = existingStartTimeMinutes + existingDuration;

            // Check for time collision: (StartA < EndB) and (EndA > StartB)
            if (newStartTimeMinutes < existingEndTimeMinutes && newEndTimeMinutes > existingStartTimeMinutes) {
                const dayStr = overlappingDays.map(d => daysOfWeek.find(day => day.id.weekday === d)?.label).join(', ');
                toast({
                    variant: "destructive",
                    title: "Conflicto de Horario",
                    description: `El turno se solapa con otro para ${existingApp.client_name} el día ${dayStr} a las ${existingApp.start_time}.`
                });
                return; // Stop the submission
            }
        }
    }
    
    // --- End Validation Logic ---


    setIsSubmitting(true);
    
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        toast({ variant: "destructive", title: "Error", description: "No se pudo identificar al usuario." });
        setIsSubmitting(false);
        return;
    }
    
    const startDate = startOfDay(subDays(new Date(), 1));

    const rrule = new RRule({
      freq: RRule.WEEKLY,
      byweekday: selectedDays,
      dtstart: startDate
    });

    const newAppointmentData = {
      client_name: formData.get('clientName') as string,
      professional_id: professionalId,
      service_id: serviceId,
      start_time: startTime,
      recurrence_rule: rrule.toString(),
      start_date: startDate.toISOString().split('T')[0],
      establishment_id: establishmentId,
      created_by: user.id,
      enabled: true,
    };

    const { data: createdAppointment, error } = await supabase
      .from('recurring_appointments')
      .insert(newAppointmentData)
      .select()
      .single();

    if (error) {
        toast({ variant: "destructive", title: "Error al registrar", description: error.message });
    } else {
        toast({ title: "Turno Fijo Registrado", description: "La nueva cita recurrente ha sido guardada." });
        setRecurringAppointments(prev => [...prev, createdAppointment as RecurringAppointment]);
        formRef.current?.reset();
        setSelectedDays([]);
    }

    setIsSubmitting(false);
  };
  
  const handleDelete = async (id: string) => {
    const originalAppointments = [...recurringAppointments];
    setRecurringAppointments(prev => prev.filter(app => app.id !== id));

    const { error } = await supabase
        .from('recurring_appointments')
        .update({ enabled: false })
        .eq('id', id);

    if (error) {
        setRecurringAppointments(originalAppointments);
        toast({ variant: "destructive", title: "Error al eliminar", description: error.message });
    } else {
        toast({ title: "Turno Fijo Eliminado", description: "La cita recurrente ha sido eliminada." });
    }
  }
  
  const handleDayToggle = (dayId: number) => {
    setSelectedDays(prevDays => {
      const isSelected = prevDays.includes(dayId);
      const newDays = isSelected
        ? prevDays.filter(d => d !== dayId)
        : [...prevDays, dayId];
      newDays.sort((a, b) => a - b);
      return newDays;
    });
  };

  const formatDays = (rruleString: string) => {
    try {
        const rule = RRule.fromString(rruleString);
        const byweekday = rule.options.byweekday;
        if (!byweekday) return 'N/A';
        
        // Ensure byweekday is an array of numbers
        const weekDays = (Array.isArray(byweekday) ? byweekday : [byweekday]) as number[];
        
        return weekDays
            .map(dayIndex => daysOfWeek.find(d => d.id.weekday === dayIndex)?.short)
            .join(', ');
    } catch (e) {
        console.error("Error parsing RRULE:", e);
        return "Inválido";
    }
  }
  
  const selectedDaysText = () => {
    if (selectedDays.length === 0) return "Seleccionar días";
    if (selectedDays.length === daysOfWeek.length) return "Todos los días";
    if (selectedDays.length > 3) return `${selectedDays.length} días seleccionados`;
    return selectedDays
        .map(dayIndex => daysOfWeek.find(d => d.id.weekday === dayIndex)?.label)
        .join(', ');
  }


  const getProfessionalName = (professionalId: string) => {
    const professional = professionals.find(b => b.id === professionalId)
    return professional ? `${professional.first_name} ${professional.last_name}` : 'N/A'
  }

  const getServiceName = (serviceId: string) => {
    return services?.find(s => s.id === serviceId)?.name || 'N/A'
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
                {isLoading ? <Skeleton className="h-10 w-full" /> : (
                  <Select name="professionalId" required disabled={isSubmitting}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona un profesional" />
                    </SelectTrigger>
                    <SelectContent>
                      {professionals?.map(p => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.first_name} {p.last_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
               <div className="space-y-2">
                <Label>Servicio</Label>
                {isLoading ? <Skeleton className="h-10 w-full" /> : (
                  <Select name="serviceId" required disabled={isSubmitting}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona un servicio" />
                    </SelectTrigger>
                    <SelectContent>
                      {services?.map(s => (
                        s.enabled && <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="startTime">Hora de Inicio</Label>
                <Input id="startTime" name="startTime" type="time" required disabled={isSubmitting} />
              </div>
              <div className="space-y-3">
                <Label>Días de la Semana</Label>
                <div className="flex items-center justify-between rounded-lg border p-2">
                    {daysOfWeek.map((day) => (
                        <Button
                          key={day.id.weekday}
                          type="button"
                          variant={selectedDays.includes(day.id.weekday) ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => handleDayToggle(day.id.weekday)}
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
                            <span className="truncate">{selectedDaysText()}</span>
                            <ChevronDown className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-full min-w-[var(--radix-dropdown-menu-trigger-width)]">
                        <DropdownMenuLabel>Selecciona los días</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        {daysOfWeek.map(day => (
                            <DropdownMenuCheckboxItem
                                key={day.id.weekday}
                                checked={selectedDays.includes(day.id.weekday)}
                                onSelect={(e) => e.preventDefault()}
                                onCheckedChange={() => handleDayToggle(day.id.weekday)}
                            >
                                {day.label}
                            </DropdownMenuCheckboxItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>
              </div>


              <Button type="submit" className="w-full" disabled={isSubmitting || isLoading}>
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
            {isLoading ? <p>Cargando turnos...</p> : recurringAppointments.length > 0 ? (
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
                        <TableCell>{formatDays(turn.recurrence_rule)}</TableCell>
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

    