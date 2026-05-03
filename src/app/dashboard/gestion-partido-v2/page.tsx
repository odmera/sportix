
"use client"

import { useState, useMemo, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { 
  ArrowLeft, 
  Users, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Zap, 
  Shield, 
  AlertCircle,
  Plus,
  RefreshCcw,
  Search,
  Check,
  UserPlus
} from 'lucide-react'
import {
  DndContext,
  DragOverlay,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useDroppable } from '@dnd-kit/core'

import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'
import Link from 'next/link'

// --- TYPES ---
type PlayerStatus = "CONFIRMED" | "PENDING" | "UNAVAILABLE";
type ConfirmedBy = "PLAYER" | "STAFF" | "ADMIN" | null;

interface UnifiedPlayer {
  id: string;
  name: string;
  position: string;
  status: PlayerStatus;
  confirmedBy: ConfirmedBy;
  isOnField: boolean;
  fieldSlotId: string | null;
  photoUrl?: string;
}

interface FieldPosition {
  id: string;
  label: string;
  x: number; 
  y: number; 
}

const FORMATION_433: FieldPosition[] = [
  { id: 'gk', label: 'POR', x: 50, y: 5 },
  { id: 'lb', label: 'LTI', x: 15, y: 25 },
  { id: 'lcb', label: 'DFC', x: 38, y: 22 },
  { id: 'rcb', label: 'DFC', x: 62, y: 22 },
  { id: 'rb', label: 'LTD', x: 85, y: 25 },
  { id: 'lcm', label: 'MC', x: 25, y: 50 },
  { id: 'cm', label: 'MCD', x: 50, y: 45 },
  { id: 'rcm', label: 'MC', x: 75, y: 50 },
  { id: 'lw', label: 'EI', x: 20, y: 75 },
  { id: 'st', label: 'DC', x: 50, y: 85 },
  { id: 'rw', label: 'ED', x: 80, y: 75 },
];

// --- MOCK DATA ---
const INITIAL_PLAYERS: UnifiedPlayer[] = [
  { id: '1', name: 'Óscar Mera', position: 'Portero', status: 'CONFIRMED', confirmedBy: 'PLAYER', isOnField: false, fieldSlotId: null },
  { id: '2', name: 'Barbas', position: 'Delantero', status: 'PENDING', confirmedBy: null, isOnField: false, fieldSlotId: null },
  { id: '3', name: 'Andrés Silva', position: 'Defensa', status: 'CONFIRMED', confirmedBy: 'STAFF', isOnField: false, fieldSlotId: null },
  { id: '4', name: 'Juanito', position: 'Mediocentro', status: 'UNAVAILABLE', confirmedBy: 'PLAYER', isOnField: false, fieldSlotId: null },
  { id: '5', name: 'Mateo Casas', position: 'Lateral', status: 'CONFIRMED', confirmedBy: 'PLAYER', isOnField: false, fieldSlotId: null },
  { id: '6', name: 'Carlos Ruiz', position: 'Extremo', status: 'PENDING', confirmedBy: null, isOnField: false, fieldSlotId: null },
  { id: '7', name: 'Santi López', position: 'Volante Mixto', status: 'CONFIRMED', confirmedBy: 'PLAYER', isOnField: false, fieldSlotId: null },
  { id: '8', name: 'Pipe Rodríguez', position: 'Defensa', status: 'CONFIRMED', confirmedBy: 'ADMIN', isOnField: false, fieldSlotId: null },
  { id: '9', name: 'Lucho Díaz', position: 'Portero', status: 'CONFIRMED', confirmedBy: 'PLAYER', isOnField: false, fieldSlotId: null },
  { id: '10', name: 'Nico Sánchez', position: 'Delantero', status: 'CONFIRMED', confirmedBy: 'PLAYER', isOnField: false, fieldSlotId: null },
  { id: '11', name: 'Sebas Villa', position: 'Mediocentro', status: 'CONFIRMED', confirmedBy: 'PLAYER', isOnField: false, fieldSlotId: null },
  { id: '12', name: 'Dani Marín', position: 'Lateral', status: 'CONFIRMED', confirmedBy: 'PLAYER', isOnField: false, fieldSlotId: null },
  { id: '13', name: 'Jorge Pérez', position: 'Defensa', status: 'PENDING', confirmedBy: null, isOnField: false, fieldSlotId: null },
  { id: '14', name: 'Luis García', position: 'Delantero', status: 'CONFIRMED', confirmedBy: 'PLAYER', isOnField: false, fieldSlotId: null },
];

// --- COMPONENTES AUXILIARES ---

function DraggablePlayerCard({ player }: { player: UnifiedPlayer }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ 
    id: player.id,
    disabled: player.status === 'UNAVAILABLE'
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const statusColors = {
    CONFIRMED: "bg-green-500",
    PENDING: "bg-amber-500",
    UNAVAILABLE: "bg-red-500"
  };

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      {...attributes} 
      {...listeners}
      className={cn(
        "flex items-center gap-3 p-3 bg-white rounded-xl border shadow-sm transition-all",
        player.status === 'UNAVAILABLE' ? "opacity-50 grayscale cursor-not-allowed" : "cursor-grab active:cursor-grabbing hover:border-primary/40"
      )}
    >
      <div className="relative">
        <Avatar className="h-10 w-10 border">
          <AvatarFallback className="bg-muted text-xs font-bold">{player.name[0]}</AvatarFallback>
        </Avatar>
        <div className={cn("absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-white", statusColors[player.status])} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-sm truncate leading-tight">{player.name}</p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-[10px] font-bold text-muted-foreground uppercase">{player.position}</span>
          {player.confirmedBy && (
             <Badge variant="outline" className="text-[7px] h-3 px-1 py-0 font-black border-primary/20 text-primary">
               {player.confirmedBy === 'PLAYER' ? 'VIA APP' : 'POR DT'}
             </Badge>
          )}
        </div>
      </div>
      {player.isOnField && <Badge className="bg-primary text-[8px] font-black h-5">EN CAMPO</Badge>}
    </div>
  );
}

function FieldSlot({ position, player, onRemove }: { position: FieldPosition, player?: UnifiedPlayer, onRemove: (id: string) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: position.id });

  return (
    <div 
      ref={setNodeRef}
      className={cn(
        "absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center w-14 h-14 transition-all",
        isOver && !player && "scale-125"
      )}
      style={{ left: `${position.x}%`, top: `${100 - position.y}%` }}
    >
      {player ? (
        <div className="flex flex-col items-center gap-1 group relative">
          <div className={cn(
            "h-10 w-10 rounded-full border-2 border-white shadow-lg flex items-center justify-center relative",
            player.status === 'PENDING' ? "bg-amber-500" : "bg-primary"
          )}>
            <Avatar className="h-full w-full">
               <AvatarFallback className="text-white font-black text-[10px]">{player.name[0]}</AvatarFallback>
            </Avatar>
            {player.status === 'PENDING' && (
              <div className="absolute -top-1 -right-1 bg-amber-600 text-white h-4 w-4 rounded-full flex items-center justify-center shadow-md animate-pulse">
                <AlertCircle className="h-2.5 w-2.5" />
              </div>
            )}
          </div>
          <span className="text-[8px] font-black text-white bg-black/60 px-1 py-0.5 rounded-full uppercase tracking-tighter truncate max-w-[50px]">
            {player.name.split(' ')[0]}
          </span>
          <button 
            onPointerDown={(e) => { e.stopPropagation(); onRemove(player.id); }}
            className="absolute -top-2 -right-2 bg-destructive text-white h-4 w-4 rounded-full flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <XCircle className="h-2.5 w-2.5" />
          </button>
        </div>
      ) : (
        <div className={cn(
          "h-8 w-8 rounded-full border-2 border-dashed border-white/30 flex items-center justify-center group transition-all",
          isOver ? "bg-white/20 border-white" : "bg-black/5"
        )}>
           <Plus className="h-3 w-3 text-white/50" />
           <span className="absolute -bottom-4 text-[6px] font-black text-white/40 uppercase tracking-widest">{position.label}</span>
        </div>
      )}
    </div>
  );
}

// --- PÁGINA PRINCIPAL ---

export default function UnifiedMatchManagementPage() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const [players, setPlayers] = useState<UnifiedPlayer[]>(INITIAL_PLAYERS);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  // Stats
  const stats = useMemo(() => {
    const confirmed = players.filter(p => p.status === 'CONFIRMED').length;
    const pending = players.filter(p => p.status === 'PENDING').length;
    const unavailable = players.filter(p => p.status === 'UNAVAILABLE').length;
    const onField = players.filter(p => p.isOnField).length;
    return { confirmed, pending, unavailable, onField };
  }, [players]);

  const onFieldPending = useMemo(() => 
    players.filter(p => p.isOnField && p.status === 'PENDING'), 
    [players]
  );

  const filteredListPlayers = useMemo(() => {
    return players
      .filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()))
      .sort((a, b) => Number(a.isOnField) - Number(b.isOnField));
  }, [players, searchTerm]);

  // Handlers
  const updatePlayerStatus = (id: string, status: PlayerStatus) => {
    setPlayers(prev => prev.map(p => {
      if (p.id === id) {
        const isNowUnavailable = status === 'UNAVAILABLE';
        return { 
          ...p, 
          status, 
          confirmedBy: status === 'PENDING' ? null : 'STAFF',
          isOnField: isNowUnavailable ? false : p.isOnField,
          fieldSlotId: isNowUnavailable ? null : p.fieldSlotId
        };
      }
      return p;
    }));
    
    if (status === 'UNAVAILABLE') {
      toast({ title: "Jugador removido", description: "Se quitó del campo por no estar disponible." });
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    const overId = over.id as string;
    const playerId = active.id as string;
    const player = players.find(p => p.id === playerId);

    if (!player || player.status === 'UNAVAILABLE') return;

    // Check if slot is taken
    const slotTaken = players.find(p => p.fieldSlotId === overId);
    if (slotTaken) return;

    // Check max 11
    if (stats.onField >= 11 && !player.isOnField) {
      toast({ variant: "destructive", title: "Máximo 11", description: "Ya tienes el equipo completo." });
      return;
    }

    setPlayers(prev => prev.map(p => {
      if (p.id === playerId) {
        return { ...p, isOnField: true, fieldSlotId: overId };
      }
      return p;
    }));
  };

  const removePlayerFromField = (id: string) => {
    setPlayers(prev => prev.map(p => 
      p.id === id ? { ...p, isOnField: false, fieldSlotId: null } : p
    ));
  };

  const autoFillXI = () => {
    const emptySlots = FORMATION_433.filter(slot => !players.some(p => p.fieldSlotId === slot.id));
    const confirmedAvailable = players.filter(p => p.status === 'CONFIRMED' && !p.isOnField);
    
    if (confirmedAvailable.length === 0) {
      toast({ title: "Sin jugadores", description: "No hay más confirmados disponibles." });
      return;
    }

    let assignedCount = 0;
    const newPlayers = [...players];
    
    for (let i = 0; i < emptySlots.length && i < confirmedAvailable.length; i++) {
      const slot = emptySlots[i];
      const playerToAssign = confirmedAvailable[i];
      const idx = newPlayers.findIndex(p => p.id === playerToAssign.id);
      newPlayers[idx] = { ...newPlayers[idx], isOnField: true, fieldSlotId: slot.id };
      assignedCount++;
    }

    setPlayers(newPlayers);
    toast({ title: "XI Autocompletado", description: `Se asignaron ${assignedCount} jugadores.` });
  };

  return (
    <DndContext 
      sensors={sensors} 
      collisionDetection={closestCenter} 
      onDragStart={handleDragStart} 
      onDragEnd={handleDragEnd}
    >
      <div className="min-h-screen bg-slate-50 flex flex-col pb-20">
        {/* A. HEADER RESUMEN */}
        <div className="sticky top-0 z-30 bg-white border-b shadow-sm p-4 space-y-4">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-full">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-lg font-black uppercase italic tracking-tighter">Gestión de Partido <span className="text-amber-600">V2</span></h1>
            <Button variant="outline" size="sm" onClick={autoFillXI} className="gap-1.5 h-8 text-[10px] font-black uppercase">
               <Zap className="h-3 w-3 fill-amber-500 text-amber-500" /> Auto-XI
            </Button>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <SummaryCard label="CONF" value={stats.confirmed} color="text-green-600" />
            <SummaryCard label="PEND" value={stats.pending} color="text-amber-500" />
            <SummaryCard label="BAJAS" value={stats.unavailable} color="text-red-500" />
            <SummaryCard label="TITULAR" value={`${stats.onField}/11`} color="text-primary" highlight={stats.onField < 11} />
          </div>

          {(stats.onField < 11 || onFieldPending.length > 0) && (
            <div className="flex flex-col gap-1.5">
               {stats.onField < 11 && (
                 <div className="flex items-center gap-2 text-[9px] font-bold text-amber-700 bg-amber-50 p-1.5 rounded-lg border border-amber-100">
                    <AlertCircle className="h-3 w-3" /> FALTAN {11 - stats.onField} JUGADORES PARA EL XI INICIAL
                 </div>
               )}
               {onFieldPending.length > 0 && (
                 <div className="flex items-center gap-2 text-[9px] font-bold text-red-700 bg-red-50 p-1.5 rounded-lg border border-red-100">
                    <AlertCircle className="h-3 w-3" /> HAY {onFieldPending.length} JUGADORES EN CANCHA SIN CONFIRMAR
                 </div>
               )}
            </div>
          )}
        </div>

        {/* B. CANCHA (DRAG & DROP) */}
        <div className="flex-1 p-4 flex flex-col items-center justify-center">
          <div className="relative w-full max-w-[340px] aspect-[3/4] bg-emerald-700 rounded-3xl overflow-hidden shadow-2xl border-[4px] border-emerald-800 select-none">
             {/* Marcas Cancha */}
             <div className="absolute inset-0 bg-gradient-to-b from-emerald-600 to-emerald-800" />
             <div className="absolute inset-[5%] border-2 border-white/20 rounded-xl" />
             <div className="absolute top-[5%] left-1/2 -translate-x-1/2 w-[60%] h-[15%] border-2 border-white/20" /> 
             <div className="absolute bottom-[5%] left-1/2 -translate-x-1/2 w-[60%] h-[15%] border-2 border-white/20" /> 
             <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[30%] aspect-square border-2 border-white/20 rounded-full" /> 
             <div className="absolute top-1/2 left-0 right-0 h-[1px] bg-white/20" /> 

             {/* Slots */}
             {FORMATION_433.map(pos => (
               <FieldSlot 
                 key={pos.id} 
                 position={pos} 
                 player={players.find(p => p.fieldSlotId === pos.id)}
                 onRemove={removePlayerFromField}
               />
             ))}
          </div>
        </div>

        {/* C. LISTA DE JUGADORES */}
        <div className="bg-white rounded-t-[2rem] shadow-[0_-8px_30px_rgb(0,0,0,0.12)] border-t p-4 h-[45vh] flex flex-col">
          <div className="flex items-center justify-between mb-4">
             <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                <h2 className="text-sm font-black uppercase italic tracking-tighter">Convocados ({players.length})</h2>
             </div>
             <div className="relative">
                <Search className="absolute left-2 top-2 h-3.5 w-3.5 text-muted-foreground" />
                <Input 
                  placeholder="Buscar..." 
                  className="h-8 pl-7 text-xs w-32 bg-slate-50 border-none rounded-full"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
             </div>
          </div>

          <ScrollArea className="flex-1">
             <SortableContext items={filteredListPlayers.map(p => p.id)} strategy={verticalListSortingStrategy}>
                <div className="space-y-3 pb-10">
                   {filteredListPlayers.map(player => (
                     <div key={player.id} className="space-y-2">
                        <DraggablePlayerCard player={player} />
                        <div className="flex items-center gap-2 px-1">
                           <Button 
                             size="sm" 
                             variant={player.status === 'CONFIRMED' ? 'default' : 'outline'} 
                             className={cn("flex-1 h-9 rounded-xl text-[10px] font-black uppercase transition-all", player.status === 'CONFIRMED' && "bg-green-600 hover:bg-green-700")}
                             onClick={() => updatePlayerStatus(player.id, 'CONFIRMED')}
                           >
                              <CheckCircle2 className="h-3 w-3 mr-1" /> OK
                           </Button>
                           <Button 
                             size="sm" 
                             variant={player.status === 'PENDING' ? 'secondary' : 'outline'} 
                             className={cn("flex-1 h-9 rounded-xl text-[10px] font-black uppercase transition-all", player.status === 'PENDING' && "bg-amber-100 text-amber-700 border-amber-200")}
                             onClick={() => updatePlayerStatus(player.id, 'PENDING')}
                           >
                              <Clock className="h-3 w-3 mr-1" /> DUDA
                           </Button>
                           <Button 
                             size="sm" 
                             variant={player.status === 'UNAVAILABLE' ? 'destructive' : 'outline'} 
                             className="flex-1 h-9 rounded-xl text-[10px] font-black uppercase transition-all"
                             onClick={() => updatePlayerStatus(player.id, 'UNAVAILABLE')}
                           >
                              <XCircle className="h-3 w-3 mr-1" /> BAJA
                           </Button>
                        </div>
                     </div>
                   ))}
                </div>
             </SortableContext>
          </ScrollArea>
        </div>

        <DragOverlay adjustScale={true}>
          {activeId ? (
            <div className="scale-110 shadow-2xl opacity-90">
              <DraggablePlayerCard player={players.find(p => p.id === activeId)!} />
            </div>
          ) : null}
        </DragOverlay>

        {/* FAB DE GUARDADO */}
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
           <Button className="h-14 px-8 rounded-full shadow-2xl bg-slate-900 text-white font-headline text-sm gap-2" onClick={() => toast({ title: "Cambios guardados", description: "La gestión del partido se ha sincronizado." })}>
              <Check className="h-5 w-5" /> Guardar Cambios
           </Button>
        </div>
      </div>
    </DndContext>
  );
}

function SummaryCard({ label, value, color, highlight }: { label: string, value: string | number, color: string, highlight?: boolean }) {
  return (
    <div className={cn(
      "bg-slate-50 rounded-xl p-2 text-center border transition-all",
      highlight && "border-amber-200 bg-amber-50"
    )}>
      <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
      <p className={cn("text-lg font-black leading-none mt-1", color)}>{value}</p>
    </div>
  );
}
