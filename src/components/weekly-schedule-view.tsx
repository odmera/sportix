
"use client"

import { useMemo, useState } from "react"
import { RRule } from "rrule"
import type { RecurringAppointment, Service } from "@/lib/types"
import { cn } from "@/lib/utils"
import { ArrowLeft, ArrowRight, Trash2 } from "lucide-react"
import { Button } from "./ui/button"
import { useIsMobile } from "@/hooks/use-mobile"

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
    { rrule: RRule.SU, name: 'Domingo', short: 'Dom' },
    { rrule: RRule.SA, name: 'Sábado', short: 'Sáb' },
    { rrule: RRule.FR, name: 'Viernes', short: 'Vie' },
    { rrule: RRule.TH, name: 'Jueves', short: 'Jue' },
    { rrule: RRule.WE, name: 'Miércoles', short: 'Mié' },
    { rrule: RRule.TU, name: 'Martes', short: 'Mar' },
    { rrule: RRule.MO, name: 'Lunes', short: 'Lun' },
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
    const isMobile = useIsMobile();
    const [selectedDayIndex, setSelectedDayIndex] = useState(0); // 0 for Sunday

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

        const professionalAppointments = appointments.filter(app => app.professional_id === professionalId && app.enabled);
        const result: PositionedAppointment[] = [];

        professionalAppointments.forEach(app => {
            const service = services.find(s => s.id === app.service_id);
            if (!service) return;

            const appStartMinutes = timeToMinutes(app.start_time);
            const appDuration = service.duration || SLOT_DURATION;
            
            const gridStart = Math.floor((appStartMinutes - START_HOUR * 60) / SLOT_DURATION) + 2;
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
                                dayIndex: dayIndex,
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
    
    const handlePrevDay = () => {
        setSelectedDayIndex(prev => (prev - 1 + daysOfWeekMap.length) % daysOfWeekMap.length);
    }
    const handleNextDay = () => {
        setSelectedDayIndex(prev => (prev + 1) % daysOfWeekMap.length);
    }

    const MobileView = () => {
        const dailyAppointments = positionedAppointments.filter(app => app.dayIndex === selectedDayIndex);
        
        return (
            <div className="w-full">
                <div className="flex items-center justify-between p-2 mb-2 border-b">
                    <Button variant="ghost" size="icon" onClick={handlePrevDay}>
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                    <h3 className="font-semibold text-lg">{daysOfWeekMap[selectedDayIndex].name}</h3>
                    <Button variant="ghost" size="icon" onClick={handleNextDay}>
                        <ArrowRight className="h-5 w-5" />
                    </Button>
                </div>
                <div 
                    className="grid relative mt-4"
                    style={{
                        gridTemplateColumns: `4rem 1fr`,
                        gridTemplateRows: `repeat(${timeSlots.length}, 1.5rem)`,
                    }}
                >
                    {/* Time Slots */}
                    {timeSlots.map((time, index) => (
                        index % (60 / SLOT_DURATION) === 0 && (
                            <div
                                key={time}
                                className="pr-2 -mt-2 text-right text-muted-foreground font-semibold"
                                style={{ gridColumn: 1, gridRow: index + 1, gridRowSpan: 60 / SLOT_DURATION }}
                            >
                                {time}
                            </div>
                        )
                    ))}
                    {/* Grid Lines */}
                    {timeSlots.map((_, rowIndex) => (
                        <div
                            key={rowIndex}
                            className="border-b border-r border-dashed border-gray-200 dark:border-gray-700/50"
                            style={{ gridColumn: 2, gridRow: rowIndex + 1 }}
                        />
                    ))}
                     {/* Appointments */}
                    {dailyAppointments.map((app) => (
                        <div
                            key={`${app.id}-${app.dayIndex}`}
                            className={cn(
                                "group relative flex flex-col rounded-lg border-l-4 p-2 overflow-hidden m-px",
                                "bg-green-100/80 text-green-900 border-green-600 dark:bg-green-900/40 dark:text-green-100 dark:border-green-700"
                            )}
                            style={{
                                gridColumn: 2,
                                gridRow: `${app.start} / span ${app.span}`,
                            }}
                        >
                            <p className="font-bold text-xs truncate">{app.client_name}</p>
                            <p className="text-xs opacity-80 truncate">{app.serviceName}</p>

                            <Button
                                variant="ghost"
                                size="icon"
                                className="absolute top-0 right-0 h-full w-8 rounded-none text-destructive/60 hover:text-destructive hover:bg-destructive/10"
                                onClick={() => onDelete(app.id)}
                            >
                                <Trash2 className="h-4 w-4" />
                                <span className="sr-only">Eliminar</span>
                            </Button>
                        </div>
                    ))}
                </div>
            </div>
        )
    };
    
    const DesktopView = () => (
         <div className="overflow-x-auto">
            <div 
                className="grid text-xs text-center min-w-[900px]"
                style={{
                    gridTemplateColumns: `4rem repeat(${daysOfWeekMap.length}, 1fr)`,
                    gridTemplateRows: `2rem repeat(${timeSlots.length}, 1.5rem)`,
                }}
            >
                {/* Header Días */}
                {daysOfWeekMap.map((day, index) => (
                    <div
                        key={day.name}
                        className="sticky top-0 bg-background z-10 font-semibold border-b border-r p-2"
                        style={{ gridColumn: index + 2, gridRow: 1 }}
                    >
                        <span className="hidden md:inline">{day.name}</span>
                        <span className="md:hidden">{day.short}</span>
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
                        className={cn(
                            "group relative flex flex-col rounded-lg border-l-4 p-2 overflow-hidden m-px",
                            "bg-green-100/80 text-green-900 border-green-600 dark:bg-green-900/40 dark:text-green-100 dark:border-green-700"
                        )}
                        style={{
                            gridColumn: app.dayIndex + 2,
                            gridRow: `${app.start} / span ${app.span}`,
                        }}
                    >
                        <p className="font-bold text-xs truncate">{app.client_name}</p>
                        <p className="text-xs opacity-80 truncate">{app.serviceName}</p>

                        <Button
                            variant="ghost"
                            size="icon"
                            className="absolute top-0 right-0 h-full w-8 rounded-none text-destructive/60 hover:text-destructive hover:bg-destructive/10"
                            onClick={() => onDelete(app.id)}
                        >
                            <Trash2 className="h-4 w-4" />
                            <span className="sr-only">Eliminar</span>
                        </Button>
                    </div>
                ))}
            </div>
        </div>
    );

    return isMobile ? <MobileView /> : <DesktopView />;
}
