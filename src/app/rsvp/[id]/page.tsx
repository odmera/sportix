"use client"

import { useState, useMemo, useEffect, useCallback } from 'react'
import { useParams } from 'next/navigation'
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
  Users,
  ArrowLeft,
  Info,
  ChevronLeft,
  Check,
  Send,
  Loader2
} from 'lucide-react'
import {
  Card,
  CardContent,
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
import { createClient } from '@/lib/supabase/client'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

interface MatchData {
  id: string;
  team_name: string;
  team_logo?: string;
  rival_name: string;
  rival_logo?: string;
  date: string | null;
  field_name?: string;
  league_name: string;
  team_color?: string;
}

interface PlayerRSVP {
  id: string;
  first_name: string;
  last_name: string;
  position: string;
  photo_url?: string;
  status: 'pending' | 'confirmed' | 'declined';
  note?: string;
}

export default function PublicRSVPPage() {
  const { id: matchId } = useParams();
  const { toast } = useToast();
  const supabase = createClient();

  const [match, setMatch] = useState<MatchData | null>(null);
  const [players, setPlayers] = useState<PlayerRSVP[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [activeTab, setActiveTab] = useState('confirm');
  const [rsvpStep, setRsvpStep] = useState<'status' | 'player' | 'note'>('status');
  
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerRSVP | null>(null);
  const [status, setStatus] = useState<'confirmed' | 'declined' | null>(null);
  const [note, setNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const fetchData = useCallback(async () => {
    if (!matchId) return;
    setIsLoading(true);
    try {
      // 1. Cargar Partido
      const { data: matchData } = await supabase
        .from('matches')
        .select('*, rival:opponents(name, logo_url), team:teams(name, identity_color, logo_url), field:fields(name), league:leagues(name)')
        .eq('id', matchId)
        .single();

      if (matchData) {
        setMatch({
          id: matchData.id,
          team_name: matchData.team?.name,
          team_logo: matchData.team?.logo_url,
          team_color: matchData.team?.identity_color,
          rival_name: matchData.rival?.name,
          rival_logo: matchData.rival?.logo_url,
          date: matchData.date,
          field_name: matchData.field?.name,
          league_name: matchData.league?.name || 'TORNEO'
        });
      }

      // 2. Cargar Convocados
      const { data: callupsData } = await supabase
        .from('match_callups')
        .select('*, players(*)')
        .eq('match_id', matchId);

      if (callupsData) {
        setPlayers(callupsData.map((c: any) => ({
          id: c.players.id,
          first_name: c.players.first_name,
          last_name: c.players.last_name,
          position: c.players.position,
          photo_url: c.players.photo_url,
          status: c.status,
          note: c.note
        })));
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  }, [matchId, supabase]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const stats = useMemo(() => {
    const confirmed = players.filter(p => p.status === 'confirmed').length;
    const declined = players.filter(p => p.status === 'declined').length;
    const pending = players.filter(p => p.status === 'pending').length;
    return { confirmed, declined, pending, total: players.length };
  }, [players]);

  const filteredPlayers = useMemo(() => {
    return players
      .filter(p => `${p.first_name} ${p.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()))
      .sort((a, b) => a.first_name.localeCompare(b.first_name));
  }, [searchTerm, players]);

  const handleStatusChoice = (s: 'confirmed' | 'declined') => {
    setStatus(s);
    setRsvpStep('player');
  };

  const handlePlayerSelect = (player: PlayerRSVP) => {
    setSelectedPlayer(player);
    setRsvpStep('note');
  };

  const handleConfirm = async () => {
    if (!selectedPlayer || !status || !matchId) return;
    setIsSubmitting(true);
    
    try {
      const { error } = await supabase
        .from('match_callups')
        .update({ status, note })
        .eq('match_id', matchId)
        .eq('player_id', selectedPlayer.id);

      if (error) throw error;

      setPlayers(prev => prev.map(p => p.id === selectedPlayer.id ? { ...p, status, note } : p));
      setIsSubmitted(true);
      toast({
        title: status === 'confirmed' ? "¡CONFIRMADO! ⚽" : "RECIBIDO ❌",
        description: status === 'confirmed' ? "¡Eso es! Nos vemos en la cancha." : "Entendido. ¡Te extrañaremos!",
      });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error al enviar', description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetFlow = () => {
    setIsSubmitted(false);
    setRsvpStep('status');
    setSelectedPlayer(null);
    setStatus(null);
    setNote("");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center space-y-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="font-headline font-bold text-slate-700">Cargando convocatoria...</p>
      </div>
    );
  }

  if (!match) {
    return (
      <div className="min-h-screen bg-muted/20 flex flex-col items-center justify-center p-6 text-center">
        <Shield className="h-16 w-16 text-muted-foreground/30 mb-4" />
        <h2 className="text-2xl font-black font-headline italic uppercase">Convocatoria no encontrada</h2>
        <p className="text-muted-foreground mt-2">El enlace podría haber expirado o ser incorrecto.</p>
      </div>
    );
  }

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-[#F0FDF4] flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center p-8 space-y-6 shadow-2xl border-t-8 border-t-green-600 rounded-[2.5rem]">
          <div className="mx-auto h-24 w-24 rounded-full bg-green-100 flex items-center justify-center">
            <CheckCircle2 className="h-12 w-12 text-green-600 animate-in zoom-in duration-500" />
          </div>
          <div className="space-y-2">
            <h2 className="text-3xl font-black font-headline tracking-tighter uppercase italic">¡RESPUESTA ENVIADA!</h2>
            <p className="text-slate-600 font-medium">El delegado ya tiene tu confirmación. {status === 'confirmed' ? '¡Prepárate para ganar!' : '¡Mucha suerte al equipo!'}</p>
          </div>
          <div className="p-6 bg-slate-50 rounded-[2rem] border-2 border-dashed border-slate-200">
            <p className="text-[10px] font-black text-muted-foreground uppercase mb-4 tracking-[0.2em]">Sigue el partido</p>
            <Button variant="outline" className="w-full gap-2 text-primary font-black uppercase tracking-widest text-xs border-primary/20 h-12 rounded-xl" onClick={() => setActiveTab('list')}>
              <Users className="h-4 w-4" /> Ver quiénes asisten
            </Button>
          </div>
          <Button variant="link" className="w-full text-muted-foreground text-xs" onClick={resetFlow}>
            ¿Te equivocaste? Corregir respuesta
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24">
      {/* 1. HERO HEADER DEPORTIVO */}
      <div className="bg-primary text-primary-foreground pt-12 pb-20 px-6 rounded-b-[3rem] shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full -mr-32 -mt-32 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-accent/20 rounded-full -ml-32 -mb-32 blur-3xl" />
        
        <div className="max-w-xl mx-auto space-y-8 relative">
          <div className="flex items-center justify-between gap-4">
             <div className="flex flex-col items-center gap-3 flex-1">
                <div className="h-20 w-20 bg-white rounded-3xl p-1 shadow-2xl ring-4 ring-white/10 transition-transform hover:scale-105">
                   <Avatar className="h-full w-full rounded-2xl">
                      <AvatarImage src={match.team_logo} className="object-contain" />
                      <AvatarFallback className={cn("text-white font-black text-2xl uppercase", match.team_color || "bg-slate-800")}>
                        {match.team_name[0]}
                      </AvatarFallback>
                   </Avatar>
                </div>
                <span className="text-[10px] font-black uppercase text-center tracking-tighter opacity-80 truncate w-full">{match.team_name}</span>
             </div>
             <div className="flex flex-col items-center"><span className="text-4xl font-black italic opacity-30 tracking-tighter">VS</span></div>
             <div className="flex flex-col items-center gap-3 flex-1">
                <div className="h-20 w-20 bg-white rounded-3xl p-1 shadow-2xl ring-4 ring-white/10 transition-transform hover:scale-105">
                   <Avatar className="h-full w-full rounded-2xl">
                      <AvatarImage src={match.rival_logo} className="object-contain p-2" />
                      <AvatarFallback className="bg-slate-100 text-slate-400 font-black text-2xl uppercase">{match.rival_name[0]}</AvatarFallback>
                   </Avatar>
                </div>
                <span className="text-[10px] font-black uppercase text-center tracking-tighter opacity-80 truncate w-full">{match.rival_name}</span>
             </div>
          </div>

          <div className="text-center space-y-2">
             <Badge className="bg-accent text-accent-foreground font-black px-3 py-0.5 rounded-full text-[10px] uppercase tracking-widest shadow-lg">
                {match.league_name}
             </Badge>
             <h1 className="text-5xl font-black font-headline tracking-tighter leading-[0.9] italic uppercase">
                PRÓXIMO <br /> <span className="text-accent">PARTIDO</span>
             </h1>
             <div className="flex items-center justify-center gap-4 text-[10px] font-bold uppercase tracking-widest opacity-60 mt-4">
                <span className="flex items-center gap-1.5"><Calendar className="h-3 w-3" /> {match.date ? format(new Date(match.date), "dd MMM", { locale: es }) : 'TBD'}</span>
                <span className="flex items-center gap-1.5"><Clock className="h-3 w-3" /> {match.date ? format(new Date(match.date), "HH:mm") : 'TBD'}</span>
                <span className="flex items-center gap-1.5 truncate max-w-[120px]"><MapPin className="h-3 w-3" /> {match.field_name || 'TBD'}</span>
             </div>
          </div>
        </div>
      </div>

      <div className="max-w-xl mx-auto px-4 -mt-12 space-y-6">
        {/* 2. TABS MODERNAS */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 h-14 bg-white/80 backdrop-blur-md border-2 rounded-[1.5rem] p-1.5 shadow-2xl">
            <TabsTrigger value="confirm" className="rounded-2xl gap-2 font-black text-[10px] uppercase tracking-widest data-[state=active]:bg-primary data-[state=active]:text-white transition-all">
              <CheckCircle2 className="h-4 w-4" /> CONFIRMAR
            </TabsTrigger>
            <TabsTrigger value="list" className="rounded-2xl gap-2 font-black text-[10px] uppercase tracking-widest data-[state=active]:bg-primary data-[state=active]:text-white transition-all">
              <Users className="h-4 w-4" /> EL PLANTEL ({stats.confirmed})
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: FLUJO RSVP */}
          <TabsContent value="confirm" className="space-y-6 pt-4">
             {rsvpStep === 'status' && (
                <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500">
                  <div className="text-center space-y-1">
                    <h2 className="text-3xl font-black font-headline tracking-tight uppercase italic text-slate-900">¿ESTÁS LISTO?</h2>
                    <p className="text-sm text-slate-500 font-medium">Confirma tu asistencia para organizar la táctica.</p>
                  </div>
                  <div className="grid grid-cols-1 gap-4">
                    <Button 
                      className="h-32 bg-green-600 hover:bg-green-700 text-white rounded-[2.5rem] flex-col gap-3 shadow-xl shadow-green-100 border-b-8 border-green-800 transition-all active:translate-y-2 active:border-b-0"
                      onClick={() => handleStatusChoice('confirmed')}
                    >
                      <CheckCircle2 className="h-10 w-10" />
                      <span className="font-black text-xl tracking-widest uppercase italic">SÍ, CUENTEN CONMIGO</span>
                    </Button>
                    <Button 
                      variant="outline"
                      className="h-24 border-2 border-red-100 bg-white text-red-600 hover:bg-red-50 rounded-[2rem] flex-col gap-1 transition-all active:scale-95 shadow-sm"
                      onClick={() => handleStatusChoice('declined')}
                    >
                      <XCircle className="h-6 w-6" />
                      <span className="font-black text-xs tracking-widest uppercase">ESTA VEZ PASO</span>
                    </Button>
                  </div>
                </div>
             )}

             {rsvpStep === 'player' && (
                <div className="space-y-4 animate-in slide-in-from-right-4 duration-300">
                   <div className="flex items-center gap-4 mb-2">
                     <Button variant="ghost" size="icon" className="rounded-full h-10 w-10 bg-white shadow-sm" onClick={() => setRsvpStep('status')}>
                       <ChevronLeft className="h-6 w-6 text-primary" />
                     </Button>
                     <div>
                       <h2 className="text-2xl font-black font-headline italic uppercase text-slate-900">BUSCA TU NOMBRE</h2>
                       <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Paso 2 de 3</p>
                     </div>
                   </div>

                   <div className="relative">
                      <Search className="absolute left-5 top-5 h-5 w-5 text-slate-300" />
                      <Input 
                        placeholder="Escribe tu apellido o apodo..." 
                        className="pl-12 h-16 bg-white rounded-2xl border-none shadow-xl focus-visible:ring-primary text-lg font-bold"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        autoFocus
                      />
                   </div>

                   <div className="grid grid-cols-1 gap-2 max-h-[45vh] overflow-y-auto pr-2 custom-scrollbar pb-10">
                      {filteredPlayers.length > 0 ? filteredPlayers.map((player) => (
                        <button
                          key={player.id}
                          onClick={() => handlePlayerSelect(player)}
                          className={cn(
                            "flex items-center justify-between p-4 bg-white rounded-2xl border-2 border-transparent transition-all active:scale-[0.98] shadow-sm hover:border-primary/20",
                            player.status !== 'pending' && "opacity-60 bg-slate-50 border-slate-100"
                          )}
                        >
                          <div className="flex items-center gap-4 text-left">
                             <Avatar className="h-12 w-12 border-2 border-slate-100 shadow-inner">
                               <AvatarImage src={player.photo_url} className="object-cover" />
                               <AvatarFallback className="bg-primary/5 text-primary font-black text-sm uppercase">{player.first_name[0]}</AvatarFallback>
                             </Avatar>
                             <div>
                               <p className="font-black text-sm leading-none uppercase">{player.first_name} {player.last_name}</p>
                               <p className="text-[10px] font-bold uppercase text-slate-400 tracking-widest mt-1.5">{player.position}</p>
                             </div>
                          </div>
                          {player.status === 'pending' ? <ChevronRight className="h-5 w-5 text-slate-300" /> : (
                            <Badge variant="outline" className="text-[8px] font-black border-slate-200">YA RESPONDIDÓ</Badge>
                          )}
                        </button>
                      )) : (
                        <div className="text-center py-10 opacity-40">
                           <Search className="h-10 w-10 mx-auto mb-2" />
                           <p className="font-black text-xs uppercase tracking-widest">No estás en la lista</p>
                        </div>
                      )}
                   </div>
                </div>
             )}

             {rsvpStep === 'note' && selectedPlayer && (
                <div className="space-y-6 animate-in slide-in-from-bottom-8 duration-400">
                  <div className="bg-white p-8 rounded-[2.5rem] shadow-2xl border-2 border-primary/5 space-y-8 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-6 opacity-5">
                       <Shield className="h-24 w-24 text-primary" />
                    </div>

                    <div className="flex items-center gap-5 border-b border-slate-50 pb-6">
                      <Avatar className="h-20 w-20 border-4 border-white shadow-2xl">
                        <AvatarImage src={selectedPlayer.photo_url} className="object-cover" />
                        <AvatarFallback className="bg-primary/5 text-primary font-black text-2xl uppercase">{selectedPlayer.first_name[0]}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <Badge className={cn("text-[9px] font-black uppercase mb-2 px-3", status === 'confirmed' ? "bg-green-600" : "bg-red-600")}>
                           {status === 'confirmed' ? 'VOY A JUGAR' : 'NO PUEDO IR'}
                        </Badge>
                        <p className="font-black text-2xl uppercase italic leading-none text-slate-900">{selectedPlayer.first_name}</p>
                        <p className="font-black text-2xl uppercase italic leading-none text-slate-900">{selectedPlayer.last_name}</p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <Label className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-2 px-1 tracking-[0.1em]">
                        <MessageSquare className="h-3 w-3 text-primary" /> Algún comentario (Opcional)
                      </Label>
                      <Textarea 
                        placeholder="Ej: Llego un poco tarde, voy lesionado..."
                        className="min-h-[120px] bg-slate-50 rounded-2xl border-none resize-none focus-visible:ring-primary shadow-inner p-5 text-slate-700 font-medium"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        disabled={isSubmitting}
                      />
                    </div>

                    <div className="flex flex-col gap-3">
                      <Button 
                        className="w-full h-16 font-black text-lg tracking-widest rounded-2xl shadow-xl shadow-primary/20 bg-primary hover:bg-primary/90 uppercase italic" 
                        onClick={handleConfirm}
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? <Loader2 className="h-6 w-6 animate-spin" /> : <>ENVIAR RESPUESTA <Send className="ml-2 h-5 w-5" /></>}
                      </Button>
                      <Button variant="ghost" className="text-[10px] font-black uppercase text-slate-400" onClick={() => setRsvpStep('player')} disabled={isSubmitting}>
                         VOLVER A LA LISTA
                      </Button>
                    </div>
                  </div>
                </div>
             )}
          </TabsContent>

          {/* TAB 2: LISTADO DE EQUIPO */}
          <TabsContent value="list" className="space-y-6 pt-4">
             <div className="grid grid-cols-3 gap-3">
                <div className="bg-white p-4 rounded-3xl text-center shadow-md border-b-4 border-green-600">
                   <p className="text-[9px] font-black uppercase text-green-600 tracking-tighter mb-1">Listos</p>
                   <p className="text-3xl font-black text-slate-900">{stats.confirmed}</p>
                </div>
                <div className="bg-white p-4 rounded-3xl text-center shadow-md border-b-4 border-red-500">
                   <p className="text-[9px] font-black uppercase text-red-500 tracking-tighter mb-1">No van</p>
                   <p className="text-3xl font-black text-slate-900">{stats.declined}</p>
                </div>
                <div className="bg-white p-4 rounded-3xl text-center shadow-md border-b-4 border-amber-500">
                   <p className="text-[9px] font-black uppercase text-amber-500 tracking-tighter mb-1">Duda</p>
                   <p className="text-3xl font-black text-slate-900">{stats.pending}</p>
                </div>
             </div>

             <div className="space-y-8 pb-10">
                {/* GRUPO: CONFIRMADOS */}
                <div className="space-y-3">
                   <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-green-600 flex items-center gap-2 px-2">
                      <CheckCircle2 className="h-4 w-4" /> JUGADORES CONFIRMADOS
                   </h3>
                   <div className="grid grid-cols-1 gap-2">
                      {players.filter(p => p.status === 'confirmed').length > 0 ? (
                        players.filter(p => p.status === 'confirmed').map(player => (
                           <div key={player.id} className="flex items-center justify-between p-4 bg-white rounded-2xl shadow-sm border border-slate-100">
                              <div className="flex items-center gap-4">
                                 <Avatar className="h-10 w-10 border shadow-sm">
                                    <AvatarImage src={player.photo_url} className="object-cover" />
                                    <AvatarFallback className="bg-green-50 text-green-600 text-[10px] font-black">{player.first_name[0]}</AvatarFallback>
                                 </Avatar>
                                 <div className="flex flex-col">
                                    <span className="font-black text-sm uppercase text-slate-800">{player.first_name} {player.last_name}</span>
                                    {player.note && <span className="text-[10px] text-slate-400 italic">"{player.note}"</span>}
                                 </div>
                              </div>
                              <Badge variant="secondary" className="text-[8px] font-black uppercase bg-slate-100 text-slate-500">{player.position}</Badge>
                           </div>
                        ))
                      ) : (
                        <p className="text-center py-6 text-xs font-bold text-slate-300 uppercase tracking-widest bg-white rounded-2xl border border-dashed">Nadie confirmado aún</p>
                      )}
                   </div>
                </div>

                {/* GRUPO: PENDIENTES */}
                {stats.pending > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2 px-2">
                        <Clock className="h-4 w-4" /> FALTAN POR RESPONDER
                    </h3>
                    <div className="grid grid-cols-2 gap-2 opacity-70">
                        {players.filter(p => p.status === 'pending').map(player => (
                          <div key={player.id} className="flex items-center gap-3 p-3 bg-white border border-slate-100 rounded-xl">
                              <Avatar className="h-6 w-6">
                                <AvatarImage src={player.photo_url} className="object-cover" />
                                <AvatarFallback className="text-[8px] font-black">{player.first_name[0]}</AvatarFallback>
                              </Avatar>
                              <span className="text-[10px] font-black uppercase truncate text-slate-600">{player.first_name}</span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {/* GRUPO: NO VAN */}
                {stats.declined > 0 && (
                   <div className="space-y-3">
                      <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-red-400 flex items-center gap-2 px-2">
                         <XCircle className="h-4 w-4" /> NO ASISTEN AL ENCUENTRO
                      </h3>
                      <div className="flex flex-wrap gap-2">
                         {players.filter(p => p.status === 'declined').map(player => (
                            <div key={player.id} className="bg-red-50 text-red-600 px-4 py-2 rounded-xl text-[9px] font-black uppercase border border-red-100 flex items-center gap-2">
                               <span className="opacity-40">{player.first_name} {player.last_name}</span>
                            </div>
                         ))}
                      </div>
                   </div>
                )}
             </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* FOOTER BRANDEADO */}
      <div className="fixed bottom-0 left-0 right-0 p-6 bg-white/80 backdrop-blur-xl border-t text-center z-20">
        <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.3em] flex items-center justify-center gap-2">
          POTENCIADO POR <span className="text-primary font-black italic tracking-tighter text-sm">SPORTIX</span>
        </p>
      </div>
    </div>
  );
}
