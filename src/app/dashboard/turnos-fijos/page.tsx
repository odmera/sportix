

"use client"

import { useState, useRef, useEffect } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
import { ChevronDown } from "lucide-react"
import { RRule } from 'rrule'
import { subDays, startOfDay } from 'date-fns'
import { createClient } from "@/lib/supabase/client"
import { useUserSession } from "@/contexts/user-role-context"
import { Skeleton } from "@/components/ui/skeleton"
import { WeeklyScheduleView } from "@/components/weekly-schedule-view"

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
    if (!time || !time.includes(':')) return 0;
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
};


export default function TurnosFijosPage() {
  const { toast } = useToast()
  const supabase = createClient()
  const formRef = useRef<HTMLFormElement>(null)
  const { establishmentId } = useUserSession()

  const [recurringAppointments, setRecurringAppointments] = useState<RecurringAppointment[]>([])
  const [professionals, setProfessionals] = useState<TeamMember[]>([])
  const [services, setServices] = useState<Service[]>([])

  const [selectedProfessionalId, setSelectedProfessionalId] = useState<string | undefined>();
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

        if (membersError) {
          toast({ variant: 'destructive', title: 'Error', description: 'No se pudieron cargar los profesionales.' });
        } else {
          setProfessionals(membersData as TeamMember[]);
          if (membersData && membersData.length > 0) {
            setSelectedProfessionalId(membersData[0].id);
          }
        }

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
          .eq('enabled', true); // Fetch only enabled appointments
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

    const newStartTimeMinutes = timeToMinutes(startTime);
    const newDuration = selectedService.duration || 30;
    const newEndTimeMinutes = newStartTimeMinutes + newDuration;

    // Filter for active appointments of the selected professional
    const professionalAppointments = recurringAppointments.filter(app => app.professional_id === professionalId);

    for (const existingApp of professionalAppointments) {
        try {
            const ruleOptions = RRule.parseString(existingApp.recurrence_rule);
            const existingDays = ruleOptions.byweekday;
            
            if (!existingDays) continue;

            const overlappingDays = selectedDays.filter(day => existingDays.includes(day));

            if (overlappingDays.length > 0) {
                const existingService = services.find(s => s.id === existingApp.service_id);
                if (!existingService) continue;
                
                const existingDuration = existingService?.duration || 30;
                const existingStartTimeMinutes = timeToMinutes(existingApp.start_time);
                const existingEndTimeMinutes = existingStartTimeMinutes + existingDuration;

                // Collision condition: (startA < endB) and (endA > startB)
                if (newStartTimeMinutes < existingEndTimeMinutes && newEndTimeMinutes > existingStartTimeMinutes) {
                    const dayStr = overlappingDays.map(d => daysOfWeek.find(day => day.id.weekday === d)?.label).join(', ');
                    toast({
                        variant: "destructive",
                        title: "Conflicto de Horario",
                        description: `El turno se solapa con otro para ${existingApp.client_name} el día ${dayStr} a las ${existingApp.start_time}.`
                    });
                    return; // Stop execution if conflict is found
                }
            }
        } catch (e) {
            console.error("Error parsing existing RRULE, skipping validation for it:", existingApp.recurrence_rule, e);
        }
    }
    
    setIsSubmitting(true);
    
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        toast({ variant: "destructive", title: "Error", description: "No se pudo identificar al usuario." });
        setIsSubmitting(false);
        return;
    }
    
    const ruleStartDate = startOfDay(subDays(new Date(), 1));

    const rruleOptions = {
      freq: RRule.WEEKLY,
      byweekday: selectedDays,
    };
    
    const rrule = new RRule(rruleOptions);

    const newAppointmentData = {
      client_name: formData.get('clientName') as string,
      professional_id: professionalId,
      service_id: serviceId,
      start_time: startTime,
      recurrence_rule: rrule.toString().replace(/DTSTART:.+\n/, ''), // Remove DTSTART from string
      start_date: ruleStartDate.toISOString().split('T')[0],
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
    // Optimistically update the UI by removing the appointment from the list
    const originalAppointments = [...recurringAppointments];
    setRecurringAppointments(prev => prev.filter(app => app.id !== id));

    const { error } = await supabase
        .from('recurring_appointments')
        .update({ enabled: false }) // Soft delete
        .eq('id', id);

    if (error) {
        setRecurringAppointments(originalAppointments); // Revert on error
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
  
  const selectedDaysText = () => {
    if (selectedDays.length === 0) return "Seleccionar días";
    if (selectedDays.length === daysOfWeek.length) return "Todos los días";
    if (selectedDays.length > 3) return `${selectedDays.length} días seleccionados`;
    return selectedDays
        .map(dayIndex => daysOfWeek.find(d => d.id.weekday === dayIndex)?.label)
        .join(', ');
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
                  <Select name="professionalId" required disabled={isSubmitting} value={selectedProfessionalId} onValueChange={setSelectedProfessionalId}>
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
                        s.enabled && <SelectItem key={s.id} value={s.id}>{s.name} ({s.duration} min)</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="startTime">Hora de Inicio</Label>
                <Input id="startTime" name="startTime" type="time" step="900" required disabled={isSubmitting} />
              </div>
              <div className="space-y-3">
                <Label>Días de la Semana</Label>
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
             <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                <div className="mb-4 sm:mb-0">
                    <CardTitle className="font-headline">Horario Semanal Fijo</CardTitle>
                    <CardDescription>
                    Vista de los turnos recurrentes para un profesional.
                    </CardDescription>
                </div>
                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                   {isLoading ? <Skeleton className="h-10 w-[200px]" /> :
                   <Select value={selectedProfessionalId} onValueChange={setSelectedProfessionalId}>
                      <SelectTrigger className="w-full sm:w-[200px]">
                        <SelectValue placeholder="Seleccionar profesional" />
                      </SelectTrigger>
                      <SelectContent>
                        {professionals.map((profesional) => (
                          <SelectItem key={profesional.id} value={profesional.id}>
                            {profesional.first_name} {profesional.last_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  }
                </div>
              </div>
          </CardHeader>
          <CardContent className="h-[75vh] overflow-auto">
             {isLoading ? (
                <div className="flex justify-center items-center h-full">
                    <p>Cargando horario...</p>
                </div>
             ) : (
                <WeeklyScheduleView
                    appointments={recurringAppointments}
                    services={services}
                    professionalId={selectedProfessionalId}
                    onDelete={handleDelete}
                />
             )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
