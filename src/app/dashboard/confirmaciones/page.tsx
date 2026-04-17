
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
  Filter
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
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild className="rounded-full h-8 w-8">
            <Link href="/dashboard/partidos"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <h1 className="text-2xl font-black font-headline tracking-tight uppercase italic text-primary">Control RSVP</h1>
        </div>
        <div className="flex gap-2">
            <Button variant="secondary" size="sm" asChild className="h-9 gap-2 text-[10px] font-black tracking-widest bg-white shadow-sm border">
               <Link href={`/rsvp/${MOCK_MATCH.id}`} target="_blank">
                 <ExternalLink className="h-3.5 w-3.5" /> VER VISTA JUGADOR
               </Link>
            </Button>
            <Button size="sm" onClick={generateBulkMsg} className="h-9 gap-2 text-[10px] font-black tracking-widest bg-green-600 hover:bg-green-700 text-white shadow-lg">
              <Share2 className="h-3.5 w-3.5" /> RECORDATORIO WHATSAPP
            </Button>
        </div>
      </div>

      {/* HEADER DEL PARTIDO "VS" */}
      <Card className="border-none shadow-2xl overflow-hidden rounded-[2rem] bg-primary text-white">
        <CardContent className="p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="flex items-center justify-between gap-6 flex-1 max-w-md">
               <div className="flex flex-col items-center gap-2">
                  <Avatar className="h-16 w-16 border-4 border-white/20 shadow-xl rounded-2xl">
                     <AvatarImage src={MOCK_MATCH.teamLogo} className="object-contain p-1 bg-white" />
                  </Avatar>
                  <span className="text-[10px] font-black uppercase opacity-60 tracking-widest">{MOCK_MATCH.teamName}</span>
               </div>
               <div className="flex flex-col items-center">
                  <span className="text-2xl font-black italic opacity-30 italic">VS</span>
               </div>
               <div className="flex flex-col items-center gap-2">
                  <Avatar className="h-16 w-16 border-4 border-white/20 shadow-xl rounded-2xl">
                     <AvatarImage src={MOCK_MATCH.rivalLogo} className="object-contain p-2 bg-white" />
                  </Avatar>
                  <span className="text-[10px] font-black uppercase opacity-60 tracking-widest">{MOCK_MATCH.rivalName}</span>
               </div>
            </div>
            
            <div className="flex flex-col gap-4 min-w-[240px] bg-white/10 p-6 rounded-3xl backdrop-blur-md border border-white/10">
               <div className="flex justify-between text-[10px] font-black uppercase mb-1 tracking-widest">
                  <span>Quórum del Equipo</span>
                  <span>{Math.round((stats.confirmed / stats.total) * 100)}%</span>
               </div>
               <Progress value={(stats.confirmed / stats.total) * 100} className="h-2 bg-white/20" />
               <div className="grid grid-cols-3 gap-2 mt-2">
                  <div className="text-center p-2 bg-white/5 rounded-2xl border border-white/10">
                    <p className="text-[8px] font-black text-white/50 uppercase">Confirmados</p>
                    <p className="text-xl font-black text-green-400 leading-none mt-1">{stats.confirmed}</p>
                  </div>
                  <div className="text-center p-2 bg-white/5 rounded-2xl border border-white/10">
                    <p className="text-[8px] font-black text-white/50 uppercase">No Van</p>
                    <p className="text-xl font-black text-red-400 leading-none mt-1">{stats.declined}</p>
                  </div>
                  <div className="text-center p-2 bg-white/5 rounded-2xl border border-white/10">
                    <p className="text-[8px] font-black text-white/50 uppercase">Pend.</p>
                    <p className="text-xl font-black text-amber-400 leading-none mt-1">{stats.pending}</p>
                  </div>
               </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* FILTROS Y BUSCADOR */}
      <div className="space-y-4 sticky top-0 z-10 bg-background/95 backdrop-blur-sm py-2">
         <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <Tabs value={filter} onValueChange={setFilter} className="w-full md:w-auto">
               <TabsList className="bg-muted/50 p-1 h-10 rounded-xl">
                  <TabsTrigger value="all" className="rounded-lg text-[10px] font-black px-4">TODOS ({players.length})</TabsTrigger>
                  <TabsTrigger value="confirmed" className="rounded-lg text-[10px] font-black px-4 data-[state=active]:bg-green-600 data-[state=active]:text-white">CON FIRMADOS ({stats.confirmed})</TabsTrigger>
                  <TabsTrigger value="pending" className="rounded-lg text-[10px] font-black px-4 data-[state=active]:bg-amber-500 data-[state=active]:text-white">PENDIENTES ({stats.pending})</TabsTrigger>
               </TabsList>
            </Tabs>
            <div className="relative w-full md:w-64">
               <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
               <Input 
                 placeholder="Buscar jugador..." 
                 className="pl-8 h-9 text-xs bg-white rounded-xl"
                 value={searchTerm}
                 onChange={(e) => setSearchTerm(e.target.value)}
               />
            </div>
         </div>
      </div>

      {/* LISTA DE JUGADORES */}
      <div className="grid grid-cols-1 gap-3">
        {filteredPlayers.map((player) => (
          <Card 
            key={player.id} 
            className={cn(
              "transition-all duration-200 border-2 rounded-2xl overflow-hidden",
              player.status === 'confirmed' ? "border-green-100 bg-green-50/20" : 
              player.status === 'declined' ? "border-red-100 bg-red-50/20" : "border-slate-100"
            )}
          >
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                <div className="flex items-center gap-4 overflow-hidden">
                  <div className="relative">
                     <Avatar className="h-12 w-12 border-2 border-background shadow-lg rounded-xl">
                        <AvatarImage src={player.photo} />
                        <AvatarFallback className="bg-primary/5 text-primary font-black text-sm">
                           {player.name[0]}
                        </AvatarFallback>
                     </Avatar>
                     <div className={cn(
                        "absolute -top-1 -right-1 h-4 w-4 rounded-full border-2 border-white shadow-sm",
                        player.status === 'confirmed' ? "bg-green-600" : player.status === 'declined' ? "bg-red-600" : "bg-slate-300"
                     )} />
                  </div>
                  <div className="overflow-hidden">
                    <p className="font-black text-sm truncate leading-tight uppercase italic">{player.name}</p>
                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mt-1">{player.position}</p>
                  </div>
                </div>

                <div className="flex flex-col w-full sm:w-auto gap-2">
                  <div className="flex items-center gap-1">
                    <Button 
                      size="sm" 
                      variant={player.status === 'confirmed' ? 'default' : 'outline'}
                      className={cn(
                        "flex-1 sm:flex-none h-9 text-[10px] font-black tracking-widest rounded-xl",
                        player.status === 'confirmed' ? "bg-green-600 border-green-600 shadow-md" : "border-slate-200 text-slate-500"
                      )}
                      onClick={() => updateStatus(player.id, 'confirmed')}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> ASISTE
                    </Button>
                    <Button 
                      size="sm" 
                      variant={player.status === 'declined' ? 'default' : 'outline'}
                      className={cn(
                        "flex-1 sm:flex-none h-9 text-[10px] font-black tracking-widest rounded-xl",
                        player.status === 'declined' ? "bg-red-600 border-red-600 shadow-md" : "border-slate-200 text-slate-500"
                      )}
                      onClick={() => updateStatus(player.id, 'declined')}
                    >
                      <XCircle className="h-3.5 w-3.5 mr-1" /> NO VA
                    </Button>
                    <Button 
                      size="sm" 
                      variant={player.status === 'pending' ? 'secondary' : 'outline'}
                      className="flex-1 sm:flex-none h-9 text-[10px] font-black tracking-widest rounded-xl border-slate-200"
                      onClick={() => updateStatus(player.id, 'pending')}
                    >
                      <Clock className="h-3.5 w-3.5 mr-1" /> PEND.
                    </Button>
                  </div>
                  
                  <div className="relative group">
                    <StickyNote className={cn(
                       "absolute left-2.5 top-2.5 h-4 w-4 transition-colors",
                       player.note ? "text-primary animate-pulse" : "text-muted-foreground opacity-30"
                    )} />
                    <Input 
                      placeholder="Añadir nota (ej: lesionado, llega tarde...)" 
                      value={player.note}
                      onChange={(e) => updateNote(player.id, e.target.value)}
                      className={cn(
                         "h-9 pl-9 text-[10px] font-medium rounded-xl border-dashed transition-all",
                         player.note ? "bg-primary/5 border-primary/20 text-primary" : "bg-white/50 border-slate-200"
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
          title="Recordatorio de Asistencia"
        />
      )}

      <div className="p-5 bg-primary/5 border border-primary/10 rounded-3xl flex items-start gap-4">
        <div className="h-10 w-10 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
           <AlertCircle className="h-5 w-5 text-primary" />
        </div>
        <div className="text-xs text-primary/80 space-y-1">
          <p className="font-black uppercase tracking-widest">Consejo de Delegado:</p>
          <p className="font-medium">
            Si detectas que falta algún rol clave (ej: Portero), usa el botón de <strong>Recordatorio WhatsApp</strong>. El sistema listará automáticamente a los que faltan por responder para meter presión sana.
          </p>
        </div>
      </div>

      <div className="flex justify-center pt-4">
         <Button variant="ghost" size="sm" onClick={resetConfirmations} className="text-[10px] font-black tracking-widest text-muted-foreground hover:text-destructive">
            <RotateCcw className="h-3 w-3 mr-2" /> RESETEAR TODAS LAS RESPUESTAS
         </Button>
      </div>
    </div>
  );
}
