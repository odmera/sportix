
"use client"

import { useState, useMemo } from 'react'
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  ArrowLeft, 
  RotateCcw, 
  AlertCircle,
  Calendar,
  MapPin,
  Users,
  StickyNote,
  Share2,
  ExternalLink,
  Search,
  Shield,
  Filter,
  ChevronRight
} from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import Link from 'next/link'
import { ConvocationMessageDialog } from '@/components/convocation-message-dialog'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

// --- MOCK DATA ---
const MOCK_MATCH = {
  id: 'm1',
  rivalName: 'Milanso F.C.',
  rivalLogo: 'https://picsum.photos/seed/m1/100/100',
  date: 'Domingo 12 de Abril',
  time: '09:10 AM',
  fieldName: 'Súper Bowl #1',
  leagueName: 'LFA-A',
  teamName: 'Real Amigos F.C.',
  teamLogo: '/logovb.png'
};

type ConfirmationStatus = 'confirmed' | 'declined' | 'pending';

interface PlayerConfirmation {
  id: string;
  name: string;
  position: string;
  status: ConfirmationStatus;
  note: string;
  photo: string;
}

const INITIAL_PLAYERS: PlayerConfirmation[] = [
  { id: 'p1', name: 'Óscar Mera', position: 'Portero', status: 'pending', note: '', photo: 'https://picsum.photos/seed/p1/40/40' },
  { id: 'p2', name: 'Barbas García', position: 'Delantero', status: 'confirmed', note: 'Llego sobre la hora', photo: 'https://picsum.photos/seed/p2/40/40' },
  { id: 'p3', name: 'Andrés Silva', position: 'Defensa', status: 'pending', note: '', photo: 'https://picsum.photos/seed/p3/40/40' },
  { id: 'p4', name: 'Juanito Pérez', position: 'Mediocentro', status: 'confirmed', note: '', photo: 'https://picsum.photos/seed/p4/40/40' },
  { id: 'p5', name: 'Mateo Casas', position: 'Lateral', status: 'declined', note: 'Viaje de trabajo', photo: 'https://picsum.photos/seed/p5/40/40' },
  { id: 'p6', name: 'Carlos Ruiz', position: 'Extremo', status: 'pending', note: '', photo: 'https://picsum.photos/seed/p6/40/40' },
  { id: 'p7', name: 'Santi López', position: 'Volante', status: 'confirmed', note: '', photo: 'https://picsum.photos/seed/p7/40/40' },
  { id: 'p8', name: 'Pipe Rodríguez', position: 'Defensa', status: 'pending', note: '', photo: 'https://picsum.photos/seed/p8/40/40' },
];

export default function ConfirmacionesPage() {
  const { toast } = useToast();
  const [players, setPlayers] = useState<PlayerConfirmation[]>(INITIAL_PLAYERS);
  const [previewMsg, setPreviewMsg] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState("");

  const stats = useMemo(() => {
    const total = players.length;
    const confirmed = players.filter(p => p.status === 'confirmed').length;
    const declined = players.filter(p => p.status === 'declined').length;
    const pending = players.filter(p => p.status === 'pending').length;
    return { total, confirmed, declined, pending };
  }, [players]);

  const filteredPlayers = useMemo(() => {
    return players.filter(p => {
      const matchesFilter = filter === 'all' || p.status === filter;
      const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesFilter && matchesSearch;
    }).sort((a, b) => {
      const posOrder = { 'Portero': 1, 'Defensa': 2, 'Lateral': 3, 'Mediocentro': 4, 'Volante': 5, 'Extremo': 6, 'Delantero': 7 };
      return (posOrder[a.position as keyof typeof posOrder] || 99) - (posOrder[b.position as keyof typeof posOrder] || 99);
    });
  }, [players, filter, searchTerm]);

  const updateStatus = (id: string, status: ConfirmationStatus) => {
    setPlayers(prev => prev.map(p => p.id === id ? { ...p, status } : p));
  };

  const updateNote = (id: string, note: string) => {
    setPlayers(prev => prev.map(p => p.id === id ? { ...p, note } : p));
  };

  const resetConfirmations = () => {
    setPlayers(prev => prev.map(p => ({ ...p, status: 'pending', note: '' })));
    toast({ title: "Reset exitoso" });
  };

  const generateBulkMsg = () => {
    const pendingNames = players.filter(p => p.status === 'pending').map(p => p.name).join(', ');
    const text = `⚠️ *RECORDATORIO DE ASISTENCIA* ⚠️\n\nFaltan *${stats.pending}* por confirmar para el partido vs *${MOCK_MATCH.rivalName}*.\n\nPor favor confirmar aquí:\n🔗 https://sportix.app/rsvp/${MOCK_MATCH.id}\n\n*Pendientes:* ${pendingNames}\n\nResponde ✅ o ❌ lo antes posible.`;
    setPreviewMsg(text);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20 px-4 sm:px-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" asChild className="rounded-full h-8 w-8 hover:bg-muted">
            <Link href="/dashboard/partidos"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <h1 className="text-xl font-bold font-headline tracking-tight uppercase italic text-primary">Control RSVP</h1>
        </div>
        <div className="flex gap-2">
            <Button variant="outline" size="sm" asChild className="h-9 gap-2 text-[10px] font-black tracking-widest bg-white shadow-sm">
               <Link href={`/rsvp/${MOCK_MATCH.id}`} target="_blank">
                 <ExternalLink className="h-3.5 w-3.5" /> VISTA JUGADOR
               </Link>
            </Button>
            <Button size="sm" onClick={generateBulkMsg} className="h-9 gap-2 text-[10px] font-black tracking-widest bg-green-600 hover:bg-green-700 text-white shadow-md">
              <Share2 className="h-3.5 w-3.5" /> RECORDATORIO
            </Button>
        </div>
      </div>

      {/* HEADER DEL PARTIDO - MÁS SUTIL */}
      <Card className="border-t-4 border-t-primary shadow-sm overflow-hidden rounded-2xl bg-white">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center justify-between gap-4 flex-1">
               <div className="flex flex-col items-center gap-2">
                  <Avatar className="h-14 w-14 border shadow-sm rounded-xl">
                     <AvatarImage src={MOCK_MATCH.teamLogo} className="object-contain p-1" />
                     <AvatarFallback className="bg-muted text-xs">TEAM</AvatarFallback>
                  </Avatar>
                  <span className="text-[9px] font-black uppercase text-muted-foreground tracking-widest truncate max-w-[80px] text-center">{MOCK_MATCH.teamName}</span>
               </div>
               
               <div className="flex flex-col items-center px-4">
                  <span className="text-xs font-black italic text-muted-foreground/30">VS</span>
                  <Badge variant="outline" className="mt-2 text-[8px] font-black py-0 h-4 border-muted-foreground/20 text-muted-foreground uppercase">{MOCK_MATCH.leagueName}</Badge>
               </div>

               <div className="flex flex-col items-center gap-2">
                  <Avatar className="h-14 w-14 border shadow-sm rounded-xl">
                     <AvatarImage src={MOCK_MATCH.rivalLogo} className="object-contain p-1" />
                     <AvatarFallback className="bg-muted text-xs">RIVAL</AvatarFallback>
                  </Avatar>
                  <span className="text-[9px] font-black uppercase text-muted-foreground tracking-widest truncate max-w-[80px] text-center">{MOCK_MATCH.rivalName}</span>
               </div>
            </div>
            
            <div className="flex flex-col gap-3 min-w-[200px] border-l md:pl-6 pt-4 md:pt-0">
               <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                  <span>Quórum</span>
                  <span className="text-primary">{Math.round((stats.confirmed / stats.total) * 100)}%</span>
               </div>
               <Progress value={(stats.confirmed / stats.total) * 100} className="h-1.5 bg-muted" />
               <div className="flex justify-between gap-4 mt-1">
                  <div className="flex-1">
                    <p className="text-[8px] font-black text-muted-foreground uppercase">Confirmados</p>
                    <p className="text-lg font-black text-green-600 leading-none mt-1">{stats.confirmed}</p>
                  </div>
                  <div className="flex-1">
                    <p className="text-[8px] font-black text-muted-foreground uppercase">No Van</p>
                    <p className="text-lg font-black text-red-600 leading-none mt-1">{stats.declined}</p>
                  </div>
                  <div className="flex-1">
                    <p className="text-[8px] font-black text-muted-foreground uppercase">Pend.</p>
                    <p className="text-lg font-black text-amber-500 leading-none mt-1">{stats.pending}</p>
                  </div>
               </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* FILTROS Y BUSCADOR */}
      <div className="space-y-4 sticky top-0 z-10 bg-background/95 backdrop-blur-sm py-2">
         <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
            <Tabs value={filter} onValueChange={setFilter} className="w-full sm:w-auto">
               <TabsList className="bg-muted/50 p-1 h-9 rounded-lg w-full sm:w-auto">
                  <TabsTrigger value="all" className="rounded-md text-[9px] font-black flex-1 sm:flex-none">TODOS ({players.length})</TabsTrigger>
                  <TabsTrigger value="confirmed" className="rounded-md text-[9px] font-black flex-1 sm:flex-none data-[state=active]:bg-green-600 data-[state=active]:text-white">SI ({stats.confirmed})</TabsTrigger>
                  <TabsTrigger value="pending" className="rounded-md text-[9px] font-black flex-1 sm:flex-none data-[state=active]:bg-amber-500 data-[state=active]:text-white">?</TabsTrigger>
               </TabsList>
            </Tabs>
            <div className="relative w-full sm:w-64">
               <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
               <Input 
                 placeholder="Buscar jugador..." 
                 className="pl-8 h-9 text-xs bg-white rounded-lg border-muted-foreground/20"
                 value={searchTerm}
                 onChange={(e) => setSearchTerm(e.target.value)}
               />
            </div>
         </div>
      </div>

      {/* LISTA DE JUGADORES - REDISEÑO SUTIL */}
      <div className="grid grid-cols-1 gap-2">
        {filteredPlayers.map((player) => (
          <Card 
            key={player.id} 
            className={cn(
              "transition-all duration-200 border-none shadow-sm relative overflow-hidden group",
              "before:absolute before:left-0 before:top-0 before:bottom-0 before:w-1.5",
              player.status === 'confirmed' ? "before:bg-green-600 bg-white" : 
              player.status === 'declined' ? "before:bg-red-600 bg-white" : "before:bg-slate-200 bg-white"
            )}
          >
            <CardContent className="p-3 pl-5">
              <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className="relative">
                     <Avatar className="h-10 w-10 border shadow-sm rounded-lg">
                        <AvatarImage src={player.photo} />
                        <AvatarFallback className="bg-muted text-primary font-bold text-xs">
                           {player.name[0]}
                        </AvatarFallback>
                     </Avatar>
                     {player.status !== 'pending' && (
                        <div className={cn(
                           "absolute -top-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-white shadow-sm flex items-center justify-center",
                           player.status === 'confirmed' ? "bg-green-600" : "bg-red-600"
                        )}>
                           {player.status === 'confirmed' ? <CheckCircle2 className="h-2 w-2 text-white" /> : <XCircle className="h-2 w-2 text-white" />}
                        </div>
                     )}
                  </div>
                  <div className="overflow-hidden">
                    <p className="font-bold text-sm truncate leading-tight uppercase italic text-slate-800">{player.name}</p>
                    <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest mt-0.5">{player.position}</p>
                  </div>
                </div>

                <div className="flex flex-col w-full sm:w-auto gap-2">
                  <div className="flex items-center gap-1.5">
                    <Button 
                      size="sm" 
                      variant="ghost"
                      className={cn(
                        "flex-1 sm:flex-none h-8 px-3 text-[9px] font-black tracking-widest rounded-lg border",
                        player.status === 'confirmed' ? "bg-green-600 text-white border-green-600" : "border-slate-200 text-slate-400 hover:text-green-600"
                      )}
                      onClick={() => updateStatus(player.id, 'confirmed')}
                    >
                      ASISTE
                    </Button>
                    <Button 
                      size="sm" 
                      variant="ghost"
                      className={cn(
                        "flex-1 sm:flex-none h-8 px-3 text-[9px] font-black tracking-widest rounded-lg border",
                        player.status === 'declined' ? "bg-red-600 text-white border-red-600" : "border-slate-200 text-slate-400 hover:text-red-600"
                      )}
                      onClick={() => updateStatus(player.id, 'declined')}
                    >
                      NO VA
                    </Button>
                    <Button 
                      size="sm" 
                      variant="ghost"
                      className={cn(
                        "flex-1 sm:flex-none h-8 px-3 text-[9px] font-black tracking-widest rounded-lg border",
                        player.status === 'pending' ? "bg-slate-100 text-slate-600 border-slate-200" : "border-slate-100 text-slate-300"
                      )}
                      onClick={() => updateStatus(player.id, 'pending')}
                    >
                      ?
                    </Button>
                  </div>
                  
                  <div className="relative group/note">
                    <StickyNote className={cn(
                       "absolute left-2 top-2.5 h-3 w-3 transition-colors",
                       player.note ? "text-primary" : "text-muted-foreground/30"
                    )} />
                    <Input 
                      placeholder="Nota sutil..." 
                      value={player.note}
                      onChange={(e) => updateNote(player.id, e.target.value)}
                      className={cn(
                         "h-8 pl-7 text-[9px] font-medium rounded-lg border-none transition-all",
                         player.note ? "bg-primary/5 text-primary placeholder:text-primary/50" : "bg-muted/30 placeholder:text-muted-foreground/40"
                      )}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {previewMsg && (
        <ConvocationMessageDialog 
          isOpen={!!previewMsg}
          onClose={() => setPreviewMsg(null)}
          initialMessage={previewMsg}
          title="Recordatorio"
        />
      )}

      <div className="p-4 bg-muted/20 border-2 border-dashed border-muted-foreground/10 rounded-2xl flex items-start gap-3">
        <AlertCircle className="h-4 w-4 text-muted-foreground/60 shrink-0 mt-0.5" />
        <p className="text-[10px] text-muted-foreground font-medium leading-relaxed italic">
          Tip: Usa el botón <strong>Recordatorio</strong> para enviar automáticamente la lista de pendientes por WhatsApp y agilizar la confirmación del grupo.
        </p>
      </div>

      <div className="flex justify-center pt-4">
         <Button variant="ghost" size="sm" onClick={resetConfirmations} className="text-[9px] font-black tracking-widest text-muted-foreground/50 hover:text-destructive transition-colors">
            RESETEAR RESPUESTAS DEL PARTIDO
         </Button>
      </div>
    </div>
  );
}

