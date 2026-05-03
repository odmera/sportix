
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
  Search
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import type { Match } from "@/lib/types"

// --- MOCK PLAYERS ---
const MOCK_PLAYERS = [
  { id: 'p1', name: 'Óscar', position: 'Portero', nickname: 'Oskitar' },
  { id: 'p2', name: 'Barbas', position: 'Delantero', nickname: 'El Capi' },
  { id: 'p3', name: 'Andrés', position: 'Defensa', nickname: 'Muro' },
  { id: 'p4', name: 'Juanito', position: 'Mediocentro' },
  { id: 'p5', name: 'Mateo', position: 'Lateral' },
  { id: 'p6', name: 'Carlos', position: 'Extremo' },
  { id: 'p7', name: 'Santi', position: 'Volante Mixto' },
  { id: 'p8', name: 'Pipe', position: 'Defensa' },
  { id: 'p9', name: 'Lucho', position: 'Portero' },
  { id: 'p10', name: 'Nico', position: 'Delantero' },
  { id: 'p11', name: 'Sebas', position: 'Mediocentro' },
  { id: 'p12', name: 'Dani', position: 'Lateral' },
];

// Helper para el orden táctico general solicitado: Portero -> Defensas -> Laterales -> Volantes -> Extremos -> Delanteros
const getPositionWeight = (pos?: string): number => {
  if (!pos) return 99;
  if (pos === 'Portero') return 1;
  if (pos === 'Defensa') return 2;
  if (pos === 'Lateral') return 3;
  if (pos === 'Mediocentro') return 4;
  if (pos === 'Volante Mixto') return 5;
  if (pos === 'Volante Creación') return 6;
  if (pos === 'Extremo') return 7;
  if (pos === 'Delantero') return 8;
  return 99;
};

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
  const [attendance, setAttendance] = useState<Record<string, PlayerAttendance>>({});
  const [showNotes, setShowNotes] = useState<Record<string, boolean>>({});
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    if (isOpen) {
      const initial: Record<string, PlayerAttendance> = {};
      MOCK_PLAYERS.forEach(p => {
        initial[p.id] = { status: 'present', note: '' };
      });
      setAttendance(initial);
      setSearchTerm("");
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

  const filteredPlayers = useMemo(() => {
    return MOCK_PLAYERS
      .filter(p => 
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        p.nickname?.toLowerCase().includes(searchTerm.toLowerCase())
      )
      .sort((a, b) => getPositionWeight(a.position) - getPositionWeight(b.position));
  }, [searchTerm]);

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
    console.log("Guardando asistencia:", attendance);
    onClose();
  };

  if (!match) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-xl p-0 overflow-hidden flex flex-col h-[90vh] sm:h-[80vh]">
        <DialogHeader className="p-4 border-b bg-background shrink-0">
          <div className="flex items-center justify-between gap-4">
            <div>
              <DialogTitle className="text-lg font-headline flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" /> Asistencia
              </DialogTitle>
              <DialogDescription className="text-[10px] uppercase font-bold tracking-tight mt-0.5">
                vs {match.rival_name || 'Rival'} • {match.date ? match.date.split('T')[0] : 'Fecha por definir'}
              </DialogDescription>
            </div>
            <div className="flex gap-1">
              <Button variant="outline" size="sm" onClick={markAllPresent} className="h-7 text-[10px] px-2 gap-1">
                <UserCheck className="h-3 w-3" /> <span className="hidden xs:inline">Todos OK</span>
              </Button>
              <Button variant="ghost" size="sm" onClick={resetAttendance} className="h-7 text-[10px] px-2 gap-1 text-muted-foreground">
                <RotateCcw className="h-3 w-3" /> <span className="hidden xs:inline">Reset</span>
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1 mt-3 p-2 bg-muted/30 rounded-lg border">
            <div className="text-center border-r last:border-0">
              <p className="text-[8px] font-black uppercase text-muted-foreground leading-tight">Total</p>
              <p className="text-sm font-black leading-none mt-0.5">{stats.total}</p>
            </div>
            <div className="text-center border-r last:border-0">
              <p className="text-[8px] font-black uppercase text-green-600 leading-tight">OK</p>
              <p className="text-sm font-black text-green-600 leading-none mt-0.5">{stats.present}</p>
            </div>
            <div className="text-center border-r last:border-0">
              <p className="text-[8px] font-black uppercase text-destructive leading-tight">Falta</p>
              <p className="text-sm font-black text-destructive leading-none mt-0.5">{stats.absent}</p>
            </div>
            <div className="text-center">
              <p className="text-[8px] font-black uppercase text-amber-600 leading-tight">Excusa</p>
              <p className="text-sm font-black text-amber-600 leading-none mt-0.5">{stats.excused}</p>
            </div>
          </div>

          <div className="relative mt-3">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input 
              placeholder="Buscar jugador o apodo..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 h-9 text-xs"
            />
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1">
          <div className="p-4 space-y-2">
            {filteredPlayers.length > 0 ? (
              filteredPlayers.map((player) => {
                const record = attendance[player.id] || { status: 'present', note: '' };
                const isActive = (s: AttendanceStatus) => record.status === s;
                
                return (
                  <div key={player.id} className="p-2 rounded-lg border bg-card shadow-sm">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 overflow-hidden">
                        <Avatar className="h-8 w-8 shrink-0 border border-background">
                          <AvatarFallback className="bg-primary/10 text-primary font-bold text-[10px]">
                            {player.name[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div className="overflow-hidden">
                          <p className="font-bold text-xs truncate leading-none">
                            {player.name}
                            {player.nickname && <span className="ml-1 text-[10px] text-primary italic">"{player.nickname}"</span>}
                          </p>
                          <p className="text-[9px] uppercase font-bold text-muted-foreground leading-none mt-1">
                            {player.position}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button 
                          size="icon" 
                          variant={isActive('present') ? 'default' : 'outline'}
                          className={cn(
                            "h-8 w-8 rounded-full transition-all",
                            isActive('present') && "bg-green-600 hover:bg-green-700 shadow-sm"
                          )}
                          onClick={() => handleStatusChange(player.id, 'present')}
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button 
                          size="icon" 
                          variant={isActive('absent') ? 'default' : 'outline'}
                          className={cn(
                            "h-8 w-8 rounded-full transition-all",
                            isActive('absent') && "bg-destructive hover:bg-destructive shadow-sm"
                          )}
                          onClick={() => handleStatusChange(player.id, 'absent')}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                        <Button 
                          size="icon" 
                          variant={isActive('excused') ? 'default' : 'outline'}
                          className={cn(
                            "h-8 w-8 rounded-full transition-all",
                            isActive('excused') && "bg-amber-500 hover:bg-amber-600 shadow-sm"
                          )}
                          onClick={() => handleStatusChange(player.id, 'excused')}
                        >
                          <AlertTriangle className="h-4 w-4" />
                        </Button>
                        <Button 
                          size="icon" 
                          variant="ghost"
                          className={cn(
                            "h-8 w-8 rounded-full",
                            (record.note || showNotes[player.id]) ? "text-primary bg-primary/10" : "text-muted-foreground"
                          )}
                          onClick={() => setShowNotes(prev => ({ ...prev, [player.id]: !prev[player.id] }))}
                        >
                          <StickyNote className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {(showNotes[player.id] || record.note) && (
                      <div className="mt-2 pt-2 border-t animate-in fade-in slide-in-from-top-1 duration-200">
                        <Input 
                          value={record.note}
                          onChange={(e) => handleNoteChange(player.id, e.target.value)}
                          placeholder="Nota (lesión, trabajo...)"
                          className="h-7 text-[10px] bg-muted/50 border-none"
                        />
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="text-center py-8 text-muted-foreground text-xs italic">
                No se encontraron jugadores que coincidan con la búsqueda.
              </div>
            )}
          </div>
        </ScrollArea>

        <DialogFooter className="p-4 border-t bg-muted/10 shrink-0 gap-2 sm:gap-0">
          <Button variant="outline" onClick={onClose} size="sm" className="w-full sm:w-auto h-9 text-xs">Cancelar</Button>
          <Button onClick={handleSave} size="sm" className="w-full sm:w-auto h-9 text-xs font-headline bg-primary shadow-md">
            Guardar Asistencia
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
