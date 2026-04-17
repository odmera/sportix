
"use client"

import { useState, useMemo, useEffect } from 'react'
import { 
  CheckCircle2, 
  XCircle, 
  Calendar, 
  MapPin, 
  Clock, 
  Search, 
  ChevronRight,
  Shield,
  MessageSquare,
  Trophy,
  User,
  Check,
  Users,
  ArrowLeft,
  Info
} from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'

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

const INITIAL_PLAYERS = [
  { id: 'p1', name: 'Óscar Mera', position: 'Portero', status: 'pending', photo: 'https://picsum.photos/seed/p1/40/40' },
  { id: 'p2', name: 'Barbas García', position: 'Delantero', status: 'confirmed', photo: 'https://picsum.photos/seed/p2/40/40' },
  { id: 'p3', name: 'Andrés Silva', position: 'Defensa', status: 'pending', photo: 'https://picsum.photos/seed/p3/40/40' },
  { id: 'p4', name: 'Juanito Pérez', position: 'Mediocentro', status: 'confirmed', photo: 'https://picsum.photos/seed/p4/40/40' },
  { id: 'p5', name: 'Mateo Casas', position: 'Lateral', status: 'declined', photo: 'https://picsum.photos/seed/p5/40/40' },
  { id: 'p6', name: 'Carlos Ruiz', position: 'Extremo', status: 'pending', photo: 'https://picsum.photos/seed/p6/40/40' },
  { id: 'p7', name: 'Santi López', position: 'Volante', status: 'confirmed', photo: 'https://picsum.photos/seed/p7/40/40' },
  { id: 'p8', name: 'Pipe Rodríguez', position: 'Defensa', status: 'pending', photo: 'https://picsum.photos/seed/p8/40/40' },
];

export default function PublicRSVPPage() {
  const { toast } = useToast();
  const [players, setPlayers] = useState(INITIAL_PLAYERS);
  const [activeTab, setActiveTab] = useState('confirm');
  const [rsvpStep, setRsvpStep] = useState<'status' | 'player' | 'note'>('status');
  
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPlayer, setSelectedPlayer] = useState<any>(null);
  const [status, setStatus] = useState<'confirmed' | 'declined' | null>(null);
  const [note, setNote] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  const stats = useMemo(() => {
    const confirmed = players.filter(p => p.status === 'confirmed').length;
    const declined = players.filter(p => p.status === 'declined').length;
    const pending = players.filter(p => p.status === 'pending').length;
    return { confirmed, declined, pending, total: players.length };
  }, [players]);

  const filteredPlayers = useMemo(() => {
    return players.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [searchTerm, players]);

  const handleStatusChoice = (s: 'confirmed' | 'declined') => {
    setStatus(s);
    setRsvpStep('player');
  };

  const handlePlayerSelect = (player: any) => {
    setSelectedPlayer(player);
    setRsvpStep('note');
  };

  const handleConfirm = () => {
    if (!selectedPlayer || !status) return;
    setPlayers(prev => prev.map(p => p.id === selectedPlayer.id ? { ...p, status: status } : p));
    setIsSubmitted(true);
    toast({
      title: status === 'confirmed' ? "¡CONFIRMADO! ⚽" : "RECIBIDO ❌",
      description: status === 'confirmed' ? "¡Eso es! Nos vemos en la cancha." : "Entendido. ¡Te extrañaremos en el campo!",
    });
  };

  const resetFlow = () => {
    setIsSubmitted(false);
    setRsvpStep('status');
    setSelectedPlayer(null);
    setStatus(null);
    setNote("");
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center p-8 space-y-6 shadow-2xl border-t-8 border-t-green-600 rounded-[2.5rem]">
          <div className="mx-auto h-24 w-24 rounded-full bg-green-100 flex items-center justify-center animate-bounce">
            <CheckCircle2 className="h-12 w-12 text-green-600" />
          </div>
          <div className="space-y-2">
            <h2 className="text-3xl font-black font-headline tracking-tighter">¡RESPUESTA ENVIADA!</h2>
            <p className="text-muted-foreground font-medium">El delegado ya tiene tu confirmación. ¡Vamos con toda!</p>
          </div>
          <div className="p-4 bg-muted/50 rounded-2xl border-2 border-dashed">
            <p className="text-xs font-bold text-muted-foreground uppercase mb-2 tracking-widest">Compartir con el equipo</p>
            <Button variant="outline" size="sm" className="w-full gap-2 text-green-600 font-bold border-green-200 hover:bg-green-50">
              <Users className="h-4 w-4" /> AVISAR QUE YA CONFIRMÉ
            </Button>
          </div>
          <Button variant="link" className="w-full text-muted-foreground" onClick={resetFlow}>
            Corregir mi respuesta
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* 1. HEADER VISUAL "VS" */}
      <div className="bg-primary text-primary-foreground pt-12 pb-16 px-6 rounded-b-[2.5rem] shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
        <div className="max-w-xl mx-auto space-y-8 relative">
          <div className="flex items-center justify-between gap-4">
             <div className="flex flex-col items-center gap-2 flex-1">
                <div className="h-20 w-20 bg-white rounded-2xl p-1 shadow-xl ring-4 ring-white/10">
                   <Avatar className="h-full w-full rounded-xl">
                      <AvatarImage src={MOCK_MATCH.teamLogo} className="object-contain" />
                      <AvatarFallback className="bg-primary-foreground text-primary font-black text-xl">RA</AvatarFallback>
                   </Avatar>
                </div>
                <span className="text-[10px] font-black uppercase text-center tracking-tighter opacity-80">{MOCK_MATCH.teamName}</span>
             </div>
             <div className="flex flex-col items-center"><span className="text-4xl font-black italic opacity-20 tracking-tighter">VS</span></div>
             <div className="flex flex-col items-center gap-2 flex-1">
                <div className="h-20 w-20 bg-white rounded-2xl p-1 shadow-xl ring-4 ring-white/10">
                   <Avatar className="h-full w-full rounded-xl">
                      <AvatarImage src={MOCK_MATCH.rivalLogo} className="object-contain p-2" />
                      <AvatarFallback className="bg-slate-100 text-slate-400 font-black">MF</AvatarFallback>
                   </Avatar>
                </div>
                <span className="text-[10px] font-black uppercase text-center tracking-tighter opacity-80">{MOCK_MATCH.rivalName}</span>
             </div>
          </div>
          <div className="text-center space-y-1">
             <Badge variant="outline" className="bg-white/10 text-white border-white/20 mb-2 uppercase font-black tracking-widest text-[10px]">{MOCK_MATCH.leagueName}</Badge>
             <h1 className="text-5xl font-black font-headline tracking-tighter leading-none italic">
                PRÓXIMO <br /> <span className="text-accent">PARTIDO</span>
             </h1>
          </div>
        </div>
      </div>

      <div className="max-w-xl mx-auto px-4 -mt-10 space-y-6">
        {/* 2. TABS DE NAVEGACIÓN */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 h-14 bg-white/50 backdrop-blur-sm border-2 rounded-[1.5rem] p-1.5 shadow-xl">
            <TabsTrigger value="confirm" className="rounded-2xl gap-2 font-black text-[10px] uppercase tracking-widest data-[state=active]:bg-primary data-[state=active]:text-white">
              <CheckCircle2 className="h-4 w-4" /> CONFIRMAR
            </TabsTrigger>
            <TabsTrigger value="list" className="rounded-2xl gap-2 font-black text-[10px] uppercase tracking-widest data-[state=active]:bg-primary data-[state=active]:text-white">
              <Users className="h-4 w-4" /> VER EQUIPO ({stats.confirmed})
            </TabsTrigger>
          </TabsList>

          {/* CONTENIDO 1: FLUJO DE CONFIRMACIÓN */}
          <TabsContent value="confirm" className="space-y-6 pt-4">
             {rsvpStep === 'status' && (
                <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500">
                  <div className="text-center space-y-1">
                    <h2 className="text-3xl font-black font-headline tracking-tight uppercase italic">¿PUEDES ASISTIR?</h2>
                    <p className="text-sm text-muted-foreground font-medium">Responde para que el delegado organice el equipo.</p>
                  </div>
                  <div className="grid grid-cols-1 gap-4">
                    <Button 
                      className="h-32 bg-green-600 hover:bg-green-700 text-white rounded-[2rem] flex-col gap-3 shadow-2xl shadow-green-200 border-b-8 border-green-800 transition-all active:translate-y-2 active:border-b-0"
                      onClick={() => handleStatusChoice('confirmed')}
                    >
                      <CheckCircle2 className="h-10 w-10" />
                      <span className="font-black text-xl tracking-widest uppercase">SÍ, CUENTEN CONMIGO</span>
                    </Button>
                    <Button 
                      variant="outline"
                      className="h-28 border-2 border-red-100 bg-red-50/30 text-red-600 hover:bg-red-50 rounded-[2rem] flex-col gap-2 transition-all active:scale-95"
                      onClick={() => handleStatusChoice('declined')}
                    >
                      <XCircle className="h-8 w-8" />
                      <span className="font-black text-sm tracking-widest uppercase">ESTA VEZ NO PUEDO</span>
                    </Button>
                  </div>
                </div>
             )}

             {rsvpStep === 'player' && (
                <div className="space-y-4 animate-in slide-in-from-right-4 duration-400">
                   <div className="flex items-center gap-2">
                     <Button variant="ghost" size="icon" className="rounded-full h-10 w-10" onClick={() => setRsvpStep('status')}>
                       <ArrowLeft className="h-5 w-5" />
                     </Button>
                     <div>
                       <h2 className="text-xl font-black font-headline italic uppercase">¿QUIÉN ERES?</h2>
                       <p className="text-[10px] font-black uppercase text-muted-foreground">Busca tu nombre en la lista para marcar "{status === 'confirmed' ? 'ASISTE' : 'NO VA'}"</p>
                     </div>
                   </div>

                   <div className="relative">
                      <Search className="absolute left-4 top-3.5 h-5 w-5 text-muted-foreground" />
                      <Input 
                        placeholder="Escribe tu nombre o apodo..." 
                        className="pl-12 h-14 bg-white rounded-2xl border-none shadow-xl focus-visible:ring-primary"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        autoFocus
                      />
                   </div>

                   <div className="grid grid-cols-1 gap-2 max-h-[40vh] overflow-y-auto pr-2 custom-scrollbar">
                      {filteredPlayers.map((player) => (
                        <button
                          key={player.id}
                          onClick={() => handlePlayerSelect(player)}
                          className={cn(
                            "flex items-center justify-between p-4 bg-white rounded-2xl border-2 border-transparent transition-all active:scale-[0.98] shadow-md group",
                            player.status !== 'pending' && "opacity-60 bg-slate-50"
                          )}
                        >
                          <div className="flex items-center gap-4 text-left">
                             <Avatar className="h-10 w-10 border-2 border-muted shadow-inner">
                               <AvatarImage src={player.photo} />
                               <AvatarFallback className="bg-primary/5 text-primary font-black text-xs">{player.name[0]}</AvatarFallback>
                             </Avatar>
                             <div>
                               <p className="font-black text-sm leading-none">{player.name}</p>
                               <p className="text-[9px] font-black uppercase text-muted-foreground tracking-widest mt-1.5">{player.position}</p>
                             </div>
                          </div>
                          <ChevronRight className="h-5 w-5 text-slate-300" />
                        </button>
                      ))}
                   </div>
                </div>
             )}

             {rsvpStep === 'note' && selectedPlayer && (
                <div className="space-y-6 animate-in slide-in-from-bottom-6 duration-400">
                  <div className="bg-white p-6 rounded-[2rem] shadow-2xl border-2 border-primary/10 space-y-6">
                    <div className="flex items-center gap-4 border-b pb-4">
                      <Avatar className="h-16 w-16 border-4 border-primary/20 shadow-xl">
                        <AvatarImage src={selectedPlayer.photo} />
                        <AvatarFallback className="bg-primary/5 text-primary font-black text-xl">{selectedPlayer.name[0]}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <Badge className={cn("text-[9px] font-black uppercase mb-1", status === 'confirmed' ? "bg-green-600" : "bg-red-600")}>
                           {status === 'confirmed' ? 'SÍ ASISTO' : 'NO ASISTO'}
                        </Badge>
                        <p className="font-black text-xl uppercase italic leading-tight">{selectedPlayer.name}</p>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => setRsvpStep('player')} className="text-muted-foreground text-[10px] font-black uppercase">CAMBIAR</Button>
                    </div>

                    <div className="space-y-3">
                      <Label className="text-[10px] font-black uppercase text-muted-foreground flex items-center gap-2 px-1">
                        <MessageSquare className="h-3 w-3 text-primary" /> Nota opcional (ej: llego tarde, lesionado...)
                      </Label>
                      <Textarea 
                        placeholder="Escribe algo al delegado..."
                        className="min-h-[100px] bg-slate-50 rounded-2xl border-none resize-none focus-visible:ring-primary shadow-inner p-4"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                      />
                    </div>

                    <Button className="w-full h-16 font-black text-lg tracking-tight rounded-2xl shadow-xl shadow-primary/20" onClick={handleConfirm}>
                       ENVIAR RESPUESTA 🚀
                    </Button>
                  </div>
                </div>
             )}
          </TabsContent>

          {/* CONTENIDO 2: LISTA DE JUGADORES (TRANSPARENCIA) */}
          <TabsContent value="list" className="space-y-4 pt-4">
             <div className="grid grid-cols-3 gap-2">
                <div className="bg-green-600 text-white p-3 rounded-2xl text-center">
                   <p className="text-[10px] font-black uppercase opacity-60">Confirmados</p>
                   <p className="text-2xl font-black">{stats.confirmed}</p>
                </div>
                <div className="bg-red-600 text-white p-3 rounded-2xl text-center">
                   <p className="text-[10px] font-black uppercase opacity-60">No Van</p>
                   <p className="text-2xl font-black">{stats.declined}</p>
                </div>
                <div className="bg-amber-500 text-white p-3 rounded-2xl text-center">
                   <p className="text-[10px] font-black uppercase opacity-60">Pendientes</p>
                   <p className="text-2xl font-black">{stats.pending}</p>
                </div>
             </div>

             <div className="space-y-6">
                {/* GRUPO: CONFIRMADOS */}
                <div className="space-y-2">
                   <h3 className="text-[10px] font-black uppercase tracking-widest text-green-600 flex items-center gap-2">
                      <CheckCircle2 className="h-3 w-3" /> JUGADORES LISTOS ({stats.confirmed})
                   </h3>
                   <div className="grid grid-cols-1 gap-2">
                      {players.filter(p => p.status === 'confirmed').map(player => (
                         <div key={player.id} className="flex items-center justify-between p-3 bg-white rounded-2xl border border-green-100 shadow-sm">
                            <div className="flex items-center gap-3">
                               <Avatar className="h-8 w-8">
                                  <AvatarImage src={player.photo} />
                                  <AvatarFallback className="bg-primary/5 text-[10px] font-black">{player.name[0]}</AvatarFallback>
                               </Avatar>
                               <span className="font-black text-xs uppercase">{player.name}</span>
                            </div>
                            <Badge variant="secondary" className="text-[8px] font-black uppercase">{player.position}</Badge>
                         </div>
                      ))}
                   </div>
                </div>

                {/* GRUPO: PENDIENTES */}
                <div className="space-y-2">
                   <h3 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                      <Info className="h-3 w-3" /> FALTAN POR RESPONDER ({stats.pending})
                   </h3>
                   <div className="grid grid-cols-2 gap-2 opacity-70">
                      {players.filter(p => p.status === 'pending').map(player => (
                         <div key={player.id} className="flex items-center gap-2 p-2 bg-slate-100 rounded-xl">
                            <Avatar className="h-6 w-6">
                               <AvatarFallback className="text-[8px] font-black">{player.name[0]}</AvatarFallback>
                            </Avatar>
                            <span className="text-[10px] font-bold truncate">{player.name}</span>
                         </div>
                      ))}
                   </div>
                </div>

                {/* GRUPO: NO VAN */}
                {stats.declined > 0 && (
                   <div className="space-y-2">
                      <h3 className="text-[10px] font-black uppercase tracking-widest text-red-600 flex items-center gap-2">
                         <XCircle className="h-3 w-3" /> NO ASISTEN ({stats.declined})
                      </h3>
                      <div className="flex flex-wrap gap-2">
                         {players.filter(p => p.status === 'declined').map(player => (
                            <Badge key={player.id} variant="outline" className="border-red-200 text-red-400 bg-red-50/50 text-[9px] font-black uppercase">
                               {player.name}
                            </Badge>
                         ))}
                      </div>
                   </div>
                )}
             </div>
          </TabsContent>
        </Tabs>
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-background/80 backdrop-blur-md border-t text-center z-20">
        <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">
          Potenciado por <span className="text-primary font-black italic tracking-tighter">SPORTIX</span>
        </p>
      </div>
    </div>
  );
}
