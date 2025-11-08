

"use client"

import { useState, useMemo, DragEvent, useEffect } from 'react'
import { RRule, RRuleSet, RRule as RRuleClass } from 'rrule'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import { User, ArrowLeft, ArrowRight, PlusCircle, Trash2, Banknote, Clock, UserX, MoreVertical, StickyNote, Repeat } from 'lucide-react'
import { addDays, subDays, format, isSameDay, startOfDay, endOfDay, setHours, setMinutes, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import { AppointmentDialog } from '@/components/appointment-dialog'
import { PaymentDialog } from '@/components/payment-dialog'
import type { Appointment, Service, TeamMember, RecurringAppointment } from '@/lib/types'
import { cn } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'
import { useUserSession } from '@/contexts/user-role-context'
import { createClient } from '@/lib/supabase/client'
import { Skeleton } from '@/components/ui/skeleton'

const timeToMinutes = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

const minutesToTime = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
};

const SLOT_DURATION = 30; // 30 minutes
const DAY_START_TIME = '06:00';
const DAY_END_TIME = '23:00';

interface TimeSlot {
  time: string;
  type: 'appointment' | 'available' | 'blocked';
  appointment?: Appointment;
  span?: number; // How many 30-min slots this appointment covers
}

// Generates all possible 30-minute slots for a day
const generateDaySlots = (start: string, end: string): TimeSlot[] => {
    const slots: TimeSlot[] = [];
    let currentTime = timeToMinutes(start);
    const endTime = timeToMinutes(end);

    while (currentTime < endTime) {
        slots.push({
            time: minutesToTime(currentTime),
            type: 'available',
        });
        currentTime += SLOT_DURATION;
    }
    return slots;
};


export default function AgendaPage() {
  const { toast } = useToast()
  const supabase = createClient()
  const { establishmentId, userRole } = useUserSession()

  const [isLoading, setIsLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date())
  
  const [isAppointmentDialogOpen, setIsAppointmentDialogOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<{ time: string; date: Date, duration: number } | null>(null);

  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [appointmentToPay, setAppointmentToPay] = useState<Appointment | null>(null);
  
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [recurringAppointments, setRecurringAppointments] = useState<RecurringAppointment[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [professionals, setProfessionals] = useState<TeamMember[]>([]);

  const [actionToConfirm, setActionToConfirm] = useState<{ appointment: Appointment; type: 'cancel' | 'no-show' } | null>(null);
  
  const [draggedAppointmentId, setDraggedAppointmentId] = useState<string | null>(null);
  const [dragOverSlot, setDragOverSlot] = useState<string | null>(null);
  
  const serviceProfessionals = useMemo(() => {
    return professionals.filter(p => p.member_function === 'PROFESIONAL_SERVICIOS');
  }, [professionals]);

  const [selectedProfessionalId, setSelectedProfessionalId] = useState<string | undefined>();
  
  useEffect(() => {
    const fetchInitialData = async () => {
      if (!establishmentId) return;

      const { data: membersData, error: membersError } = await supabase
        .from('team_members')
        .select('*')
        .eq('establishment_id', establishmentId)
        .eq('enabled', true)
        .eq('member_function', 'PROFESIONAL_SERVICIOS');
      
      if (membersError) {
        toast({ variant: 'destructive', title: 'Error', description: 'No se pudieron cargar los profesionales.' });
      } else if (membersData) {
        setProfessionals(membersData as TeamMember[]);
        if (membersData.length > 0 && !selectedProfessionalId) {
            setSelectedProfessionalId(membersData[0].id);
        }
      }

       const { data: servicesData, error: servicesError } = await supabase
        .from('services')
        .select('*')
        .eq('establishment_id', establishmentId)
        .eq('enabled', true);
       
       if (servicesError) {
         toast({ variant: 'destructive', title: 'Error', description: 'No se pudieron cargar los servicios.' });
       } else {
         setServices(servicesData as Service[]);
       }

        const { data: recurringData, error: recurringError } = await supabase
            .from('recurring_appointments')
            .select('*')
            .eq('establishment_id', establishmentId)
            .eq('enabled', true);
        if (recurringError) {
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudieron cargar los turnos fijos.' });
        } else {
            setRecurringAppointments(recurringData as RecurringAppointment[]);
        }
    };

    if (establishmentId) {
      fetchInitialData();
    }
  }, [establishmentId, supabase, toast, selectedProfessionalId]);


  useEffect(() => {
    const fetchAppointments = async () => {
        if (!selectedDate || !establishmentId) {
            setIsLoading(false);
            return;
        };
        setIsLoading(true);

        const from = startOfDay(selectedDate).toISOString();
        const to = endOfDay(selectedDate).toISOString();

        const { data, error } = await supabase
            .from('appointments')
            .select('*')
            .eq('establishment_id', establishmentId)
            .gte('start_time', from)
            .lte('start_time', to);
        
        if (error) {
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudieron cargar las citas.' });
            setAppointments([]);
        } else {
            const enrichedAppointments = data.map(app => {
                const service = services.find(s => s.id === app.service_id);
                const professional = professionals.find(p => p.id === app.professional_id);
                return {
                    ...app,
                    service: service?.name || 'Servicio Desconocido',
                    professional_name: professional ? `${professional.first_name} ${professional.last_name}` : 'Profesional Desconocido'
                }
            })
            setAppointments(enrichedAppointments as Appointment[]);
        }
        setIsLoading(false);
    }
    
    if(services.length > 0 && professionals.length > 0 && establishmentId && selectedDate) {
        fetchAppointments();
    } else if (!establishmentId || !selectedDate) {
        setIsLoading(false);
    }
  }, [selectedDate, establishmentId, supabase, toast, services, professionals]);


  const scheduleSlots = useMemo(() => {
    if (!selectedDate) return [];
    
    const daySlots = generateDaySlots(DAY_START_TIME, DAY_END_TIME);
    
    // 1. Get real appointments for the day
    const realAppointments = appointments.filter(app => 
        app.professional_id === selectedProfessionalId && isSameDay(parseISO(app.start_time), selectedDate)
    );

    // 2. Generate virtual recurring appointments for the selected day
    const virtualAppointments: Appointment[] = [];
    if (recurringAppointments.length > 0 && services.length > 0) {
        recurringAppointments.forEach(recApp => {
            if (recApp.professional_id !== selectedProfessionalId) return;

            const service = services.find(s => s.id === recApp.service_id);
            if (!service) return;

            const rruleSet = new RRuleSet();
            try {
                // IMPORTANT: We use RRule.parseString to get the options, then create
                // a new RRule object with a specific DTSTART for calculation to avoid timezone issues.
                const ruleOptions = RRule.parseString(recApp.recurrence_rule);
                ruleOptions.dtstart = startOfDay(new Date(recApp.start_date));

                const rule = new RRule(ruleOptions);
                rruleSet.rrule(rule);
                
                const occurrences = rruleSet.between(startOfDay(selectedDate), endOfDay(selectedDate), true);
                
                if (occurrences.length > 0) {
                    const [h, m] = recApp.start_time.split(':').map(Number);
                    const startTime = setMinutes(setHours(startOfDay(selectedDate), h), m);

                    virtualAppointments.push({
                        id: `rec-${recApp.id}`,
                        recurring_appointment_id: recApp.id,
                        start_time: startTime.toISOString(),
                        duration: service.duration,
                        client_name: recApp.client_name,
                        service_id: recApp.service_id,
                        professional_id: recApp.professional_id,
                        establishment_id: recApp.establishment_id,
                        created_by: recApp.created_by,
                        status: 'confirmada',
                        price: service.price,
                        is_recurring: true,
                        service: service.name,
                        professional_name: professionals.find(p => p.id === recApp.professional_id)?.first_name || '',
                    });
                }
            } catch(e) {
                console.error("Error parsing RRULE:", recApp.recurrence_rule, e);
            }
        });
    }

    // 3. Filter out virtual appointments that are overridden by real ones
    const overrideIds = new Set(realAppointments
        .map(app => app.overrides_recurring_appointment_id)
        .filter(id => id != null)
    );
    
    const finalVirtualAppointments = virtualAppointments.filter(
        vApp => !overrideIds.has(vApp.recurring_appointment_id)
    );

    // 4. Combine real (non-cancellation) appointments with the final virtual appointments
    const allAppointmentsForDay = [
        ...finalVirtualAppointments,
        ...realAppointments.filter(app => !app.is_cancellation)
    ];

    const sortedAppointments = [...allAppointmentsForDay].sort((a, b) => 
        timeToMinutes(format(parseISO(a.start_time), 'HH:mm')) - timeToMinutes(format(parseISO(b.start_time), 'HH:mm'))
    );
    
    sortedAppointments.forEach(app => {
        const appTime = format(parseISO(app.start_time), 'HH:mm');
        const appStartMinutes = timeToMinutes(appTime);
        const appDuration = app.duration || SLOT_DURATION;
        const appSlotsCount = Math.ceil(appDuration / SLOT_DURATION);

        const startIndex = daySlots.findIndex(slot => timeToMinutes(slot.time) === appStartMinutes);
        
        if (startIndex !== -1 && daySlots[startIndex].type === 'available') {
            daySlots[startIndex] = {
                ...daySlots[startIndex],
                type: 'appointment',
                appointment: app,
                span: appSlotsCount
            };
            
            for (let i = 1; i < appSlotsCount; i++) {
                if (startIndex + i < daySlots.length) {
                    daySlots[startIndex + i].type = 'blocked';
                }
            }
        }
    });

    return daySlots;
  }, [appointments, recurringAppointments, services, professionals, selectedProfessionalId, selectedDate]);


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
      const startMinutes = timeToMinutes(time);
      let nextAppointmentTime = timeToMinutes(DAY_END_TIME);
      
      const allAppointmentsForDay = scheduleSlots
        .filter(slot => slot.type === 'appointment' && slot.appointment)
        .map(slot => slot.appointment!);

      const nextApp = allAppointmentsForDay.find(app => timeToMinutes(format(parseISO(app.start_time), 'HH:mm')) > startMinutes);

      if (nextApp) {
        nextAppointmentTime = timeToMinutes(format(parseISO(nextApp.start_time), 'HH:mm'));
      }
      
      const availableDuration = nextAppointmentTime - startMinutes;

      setSelectedSlot({ time, date: selectedDate, duration: availableDuration });
      setIsAppointmentDialogOpen(true);
    }
  };

  const handleCreateAppointment = async (formData: { clientName: string, serviceId: string, notes: string }) => {
    if (!selectedSlot || !selectedProfessionalId || !establishmentId) {
      toast({ variant: 'destructive', title: 'Error', description: 'Falta información para crear la cita.' });
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      toast({ variant: 'destructive', title: 'Error', description: 'No se pudo identificar al usuario.' });
      return;
    }
    
    const selectedService = services.find(s => s.id === formData.serviceId);
    if (!selectedService) {
        toast({ variant: 'destructive', title: 'Error', description: 'El servicio seleccionado no es válido.' });
        return;
    }

    const [hours, minutes] = selectedSlot.time.split(':').map(Number);
    let newStartTime = setHours(startOfDay(selectedSlot.date), hours);
    newStartTime = setMinutes(newStartTime, minutes);
    
    const newAppointmentData = {
        establishment_id: establishmentId,
        professional_id: selectedProfessionalId,
        service_id: formData.serviceId,
        client_name: formData.clientName,
        start_time: newStartTime.toISOString(),
        duration: selectedService.duration,
        price: selectedService.price,
        notes: formData.notes,
        status: 'confirmada' as const,
        created_by: user.id
    };

    const { data: createdAppointment, error } = await supabase
        .from('appointments')
        .insert(newAppointmentData)
        .select()
        .single();
    
    if (error) {
        toast({ variant: 'destructive', title: 'Error al crear la cita', description: error.message });
    } else {
        toast({ title: 'Cita Creada', description: `Se agendó a ${formData.clientName} a las ${selectedSlot.time}.` });
        
        const service = services.find(s => s.id === createdAppointment.service_id);
        const professional = professionals.find(p => p.id === createdAppointment.professional_id);

        const enrichedAppointment = {
            ...createdAppointment,
            service: service?.name || 'Servicio Desconocido',
            professional_name: professional ? `${professional.first_name} ${professional.last_name}` : 'Profesional Desconocido'
        } as Appointment;

        setAppointments(prev => [...prev, enrichedAppointment]);
        setIsAppointmentDialogOpen(false);
    }
  };
  
  const handleConfirmAction = async () => {
    if (!actionToConfirm) return;
    const { appointment, type } = actionToConfirm;
    
    // --- HANDLING CANCELLATION ---
    if (type === 'cancel') {
        // If it's a recurring (virtual) appointment, create a cancellation override
        if (appointment.is_recurring) {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
              toast({ variant: 'destructive', title: 'Error', description: 'No se pudo identificar al usuario.' });
              setActionToConfirm(null);
              return;
            }

            const cancellationData = {
                establishment_id: appointment.establishment_id,
                professional_id: appointment.professional_id,
                service_id: appointment.service_id,
                client_name: appointment.client_name,
                start_time: appointment.start_time,
                duration: appointment.duration,
                price: appointment.price,
                status: 'cancelada' as const,
                created_by: user.id,
                is_cancellation: true,
                overrides_recurring_appointment_id: appointment.recurring_appointment_id
            };

            const { data: createdCancellation, error } = await supabase
                .from('appointments')
                .insert(cancellationData)
                .select()
                .single();
            
            if (error) {
                toast({ variant: "destructive", title: "Error al cancelar la cita", description: error.message });
            } else {
                toast({ title: "Cita Fija Cancelada", description: `La cita de ${appointment.client_name} para hoy ha sido cancelada.` });
                setAppointments(prev => [...prev, createdCancellation as Appointment]); // Add cancellation to state to hide virtual app
            }
        } else { // It's a normal appointment, so delete it
            const originalAppointments = [...appointments];
            setAppointments(prev => prev.filter(app => app.id !== appointment.id));

            const { error } = await supabase
                .from('appointments')
                .delete()
                .eq('id', appointment.id);

            if (error) {
                setAppointments(originalAppointments);
                toast({ variant: "destructive", title: "Error al cancelar la cita", description: error.message });
            } else {
                toast({ title: "Cita Cancelada", description: `La cita de ${appointment.client_name} ha sido eliminada.` });
            }
        }
    } 
    // --- HANDLING NO-SHOW ---
    else if (type === 'no-show') {
        const newStatus = 'no_asistio';
        const originalAppointments = [...appointments];
        setAppointments(prev => prev.map(app => app.id === appointment.id ? { ...app, status: newStatus } : app));

        const { error } = await supabase
            .from('appointments')
            .update({ status: newStatus })
            .eq('id', appointment.id);

        if (error) {
            setAppointments(originalAppointments);
            toast({ variant: "destructive", title: "Error al marcar como 'No Asistió'", description: error.message });
        } else {
            toast({ title: "Cita Actualizada", description: `La cita de ${appointment.client_name} ha sido marcada como 'No Asistió'.` });
        }
    }
    
    setActionToConfirm(null);
  };


  const handleProcessPayment = (appointment: Appointment) => {
    setAppointmentToPay(appointment);
    setIsPaymentDialogOpen(true);
  }
  
  const handleConfirmPayment = async (finalAmount: number, paymentMethod: string) => {
    if (!appointmentToPay) return;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !establishmentId) {
        toast({ variant: "destructive", title: "Error", description: "No se ha podido identificar al usuario o establecimiento." });
        return;
    }

    let appointmentIdToLog = appointmentToPay.id;
    let appointmentToUpdateLocally = { ...appointmentToPay };

    // If it's a recurring (virtual) appointment, we need to create a real one first
    if(appointmentToPay.is_recurring) {
        const realAppointmentData = {
            establishment_id: appointmentToPay.establishment_id,
            professional_id: appointmentToPay.professional_id,
            service_id: appointmentToPay.service_id,
            client_name: appointmentToPay.client_name,
            start_time: appointmentToPay.start_time,
            duration: appointmentToPay.duration,
            price: appointmentToPay.price,
            notes: appointmentToPay.notes,
            status: 'atendida' as const, // The new real appointment is already attended
            created_by: user.id,
            overrides_recurring_appointment_id: appointmentToPay.recurring_appointment_id,
            is_cancellation: false,
        };

        const { data: newRealAppointment, error: createAppError } = await supabase
            .from('appointments')
            .insert(realAppointmentData)
            .select()
            .single();
        
        if (createAppError) {
             toast({ variant: "destructive", title: "Error al procesar pago", description: "No se pudo registrar la cita real. " + createAppError.message });
             setIsPaymentDialogOpen(false);
             return;
        }
        appointmentIdToLog = newRealAppointment.id;
        appointmentToUpdateLocally = newRealAppointment;
        
        // Add the new real appointment to our local state so it appears immediately
        setAppointments(prev => [...prev, newRealAppointment as Appointment]);
    }

    const newSale = {
        establishment_id: establishmentId,
        professional_id: appointmentToPay.professional_id,
        service_id: appointmentToPay.service_id,
        amount: finalAmount,
        duration: appointmentToPay.duration,
        created_by: user.id,
        payment_method: paymentMethod,
        appointment_id: appointmentIdToLog,
    };

    const { data: saleData, error: saleError } = await supabase
      .from('sales')
      .insert(newSale)
      .select()
      .single();

    if (saleError) {
        toast({
            variant: "destructive",
            title: "Error al registrar la venta",
            description: saleError.message,
        });
        // Here we should probably revert the appointment creation if it was a recurring one
        if (appointmentToPay.is_recurring) {
            await supabase.from('appointments').delete().eq('id', appointmentIdToLog);
            setAppointments(prev => prev.filter(app => app.id !== appointmentIdToLog));
        }
        setIsPaymentDialogOpen(false);
        return;
    }

    // If it was a normal appointment, update its status
    if (!appointmentToPay.is_recurring) {
        const { error: appointmentError } = await supabase
            .from('appointments')
            .update({ status: 'atendida' })
            .eq('id', appointmentToPay.id);

        if (appointmentError) {
            toast({
                variant: "destructive",
                title: "Error al actualizar la cita",
                description: `La venta se registró, pero no se pudo actualizar el estado de la cita. ID Venta: ${saleData.id}. Error: ${appointmentError.message}`,
            });
            setIsPaymentDialogOpen(false);
            return;
        }
    }
    
    // Update local state for both cases
    setAppointments(prev => prev.map(app => 
      app.id === appointmentToPay.id ? { ...app, status: 'atendida' } : app
    ));

    toast({
        title: "Pago Procesado Exitosamente",
        description: `La cita de ${appointmentToPay.client_name} ha sido marcada como atendida y la venta ha sido registrada.`,
    });
    
    setIsPaymentDialogOpen(false);
    setAppointmentToPay(null);
  }


  const formatDuration = (minutes?: number) => {
    if (!minutes) return ''
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h > 0 ? `${h}h ` : ''}${m > 0 ? `${m}min` : ''}`.trim();
  };

  const handleDragStart = (e: DragEvent<HTMLDivElement>, appointmentId: string) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', appointmentId);
    setDraggedAppointmentId(appointmentId);
  };
  
  const handleDragEnd = () => {
    setDraggedAppointmentId(null);
    setDragOverSlot(null);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>, slotTime: string) => {
    e.preventDefault();
    setDragOverSlot(slotTime);
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>, newTime: string) => {
    e.preventDefault();
    setDragOverSlot(null);
    const appointmentId = e.dataTransfer.getData('text/plain');
    const appointmentToMove = appointments.find(app => app.id === appointmentId);

    if (!appointmentToMove || !selectedDate) {
        setDraggedAppointmentId(null);
        return;
    }

    const [hours, minutes] = newTime.split(':').map(Number);
    const newStartTime = setMinutes(setHours(startOfDay(selectedDate), hours), minutes);
    
    const newStartMinutes = timeToMinutes(newTime);
    const newEndMinutes = newStartMinutes + (appointmentToMove.duration || SLOT_DURATION);

    if (newEndMinutes > timeToMinutes(DAY_END_TIME)) {
        toast({ variant: "destructive", title: "Horario Inválido", description: "La cita no puede terminar fuera del horario de trabajo." });
        setDraggedAppointmentId(null);
        return;
    }

    const hasCollision = scheduleSlots
      .filter(slot => slot.type === 'appointment' && slot.appointment?.id !== appointmentId)
      .some(slot => {
        const existingStart = timeToMinutes(format(parseISO(slot.appointment!.start_time), 'HH:mm'));
        const existingEnd = existingStart + (slot.appointment!.duration || SLOT_DURATION);
        return newStartMinutes < existingEnd && newEndMinutes > existingStart;
      });

    if (hasCollision) {
        toast({ variant: "destructive", title: "Conflicto de Citas", description: "El nuevo horario se solapa con otra cita existente." });
        setDraggedAppointmentId(null);
        return;
    }
    
    const originalAppointments = [...appointments];
    const updatedAppointments = appointments.map(app => 
        app.id === appointmentId ? { ...app, start_time: newStartTime.toISOString() } : app
    );
    setAppointments(updatedAppointments);
    setDraggedAppointmentId(null);
    
    const { error } = await supabase
      .from('appointments')
      .update({ start_time: newStartTime.toISOString() })
      .eq('id', appointmentId);
      
    if (error) {
        toast({ variant: "destructive", title: "Error al reagendar", description: "No se pudo guardar el cambio. Reintentando..." });
        setAppointments(originalAppointments);
    } else {
        toast({ title: "Cita Reagendada", description: `La cita se movió a las ${newTime}.`});
    }
  };


  const getActionDialogTitle = () => {
    if (!actionToConfirm) return "";
    return actionToConfirm.type === 'cancel' ? "¿Confirmas la cancelación?" : "¿Marcar como No Asistió?";
  };

  const getActionDialogDescription = () => {
    if (!actionToConfirm) return "";
    const { appointment, type } = actionToConfirm;
    
    if (type === 'cancel') {
        const actionText = appointment.is_recurring 
            ? "cancelará la cita de hoy. La regla del turno fijo no se verá afectada" 
            : "eliminará permanentemente la cita. El espacio quedará libre";
        return `Esta acción ${actionText} para ${appointment.client_name}. Esta acción no se puede deshacer.`;
    }

    const actionText = "marcará como 'no asistió' la cita";
    return `Esta acción ${actionText} de ${appointment.client_name} para el servicio de ${appointment.service}. Esta acción no se puede deshacer.`;
  };


  return (
    <>
      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-1">
          <Card>
            <CardContent className="p-0 md:p-3">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={setSelectedDate}
                className="rounded-md p-3 md:p-0"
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
                  <CardTitle className="font-headline capitalize">
                    Agenda para {selectedDate ? format(selectedDate, "eeee, d 'de' MMMM", { locale: es }) : '...'}
                  </CardTitle>
                  <CardDescription>
                    Revisa y gestiona las citas del día seleccionado.
                  </CardDescription>
                </div>
                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                  {(isLoading && professionals.length === 0) ? <Skeleton className="h-10 w-[200px]" /> :
                   <Select value={selectedProfessionalId} onValueChange={setSelectedProfessionalId}>
                      <SelectTrigger className="w-full sm:w-[200px]">
                        <SelectValue placeholder="Seleccionar profesional" />
                      </SelectTrigger>
                      <SelectContent>
                        {serviceProfessionals.map((profesional) => (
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
            <CardContent className="space-y-4">
               <div className="flex flex-col gap-2 text-sm">
                  {isLoading ? (
                    <>
                      <Skeleton className="h-24 w-full" />
                      <Skeleton className="h-24 w-full" />
                      <Skeleton className="h-24 w-full" />
                    </>
                  ) : scheduleSlots.filter(slot => slot.type !== 'blocked').map((slot) => (
                     <div key={slot.time} className="flex flex-col md:flex-row md:gap-4 border-b pb-2 last:border-b-0">
                      <div className="w-full md:w-20 text-left md:text-right text-muted-foreground pt-1 mb-2 md:mb-0">
                         <span className="font-semibold">{slot.time}</span>
                      </div>
                      <div className="flex-1">
                        {slot.type === 'appointment' && slot.appointment ? (
                           <div 
                             draggable={slot.appointment.status === 'confirmada' && !slot.appointment.is_recurring} 
                             onDragStart={(e) => slot.appointment.status === 'confirmada' && !slot.appointment.is_recurring && handleDragStart(e, slot.appointment!.id)} 
                             onDragEnd={handleDragEnd}
                             className={cn(
                               "cursor-grab", 
                               draggedAppointmentId === slot.appointment.id && "opacity-50",
                               (slot.appointment.status !== 'confirmada' || slot.appointment.is_recurring) && "cursor-not-allowed"
                              )}
                           >
                            <Card className={cn(
                                "bg-secondary/50 -mt-1",
                                slot.appointment.is_recurring && "border-dashed border-primary",
                                slot.appointment.status === 'atendida' && "bg-green-100 dark:bg-green-900/30 border-green-500",
                                (slot.appointment.status === 'cancelada' || slot.appointment.status === 'no_asistio') && "bg-gray-100 dark:bg-gray-800/30 border-gray-400 opacity-60"
                              )}>
                              <CardContent className="p-3">
                                  <div className={cn("font-semibold flex items-center gap-2", (slot.appointment.status === 'cancelada' || slot.appointment.status === 'no_asistio') && "line-through")}>
                                      <User className="h-4 w-4 text-primary" /> 
                                      <span>{slot.appointment.client_name}</span>
                                      {slot.appointment.notes && (
                                        <Popover>
                                          <PopoverTrigger asChild>
                                            <button className="cursor-pointer">
                                              <StickyNote className="h-4 w-4 text-muted-foreground" />
                                            </button>
                                          </PopoverTrigger>
                                          <PopoverContent className="w-80">
                                            <div className="grid gap-4">
                                              <div className="space-y-2">
                                                <h4 className="font-medium leading-none">Notas de la Cita</h4>
                                                <p className="text-sm text-muted-foreground">
                                                  {slot.appointment.notes}
                                                </p>
                                              </div>
                                            </div>
                                          </PopoverContent>
                                        </Popover>
                                      )}
                                       {slot.appointment.is_recurring && (
                                            <TooltipProvider>
                                                <Tooltip>
                                                    <TooltipTrigger>
                                                        <Repeat className="h-4 w-4 text-muted-foreground" />
                                                    </TooltipTrigger>
                                                    <TooltipContent>
                                                        <p>Turno Fijo</p>
                                                    </TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                        )}
                                  </div>
                                  <p className="text-muted-foreground text-xs pl-6">{slot.appointment.service}</p>
                              </CardContent>
                              <CardFooter className="p-2 border-t bg-background/50 flex items-center justify-between text-xs text-muted-foreground">
                                <div className='flex items-center gap-4'>
                                    {slot.appointment.status === 'confirmada' && <Badge variant="destructive">Confirmada</Badge>}
                                    {slot.appointment.status === 'atendida' && <Badge className="bg-green-600 hover:bg-green-700">Atendida</Badge>}
                                    {slot.appointment.status === 'cancelada' && <Badge variant="outline">Cancelada</Badge>}
                                    {slot.appointment.status === 'no_asistio' && <Badge variant="outline" className="text-destructive border-destructive">No Asistió</Badge>}
                                    
                                    <span className="flex items-center gap-1"><Clock className="h-3 w-3"/>{formatDuration(slot.appointment.duration)}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  {slot.appointment.status === 'confirmada' && (
                                    <>
                                      <Button 
                                        variant="outline"
                                        size="sm" 
                                        className="h-8 text-green-600 border-green-600/50 hover:bg-green-50 hover:text-green-700" 
                                        onClick={() => handleProcessPayment(slot.appointment!)}
                                      >
                                        <Banknote className="h-4 w-4 mr-2" />
                                        Pagar
                                      </Button>

                                      <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                          <Button variant="ghost" size="icon" className="h-8 w-8">
                                            <MoreVertical className="h-4 w-4" />
                                            <span className="sr-only">Más opciones</span>
                                          </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                          {!slot.appointment.is_recurring && (
                                            <DropdownMenuItem onClick={() => setActionToConfirm({ appointment: slot.appointment!, type: 'no-show' })}>
                                              <UserX className="mr-2 h-4 w-4" />
                                              <span>Marcar No Asistió</span>
                                            </DropdownMenuItem>
                                          )}
                                          <DropdownMenuItem className="text-destructive" onClick={() => setActionToConfirm({ appointment: slot.appointment!, type: 'cancel' })}>
                                            <Trash2 className="mr-2 h-4 w-4" />
                                            <span>Cancelar Cita</span>
                                          </DropdownMenuItem>
                                        </DropdownMenuContent>
                                      </DropdownMenu>
                                    </>
                                  )}
                                  </div>
                              </CardFooter>
                            </Card>
                           </div>
                        ) : slot.type === 'available' ? (
                          <div 
                            onDragOver={(e) => handleDragOver(e, slot.time)}
                            onDragLeave={() => setDragOverSlot(null)}
                            onDrop={(e) => handleDrop(e, slot.time)}
                            className={cn(
                              "flex items-center justify-between rounded-lg p-3 -mt-1 h-full transition-colors",
                              dragOverSlot === slot.time && "bg-accent/50 border-2 border-dashed border-primary"
                            )}
                          >
                            <div className="flex flex-col">
                              <span className="text-muted-foreground font-medium">Disponible</span>
                            </div>
                            <Button variant="outline" size="sm" onClick={() => openAppointmentDialog(slot.time)}><PlusCircle className="h-4 w-4 mr-2" />Agendar</Button>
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

      <PaymentDialog
        isOpen={isPaymentDialogOpen}
        onClose={() => setIsPaymentDialogOpen(false)}
        appointment={appointmentToPay}
        onConfirmPayment={handleConfirmPayment}
      />
      
      <AlertDialog open={!!actionToConfirm} onOpenChange={(open) => !open && setActionToConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{getActionDialogTitle()}</AlertDialogTitle>
            <AlertDialogDescription>
              {getActionDialogDescription()}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setActionToConfirm(null)}>Volver</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmAction} className={actionToConfirm?.type === 'cancel' ? "bg-destructive hover:bg-destructive/90" : ""}>Confirmar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
