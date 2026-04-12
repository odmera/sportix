
"use client"

import { useState, useMemo, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { 
  Check, 
  X, 
  AlertTriangle, 
  StickyNote, 
  RotateCcw, 
  UserCheck, 
  Users,
  Shield
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import type { Match } from "@/lib/types"

// --- MOCK DATA ---
const MOCK_PLAYERS = [
  { id: 'p1', name: 'Óscar', position: 'Arquero' },
  { id: 'p2', name: 'Barbas', position: 'Delantero' },
  { id: 'p3', name: 'Andrés', position: 'Defensa' },
  { id: 'p4', name: 'Juanito', position: 'Mediocentro' },
  { id: 'p5', name: 'Mateo', position: 'Lateral' },
  { id: 'p6', name: 'Carlos', position: 'Extremo' },
  { id: 'p7', name: 'Santi', position: 'Volante' },
  { id: 'p8', name: 'Pipe', position: 'Defensa' },
  { id: 'p9', name: 'Lucho', position: 'Arquero' },
  { id: 'p10', name: 'Nico', position: 'Delantero' },
  { id: 'p11', name: 'Sebas', position: 'Mediocentro' },
  { id: 'p12', name: 'Dani', position: 'Lateral' },
];

type AttendanceStatus = 'present' | 'absent' | 'excused';

interface PlayerAttendance {
  status: AttendanceStatus;
  note: string;
}

interface AttendanceDialogProps {
  isOpen: boolean;
  onClose: () => void;
  match: Match | null;
}

export function AttendanceDialog({ isOpen, onClose, match }: AttendanceDialogProps) {
  // Estado local para la asistencia: Record<playerId, {status, note}>
  const [attendance, setAttendance] = useState<Record<string, PlayerAttendance>>({});
  const [showNotes, setShowNotes] = useState<Record<string, boolean>>({});

  // Inicializar asistencia con 'present' por defecto
  useEffect(() => {
    if (isOpen) {
      const initial: Record<string, PlayerAttendance> = {};
      MOCK_PLAYERS.forEach(p => {
        initial[p.id] = { status: 'present', note: '' };
      });
      setAttendance(initial);
    }
  }, [isOpen]);

  const stats = useMemo(() => {
    const values = Object.values(attendance);
    return {
      total: values.length,
      present: values.filter(v => v.status === 'present').length,
      absent: values.filter(v => v.status === 'absent').length,
      excused: values.filter(v => v.status === 'excused').length,
    };
  }, [attendance]);

  const handleStatusChange = (playerId: string, status: AttendanceStatus) => {
    setAttendance(prev => ({
      ...prev,
      [playerId]: { ...prev[playerId], status }
    }));
  };

  const handleNoteChange = (playerId: string, note: string) => {
    setAttendance(prev => ({
      ...prev,
      [playerId]: { ...prev[playerId], note }
    }));
  };

  const markAllPresent = () => {
    const updated = { ...attendance };
    Object.keys(updated).forEach(id => {
      updated[id].status = 'present';
    });
    setAttendance(updated);
  };

  const resetAttendance = () => {
    const initial: Record<string, PlayerAttendance> = {};
    MOCK_PLAYERS.forEach(p => {
      initial[p.id] = { status: 'present', note: '' };
    });
    setAttendance(initial);
    setShowNotes({});
  };

  const handleSave = () => {
    // --- CONEXIÓN BACKEND ---
    // Aquí se enviaría el objeto 'attendance' junto con el 'match.id' a la API.
    console.log("Guardando asistencia para el partido:", match?.id, attendance);
    onClose();
  };

  if (!match) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden flex flex-col max-h-[95vh] sm:max-h-[90vh]">
        <DialogHeader className="p-6 pb-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <DialogTitle className="text-xl font-headline flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" /> Control de Asistencia
              </DialogTitle>
              <DialogDescription className="mt-1">
                <span className="font-bold text-foreground">Real Amigos</span> vs <span className="font-bold text-foreground">{match.rivalName}</span>
                <br />
                <span className="text-xs uppercase tracking-wider font-semibold opacity-70">{match.date.split('T')[0]}</span>
              </DialogDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={markAllPresent} className="h-8 text-xs gap-1.5">
                <UserCheck className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Todos</span> Presentes
              </Button>
              <Button variant="ghost" size="sm" onClick={resetAttendance} className="h-8 text-xs gap-1.5 text-muted-foreground">
                <RotateCcw className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Reset</span>
              </Button>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-4 gap-2 mt-6 p-3 bg-muted/30 rounded-xl border">
            <div className="text-center">
              <p className="text-[10px] font-black uppercase text-muted-foreground">Total</p>
              <p className="text-lg font-black">{stats.total}</p>
            </div>
            <div className="text-center">
              <p className="text-[10px] font-black uppercase text-green-600">Asistieron</p>
              <p className="text-lg font-black text-green-600">{stats.present}</p>
            </div>
            <div className="text-center">
              <p className="text-[10px] font-black uppercase text-destructive">Faltas</p>
              <p className="text-lg font-black text-destructive">{stats.absent}</p>
            </div>
            <div className="text-center">
              <p className="text-[10px] font-black uppercase text-amber-600">Excusas</p>
              <p className="text-lg font-black text-amber-600">{stats.excused}</p>
            </div>
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 px-6">
          <div className="space-y-3 pb-6">
            {MOCK_PLAYERS.map((player) => {
              const record = attendance[player.id] || { status: 'present', note: '' };
              const isExcused = record.status === 'excused';
              const isAbsent = record.status === 'absent';
              
              return (
                <div key={player.id} className="p-3 rounded-xl border bg-card shadow-sm transition-all">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <Avatar className="h-10 w-10 shrink-0 border-2 border-background">
                        <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                          {player.name[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div className="overflow-hidden">
                        <p className="font-bold text-sm truncate">{player.name}</p>
                        <p className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1">
                          <Shield className="h-2.5 w-2.5" /> {player.position}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button 
                        size="icon" 
                        variant={record.status === 'present' ? 'default' : 'outline'}
                        className={cn(
                          "h-10 w-10 sm:h-11 sm:w-11 rounded-full transition-all",
                          record.status === 'present' && "bg-green-600 hover:bg-green-700 shadow-md scale-105"
                        )}
                        onClick={() => handleStatusChange(player.id, 'present')}
                      >
                        <Check className="h-5 w-5" />
                      </Button>
                      <Button 
                        size="icon" 
                        variant={record.status === 'absent' ? 'default' : 'outline'}
                        className={cn(
                          "h-10 w-10 sm:h-11 sm:w-11 rounded-full transition-all",
                          record.status === 'absent' && "bg-destructive hover:bg-destructive shadow-md scale-105"
                        )}
                        onClick={() => handleStatusChange(player.id, 'absent')}
                      >
                        <X className="h-5 w-5" />
                      </Button>
                      <Button 
                        size="icon" 
                        variant={record.status === 'excused' ? 'default' : 'outline'}
                        className={cn(
                          "h-10 w-10 sm:h-11 sm:w-11 rounded-full transition-all",
                          record.status === 'excused' && "bg-amber-500 hover:bg-amber-600 shadow-md scale-105"
                        )}
                        onClick={() => handleStatusChange(player.id, 'excused')}
                      >
                        <AlertTriangle className="h-5 w-5" />
                      </Button>
                      <Button 
                        size="icon" 
                        variant="ghost"
                        className={cn(
                          "h-10 w-10 rounded-full",
                          (record.note || showNotes[player.id]) ? "text-primary bg-primary/10" : "text-muted-foreground"
                        )}
                        onClick={() => setShowNotes(prev => ({ ...prev, [player.id]: !prev[player.id] }))}
                      >
                        <StickyNote className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Note Input (Collapsible) */}
                  {(showNotes[player.id] || record.note) && (
                    <div className="mt-3 pt-3 border-t animate-in fade-in slide-in-from-top-2 duration-200">
                      <Label className="text-[9px] uppercase font-black text-muted-foreground mb-1 block">Nota de asistencia</Label>
                      <Input 
                        value={record.note}
                        onChange={(e) => handleNoteChange(player.id, e.target.value)}
                        placeholder="Ej: Lesión, trabajo, viaje..."
                        className="h-8 text-xs bg-muted/50 border-none focus-visible:ring-1"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </ScrollArea>

        <DialogFooter className="p-6 border-t bg-muted/10 gap-2 sm:gap-0">
          <Button variant="outline" onClick={onClose} className="w-full sm:w-auto">Cancelar</Button>
          <Button onClick={handleSave} className="w-full sm:w-auto font-headline bg-primary shadow-lg">
            Guardar Asistencia
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
