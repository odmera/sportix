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
      </div>
    );
  }

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <Card className="max-w-sm w-full text-center p-8 space-y-8 shadow-xl border-none rounded-[2rem]">
          <div className="mx-auto h-20 w-20 rounded-full bg-green-50 flex items-center justify-center">
            <CheckCircle2 className="h-10 w-10 text-green-600" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-black uppercase italic tracking-tighter">¡LISTO!</h2>
            <p className="text-slate-500 text-sm font-medium">
              {status === 'confirmed' 
                ? 'Tu asistencia está confirmada. ¡Nos vemos en la cancha!' 
                : 'Gracias por notificar. El delegado ya recibió tu respuesta.'}
            </p>
          </div>
          <Button variant="outline" className="w-full gap-2 font-bold uppercase text-[10px] h-12 rounded-xl" onClick={() => setActiveTab('list')}>
            <Users className="h-4 w-4" /> Ver Plantilla Completa
          </Button>
          <Button variant="link" className="w-full text-slate-400 text-[10px] uppercase font-bold" onClick={resetFlow}>
            Cambiar respuesta
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F1F5F9] pb-20">
      {/* HEADER: Logística e Información */}
      <div className="bg-white border-b pt-8 pb-12 px-6 rounded-b-[2.5rem] shadow-sm relative overflow-hidden">
        <div className="max-w-xl mx-auto space-y-6">
          <div className="flex items-center justify-between gap-6">
            <div className="flex flex-col items-center gap-2 flex-1">
              <Avatar className="h-16 w-16 border shadow-sm rounded-2xl bg-white">
                <AvatarImage src={match.team_logo} className="object-contain" />
                <AvatarFallback className={cn("text-white font-black text-xl", match.team_color || "bg-slate-800")}>
                  {match.team_name[0]}
                </AvatarFallback>
              </Avatar>
              <span className="text-[9px] font-black uppercase text-center opacity-60 truncate w-full">{match.team_name}</span>
            </div>
            <div className="text-xs font-black italic opacity-20">VS</div>
            <div className="flex flex-col items-center gap-2 flex-1">
              <Avatar className="h-16 w-16 border shadow-sm rounded-2xl bg-white">
                <AvatarImage src={match.rival_logo} className="object-contain p-2" />
                <AvatarFallback className="bg-slate-100 text-slate-400 font-black text-xl">{match.rival_name[0]}</AvatarFallback>
              </Avatar>
              <span className="text-[9px] font-black uppercase text-center opacity-60 truncate w-full">{match.rival_name}</span>
            </div>
          </div>

          <div className="text-center space-y-4">
            <div className="space-y-1">
              <Badge variant="secondary" className="bg-primary/5 text-primary border-primary/10 text-[9px] font-black uppercase tracking-widest px-3">
                {match.league_name}
              </Badge>
              <h1 className="text-2xl font-black uppercase italic tracking-tighter text-slate-900">PRÓXIMO ENCUENTRO</h1>
            </div>
            
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <Calendar className="h-3.5 w-3.5 mx-auto mb-1 text-primary/60" />
                <p className="text-[10px] font-black uppercase text-slate-900">{match.date ? format(new Date(match.date), "dd MMM", { locale: es }) : 'TBD'}</p>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <Clock className="h-3.5 w-3.5 mx-auto mb-1 text-primary/60" />
                <p className="text-[10px] font-black uppercase text-slate-900">{match.date ? format(new Date(match.date), "HH:mm") : 'TBD'}</p>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <MapPin className="h-3.5 w-3.5 mx-auto mb-1 text-primary/60" />
                <p className="text-[10px] font-black uppercase text-slate-900 truncate">{match.field_name || 'TBD'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-xl mx-auto px-4 -mt-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 h-12 bg-white/90 backdrop-blur-md border rounded-2xl p-1 shadow-lg">
            <TabsTrigger value="confirm" className="rounded-xl gap-2 font-black text-[10px] uppercase tracking-widest data-[state=active]:bg-primary data-[state=active]:text-white">
              CONFIRMAR
            </TabsTrigger>
            <TabsTrigger value="list" className="rounded-xl gap-2 font-black text-[10px] uppercase tracking-widest data-[state=active]:bg-primary data-[state=active]:text-white">
              EQUIPO ({stats.confirmed})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="confirm" className="space-y-6 pt-4">
            {rsvpStep === 'status' && (
              <div className="space-y-6 animate-in fade-in zoom-in-95 duration-400">
                <div className="text-center">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">¿Cuentan con vos?</p>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  <Button 
                    className="h-24 bg-green-600 hover:bg-green-700 text-white rounded-2xl flex-col gap-2 shadow-lg transition-transform active:scale-[0.98]"
                    onClick={() => handleStatusChoice('confirmed')}
                  >
                    <CheckCircle2 className="h-8 w-8" />
                    <span className="font-black text-sm uppercase italic tracking-wider">SÍ, ASISTO AL PARTIDO</span>
                  </Button>
                  <Button 
                    variant="outline"
                    className="h-20 border-red-100 bg-white text-red-600 hover:bg-red-50 rounded-2xl flex-col gap-1 active:scale-[0.98]"
                    onClick={() => handleStatusChoice('declined')}
                  >
                    <XCircle className="h-5 w-5" />
                    <span className="font-black text-[10px] uppercase tracking-widest">NO PUEDO IR ESTA VEZ</span>
                  </Button>
                </div>
              </div>
            )}

            {rsvpStep === 'player' && (
              <div className="space-y-4 animate-in slide-in-from-right-4 duration-300">
                <div className="flex items-center gap-3">
                  <Button variant="ghost" size="icon" className="rounded-full h-8 w-8 bg-white" onClick={() => setRsvpStep('status')}>
                    <ChevronLeft className="h-5 w-5" />
                  </Button>
                  <h2 className="text-sm font-black uppercase italic text-slate-900">ELIGE TU NOMBRE</h2>
                </div>

                <div className="relative">
                  <Search className="absolute left-4 top-4 h-4 w-4 text-slate-300" />
                  <Input 
                    placeholder="Escribe para buscar..." 
                    className="pl-10 h-12 bg-white rounded-xl border-none shadow-md text-sm font-bold"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    autoFocus
                  />
                </div>

                <div className="grid grid-cols-1 gap-2 max-h-[50vh] overflow-y-auto pb-10 pr-1">
                  {filteredPlayers.length > 0 ? filteredPlayers.map((player) => (
                    <button
                      key={player.id}
                      onClick={() => handlePlayerSelect(player)}
                      disabled={player.status !== 'pending'}
                      className={cn(
                        "flex items-center justify-between p-3.5 bg-white rounded-xl border border-transparent transition-all shadow-sm active:scale-[0.98]",
                        player.status !== 'pending' && "opacity-40 grayscale"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10 rounded-lg border bg-slate-50">
                          <AvatarImage src={player.photo_url} className="object-cover" />
                          <AvatarFallback className="bg-primary/5 text-primary font-black text-xs uppercase">{player.first_name[0]}</AvatarFallback>
                        </Avatar>
                        <div className="text-left">
                          <p className="font-black text-[11px] uppercase leading-none text-slate-800">{player.first_name} {player.last_name}</p>
                          <p className="text-[9px] font-bold uppercase text-slate-400 mt-1">{player.position}</p>
                        </div>
                      </div>
                      {player.status === 'pending' ? <ChevronRight className="h-4 w-4 text-slate-300" /> : <Check className="h-4 w-4 text-green-600" />}
                    </button>
                  )) : (
                    <p className="text-center py-10 text-[10px] font-black uppercase text-slate-300 tracking-widest">No estás en la lista</p>
                  )}
                </div>
              </div>
            )}

            {rsvpStep === 'note' && selectedPlayer && (
              <div className="animate-in slide-in-from-bottom-6 duration-400">
                <Card className="rounded-[2rem] border-none shadow-xl overflow-hidden">
                  <div className="p-8 space-y-6">
                    <div className="flex items-center gap-4">
                      <Avatar className="h-16 w-16 border-2 shadow-sm">
                        <AvatarImage src={selectedPlayer.photo_url} />
                        <AvatarFallback className="bg-primary/5 text-primary font-black">{selectedPlayer.first_name[0]}</AvatarFallback>
                      </Avatar>
                      <div>
                        <Badge className={cn("text-[8px] font-black uppercase mb-1", status === 'confirmed' ? "bg-green-600" : "bg-red-600")}>
                          {status === 'confirmed' ? 'VAS A JUGAR' : 'NO ASISTES'}
                        </Badge>
                        <p className="font-black text-lg uppercase italic text-slate-900 leading-none">{selectedPlayer.first_name} {selectedPlayer.last_name}</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-[9px] font-black uppercase text-slate-400 px-1 tracking-widest">Comentario (Opcional)</Label>
                      <Textarea 
                        placeholder="Ej: Llego un poco tarde..."
                        className="min-h-[100px] bg-slate-50 rounded-xl border-none resize-none p-4 text-xs font-medium"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        disabled={isSubmitting}
                      />
                    </div>

                    <Button 
                      className="w-full h-14 font-black text-xs tracking-[0.2em] rounded-xl shadow-lg bg-primary hover:bg-primary/90 uppercase italic" 
                      onClick={handleConfirm}
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <>ENVIAR RESPUESTA <Send className="ml-2 h-4 w-4" /></>}
                    </Button>
                    <Button variant="ghost" className="w-full text-[9px] font-black uppercase text-slate-400" onClick={() => setRsvpStep('player')} disabled={isSubmitting}>
                      CAMBIAR JUGADOR
                    </Button>
                  </div>
                </Card>
              </div>
            )}
          </TabsContent>

          <TabsContent value="list" className="space-y-6 pt-4">
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-white p-3 rounded-2xl text-center shadow-sm border">
                <p className="text-[8px] font-black uppercase text-green-600 mb-1">Listos</p>
                <p className="text-xl font-black">{stats.confirmed}</p>
              </div>
              <div className="bg-white p-3 rounded-2xl text-center shadow-sm border">
                <p className="text-[8px] font-black uppercase text-red-500 mb-1">No van</p>
                <p className="text-xl font-black">{stats.declined}</p>
              </div>
              <div className="bg-white p-3 rounded-2xl text-center shadow-sm border">
                <p className="text-[8px] font-black uppercase text-slate-400 mb-1">Duda</p>
                <p className="text-xl font-black">{stats.pending}</p>
              </div>
            </div>

            <div className="space-y-6 pb-10">
              <section className="space-y-2">
                <h3 className="text-[9px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2 px-2">
                  <CheckCircle2 className="h-3 w-3 text-green-500" /> JUGADORES CONFIRMADOS
                </h3>
                <div className="grid gap-2">
                  {players.filter(p => p.status === 'confirmed').length > 0 ? (
                    players.filter(p => p.status === 'confirmed').map(player => (
                      <div key={player.id} className="flex items-center justify-between p-3 bg-white rounded-xl border border-slate-100 shadow-sm">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8 rounded-lg border">
                            <AvatarImage src={player.photo_url} />
                            <AvatarFallback className="text-[9px] font-black uppercase">{player.first_name[0]}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-bold text-xs uppercase text-slate-800">{player.first_name} {player.last_name}</p>
                            {player.note && <p className="text-[9px] text-slate-400 italic">"{player.note}"</p>}
                          </div>
                        </div>
                        <Badge variant="secondary" className="text-[7px] font-black uppercase bg-slate-50 text-slate-400">{player.position}</Badge>
                      </div>
                    ))
                  ) : (
                    <p className="text-center py-6 text-[10px] font-bold text-slate-300 uppercase tracking-widest bg-white rounded-xl border border-dashed">Nadie confirmado aún</p>
                  )}
                </div>
              </section>

              {stats.pending > 0 && (
                <section className="space-y-2 opacity-60">
                  <h3 className="text-[9px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2 px-2">
                    <Clock className="h-3 w-3" /> PENDIENTES
                  </h3>
                  <div className="flex flex-wrap gap-2 px-2">
                    {players.filter(p => p.status === 'pending').map(player => (
                      <div key={player.id} className="bg-white border rounded-lg px-2.5 py-1.5 text-[9px] font-bold uppercase text-slate-500">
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

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/80 backdrop-blur-md border-t text-center">
        <p className="text-[8px] font-black uppercase text-slate-400 tracking-[0.4em]">
          Powered by <span className="text-primary italic">SPORTIX</span>
        </p>
      </div>
    </div>
  );
}
