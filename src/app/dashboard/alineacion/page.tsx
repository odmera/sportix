"use client"

import { useState, useMemo, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { 
  ArrowLeft, 
  Save, 
  RotateCcw, 
  Users, 
  Shield, 
  Layout, 
  Info,
  User,
  Star,
  Check
} from 'lucide-react'
import {
  DndContext,
  DragOverlay,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragOverEvent,
  DragEndEvent,
  defaultDropAnimationSideEffects
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useDroppable } from '@dnd-kit/core'

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import type { Player, Match } from '@/lib/types'

// --- DEFINICIÓN DE POSICIONES Y FORMACIONES ---

type FormationKey = '4-4-2' | '4-3-3';

interface FieldPosition {
  id: string;
  label: string;
  x: number; // Porcentaje de izquierda a derecha
  y: number; // Porcentaje de abajo hacia arriba (GK es abajo)
  category: 'GK' | 'DEF' | 'MID' | 'ATT';
}

const FORMATIONS: Record<FormationKey, FieldPosition[]> = {
  '4-4-2': [
    { id: 'gk', label: 'POR', x: 50, y: 5, category: 'GK' },
    { id: 'lb', label: 'LTI', x: 15, y: 25, category: 'DEF' },
    { id: 'lcb', label: 'DFC', x: 38, y: 22, category: 'DEF' },
    { id: 'rcb', label: 'DFC', x: 62, y: 22, category: 'DEF' },
    { id: 'rb', label: 'LTD', x: 85, y: 25, category: 'DEF' },
    { id: 'lm', label: 'MI', x: 15, y: 50, category: 'MID' },
    { id: 'lcm', label: 'MC', x: 38, y: 45, category: 'MID' },
    { id: 'rcm', label: 'MC', x: 62, y: 45, category: 'MID' },
    { id: 'rm', label: 'MD', x: 85, y: 50, category: 'MID' },
    { id: 'lst', label: 'DC', x: 35, y: 80, category: 'ATT' },
    { id: 'rst', label: 'DC', x: 65, y: 80, category: 'ATT' },
  ],
  '4-3-3': [
    { id: 'gk', label: 'POR', x: 50, y: 5, category: 'GK' },
    { id: 'lb', label: 'LTI', x: 15, y: 25, category: 'DEF' },
    { id: 'lcb', label: 'DFC', x: 38, y: 22, category: 'DEF' },
    { id: 'rcb', label: 'DFC', x: 62, y: 22, category: 'DEF' },
    { id: 'rb', label: 'LTD', x: 85, y: 25, category: 'DEF' },
    { id: 'lcm', label: 'MC', x: 25, y: 50, category: 'MID' },
    { id: 'cm', label: 'MCD', x: 50, y: 45, category: 'MID' },
    { id: 'rcm', label: 'MC', x: 75, y: 50, category: 'MID' },
    { id: 'lw', label: 'EI', x: 20, y: 75, category: 'ATT' },
    { id: 'st', label: 'DC', x: 50, y: 85, category: 'ATT' },
    { id: 'rw', label: 'ED', x: 80, y: 75, category: 'ATT' },
  ]
};

// --- COMPONENTES AUXILIARES ---

function DraggablePlayerCard({ player, isStarter = false }: { player: Player, isStarter?: boolean }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: player.id });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  if (isStarter) {
    return (
      <div 
        ref={setNodeRef} 
        style={style} 
        {...attributes} 
        {...listeners}
        className="flex flex-col items-center gap-1 cursor-grab active:cursor-grabbing group"
      >
        <div className={cn(
          "h-12 w-12 rounded-full border-2 border-white shadow-lg flex items-center justify-center relative transition-transform group-hover:scale-110",
          player.position === 'Portero' ? "bg-orange-500" : "bg-primary"
        )}>
          <Avatar className="h-full w-full">
            <AvatarImage src={player.photo_url} className="object-cover" />
            <AvatarFallback className="text-white font-black text-[10px]">
              {player.first_name[0]}{player.last_name[0]}
            </AvatarFallback>
          </Avatar>
          {player.shirt_number && (
             <div className="absolute -bottom-1 -right-1 bg-white text-slate-900 h-5 w-5 rounded-full flex items-center justify-center text-[8px] font-black border border-slate-200">
                {player.shirt_number}
             </div>
          )}
        </div>
        <span className="text-[9px] font-black text-white bg-black/40 backdrop-blur-sm px-1.5 py-0.5 rounded-full uppercase tracking-tighter truncate max-w-[60px]">
          {player.nickname || player.first_name}
        </span>
      </div>
    );
  }

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      {...attributes} 
      {...listeners}
      className="flex items-center gap-3 p-3 bg-white rounded-xl border shadow-sm hover:border-primary/40 cursor-grab active:cursor-grabbing transition-all"
    >
      <Avatar className="h-10 w-10 border">
        <AvatarImage src={player.photo_url} className="object-cover" />
        <AvatarFallback className="bg-primary/5 text-primary font-bold text-xs uppercase">
          {player.first_name[0]}{player.last_name[0]}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 overflow-hidden">
        <p className="font-bold text-sm truncate leading-tight">{player.first_name} {player.last_name}</p>
        <p className="text-[10px] font-bold text-muted-foreground uppercase">{player.position}</p>
      </div>
      {player.shirt_number && <span className="text-xs font-black text-slate-300">#{player.shirt_number}</span>}
    </div>
  );
}

function DroppableSlot({ position, player }: { position: FieldPosition, player?: Player }) {
  const { setNodeRef, isOver } = useDroppable({
    id: position.id,
  });

  return (
    <div 
      ref={setNodeRef}
      className={cn(
        "absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center w-16 h-20 transition-all",
        isOver && !player && "scale-125"
      )}
      style={{ left: `${position.x}%`, top: `${100 - position.y}%` }}
    >
      {player ? (
        <DraggablePlayerCard player={player} isStarter />
      ) : (
        <div className={cn(
          "h-10 w-10 rounded-full border-2 border-dashed border-white/40 flex items-center justify-center animate-pulse",
          isOver ? "bg-white/20 border-white" : "bg-black/5"
        )}>
           <span className="text-[8px] font-black text-white/50">{position.label}</span>
        </div>
      )}
    </div>
  );
}

// --- PÁGINA PRINCIPAL ---

export default function AlineacionPage() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const matchId = searchParams.get('matchId');
  const supabase = createClient();

  const [formation, setFormation] = useState<FormationKey>('4-3-3');
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [starters, setStarters] = useState<Record<string, string>>({}); // slotID -> playerId
  const [isLoading, setIsLoading] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // Sensibilidad para móviles para no disparar drag al hacer scroll
      },
    })
  );

  useEffect(() => {
    const fetchData = async () => {
      if (!matchId) return;
      setIsLoading(true);
      try {
        // Cargar partido para saber el team_id
        const { data: matchData } = await supabase.from('matches').select('team_id').eq('id', matchId).single();
        if (!matchData) throw new Error("Partido no encontrado");

        // Cargar jugadores del equipo
        const { data: playersData } = await supabase
          .from('players')
          .select('*')
          .eq('team_id', matchData.team_id)
          .eq('enabled', true)
          .order('first_name', { ascending: true });

        if (playersData) setAllPlayers(playersData as Player[]);
        
        // Aquí podrías cargar la alineación guardada previamente si existiera tabla match_lineups
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [matchId, supabase]);

  const benchPlayers = useMemo(() => {
    const starterIds = Object.values(starters);
    return allPlayers.filter(p => !starterIds.includes(p.id));
  }, [allPlayers, starters]);

  const starterCount = Object.keys(starters).length;

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over) {
      // Si soltamos fuera de un slot, y el jugador venía de un slot, lo quitamos de la alineación
      const currentSlot = Object.keys(starters).find(key => starters[key] === active.id);
      if (currentSlot) {
        const newStarters = { ...starters };
        delete newStarters[currentSlot];
        setStarters(newStarters);
      }
      return;
    }

    const overId = over.id as string;
    const activePlayerId = active.id as string;

    // Si el 'overId' es un slot de la formación
    if (FORMATIONS[formation].some(pos => pos.id === overId)) {
      // Evitar tener más de 11 (aunque el diseño de slots ya lo limita visualmente)
      if (!starters[overId] && starterCount >= 11 && !Object.values(starters).includes(activePlayerId)) {
        toast({ title: "Máximo 11", description: "Ya tienes el equipo titular completo." });
        return;
      }

      const newStarters = { ...starters };
      
      // Si el jugador ya estaba en otro slot, lo removemos de ahí primero
      const prevSlot = Object.keys(starters).find(key => starters[key] === activePlayerId);
      if (prevSlot) delete newStarters[prevSlot];

      // Si el slot destino ya tenía alguien, ese alguien vuelve al banco automáticamente al ser pisado
      newStarters[overId] = activePlayerId;
      setStarters(newStarters);
    }
  };

  const handleReset = () => {
    setStarters({});
    toast({ title: "Alineación reseteada" });
  };

  const handleSave = () => {
    toast({ 
      title: "Alineación Guardada", 
      description: `Se han registrado ${starterCount} titulares para este encuentro.` 
    });
    // Lógica para guardar en match_lineups de Supabase
  };

  if (isLoading) return <div className="flex h-screen items-center justify-center"><Users className="h-10 w-10 animate-spin text-primary" /></div>;

  return (
    <DndContext 
      sensors={sensors} 
      collisionDetection={closestCenter} 
      onDragStart={handleDragStart} 
      onDragEnd={handleDragEnd}
    >
      <div className="max-w-4xl mx-auto space-y-6 pb-24">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
             <Button variant="outline" size="icon" asChild className="rounded-full h-8 w-8">
                <Link href="/dashboard/partidos"><ArrowLeft className="h-4 w-4" /></Link>
             </Button>
             <div>
                <h1 className="text-xl font-bold font-headline leading-tight">Armar Estrategia</h1>
                <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Partido ID: {matchId?.substring(0, 8)}</p>
             </div>
          </div>
          
          <div className="flex items-center gap-2 w-full sm:w-auto">
             <Select value={formation} onValueChange={(v) => { setFormation(v as FormationKey); setStarters({}); }}>
                <SelectTrigger className="w-32 h-10 bg-white">
                  <Layout className="mr-2 h-4 w-4 text-primary" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="4-4-2">4-4-2</SelectItem>
                  <SelectItem value="4-3-3">4-3-3</SelectItem>
                </SelectContent>
             </Select>
             <Button variant="outline" size="icon" className="rounded-full h-10 w-10" onClick={handleReset}>
                <RotateCcw className="h-4 w-4" />
             </Button>
             <Button className="flex-1 sm:flex-none gap-2 font-headline h-10 shadow-lg" onClick={handleSave}>
                <Save className="h-4 w-4" /> Guardar
             </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* CAMPO DE FÚTBOL (ZONA DROP) */}
          <div className="lg:col-span-8 flex flex-col items-center">
            <div className="relative w-full aspect-[3/4] bg-emerald-700 rounded-3xl overflow-hidden shadow-2xl border-[6px] border-emerald-800">
               {/* Marcado del campo */}
               <div className="absolute inset-0 bg-gradient-to-b from-emerald-600 to-emerald-800" />
               <div className="absolute inset-[5%] border-2 border-white/20 rounded-xl" />
               <div className="absolute top-[5%] left-1/2 -translate-x-1/2 w-[60%] h-[15%] border-2 border-white/20" /> {/* Área rival */}
               <div className="absolute bottom-[5%] left-1/2 -translate-x-1/2 w-[60%] h-[15%] border-2 border-white/20" /> {/* Área propia */}
               <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[30%] aspect-square border-2 border-white/20 rounded-full" /> {/* Círculo central */}
               <div className="absolute top-1/2 left-0 right-0 h-[1px] bg-white/20" /> {/* Línea media */}

               {/* Slots de la formación */}
               {FORMATIONS[formation].map(pos => (
                 <DroppableSlot 
                  key={pos.id} 
                  position={pos} 
                  player={allPlayers.find(p => p.id === starters[pos.id])} 
                 />
               ))}

               {/* Contador de titulares */}
               <div className="absolute top-6 left-1/2 -translate-x-1/2 z-10">
                  <Badge className={cn(
                    "px-4 py-1.5 text-lg font-black italic shadow-2xl border-2 transition-all",
                    starterCount === 11 ? "bg-green-600 border-green-400 scale-110" : "bg-black/60 border-white/20"
                  )}>
                    {starterCount} / 11 <span className="text-[10px] ml-2 font-normal not-italic uppercase tracking-widest opacity-70">TITULARES</span>
                  </Badge>
               </div>
            </div>

            <div className="mt-4 p-4 bg-primary/5 rounded-2xl border border-primary/10 flex items-start gap-3 w-full">
               <Info className="h-5 w-5 text-primary shrink-0 mt-0.5" />
               <p className="text-[11px] text-slate-600 font-medium">
                  <strong>TIP:</strong> Arrastra a los jugadores desde el banco de abajo hacia los círculos del campo. Puedes moverlos entre posiciones una vez estén adentro. Para quitarlos, arrástralos fuera de la cancha.
               </p>
            </div>
          </div>

          {/* LISTA DE JUGADORES (BANCO) */}
          <div className="lg:col-span-4 space-y-4">
             <Card className="h-full max-h-[700px] flex flex-col bg-slate-50/50 border-none shadow-inner">
                <CardHeader className="bg-white border-b shrink-0">
                   <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                        <Users className="h-4 w-4 text-primary" /> Banco de Suplentes
                      </CardTitle>
                      <Badge variant="secondary" className="font-bold">{benchPlayers.length}</Badge>
                   </div>
                   <CardDescription className="text-[10px]">Jugadores disponibles para alinear.</CardDescription>
                </CardHeader>
                <CardContent className="p-0 overflow-hidden flex-1">
                   <ScrollArea className="h-full">
                      <div className="p-3">
                        <SortableContext items={benchPlayers.map(p => p.id)} strategy={verticalListSortingStrategy}>
                          <div className="space-y-2">
                             {benchPlayers.length > 0 ? benchPlayers.map(player => (
                               <DraggablePlayerCard key={player.id} player={player} />
                             )) : (
                               <div className="text-center py-20 opacity-20">
                                  <Users className="h-10 w-10 mx-auto" />
                                  <p className="text-xs font-black uppercase mt-2">Todo el equipo alineado</p>
                               </div>
                             )}
                          </div>
                        </SortableContext>
                      </div>
                   </ScrollArea>
                </CardContent>
             </Card>
          </div>
        </div>

        {/* DRAG OVERLAY (Sombra mientras arrastras) */}
        <DragOverlay adjustScale={true}>
          {activeId ? (
            <div className="scale-110 shadow-2xl opacity-80 pointer-events-none">
              <DraggablePlayerCard player={allPlayers.find(p => p.id === activeId)!} />
            </div>
          ) : null}
        </DragOverlay>
      </div>
    </DndContext>
  );
}