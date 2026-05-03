
"use client"

import { useState, useMemo, useEffect, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import { 
  ArrowLeft, 
  Save, 
  RotateCcw, 
  Users, 
  Layout, 
  Plus,
  Search,
  X,
  UserPlus,
  Info,
  Share2,
  Download,
  Shield,
  Trophy,
  Calendar,
  MapPin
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
import { toPng } from 'html-to-image'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import type { Player } from '@/lib/types'

// --- DEFINICIÓN DE POSICIONES Y FORMACIONES ---

type FormationKey = '4-4-2' | '4-3-3';

interface FieldPosition {
  id: string;
  label: string;
  x: number; 
  y: number; 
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

// --- COMPONENTES AUXILIARES ---

function DraggablePlayerCard({ player, isStarter = false, onRemove }: { player: Player, isStarter?: boolean, onRemove?: () => void }) {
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
        className="flex flex-col items-center gap-1 cursor-grab active:cursor-grabbing group relative"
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
        <span className="text-[9px] font-black text-white bg-black/60 backdrop-blur-sm px-1.5 py-0.5 rounded-full uppercase tracking-tighter truncate max-w-[60px]">
          {player.nickname || player.first_name}
        </span>
        {onRemove && (
          <button 
            onPointerDown={(e) => { e.stopPropagation(); onRemove(); }}
            className="absolute -top-1 -right-1 bg-destructive text-white h-4 w-4 rounded-full flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <X className="h-2.5 w-2.5" />
          </button>
        )}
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

function DroppableSlot({ position, player, onSlotClick, onRemovePlayer }: { position: FieldPosition, player?: Player, onSlotClick: () => void, onRemovePlayer: () => void }) {
  const { setNodeRef, isOver } = useDroppable({
    id: position.id,
  });

  return (
    <div 
      ref={setNodeRef}
      onClick={(e) => {
        onSlotClick();
      }}
      className={cn(
        "absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center w-16 h-20 transition-all cursor-pointer",
        isOver && !player && "scale-125"
      )}
      style={{ left: `${position.x}%`, top: `${100 - position.y}%` }}
    >
      {player ? (
        <DraggablePlayerCard player={player} isStarter onRemove={onRemovePlayer} />
      ) : (
        <div className={cn(
          "h-10 w-10 rounded-full border-2 border-dashed border-white/40 flex items-center justify-center group transition-all",
          isOver ? "bg-white/20 border-white" : "bg-black/5 hover:bg-black/10 hover:border-white/60"
        )}>
           <Plus className="h-4 w-4 text-white/50 group-hover:text-white group-hover:scale-125 transition-all" />
           <span className="absolute -bottom-4 text-[7px] font-black text-white/40 uppercase tracking-widest">{position.label}</span>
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
  const exportRef = useRef<HTMLDivElement>(null);

  const [formation, setFormation] = useState<FormationKey>('4-3-3');
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [matchData, setMatchData] = useState<any>(null);
  const [starters, setStarters] = useState<Record<string, string>>({}); // slotID -> playerId
  const [isLoading, setIsLoading] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);

  // Modal State
  const [isSelectionModalOpen, setIsSelectionModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [activeSlotId, setActiveSlotId] = useState<string | null>(null);
  const [playerSearchTerm, setPlayerSearchTerm] = useState("");
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, 
      },
    })
  );

  useEffect(() => {
    const fetchData = async () => {
      if (!matchId) return;
      setIsLoading(true);
      try {
        const { data: match } = await supabase
          .from('matches')
          .select('*, rival:opponents(name, logo_url), team:teams(name, identity_color, logo_url), field:fields(name)')
          .eq('id', matchId)
          .single();
        
        if (match) {
          setMatchData({
            ...match,
            rival_name: match.rival?.name,
            field_name: match.field?.name
          });
        }

        const { data: playersData } = await supabase
          .from('players')
          .select('*')
          .eq('team_id', match?.team_id)
          .eq('enabled', true)
          .order('first_name', { ascending: true });

        if (playersData) setAllPlayers(playersData as Player[]);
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
    return allPlayers
      .filter(p => !starterIds.includes(p.id))
      .sort((a, b) => getPositionWeight(a.position) - getPositionWeight(b.position));
  }, [allPlayers, starters]);

  const starterCount = Object.keys(starters).length;

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over) {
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

    if (FORMATIONS[formation].some(pos => pos.id === overId)) {
      if (!starters[overId] && starterCount >= 11 && !Object.values(starters).includes(activePlayerId)) {
        toast({ title: "Máximo 11", description: "Ya tienes el equipo titular completo." });
        return;
      }

      const newStarters = { ...starters };
      const prevSlot = Object.keys(starters).find(key => starters[key] === activePlayerId);
      if (prevSlot) delete newStarters[prevSlot];
      newStarters[overId] = activePlayerId;
      setStarters(newStarters);
    }
  };

  const handlePlayerSelectFromModal = (playerId: string) => {
    if (!activeSlotId) return;

    const newStarters = { ...starters };
    const prevSlot = Object.keys(starters).find(key => starters[key] === playerId);
    if (prevSlot) delete newStarters[prevSlot];

    newStarters[activeSlotId] = playerId;
    setStarters(newStarters);
    setIsSelectionModalOpen(false);
    setActiveSlotId(null);
    setPlayerSearchTerm("");
  };

  const removePlayerFromSlot = (slotId: string) => {
    const newStarters = { ...starters };
    delete newStarters[slotId];
    setStarters(newStarters);
  };

  const handleDownloadImage = async () => {
    if (!exportRef.current) return;
    setIsGeneratingImage(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const dataUrl = await toPng(exportRef.current, { 
        cacheBust: true, 
        pixelRatio: 2,
        fontEmbedCSS: '', 
      });
      
      const link = document.createElement('a');
      link.download = `alineacion-${matchData?.team?.name || 'equipo'}.png`;
      link.href = dataUrl;
      link.click();
      toast({ title: "Imagen Generada", description: "La alineación se ha guardado exitosamente." });
      setIsShareModalOpen(false);
    } catch (err: any) {
      console.error("Error generating image:", err);
      toast({ variant: 'destructive', title: "Error", description: "No se pudo generar la imagen. Intenta de nuevo." });
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const filteredModalPlayers = useMemo(() => {
    return allPlayers
      .filter(p => 
        `${p.first_name} ${p.last_name} ${p.nickname || ''}`.toLowerCase().includes(playerSearchTerm.toLowerCase())
      )
      .sort((a, b) => getPositionWeight(a.position) - getPositionWeight(b.position));
  }, [allPlayers, playerSearchTerm]);

  const handleReset = () => {
    setStarters({});
    toast({ title: "Alineación reseteada" });
  };

  if (isLoading) return <div className="flex h-screen items-center justify-center"><Users className="h-10 w-10 animate-spin text-primary" /></div>;

  return (
    <DndContext 
      sensors={sensors} 
      collisionDetection={closestCenter} 
      onDragStart={handleDragStart} 
      onDragEnd={handleDragEnd}
    >
      <div className="max-w-4xl mx-auto space-y-6 pb-24 px-4">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
             <Button variant="outline" size="icon" asChild className="rounded-full h-8 w-8">
                <Link href="/dashboard/partidos"><ArrowLeft className="h-4 w-4" /></Link>
             </Button>
             <div>
                <h1 className="text-xl font-bold font-headline leading-tight">Armar Estrategia</h1>
                <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Alineación Titular</p>
             </div>
          </div>
          
          <div className="flex items-center gap-2 w-full sm:w-auto">
             <Button variant="outline" className="gap-2 font-headline" onClick={() => setIsShareModalOpen(true)}>
                <Share2 className="h-4 w-4" /> Exportar
             </Button>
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
             <Button variant="outline" size="icon" className="rounded-full h-10 w-10" onClick={handleReset} title="Resetear">
                <RotateCcw className="h-4 w-4" />
             </Button>
             <Button className="flex-1 sm:flex-none gap-2 font-headline h-10 shadow-lg" onClick={() => toast({ title: "Guardado", description: "Cambios guardados exitosamente." })}>
                <Save className="h-4 w-4" /> Guardar
             </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* CAMPO DE FÚTBOL */}
          <div className="lg:col-span-8 flex flex-col items-center">
            <div className="relative w-full aspect-[3/4] bg-emerald-700 rounded-3xl overflow-hidden shadow-2xl border-[6px] border-emerald-800 select-none">
               <div className="absolute inset-0 bg-gradient-to-b from-emerald-600 to-emerald-800" />
               <div className="absolute inset-0" style={{ backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 10%, rgba(0,0,0,0.05) 10%, rgba(0,0,0,0.05) 20%)' }} />
               <div className="absolute inset-[5%] border-2 border-white/20 rounded-xl" />
               <div className="absolute top-[5%] left-1/2 -translate-x-1/2 w-[60%] h-[15%] border-2 border-white/20" /> 
               <div className="absolute bottom-[5%] left-1/2 -translate-x-1/2 w-[60%] h-[15%] border-2 border-white/20" /> 
               <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[30%] aspect-square border-2 border-white/20 rounded-full" /> 
               <div className="absolute top-1/2 left-0 right-0 h-[1px] bg-white/20" /> 

               {/* Slots de la formación */}
               {FORMATIONS[formation].map(pos => (
                 <DroppableSlot 
                  key={pos.id} 
                  position={pos} 
                  player={allPlayers.find(p => p.id === starters[pos.id])} 
                  onSlotClick={() => {
                    setActiveSlotId(pos.id);
                    setIsSelectionModalOpen(true);
                  }}
                  onRemovePlayer={() => removePlayerFromSlot(pos.id)}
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
          </div>

          {/* LISTA DE JUGADORES (BANCO) */}
          <div className="lg:col-span-4 space-y-4">
             <Card className="h-full max-h-[700px] flex flex-col bg-slate-50/50 border-none shadow-inner overflow-hidden">
                <CardHeader className="bg-white border-b shrink-0">
                   <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                        <Users className="h-4 w-4 text-primary" /> Banco
                      </CardTitle>
                      <Badge variant="secondary" className="font-bold">{benchPlayers.length}</Badge>
                   </div>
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

        {/* MODAL DE SELECCIÓN DE JUGADOR */}
        <Dialog open={isSelectionModalOpen} onOpenChange={(open) => {
          setIsSelectionModalOpen(open);
          if (!open) { setActiveSlotId(null); setPlayerSearchTerm(""); }
        }}>
          <DialogContent className="sm:max-w-md p-0 overflow-hidden rounded-3xl">
            <DialogHeader className="p-6 bg-muted/30 border-b">
              <DialogTitle className="text-xl font-headline flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-primary" /> Seleccionar Jugador
              </DialogTitle>
              <DialogDescription className="text-xs uppercase font-bold">
                Posición: {FORMATIONS[formation].find(f => f.id === activeSlotId)?.label || 'Campo'}
              </DialogDescription>
            </DialogHeader>
            
            <div className="p-4 border-b bg-background">
               <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Buscar jugador..." 
                    className="pl-10 h-10 rounded-xl"
                    value={playerSearchTerm}
                    onChange={(e) => setPlayerSearchTerm(e.target.value)}
                    autoFocus
                  />
               </div>
            </div>

            <ScrollArea className="h-[400px]">
               <div className="p-2 space-y-1">
                  {filteredModalPlayers.length > 0 ? filteredModalPlayers.map((p) => {
                    const isAlreadySelected = Object.values(starters).includes(p.id);
                    const isInCurrentSlot = starters[activeSlotId!] === p.id;
                    
                    return (
                      <button
                        key={p.id}
                        onClick={() => handlePlayerSelectFromModal(p.id)}
                        disabled={isInCurrentSlot}
                        className={cn(
                          "w-full flex items-center justify-between p-3 rounded-2xl transition-all text-left group",
                          isInCurrentSlot ? "bg-primary/10 border-primary" : "hover:bg-muted"
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10 border-2 border-background shadow-sm">
                            <AvatarImage src={p.photo_url} className="object-cover" />
                            <AvatarFallback className="bg-primary/5 text-primary font-black text-xs">
                              {p.first_name[0]}{p.last_name[0]}
                            </AvatarFallback>
                          </Avatar>
                          <div className="overflow-hidden">
                             <p className="font-bold text-sm leading-tight truncate">
                               {p.first_name} {p.last_name}
                               {p.nickname && <span className="ml-1 text-primary italic text-[10px]">[{p.nickname}]</span>}
                             </p>
                             <p className="text-[10px] font-bold text-muted-foreground uppercase">{p.position}</p>
                          </div>
                        </div>

                        {isAlreadySelected ? (
                          <Badge variant="outline" className="text-[8px] font-black uppercase text-amber-600 border-amber-200">
                             En campo
                          </Badge>
                        ) : (
                          <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors">
                             <Plus className="h-3 w-3" />
                          </div>
                        )}
                      </button>
                    );
                  }) : (
                    <div className="text-center py-20 opacity-40">
                       <Users className="h-8 w-8 mx-auto mb-2" />
                       <p className="text-xs font-bold uppercase">No se encontraron jugadores</p>
                    </div>
                  )}
               </div>
            </ScrollArea>
            
            <div className="p-4 bg-muted/30 border-t flex justify-between gap-3">
               <Button variant="ghost" onClick={() => setIsSelectionModalOpen(false)} className="flex-1">Cerrar</Button>
               {starters[activeSlotId!] && (
                 <Button 
                  variant="destructive" 
                  onClick={() => { removePlayerFromSlot(activeSlotId!); setIsSelectionModalOpen(false); }}
                  className="flex-1 gap-2"
                 >
                   <X className="h-4 w-4" /> Quitar del Campo
                 </Button>
               )}
            </div>
          </DialogContent>
        </Dialog>

        {/* MODAL DE PREVIEW E IMAGEN */}
        <Dialog open={isShareModalOpen} onOpenChange={setIsShareModalOpen}>
          <DialogContent className="max-w-[700px] p-0 overflow-hidden bg-zinc-900 border-zinc-800">
             <DialogHeader className="p-4 border-b border-zinc-800">
               <DialogTitle className="text-white font-headline flex items-center gap-2">
                  <Share2 className="h-5 w-5 text-primary" /> Generar Placa de Alineación
               </DialogTitle>
             </DialogHeader>

             <div className="p-6 flex flex-col items-center gap-4 overflow-y-auto max-h-[75vh]">
                {/* ESTO ES LO QUE SE CONVERTIRÁ EN IMAGEN */}
                <div 
                  ref={exportRef}
                  className="w-[600px] h-[550px] bg-[#064e3b] relative overflow-hidden shadow-2xl flex flex-col items-center"
                >
                   {/* Header Imagen: Escudos y Nombres Compactos */}
                   <div className="z-10 w-full px-6 py-3 bg-black/70 flex items-center justify-center border-b border-white/10 gap-8">
                      <div className="flex items-center gap-2 min-w-0 max-w-[200px]">
                        <div className="h-7 w-7 rounded-lg bg-white p-1 shadow-xl border border-white/20 overflow-hidden flex items-center justify-center shrink-0">
                          <img 
                            src={matchData?.team?.logo_url || "https://placehold.co/100x100?text=Logo"} 
                            className="max-h-full max-w-full object-contain" 
                            crossOrigin="anonymous"
                          />
                        </div>
                        <div className="flex flex-col min-w-0">
                           <span className="text-[5px] font-black text-primary uppercase tracking-[0.2em]">LOCAL</span>
                           <span className="text-[10px] font-black text-white uppercase truncate">{matchData?.team?.name || "EQUIPO"}</span>
                        </div>
                      </div>

                      <div className="flex flex-col items-center shrink-0">
                         <div className="text-[11px] font-black italic text-white/60 tracking-tighter bg-white/10 px-2 py-0.5 rounded">VS</div>
                      </div>

                      <div className="flex items-center gap-2 min-w-0 max-w-[200px] justify-end text-right">
                        <div className="flex flex-col min-w-0">
                           <span className="text-[5px] font-black text-white/40 uppercase tracking-[0.2em]">RIVAL</span>
                           <span className="text-[10px] font-black text-white uppercase truncate">{matchData?.rival_name || "RIVAL"}</span>
                        </div>
                        <div className="h-7 w-7 rounded-lg bg-white p-1 shadow-xl border border-white/20 overflow-hidden flex items-center justify-center shrink-0">
                          <img 
                            src={matchData?.rival?.logo_url || "https://placehold.co/100x100?text=Rival"} 
                            className="max-h-full max-w-full object-contain" 
                            crossOrigin="anonymous"
                          />
                        </div>
                      </div>
                   </div>

                   <div className="z-10 flex w-full h-[460px]">
                      {/* LADO IZQUIERDO: CAMPO (75%) */}
                      <div className="relative w-[75%] h-full">
                         {/* Marcas de Cancha */}
                         <div className="absolute inset-4 border-2 border-white/10 rounded-xl pointer-events-none">
                            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[60%] h-[15%] border-2 border-white/10" /> 
                            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[60%] h-[15%] border-2 border-white/10" /> 
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[30%] aspect-square border-2 border-white/10 rounded-full" /> 
                            <div className="absolute top-1/2 left-0 right-0 h-[1px] bg-white/10" /> 
                         </div>

                         {/* Título 11 Inicial superpuesto */}
                         <div className="absolute top-8 left-8 z-20">
                            <div className="bg-primary/95 px-4 py-1.5 rounded-sm shadow-2xl border-l-4 border-white">
                               <p className="text-[11px] font-black text-white uppercase tracking-[0.3em] italic">11 INICIAL</p>
                            </div>
                         </div>

                         {/* Jugadores en Campo */}
                         {FORMATIONS[formation].map(pos => {
                           const pid = starters[pos.id];
                           const player = allPlayers.find(p => p.id === pid);
                           if (!player) return null;
                           
                           return (
                             <div 
                               key={pos.id} 
                               className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1.5 z-10"
                               style={{ left: `${pos.x}%`, top: `${pos.y + 5}%` }}
                             >
                                <div className="h-12 w-12 rounded-full border-2 border-white bg-primary shadow-2xl flex items-center justify-center overflow-hidden shrink-0">
                                   {player.photo_url ? (
                                     <img 
                                       src={player.photo_url} 
                                       className="h-full w-full object-cover" 
                                       crossOrigin="anonymous"
                                     />
                                   ) : (
                                     <span className="text-white font-black text-[14px]">{player.first_name[0]}{player.last_name[0]}</span>
                                   )}
                                </div>
                                <div className="bg-white px-2.5 py-0.5 rounded-sm shadow-xl text-center min-w-[55px] border-b-2 border-primary/40">
                                   <p className="text-[9px] font-black text-black uppercase leading-none truncate max-w-[65px]">
                                     {player.nickname || player.first_name}
                                   </p>
                                </div>
                             </div>
                           );
                         })}
                      </div>

                      {/* LADO DERECHO: SUPLENTES (25%) */}
                      <div className="w-[25%] bg-[#022c22] border-l border-white/10 p-4 flex flex-col">
                         <div className="mb-4">
                            <p className="text-[8px] font-black text-primary uppercase tracking-[0.2em] mb-0.5">Suplentes convocados</p>
                            <div className="h-0.5 w-6 bg-primary" />
                         </div>
                         <div className="flex-1 space-y-2.5 overflow-hidden">
                            {benchPlayers.slice(0, 12).map(p => (
                              <div key={p.id} className="flex items-center gap-2.5">
                                 <div className="h-7 w-7 rounded-full border border-white/20 shrink-0 overflow-hidden bg-white/5 flex items-center justify-center">
                                    {p.photo_url ? (
                                      <img src={p.photo_url} className="h-full w-full object-cover" crossOrigin="anonymous" />
                                    ) : (
                                      <span className="text-white/60 text-[7px] font-bold">{p.first_name[0]}</span>
                                    )}
                                 </div>
                                 <div className="flex flex-col min-w-0">
                                    <span className="text-[8px] font-black text-white/90 uppercase tracking-tighter truncate leading-tight">
                                      {p.first_name}
                                    </span>
                                    <span className="text-[5px] font-bold text-white/30 uppercase leading-none">{p.position}</span>
                                 </div>
                              </div>
                            ))}
                            {benchPlayers.length === 0 && (
                              <p className="text-[8px] text-white/20 italic">Sin suplentes</p>
                            )}
                         </div>
                         
                         <div className="mt-auto pt-4 border-t border-white/5 space-y-1.5">
                            <div className="flex items-center gap-2">
                               <Calendar className="h-2.5 w-2.5 text-primary" />
                               <span className="text-[7px] font-bold text-white/50 uppercase">
                                  {matchData?.date ? format(new Date(matchData.date), "dd MMM, HH:mm", { locale: es }) : "FECHA TBD"}
                               </span>
                            </div>
                            <div className="flex items-center gap-2">
                               <MapPin className="h-2.5 w-2.5 text-primary" />
                               <span className="text-[7px] font-bold text-white/50 uppercase truncate">
                                  {matchData?.field_name || "SEDE TBD"}
                               </span>
                            </div>
                         </div>
                      </div>
                   </div>

                   {/* Footer Imagen */}
                   <div className="z-10 w-full px-8 py-2.5 bg-primary flex items-center justify-between">
                      <p className="text-[6px] font-black text-white/80 uppercase tracking-[0.5em]">SPORTIX APP</p>
                      <p className="text-[6px] font-black text-white uppercase italic tracking-widest opacity-80">{formation} ESTRATEGIA</p>
                   </div>
                </div>
             </div>

             <DialogFooter className="p-4 bg-zinc-800 gap-2">
                <Button variant="ghost" onClick={() => setIsShareModalOpen(false)} className="text-zinc-400 hover:text-white">Cerrar</Button>
                <Button className="flex-1 gap-2 font-headline h-12 shadow-2xl" onClick={handleDownloadImage} disabled={isGeneratingImage || starterCount === 0}>
                   {isGeneratingImage ? <Users className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                   {isGeneratingImage ? "Procesando..." : "Descargar Imagen"}
                </Button>
             </DialogFooter>
          </DialogContent>
        </Dialog>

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
