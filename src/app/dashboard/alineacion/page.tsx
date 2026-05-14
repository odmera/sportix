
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

function DraggablePlayerCard({ player, isStarter = false, onRemove }: { player: Player, isStarter?: boolean, onRemove?: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: player.id });
  const style = { transform: CSS.Translate.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };
  if (isStarter) {
    return (
      <div ref={setNodeRef} style={style} {...attributes} {...listeners} className="flex flex-col items-center gap-1 cursor-grab group relative">
        <div className={cn("h-12 w-12 rounded-full border-2 border-white shadow-lg flex items-center justify-center relative transition-transform group-hover:scale-110", player.position === 'Portero' ? "bg-orange-500" : "bg-primary")}>
          <Avatar className="h-full w-full"><AvatarImage src={player.photo_url} className="object-cover" /><AvatarFallback className="text-white font-black text-[10px]">{player.first_name[0]}{player.last_name[0]}</AvatarFallback></Avatar>
          {player.shirt_number && <div className="absolute -bottom-1 -right-1 bg-white text-slate-900 h-5 w-5 rounded-full flex items-center justify-center text-[8px] font-black border">#{player.shirt_number}</div>}
        </div>
        <span className="text-[9px] font-black text-white bg-black/60 backdrop-blur-sm px-1.5 py-0.5 rounded-full uppercase truncate max-w-[60px]">{player.nickname || player.first_name}</span>
        {onRemove && <button onPointerDown={(e) => { e.stopPropagation(); onRemove(); }} className="absolute -top-1 -right-1 bg-destructive text-white h-4 w-4 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"><X className="h-2.5 w-2.5" /></button>}
      </div>
    );
  }
  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners} className="flex items-center gap-3 p-3 bg-white rounded-xl border shadow-sm hover:border-primary/40 cursor-grab active:cursor-grabbing transition-all">
      <Avatar className="h-10 w-10 border"><AvatarImage src={player.photo_url} /><AvatarFallback>{player.first_name[0]}</AvatarFallback></Avatar>
      <div className="flex-1 overflow-hidden"><p className="font-bold text-sm truncate">{player.first_name} {player.last_name}</p><p className="text-[10px] font-bold text-muted-foreground uppercase">{player.position}</p></div>
      {player.shirt_number && <span className="text-xs font-black text-slate-300">#{player.shirt_number}</span>}
    </div>
  );
}

function DroppableSlot({ position, player, onSlotClick, onRemovePlayer }: { position: FieldPosition, player?: Player, onSlotClick: () => void, onRemovePlayer: () => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: position.id });
  return (
    <div ref={setNodeRef} onClick={(e) => { onSlotClick(); }} className={cn("absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center w-16 h-20 transition-all cursor-pointer", isOver && !player && "scale-125")} style={{ left: `${position.x}%`, top: `${100 - position.y}%` }}>
      {player ? <DraggablePlayerCard player={player} isStarter onRemove={onRemovePlayer} /> : <div className={cn("h-10 w-10 rounded-full border-2 border-dashed border-white/40 flex items-center justify-center group transition-all", isOver ? "bg-white/20 border-white" : "bg-black/5 hover:bg-black/10")}><Plus className="h-4 w-4 text-white/50 group-hover:text-white" /><span className="absolute -bottom-4 text-[7px] font-black text-white/40 uppercase tracking-widest">{position.label}</span></div>}
    </div>
  );
}

export default function AlineacionPage() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const matchId = searchParams.get('matchId');
  const supabase = createClient();
  const exportRef = useRef<HTMLDivElement>(null);

  const [formation, setFormation] = useState<FormationKey>('4-3-3');
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [matchData, setMatchData] = useState<any>(null);
  const [starters, setStarters] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isSelectionModalOpen, setIsSelectionModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [activeSlotId, setActiveSlotId] = useState<string | null>(null);
  const [playerSearchTerm, setPlayerSearchTerm] = useState("");
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  useEffect(() => {
    const fetchData = async () => {
      if (!matchId) return;
      setIsLoading(true);
      try {
        const { data: match } = await supabase.from('matches').select('*, rival:opponents(name, logo_url), team:teams(name, identity_color, logo_url), field:fields(name)').eq('id', matchId).single();
        if (match) setMatchData({ ...match, rival_name: match.rival?.name, field_name: match.field?.name });
        const { data: playersData } = await supabase.from('players').select('*').eq('team_id', match?.team_id).eq('enabled', true).order('first_name', { ascending: true });
        if (playersData) setAllPlayers(playersData as Player[]);
      } catch (err) { console.error(err); } finally { setIsLoading(false); }
    };
    fetchData();
  }, [matchId, supabase]);

  const benchPlayers = useMemo(() => {
    const starterIds = Object.values(starters);
    return allPlayers.filter(p => !starterIds.includes(p.id)).sort((a, b) => getPositionWeight(a.position) - getPositionWeight(b.position));
  }, [allPlayers, starters]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    if (!over) {
      const currentSlot = Object.keys(starters).find(key => starters[key] === active.id);
      if (currentSlot) { const n = { ...starters }; delete n[currentSlot]; setStarters(n); }
      return;
    }
    const overId = over.id as string;
    const activePlayerId = active.id as string;
    if (FORMATIONS[formation].some(pos => pos.id === overId)) {
      if (!starters[overId] && Object.keys(starters).length >= 11 && !Object.values(starters).includes(activePlayerId)) {
        toast({ title: "Máximo 11", description: "Ya tienes el equipo titular completo." });
        return;
      }
      const n = { ...starters };
      const prev = Object.keys(n).find(k => n[k] === activePlayerId);
      if (prev) delete n[prev];
      n[overId] = activePlayerId;
      setStarters(n);
    }
  };

  const handleDownloadImage = async () => {
    if (!exportRef.current) return;
    setIsGeneratingImage(true);
    try {
      await new Promise(r => setTimeout(r, 1000));
      const d = await toPng(exportRef.current, { pixelRatio: 2 });
      const l = document.createElement('a');
      l.download = `alineacion.png`; l.href = d; l.click();
      toast({ title: "Imagen Generada" });
      setIsShareModalOpen(false);
    } catch (err) { toast({ variant: 'destructive', title: "Error al exportar" }); } finally { setIsGeneratingImage(false); }
  };

  if (isLoading) return <div className="flex h-screen items-center justify-center"><Users className="h-10 w-10 animate-spin text-primary" /></div>;

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={e => setActiveId(e.active.id as string)} onDragEnd={handleDragEnd}>
      <div className="max-w-4xl mx-auto space-y-6 pb-24 px-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3"><Button variant="outline" size="icon" asChild className="rounded-full h-8 w-8"><Link href="/dashboard/partidos"><ArrowLeft className="h-4 w-4" /></Link></Button><div><h1 className="text-xl font-bold font-headline">Armar Estrategia</h1><p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Alineación Titular</p></div></div>
          <div className="flex items-center gap-2 w-full sm:w-auto"><Button variant="outline" className="gap-2 font-headline" onClick={() => setIsShareModalOpen(true)}><Share2 className="h-4 w-4" /> Exportar</Button><Select value={formation} onValueChange={(v) => { setFormation(v as FormationKey); setStarters({}); }}><SelectTrigger className="w-32 bg-white"><Layout className="mr-2 h-4 w-4 text-primary" /><SelectValue /></SelectTrigger><SelectContent><SelectItem value="4-4-2">4-4-2</SelectItem><SelectItem value="4-3-3">4-3-3</SelectItem></SelectContent></Select><Button onClick={() => toast({ title: "Guardado" })} className="gap-2 font-headline h-10"><Save className="h-4 w-4" /> Guardar</Button></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 flex flex-col items-center">
            <div className="relative w-full aspect-[3/4] bg-emerald-700 rounded-3xl overflow-hidden shadow-2xl border-[6px] border-emerald-800">
               <div className="absolute inset-0 bg-gradient-to-b from-emerald-600 to-emerald-800 opacity-90" />
               {FORMATIONS[formation].map(pos => (<DroppableSlot key={pos.id} position={pos} player={allPlayers.find(p => p.id === starters[pos.id])} onSlotClick={() => { setActiveSlotId(pos.id); setIsSelectionModalOpen(true); }} onRemovePlayer={() => { const n = {...starters}; delete n[pos.id]; setStarters(n); }} />))}
               <div className="absolute top-6 left-1/2 -translate-x-1/2"><Badge className="px-4 py-1.5 text-lg font-black bg-black/60">{Object.keys(starters).length} / 11</Badge></div>
            </div>
          </div>
          <div className="lg:col-span-4"><Card className="h-[600px] overflow-hidden flex flex-col bg-slate-50/50"><CardHeader className="bg-white border-b"><CardTitle className="text-sm font-black uppercase">Banco ({benchPlayers.length})</CardTitle></CardHeader><CardContent className="p-0 overflow-hidden flex-1"><ScrollArea className="h-full"><div className="p-3 space-y-2"><SortableContext items={benchPlayers.map(p => p.id)} strategy={verticalListSortingStrategy}>{benchPlayers.map(p => <DraggablePlayerCard key={p.id} player={p} />)}</SortableContext></div></ScrollArea></CardContent></Card></div>
        </div>

        <Dialog open={isSelectionModalOpen} onOpenChange={o => { setIsSelectionModalOpen(o); if(!o) { setActiveSlotId(null); setPlayerSearchTerm(""); } }}>
          <DialogContent className="sm:max-w-md p-0 overflow-hidden rounded-3xl">
            <DialogHeader className="p-6 bg-muted/30 border-b">
              <DialogTitle className="text-xl font-headline">Seleccionar Jugador</DialogTitle>
              <DialogDescription>Asigna un jugador a la posición de {FORMATIONS[formation].find(f => f.id === activeSlotId)?.label || 'Campo'}.</DialogDescription>
            </DialogHeader>
            <div className="p-4 border-b bg-background"><div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input placeholder="Buscar jugador..." className="pl-10 h-10 rounded-xl" value={playerSearchTerm} onChange={e => setPlayerSearchTerm(e.target.value)} /></div></div>
            <ScrollArea className="h-[350px]"><div className="p-2 space-y-1">{allPlayers.filter(p => `${p.first_name} ${p.last_name}`.toLowerCase().includes(playerSearchTerm.toLowerCase())).map(p => (<button key={p.id} onClick={() => { const n = {...starters}; n[activeSlotId!] = p.id; setStarters(n); setIsSelectionModalOpen(false); }} className="w-full flex items-center justify-between p-3 rounded-2xl hover:bg-muted"><div className="flex items-center gap-3"><Avatar className="h-9 w-9"><AvatarImage src={p.photo_url} /><AvatarFallback>{p.first_name[0]}</AvatarFallback></Avatar><div><p className="font-bold text-sm">{p.first_name} {p.last_name}</p><p className="text-[10px] uppercase">{p.position}</p></div></div><Plus className="h-4 w-4 opacity-20" /></button>))}</div></ScrollArea>
          </DialogContent>
        </Dialog>

        <Dialog open={isShareModalOpen} onOpenChange={setIsShareModalOpen}>
          <DialogContent className="max-w-[700px] p-0 overflow-hidden bg-zinc-900 border-zinc-800">
             <DialogHeader className="p-4 border-b border-zinc-800">
               <DialogTitle className="text-white font-headline">Generar Placa de Alineación</DialogTitle>
               <DialogDescription className="sr-only">Previsualiza y descarga la imagen de la alineación para redes sociales.</DialogDescription>
             </DialogHeader>
             <div className="p-6 flex flex-col items-center gap-4 overflow-y-auto max-h-[75vh]">
                <div ref={exportRef} className="w-[600px] h-[550px] bg-[#064e3b] relative overflow-hidden flex flex-col items-center">
                   <div className="z-10 w-full px-8 py-3 bg-black/70 flex items-center justify-center gap-8 border-b border-white/10">
                      <p className="text-white font-black text-xs uppercase">{matchData?.team?.name} VS {matchData?.rival_name}</p>
                   </div>
                   <div className="z-10 w-full h-[450px] relative">
                      {FORMATIONS[formation].map(pos => {
                        const pid = starters[pos.id];
                        const player = allPlayers.find(p => p.id === pid);
                        if (!player) return null;
                        return (<div key={pos.id} className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center" style={{ left: `${pos.x}%`, top: `${pos.y}%` }}><div className="h-10 w-10 rounded-full border-2 border-white bg-primary shadow-xl overflow-hidden"><img src={player.photo_url} className="h-full w-full object-cover" crossOrigin="anonymous" /></div><p className="text-[8px] font-black text-white bg-black/40 px-1 mt-1 rounded uppercase">{player.nickname || player.first_name}</p></div>);
                      })}
                   </div>
                   <div className="mt-auto w-full bg-primary py-2 text-center text-[10px] font-black text-white uppercase italic tracking-widest">Sportix App • Estrategia {formation}</div>
                </div>
             </div>
             <DialogFooter className="p-4 bg-zinc-800"><Button onClick={handleDownloadImage} disabled={isGeneratingImage} className="w-full h-12 gap-2">{isGeneratingImage ? <Loader2 className="animate-spin" /> : <Download className="h-4 w-4" />} Descargar Imagen</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <DragOverlay adjustScale>{activeId ? <div className="scale-110 shadow-2xl opacity-80"><DraggablePlayerCard player={allPlayers.find(p => p.id === activeId)!} /></div> : null}</DragOverlay>
      </div>
    </DndContext>
  );
}
