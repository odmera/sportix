
"use client"

import { useMemo } from "react"
import { RRule } from "rrule"
import type { RecurringAppointment, Service } from "@/lib/types"
import { cn } from "@/lib/utils"
import { Trash2 } from "lucide-react"
import { Button } from "./ui/button"

interface WeeklyScheduleViewProps {
    appointments: RecurringAppointment[];
    services: Service[];
    professionalId?: string;
    onDelete: (id: string) => void;
}

const START_HOUR = 7;
const END_HOUR = 21;
const SLOT_DURATION = 15; // in minutes

const daysOfWeekMap = [
    { rrule: RRule.MO, name: 'Lunes' },
    { rrule: RRule.TU, name: 'Martes' },
    { rrule: RRule.WE, name: 'Miércoles' },
    { rrule: RRule.TH, name: 'Jueves' },
    { rrule: RRule.FR, name: 'Viernes' },
    { rrule: RRule.SA, name: 'Sábado' },
    { rrule: RRule.SU, name: 'Domingo' },
];

const timeToMinutes = (time: string): number => {
    if (!time || !time.includes(':')) return 0;
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
};

interface PositionedAppointment extends RecurringAppointment {
    serviceName: string;
    duration: number;
    start: number; // grid row start
    span: number; // grid row span
    dayIndex: number; // grid column
}

export function WeeklyScheduleView({ appointments, services, professionalId, onDelete }: WeeklyScheduleViewProps) {
    
    const timeSlots = useMemo(() => {
        const slots = [];
        for (let hour = START_HOUR; hour < END_HOUR; hour++) {
            for (let minute = 0; minute < 60; minute += SLOT_DURATION) {
                slots.push(`${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`);
            }
        }
        return slots;
    }, []);

    const positionedAppointments = useMemo(() => {
        if (!professionalId) return [];

        const professionalAppointments = appointments.filter(app => app.professional_id === professionalId);
        const result: PositionedAppointment[] = [];

        professionalAppointments.forEach(app => {
            const service = services.find(s => s.id === app.service_id);
            if (!service) return;

            const appStartMinutes = timeToMinutes(app.start_time);
            const appDuration = service.duration || SLOT_DURATION;
            
            const gridStart = Math.floor((appStartMinutes - START_HOUR * 60) / SLOT_DURATION) + 2; // +2 because grid starts at row 2
            const gridSpan = Math.ceil(appDuration / SLOT_DURATION);

            try {
                const rule = RRule.fromString(app.recurrence_rule);
                const weekDays = rule.options.byweekday;
                if (weekDays) {
                    weekDays.forEach(dayRruleIndex => {
                        const dayIndex = daysOfWeekMap.findIndex(d => d.rrule.weekday === dayRruleIndex);
                        if (dayIndex !== -1) {
                           result.push({
                                ...app,
                                serviceName: service.name,
                                duration: appDuration,
                                start: gridStart,
                                span: gridSpan,
                                dayIndex: dayIndex + 2, // +2 because grid starts at col 2
                           });
                        }
                    });
                }
            } catch (e) {
                console.error("Error parsing RRULE string for appointment:", app.id, e);
            }
        });
        
        return result;
    }, [appointments, services, professionalId]);

    return (
        <div 
            className="grid text-xs text-center"
            style={{
                gridTemplateColumns: `4rem repeat(${daysOfWeekMap.length}, 1fr)`,
                gridTemplateRows: `2rem repeat(${timeSlots.length}, 1.5rem)`,
                minHeight: '100%',
            }}
        >
            {/* Header Días */}
            {daysOfWeekMap.map((day, index) => (
                <div
                    key={day.name}
                    className="sticky top-0 bg-background z-10 font-semibold border-b border-r p-2"
                    style={{ gridColumn: index + 2, gridRow: 1 }}
                >
                    {day.name}
                </div>
            ))}
            
            {/* Header Horas */}
            {timeSlots.map((time, index) => (
                index % (60 / SLOT_DURATION) === 0 && (
                    <div
                        key={time}
                        className="sticky left-0 bg-background z-10 pr-2 -mt-2 text-right text-muted-foreground font-semibold"
                        style={{ gridColumn: 1, gridRow: index + 2, gridRowSpan: 60 / SLOT_DURATION }}
                    >
                        {time}
                    </div>
                )
            ))}

            {/* Grid Lines */}
            {timeSlots.map((_, rowIndex) => 
                daysOfWeekMap.map((_, colIndex) => (
                    <div
                        key={`${rowIndex}-${colIndex}`}
                        className="border-b border-r border-dashed border-gray-200 dark:border-gray-700/50"
                        style={{ gridColumn: colIndex + 2, gridRow: rowIndex + 2 }}
                    />
                ))
            )}

            {/* Appointments */}
            {positionedAppointments.map((app) => (
                <div
                    key={`${app.id}-${app.dayIndex}`}
                    className="group relative flex flex-col rounded-lg bg-primary/20 text-primary-foreground border-l-4 border-primary p-2 overflow-hidden m-px"
                    style={{
                        gridColumn: app.dayIndex,
                        gridRow: `${app.start} / span ${app.span}`,
                    }}
                >
                    <p className="font-bold text-xs truncate">{app.client_name}</p>
                    <p className="text-xs opacity-80 truncate">{app.serviceName}</p>

                    <Button
                        variant="ghost"
                        size="icon"
                        className="absolute top-0 right-0 h-6 w-6 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => onDelete(app.id)}
                    >
                        <Trash2 className="h-4 w-4" />
                        <span className="sr-only">Eliminar</span>
                    </Button>
                </div>
            ))}
        </div>
    );
}
