
"use client"

import { useState, useMemo, useEffect, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  ArrowLeft, 
  Share2, 
  Search, 
  Shield, 
  Calendar, 
  MapPin, 
  UserPlus,
  MoreHorizontal,
  MessageCircle,
  ChevronDown,
  Loader2,
  AlertCircle,
  ExternalLink
} from 'lucide-react'
import {
  Card,
  CardContent,
  CardHeader,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { ConvocationMessageDialog } from '@/components/convocation-message-dialog'

interface PlayerWithCallup {
  id: string;
  first_name: string;
  last_name: string;
  position: string;
  photo_url?: string;
  callup_id?: string;
  status: 'confirmed' | 'declined' | 'pending';
  note?: string;
}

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

export default function ConfirmacionesPage() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const matchId = searchParams.get('matchId');
  const supabase = createClient();

  const [match, setMatch] = useState<any>(null);
  const [players, setPlayers] = useState<PlayerWithCallup[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [previewMsg, setPreviewMsg] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!matchId) return;
    setIsLoading(true);
    try {
      // 1. Cargar el partido
      const { data: matchData } = await supabase
        .from('matches')
        .select('*, rival:opponents(name, logo_url), team:teams(name, identity_color), field:fields(name)')
        .eq('id', matchId)
        .single();
      
      setMatch(matchData);

      // 2. Cargar convocados (match_callups) unidos con jugadores
      const { data: callupsData } = await supabase
        .from('match_callups')
        .select('*, players(*)')
        .eq('match_id', matchId);

      if (callupsData) {
        const formatted = callupsData.map((c: any) => ({
          id: c.players.id,
          first_name: c.players.first_name,
          last_name: c.players.last_name,
          position: c.players.position,
          photo_url: c.players.photo_url,
          callup_id: c.id,
          status: c.status as any,
          note: c.note
        }));
        setPlayers(formatted);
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
    const total = players.length;
    const confirmed = players.filter(p => p.status === 'confirmed').length;
    const declined = players.filter(p => p.status === 'declined').length;
    const pending = players.filter(p => p.status === 'pending').length;
    const percent = total > 0 ? Math.round((confirmed / total) * 100) : 0;
    return { total, confirmed, declined, pending, percent };
  }, [players]);

  const filteredPlayers = useMemo(() => {
    return players
      .filter(p => 
        `${p.first_name} ${p.last_name}`.toLowerCase().includes(searchTerm.toLowerCase())
      )
      .sort((a, b) => getPositionWeight(a.position) - getPositionWeight(b.position));
  }, [players, searchTerm]);

  const updateStatus = async (playerId: string, status: 'confirmed' | 'declined' | 'pending') => {
    // Optimistic update
    setPlayers(prev => prev.map(p => p.id === playerId ? { ...p, status } : p));
    
    try {
      const { error } = await supabase
        .from('match_callups')
        .update({ status })
        .eq('match_id', matchId)
        .eq('player_id', playerId);

      if (error) throw error;
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error al actualizar', description: error.message });
      fetchData(); // Revert on error
    }
  };

  const generateReminder = () => {
    const pendings = players.filter(p => p.status === 'pending');
    if (pendings.length === 0) {
      toast({ title: "Sin pendientes", description: "Todos los convocados han respondido." });
      return;
    }
    const names = pendings.map(p => `• ${p.first_name}`).join('\n');
    const text = `⚠️ *RECORDATORIO DE ASISTENCIA* ⚠️\n\nFaltan *${pendings.length}* por confirmar para el partido vs *${match?.rival?.name}*.\n\n*Pendientes:*\n${names}\n\nPor favor confirmar en la plataforma. ⚽`;
    setPreviewMsg(text);
  };

  if (isLoading) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-muted-foreground font-medium animate-pulse">Cargando plantel...</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-20 px-4">
      {/* HEADER MINIMALISTA */}
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" asChild className="rounded-full gap-2">
            <Link href="/dashboard/partidos"><ArrowLeft className="h-4 w-4" /> Partidos</Link>
          </Button>
          <Button variant="outline" size="sm" asChild className="rounded-full gap-2 border-primary/20 text-primary">
            <Link href={`/rsvp/${matchId}`} target="_blank"><ExternalLink className="h-4 w-4" /> Ver Vista Jugador</Link>
          </Button>
        </div>
        <Button size="sm" onClick={generateReminder} className="gap-2 bg-green-600 hover:bg-green-700 text-white rounded-full h-9">
          <Share2 className="h-4 w-4" /> Recordatorio
        </Button>
      </div>

      <Card className="border-none shadow-sm overflow-hidden bg-white/50 backdrop-blur-sm">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex items-center gap-6 flex-1 w-full justify-center md:justify-start">
               <div className="text-center space-y-2">
                  <Avatar className="h-16 w-16 border shadow-sm mx-auto">
                    <AvatarFallback className={cn("text-white font-black", match?.team?.identity_color || "bg-slate-300")}>
                      <Shield className="h-8 w-8" />
                    </AvatarFallback>
                  </Avatar>
                  <p className="text-[10px] font-black uppercase text-muted-foreground max-w-[80px] truncate">{match?.team?.name}</p>
               </div>
               
               <div className="flex flex-col items-center gap-1">
                  <span className="text-xs font-black italic opacity-20">VS</span>
                  <div className="h-px w-8 bg-slate-200" />
               </div>

               <div className="text-center space-y-2">
                  <Avatar className="h-16 w-16 border shadow-sm bg-white mx-auto">
                    <AvatarImage src={match?.rival?.logo_url} className="object-contain p-2" />
                    <AvatarFallback className="bg-slate-50 text-slate-400"><Shield className="h-8 w-8" /></AvatarFallback>
                  </Avatar>
                  <p className="text-[10px] font-black uppercase text-muted-foreground max-w-[80px] truncate">{match?.rival?.name}</p>
               </div>
            </div>

            <div className="flex flex-col items-center md:items-end gap-3 min-w-[150px]">
               <div className="text-right">
                  <p className="text-[10px] font-black uppercase text-primary tracking-widest">Confirmación</p>
                  <p className="text-4xl font-black text-slate-900 leading-none">{stats.percent}%</p>
               </div>
               <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-primary transition-all duration-1000" style={{ width: `${stats.percent}%` }} />
               </div>
               <div className="flex gap-4 text-[10px] font-bold text-muted-foreground">
                  <span className="flex items-center gap-1"><div className="h-2 w-2 rounded-full bg-green-500" /> {stats.confirmed}</span>
                  <span className="flex items-center gap-1"><div className="h-2 w-2 rounded-full bg-amber-500" /> {stats.pending}</span>
                  <span className="flex items-center gap-1"><div className="h-2 w-2 rounded-full bg-red-500" /> {stats.declined}</span>
               </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* FILTROS Y BUSCADOR */}
      <div className="relative">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input 
          placeholder="Buscar convocado..." 
          className="pl-10 h-10 bg-white border-none shadow-sm rounded-xl"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* LISTA AGRUPADA */}
      <div className="space-y-8">
        {/* GRUPO: CONFIRMADOS */}
        {players.filter(p => p.status === 'confirmed').length > 0 && (
          <section className="space-y-3">
            <h3 className="text-[10px] font-black uppercase text-green-600 tracking-[0.2em] flex items-center gap-2 px-2">
              <CheckCircle2 className="h-3 w-3" /> ASISTENCIA CONFIRMADA
            </h3>
            <div className="grid gap-2">
              {filteredPlayers.filter(p => p.status === 'confirmed').map(p => (
                <PlayerRow key={p.id} player={p} onStatusChange={updateStatus} />
              ))}
            </div>
          </section>
        )}

        {/* GRUPO: PENDIENTES */}
        {players.filter(p => p.status === 'pending').length > 0 && (
          <section className="space-y-3">
            <h3 className="text-[10px] font-black uppercase text-amber-600 tracking-[0.2em] flex items-center gap-2 px-2">
              <Clock className="h-3 w-3" /> POR CONFIRMAR
            </h3>
            <div className="grid gap-2">
              {filteredPlayers.filter(p => p.status === 'pending').map(p => (
                <PlayerRow key={p.id} player={p} onStatusChange={updateStatus} />
              ))}
            </div>
          </section>
        )}

        {/* GRUPO: DECLINADOS */}
        {players.filter(p => p.status === 'declined').length > 0 && (
          <section className="space-y-3">
            <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] flex items-center gap-2 px-2">
              <XCircle className="h-3 w-3" /> NO ASISTEN
            </h3>
            <div className="grid gap-2">
              {filteredPlayers.filter(p => p.status === 'declined').map(p => (
                <PlayerRow key={p.id} player={p} onStatusChange={updateStatus} />
              ))}
            </div>
          </section>
        )}
      </div>

      {players.length === 0 && !isLoading && (
        <div className="text-center py-20 border-2 border-dashed rounded-3xl bg-white/50">
          <AlertCircle className="mx-auto h-12 w-12 text-muted-foreground/20 mb-4" />
          <p className="text-muted-foreground font-medium">No hay jugadores citados para este partido.</p>
          <Button variant="link" asChild className="mt-2">
            <Link href={`/dashboard/convocatorias?matchId=${matchId}`}>Ir a Convocatorias</Link>
          </Button>
        </div>
      )}

      {previewMsg && (
        <ConvocationMessageDialog 
          isOpen={!!previewMsg}
          onClose={() => setPreviewMsg(null)}
          initialMessage={previewMsg}
          title="Recordatorio WhatsApp"
        />
      )}
    </div>
  );
}

function PlayerRow({ player, onStatusChange }: { 
  player: PlayerWithCallup, 
  onStatusChange: (id: string, status: 'confirmed' | 'declined' | 'pending') => void 
}) {
  return (
    <div className={cn(
      "flex items-center justify-between p-3 bg-white rounded-2xl shadow-sm border border-transparent transition-all",
      player.status === 'pending' ? "border-slate-100 ring-1 ring-slate-100" : "opacity-95"
    )}>
      <div className="flex items-center gap-3 overflow-hidden">
        <Avatar className="h-10 w-10 border-2 border-slate-50 shadow-inner">
          <AvatarImage src={player.photo_url} className="object-cover" />
          <AvatarFallback className="bg-slate-100 text-slate-500 font-bold text-xs">
            {player.first_name[0]}
          </AvatarFallback>
        </Avatar>
        <div className="overflow-hidden">
          <p className="font-bold text-sm text-slate-900 truncate leading-tight">{player.first_name} {player.last_name}</p>
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">{player.position}</p>
        </div>
      </div>

      <div className="flex items-center gap-1 bg-slate-100/50 p-1.5 rounded-xl border border-slate-200/60">
        <Button 
          size="icon" 
          variant="ghost" 
          title="Asiste"
          onClick={() => onStatusChange(player.id, 'confirmed')}
          className={cn(
            "h-9 w-9 rounded-lg transition-all duration-300",
            player.status === 'confirmed' 
              ? "bg-green-600 text-white shadow-lg shadow-green-200 scale-105 hover:bg-green-700 hover:text-white" 
              : "text-slate-400 hover:text-green-600 hover:bg-green-50"
          )}
        >
          <CheckCircle2 className="h-5 w-5" />
        </Button>
        <Button 
          size="icon" 
          variant="ghost" 
          title="No va"
          onClick={() => onStatusChange(player.id, 'declined')}
          className={cn(
            "h-9 w-9 rounded-lg transition-all duration-300",
            player.status === 'declined' 
              ? "bg-red-600 text-white shadow-lg shadow-red-200 scale-105 hover:bg-red-700 hover:text-white" 
              : "text-slate-400 hover:text-red-600 hover:bg-red-50"
          )}
        >
          <XCircle className="h-5 w-5" />
        </Button>
        <Button 
          size="icon" 
          variant="ghost" 
          title="Pendiente"
          onClick={() => onStatusChange(player.id, 'pending')}
          className={cn(
            "h-9 w-9 rounded-lg transition-all duration-300",
            player.status === 'pending' 
              ? "bg-amber-500 text-white shadow-lg shadow-amber-200 scale-105 hover:bg-amber-600 hover:text-white" 
              : "text-slate-400 hover:text-amber-600 hover:bg-amber-50"
          )}
        >
          <Clock className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
