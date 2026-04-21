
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
  Users,
  ChevronLeft,
  Check,
  Send,
  Loader2,
  Trophy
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
  const params = useParams();
  const matchId = params?.id as string;
  const { toast } = useToast();
  
  // Memoize supabase client to avoid infinite loops in dependencies
  const supabase = useMemo(() => createClient(), []);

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
      const { data: matchData, error: matchError } = await supabase
        .from('matches')
        .select('*, rival:opponents(name, logo_url), team:teams(name, identity_color, logo_url), field:fields(name), league:leagues(name)')
        .eq('id', matchId)
        .single();

      if (matchError) throw matchError;

      if (matchData) {
        setMatch({
          id: matchData.id,
          team_name: matchData.team?.name || 'Tu Equipo',
          team_logo: matchData.team?.logo_url,
          team_color: matchData.team?.identity_color,
          rival_name: matchData.rival?.name || 'Rival',
          rival_logo: matchData.rival?.logo_url,
          date: matchData.date,
          field_name: matchData.field?.name,
          league_name: matchData.league?.name || 'TORNEO'
        });
      }

      const { data: callupsData, error: callupsError } = await supabase
        .from('match_callups')
        .select('*, players(*)')
        .eq('match_id', matchId);

      if (callupsError) throw callupsError;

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
      console.error("Error fetching RSVP data:", error);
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
        title: status === 'confirmed' ? "¡Confirmado!" : "Entendido",
        description: status === 'confirmed' ? "Tu asistencia ha sido registrada." : "Gracias por avisar.",
      });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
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
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 space-y-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="font-bold text-slate-500 uppercase text-[10px] tracking-widest">Cargando Convocatoria</p>
      </div>
    );
  }

  if (!match) {
    return (
      <div className="min-h-screen bg-muted/10 flex flex-col items-center justify-center p-6 text-center">
        <Shield className="h-12 w-12 text-muted-foreground/20 mb-4" />
        <h2 className="text-xl font-bold uppercase tracking-tight">Partido no encontrado</h2>
        <p className="text-sm text-muted-foreground mt-2">El enlace podría haber expirado o ser incorrecto.</p>
      </div>
    );
  }

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <Card className="max-w-sm w-full text-center p-8 space-y-8 shadow-2xl border-none rounded-[2.5rem] bg-white">
          <div className="mx-auto h-24 w-24 rounded-full bg-green-50 flex items-center justify-center shadow-inner">
            <CheckCircle2 className="h-12 w-12 text-green-600" />
          </div>
          <div className="space-y-2">
            <h2 className="text-3xl font-black uppercase italic tracking-tighter text-slate-900">¡RECIBIDO!</h2>
            <p className="text-slate-500 text-sm font-medium leading-relaxed">
              {status === 'confirmed' 
                ? 'Tu asistencia está confirmada. ¡Prepárate para dejarlo todo en la cancha!' 
                : 'Entendido. Se ha notificado al delegado que no asistirás.'}
            </p>
          </div>
          <div className="space-y-3">
            <Button 
              className="w-full gap-2 font-black uppercase text-[11px] h-14 rounded-2xl shadow-lg bg-primary" 
              onClick={() => { setActiveTab('list'); setIsSubmitted(false); }}
            >
              <Users className="h-4 w-4" /> Ver Plantilla Completa
            </Button>
            <Button variant="ghost" className="w-full text-slate-400 text-[10px] uppercase font-bold tracking-widest" onClick={resetFlow}>
              Modificar mi respuesta
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F1F5F9] pb-24 font-body">
      {/* HEADER DINÁMICO */}
      <div className="relative overflow-hidden bg-white pt-8 pb-14 px-6 rounded-b-[3rem] shadow-md border-b-4 border-primary/10">
        {/* Elemento decorativo de fondo */}
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-primary/5 rounded-full blur-3xl" />
        
        <div className="max-w-xl mx-auto space-y-8 relative z-10">
          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col items-center gap-3 flex-1">
              <div className="relative">
                <Avatar className="h-20 w-20 border-4 border-white shadow-xl rounded-3xl bg-white">
                  <AvatarImage src={match.team_logo} className="object-contain" />
                  <AvatarFallback className={cn("text-white font-black text-2xl", match.team_color || "bg-slate-800")}>
                    {match.team_name[0]}
                  </AvatarFallback>
                </Avatar>
                <div className="absolute -bottom-2 -right-2 bg-primary text-white p-1 rounded-lg shadow-lg border-2 border-white">
                  <Shield className="h-4 w-4" />
                </div>
              </div>
              <span className="text-[10px] font-black uppercase text-center text-slate-800 tracking-tighter truncate w-full">{match.team_name}</span>
            </div>
            
            <div className="flex flex-col items-center justify-center gap-1">
              <span className="text-xl font-black italic text-primary/20 tracking-tighter">VS</span>
              <div className="h-8 w-[2px] bg-slate-100" />
            </div>

            <div className="flex flex-col items-center gap-3 flex-1">
              <div className="relative">
                <Avatar className="h-20 w-20 border-4 border-white shadow-xl rounded-3xl bg-white">
                  <AvatarImage src={match.rival_logo} className="object-contain p-2" />
                  <AvatarFallback className="bg-slate-100 text-slate-400 font-black text-2xl">{match.rival_name[0]}</AvatarFallback>
                </Avatar>
                <div className="absolute -bottom-2 -left-2 bg-slate-200 text-slate-500 p-1 rounded-lg shadow-lg border-2 border-white">
                  <Trophy className="h-4 w-4" />
                </div>
              </div>
              <span className="text-[10px] font-black uppercase text-center text-slate-800 tracking-tighter truncate w-full">{match.rival_name}</span>
            </div>
          </div>

          <div className="text-center space-y-5">
            <div className="inline-block px-4 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary font-black text-[10px] uppercase tracking-widest italic">
               {match.league_name}
            </div>
            
            <h1 className="text-3xl font-black uppercase italic tracking-tighter text-slate-900 leading-none">
              PRÓXIMA <span className="text-primary">CITACIÓN</span>
            </h1>
            
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-slate-50/80 backdrop-blur-sm p-3 rounded-2xl border border-white shadow-sm flex flex-col items-center justify-center">
                <Calendar className="h-4 w-4 mb-1.5 text-primary" />
                <p className="text-[11px] font-black uppercase text-slate-900 leading-none">
                  {match.date ? format(new Date(match.date), "dd MMM", { locale: es }) : 'TBD'}
                </p>
              </div>
              <div className="bg-slate-50/80 backdrop-blur-sm p-3 rounded-2xl border border-white shadow-sm flex flex-col items-center justify-center">
                <Clock className="h-4 w-4 mb-1.5 text-primary" />
                <p className="text-[11px] font-black uppercase text-slate-900 leading-none">
                  {match.date ? format(new Date(match.date), "HH:mm") : 'TBD'}
                </p>
              </div>
              <div className="bg-slate-50/80 backdrop-blur-sm p-3 rounded-2xl border border-white shadow-sm flex flex-col items-center justify-center overflow-hidden">
                <MapPin className="h-4 w-4 mb-1.5 text-primary" />
                <p className="text-[11px] font-black uppercase text-slate-900 leading-none truncate w-full px-1 text-center">
                  {match.field_name || 'TBD'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-xl mx-auto px-4 -mt-7">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 h-14 bg-white/70 backdrop-blur-xl border-t border-x rounded-[1.5rem] p-1.5 shadow-2xl">
            <TabsTrigger value="confirm" className="rounded-2xl gap-2 font-black text-[11px] uppercase tracking-[0.1em] data-[state=active]:bg-primary data-[state=active]:text-white transition-all duration-300">
              CONFIRMAR
            </TabsTrigger>
            <TabsTrigger value="list" className="rounded-2xl gap-2 font-black text-[11px] uppercase tracking-[0.1em] data-[state=active]:bg-primary data-[state=active]:text-white transition-all duration-300">
              CONVOCADOS <Badge variant="secondary" className="ml-1 h-5 min-w-[20px] justify-center bg-white/20 text-current">{stats.confirmed}</Badge>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="confirm" className="space-y-6 pt-6">
            {rsvpStep === 'status' && (
              <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500">
                <div className="text-center px-4">
                  <p className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] italic">¿Cuentan con vos para este encuentro?</p>
                </div>
                <div className="grid grid-cols-1 gap-4">
                  <Button 
                    className="h-28 bg-green-600 hover:bg-green-700 text-white rounded-[2rem] flex-col gap-2 shadow-xl shadow-green-200/50 transition-all active:scale-95 border-b-4 border-green-800"
                    onClick={() => handleStatusChoice('confirmed')}
                  >
                    <CheckCircle2 className="h-9 w-9" />
                    <span className="font-black text-base uppercase italic tracking-widest">SÍ, VOY A JUGAR</span>
                  </Button>
                  
                  <Button 
                    variant="outline"
                    className="h-20 border-red-100 bg-white text-red-600 hover:bg-red-50 rounded-[2rem] flex-col gap-1 active:scale-95 shadow-lg shadow-slate-200/20"
                    onClick={() => handleStatusChoice('declined')}
                  >
                    <XCircle className="h-5 w-5" />
                    <span className="font-black text-[10px] uppercase tracking-[0.15em]">NO ASISTO ESTA VEZ</span>
                  </Button>
                </div>
              </div>
            )}

            {rsvpStep === 'player' && (
              <div className="space-y-5 animate-in slide-in-from-right-8 duration-400">
                <div className="flex items-center gap-4">
                  <Button variant="outline" size="icon" className="rounded-full h-10 w-10 bg-white border-slate-200" onClick={() => setRsvpStep('status')}>
                    <ChevronLeft className="h-5 w-5" />
                  </Button>
                  <h2 className="text-lg font-black uppercase italic text-slate-900 tracking-tighter">BUSCA TU NOMBRE</h2>
                </div>

                <div className="relative">
                  <Search className="absolute left-4 top-4 h-5 w-5 text-slate-400" />
                  <Input 
                    placeholder="Escribe tu apellido o nombre..." 
                    className="pl-12 h-14 bg-white rounded-[1.2rem] border-none shadow-xl text-base font-bold placeholder:text-slate-300 placeholder:font-normal"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    autoFocus
                  />
                </div>

                <div className="grid grid-cols-1 gap-2.5 max-h-[55vh] overflow-y-auto pb-20 pr-1 scrollbar-hide">
                  {filteredPlayers.length > 0 ? filteredPlayers.map((player) => (
                    <button
                      key={player.id}
                      onClick={() => handlePlayerSelect(player)}
                      disabled={player.status !== 'pending'}
                      className={cn(
                        "flex items-center justify-between p-4 bg-white rounded-2xl border border-transparent transition-all shadow-sm active:scale-[0.97]",
                        player.status !== 'pending' ? "opacity-40 grayscale bg-slate-50" : "hover:border-primary/20 hover:shadow-md"
                      )}
                    >
                      <div className="flex items-center gap-4">
                        <div className="relative">
                          <Avatar className="h-12 w-12 rounded-[1rem] border-2 border-slate-50 bg-white">
                            <AvatarImage src={player.photo_url} className="object-cover" />
                            <AvatarFallback className="bg-primary/5 text-primary font-black text-sm uppercase">{player.first_name[0]}</AvatarFallback>
                          </Avatar>
                          {player.status === 'confirmed' && (
                            <div className="absolute -top-1 -right-1 bg-green-500 text-white rounded-full p-0.5 border-2 border-white">
                              <Check className="h-2 w-2" />
                            </div>
                          )}
                        </div>
                        <div className="text-left">
                          <p className="font-black text-[13px] uppercase leading-none text-slate-800 tracking-tight">{player.first_name} {player.last_name}</p>
                          <p className="text-[10px] font-bold uppercase text-primary/60 mt-1.5 tracking-widest">{player.position}</p>
                        </div>
                      </div>
                      {player.status === 'pending' ? (
                        <div className="h-8 w-8 rounded-full bg-slate-50 flex items-center justify-center">
                          <ChevronRight className="h-4 w-4 text-slate-300" />
                        </div>
                      ) : (
                        <Badge className="bg-slate-100 text-slate-400 border-none font-black text-[8px] h-6 uppercase px-2">YA RESPONDIÓ</Badge>
                      )}
                    </button>
                  )) : (
                    <div className="text-center py-16 bg-white/50 rounded-[2rem] border-2 border-dashed">
                      <p className="text-[11px] font-black uppercase text-slate-400 tracking-[0.2em] italic">Jugador no encontrado</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {rsvpStep === 'note' && selectedPlayer && (
              <div className="animate-in slide-in-from-bottom-10 duration-500">
                <Card className="rounded-[2.5rem] border-none shadow-2xl overflow-hidden bg-white">
                  <div className="p-8 space-y-8">
                    <div className="flex items-center gap-5">
                      <Avatar className="h-20 w-20 border-4 border-slate-50 shadow-lg rounded-[1.5rem]">
                        <AvatarImage src={selectedPlayer.photo_url} className="object-cover" />
                        <AvatarFallback className="bg-primary/5 text-primary font-black text-xl">{selectedPlayer.first_name[0]}</AvatarFallback>
                      </Avatar>
                      <div className="space-y-1.5">
                        <Badge className={cn("text-[9px] font-black uppercase px-2 py-0.5 rounded-md italic tracking-widest", status === 'confirmed' ? "bg-green-600 shadow-md shadow-green-100" : "bg-red-600 shadow-md shadow-red-100")}>
                          {status === 'confirmed' ? 'ASISTENCIA' : 'NO ASISTENCIA'}
                        </Badge>
                        <p className="font-black text-xl uppercase italic text-slate-900 leading-none tracking-tighter">{selectedPlayer.first_name} {selectedPlayer.last_name}</p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <Label className="text-[10px] font-black uppercase text-slate-400 px-1 tracking-[0.2em] italic">Nota para el delegado (Opcional)</Label>
                      <Textarea 
                        placeholder="Ej: Llego un poco tarde / Me retiro temprano..."
                        className="min-h-[120px] bg-slate-50 rounded-2xl border-none resize-none p-5 text-sm font-medium focus-visible:ring-primary shadow-inner"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        disabled={isSubmitting}
                      />
                    </div>

                    <div className="space-y-4">
                      <Button 
                        className="w-full h-16 font-black text-sm tracking-[0.25em] rounded-2xl shadow-xl bg-primary hover:bg-primary/90 uppercase italic transition-all active:scale-95" 
                        onClick={handleConfirm}
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? <Loader2 className="h-6 w-6 animate-spin" /> : <>CONFIRMAR RESPUESTA <Send className="ml-3 h-5 w-5" /></>}
                      </Button>
                      <Button variant="ghost" className="w-full h-10 text-[10px] font-black uppercase text-slate-400 tracking-widest" onClick={() => setRsvpStep('player')} disabled={isSubmitting}>
                        Corregir Jugador
                      </Button>
                    </div>
                  </div>
                </Card>
              </div>
            )}
          </TabsContent>

          <TabsContent value="list" className="space-y-8 pt-6">
            {/* STATS RÁPIDOS */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-white p-4 rounded-[1.5rem] text-center shadow-md border-b-4 border-b-green-600">
                <p className="text-[9px] font-black uppercase text-green-600 mb-2 italic">Confirmados</p>
                <p className="text-3xl font-black text-slate-900 leading-none">{stats.confirmed}</p>
              </div>
              <div className="bg-white p-4 rounded-[1.5rem] text-center shadow-md border-b-4 border-b-red-500">
                <p className="text-[9px] font-black uppercase text-red-500 mb-2 italic">Bajas</p>
                <p className="text-3xl font-black text-slate-900 leading-none">{stats.declined}</p>
              </div>
              <div className="bg-white p-4 rounded-[1.5rem] text-center shadow-md border-b-4 border-b-slate-300">
                <p className="text-[9px] font-black uppercase text-slate-400 mb-2 italic">Pendientes</p>
                <p className="text-3xl font-black text-slate-900 leading-none">{stats.pending}</p>
              </div>
            </div>

            <div className="space-y-8 pb-12">
              <section className="space-y-4">
                <div className="flex items-center justify-between px-2">
                  <h3 className="text-[11px] font-black uppercase text-slate-900 tracking-[0.2em] flex items-center gap-2 italic">
                    <CheckCircle2 className="h-4 w-4 text-green-500" /> LISTOS PARA EL JUEGO
                  </h3>
                </div>
                <div className="grid gap-2.5">
                  {players.filter(p => p.status === 'confirmed').length > 0 ? (
                    players.filter(p => p.status === 'confirmed').map(player => (
                      <div key={player.id} className="flex items-center justify-between p-3.5 bg-white rounded-2xl border border-white shadow-sm hover:shadow-md transition-all">
                        <div className="flex items-center gap-4">
                          <Avatar className="h-10 w-10 rounded-xl border-2 border-slate-50 bg-slate-50">
                            <AvatarImage src={player.photo_url} className="object-cover" />
                            <AvatarFallback className="text-[10px] font-black uppercase text-primary bg-primary/5">{player.first_name[0]}</AvatarFallback>
                          </Avatar>
                          <div className="overflow-hidden">
                            <p className="font-bold text-[13px] uppercase text-slate-800 leading-none tracking-tight truncate max-w-[150px]">{player.first_name} {player.last_name}</p>
                            {player.note && (
                              <div className="flex items-center gap-1.5 mt-1.5 text-primary">
                                <Badge variant="secondary" className="bg-primary/5 text-[9px] font-bold border-none px-1.5 h-4 italic">"{player.note}"</Badge>
                              </div>
                            )}
                          </div>
                        </div>
                        <Badge variant="outline" className="text-[8px] font-black uppercase bg-slate-50/50 text-slate-400 border-slate-100 tracking-tighter">
                          {player.position}
                        </Badge>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12 bg-white/40 rounded-[2rem] border-2 border-dashed">
                       <p className="text-[11px] font-black uppercase text-slate-300 tracking-widest italic">Nadie ha confirmado aún</p>
                    </div>
                  )}
                </div>
              </section>

              {stats.pending > 0 && (
                <section className="space-y-4 opacity-70">
                  <h3 className="text-[11px] font-black uppercase text-slate-500 tracking-[0.2em] flex items-center gap-2 px-2 italic">
                    <Clock className="h-4 w-4 text-amber-500" /> JUGADORES EN DUDA
                  </h3>
                  <div className="flex flex-wrap gap-2 px-2">
                    {players.filter(p => p.status === 'pending').map(player => (
                      <div key={player.id} className="bg-white/80 border border-white rounded-xl px-3 py-2 text-[10px] font-black uppercase text-slate-500 shadow-sm italic">
                        {player.first_name}
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* FOOTER FIJO */}
      <div className="fixed bottom-0 left-0 right-0 p-5 bg-white/70 backdrop-blur-xl border-t border-white/20 text-center z-50">
        <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.4em] italic">
          Gestión Deportiva por <span className="text-primary not-italic">SPORTIX</span>
        </p>
      </div>
    </div>
  );
}
