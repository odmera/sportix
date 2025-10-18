
"use client"

import { useMemo } from 'react';
import type { Appointment } from '@/lib/types';

const HOUR_HEIGHT = 60; // pixels for 1 hour
const START_HOUR = 8;
const END_HOUR = 22;

const timeToMinutes = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
};

interface CalendarViewProps {
    appointments: Appointment[];
    onSlotClick: (time: string) => void;
}

export function CalendarView({ appointments, onSlotClick }: CalendarViewProps) {
    const hours = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => START_HOUR + i);

    const handleGridClick = (e: React.MouseEvent<HTMLDivElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const clickY = e.clientY - rect.top;
        
        const totalMinutes = (END_HOUR - START_HOUR + 1) * 60;
        const clickedMinute = Math.floor((clickY / rect.height) * totalMinutes);
        
        // Round to nearest 15 minutes
        const roundedMinute = Math.round(clickedMinute / 15) * 15;
        const totalMinutesFromStart = (START_HOUR * 60) + roundedMinute;

        const hours = Math.floor(totalMinutesFromStart / 60);
        const minutes = totalMinutesFromStart % 60;
        
        const timeString = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
        onSlotClick(timeString);
    }
    
    // Process appointments to add positioning info and handle overlaps
    const positionedAppointments = useMemo(() => {
        const sortedApps = [...appointments].sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));
        const columns: Appointment[][] = [];
        
        sortedApps.forEach(app => {
            let placed = false;
            for (const column of columns) {
                const lastAppInColumn = column[column.length - 1];
                if (timeToMinutes(app.time) >= timeToMinutes(lastAppInColumn.time) + (lastAppInColumn.duration || 30)) {
                    column.push(app);
                    placed = true;
                    break;
                }
            }
            if (!placed) {
                columns.push([app]);
            }
        });
        
        return columns.flatMap((column, colIndex) => 
            column.map(app => {
                const top = (timeToMinutes(app.time) - START_HOUR * 60) * (HOUR_HEIGHT / 60);
                const height = (app.duration || 30) * (HOUR_HEIGHT / 60);
                const width = 100 / columns.length;
                const left = width * colIndex;

                return { ...app, top, height, width, left };
            })
        );
    }, [appointments]);


    return (
        <div className="relative flex" style={{ height: `${(END_HOUR - START_HOUR + 1) * HOUR_HEIGHT}px` }}>
            {/* Time Column */}
            <div className="w-16 text-right text-xs text-muted-foreground pr-2">
                {hours.map(hour => (
                    <div key={hour} style={{ height: `${HOUR_HEIGHT}px` }} className="relative -top-2">
                        <span>{`${hour.toString().padStart(2, '0')}:00`}</span>
                    </div>
                ))}
            </div>

            {/* Grid Column */}
            <div className="flex-1 relative" onClick={handleGridClick}>
                {/* Horizontal Lines */}
                {hours.map(hour => (
                    <div key={hour} style={{ top: `${(hour - START_HOUR) * HOUR_HEIGHT}px` }} className="absolute w-full border-t border-border"></div>
                ))}
                
                {/* Appointment Blocks */}
                {positionedAppointments.map(app => (
                    <div
                        key={app.id}
                        className="absolute bg-primary/20 border-l-4 border-primary p-2 rounded-r-lg overflow-hidden"
                        style={{
                            top: `${app.top}px`,
                            height: `${app.height}px`,
                            left: `${app.left}%`,
                            width: `calc(${app.width}% - 4px)`,
                        }}
                    >
                        <p className="font-semibold text-primary text-sm truncate">{app.client}</p>
                        <p className="text-xs text-primary/80 truncate">{app.service}</p>
                    </div>
                ))}
            </div>
        </div>
    );
}
