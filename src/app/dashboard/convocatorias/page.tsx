
"use client"

import { useState, useMemo, useEffect, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { 
  Users, 
  Search, 
  MessageCircle, 
  Share2, 
  Copy, 
  Calendar, 
  MapPin, 
  Info, 
  Check, 
  ChevronRight, 
  ArrowLeft, 
  Lock, 
  Globe,
  Save,
  Loader2
} from 'lucide-react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import Link from 'next/link'
import { ConvocationMessageDialog } from '@/components/convocation-message-dialog'
import { createClient } from '@/lib/supabase/client'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import type { Player, Match, MatchCallup } from '@/lib/types'

// Helper para el orden táctico solicitado: Portero -> Defensas -> Laterales -> Volantes -> Extremos -> Delanteros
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

export default function ConvocatoriasPage() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const matchId = searchParams.get('matchId');
  const supabase = createClient();

  const [match, setMatch] = useState<Match | null>(null);
  const [allTeamPlayers, setAllTeamPlayers] = useState<Player[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [convocationType, setConvocationType] = useState<string>("open");
  const [previewData, setPreviewData] = useState<{title: string, body: string, phone?: string} | null>(null);
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    if (!matchId) return;
    setIsLoading(true);
    try {
      // 1. Cargar datos del partido
      const { data: matchData, error: matchError } = await supabase
        .from('matches')
        .select(`
          *,
          rival:opponents(name),
          field:fields(name),
          league:leagues(name),
          team:teams(name)
        `)
        .eq('id', matchId)
        .single();

      if (matchError) throw matchError;

      const formattedMatch = {
        ...matchData,
        rival_name: matchData.rival?.name,
        field_name: matchData.field?.name,
        league_name: matchData.league?.name,
        team_name: matchData.team?.name
      } as Match;
      setMatch(formattedMatch);

      // 2. Cargar jugadores del equipo
      const { data: playersData, error: playersError } = await supabase
        .from('players')
        .select('*')
        .eq('team_id', matchData.team_id)
        .eq('enabled', true)
        .order('first_name', { ascending: true });

      if (playersError) throw playersError;
      setAllTeamPlayers(playersData as Player[]);

      // 3. Cargar convocatorias existentes
      const { data: callupsData } = await supabase
        .from('match_callups')
        .select('player_id')
        .eq('match_id', matchId);

      if (callupsData) {
        setSelectedIds(callupsData.map(c => c.player_id));
        if (callupsData.length > 0) setConvocationType("closed");
      }

    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error al cargar', description: error.message });
    } finally {
      setIsLoading(false);
    }
  }, [matchId, supabase, toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredPlayers = useMemo(() => {
    const sorted = [...allTeamPlayers].sort((a, b) => {
      const weightA = getPositionWeight(a.position);
      const weightB = getPositionWeight(b.position);
      return weightA - weightB;
    });
    return sorted.filter(p => `${p.first_name} ${p.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [searchTerm, allTeamPlayers]);

  const selectedPlayersNames = useMemo(() => {
    return allTeamPlayers
      .filter(p => selectedIds.includes(p.id))
      .sort((a, b) => getPositionWeight(a.position) - getPositionWeight(b.position))
      .map(p => `${p.first_name} ${p.last_name}`);
  }, [selectedIds, allTeamPlayers]);

  const togglePlayer = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const selectAll = () => setSelectedIds(allTeamPlayers.map(p => p.id));
  const clearAll = () => setSelectedIds([]);

  const handleSaveCallups = async () => {
    if (!matchId || isSaving) return;
    setIsSubmitting(true);

    try {
      // 1. Eliminar convocatorias anteriores
      const { error: deleteError } = await supabase
        .from('match_callups')
        .delete()
        .eq('match_id', matchId);

      if (deleteError) throw deleteError;

      // 2. Insertar nuevas si es convocatoria cerrada
      if (selectedIds.length > 0) {
        const newCallups = selectedIds.map(pid => ({
          match_id: matchId,
          player_id: pid,
          status: 'pending'
        }));

        const { error: insertError } = await supabase
          .from('match_callups')
          .insert(newCallups);

        if (insertError) throw insertError;
      }

      toast({ title: "Cambios Guardados", description: "La lista de convocados ha sido actualizada." });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error al guardar', description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const generateIndividualMsg = (player: Player) => {
    if (!match) return;
    const dateStr = match.date ? format(new Date(match.date), "eeee d 'de' MMMM", { locale: es }) : "POR DEFINIR";
    const timeStr = match.date ? format(new Date(match.date), "HH:mm") : "--:--";
    const body = `Hola *${player.first_name}*, estás convocado para el partido vs *${match.rival_name}* el día *${dateStr}* a las *${timeStr}* en *${match.field_name || 'POR DEFINIR'}*. Por favor confirma tu asistencia. ⚽`;
    setPreviewData({ title: `Individual: ${player.first_name}`, body, phone: player.phone });
  };

  const generateGroupMsg = async () => {
    if (!match) return;
    
    // Primero guardamos los cambios antes de generar el mensaje
    await handleSaveCallups();

    const dateStr = match.date ? format(new Date(match.date), "eeee d 'de' MMMM", { locale: es }).toUpperCase() : "POR DEFINIR";
    const timeStr = match.date ? format(new Date(match.date), "HH:mm") : "--:--";
    
    let body = `BUENAS TARDES 📣\n\nPRÓXIMA FECHA DE ${match.league_name || 'TORNEO'} ⚽️🥅\n\nPARTIDO ESTE *${dateStr}*\n\n*${match.team_name?.toUpperCase()}* VS *${match.rival_name?.toUpperCase()}*\n\nCANCHA: *${(match.field_name || "POR DEFINIR").toUpperCase()}* 🏟️\nHORA: *${timeStr}* 🕣\n\n`;

    if (convocationType === "closed" && selectedPlayersNames.length > 0) {
      body += `*LISTA DE CONVOCADOS ✅:*\n`;
      selectedPlayersNames.forEach((name, index) => {
        body += `${index + 1}. ${name}\n`;
      });
      body += `\n`;
    }

    body += `RESPONSABILIDAD Y COMPROMISO ✅\n\nLlevar:\n- Medias blancas 🧦\n- Cuota del partido 💵\n- Canilleras 🛡️\n\nFavor confirmar asistencia en la plataforma o responder aquí.`;
    
    setPreviewData({ title: convocationType === 'open' ? "Convocatoria Abierta" : "Convocatoria Cerrada", body });
  };

  if (isLoading) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-muted-foreground font-medium animate-pulse">Cargando plantilla...</p>
      </div>
    );
  }

  if (!match) {
    return (
      <div className="text-center py-20">
         <h1 className="text-xl font-bold">Partido no encontrado</h1>
         <Button asChild className="mt-4"><Link href="/dashboard/partidos">Volver</Link></Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild className="rounded-full h-8 w-8">
          <Link href="/dashboard/partidos"><ArrowLeft className="h-4 w-4" /></Link>
        </Button>
        <h1 className="text-xl font-bold font-headline">Regresar a Partidos</h1>
      </div>

      {/* 1. HEADER DEL PARTIDO */}
      <Card className="border-t-4 border-t-primary shadow-lg overflow-hidden">
        <div className="bg-primary/5 p-4 border-b flex items-center justify-between">
          <Badge variant="outline" className="bg-white font-bold">{match.league_name}</Badge>
          <div className="flex items-center gap-2">
             <Badge className={cn("text-[10px] font-black uppercase", convocationType === 'open' ? "bg-green-600" : "bg-amber-600")}>
                {convocationType === 'open' ? <Globe className="h-2.5 w-2.5 mr-1 inline" /> : <Lock className="h-2.5 w-2.5 mr-1 inline" />}
                {convocationType === 'open' ? 'Abierta' : 'Cerrada'}
             </Badge>
          </div>
        </div>
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-4">
              <h2 className="text-3xl font-black font-headline tracking-tighter">
                {match.team_name} <span className="text-primary opacity-40">vs</span> {match.rival_name}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm font-medium text-muted-foreground">
                <div className="flex items-center gap-2"><Calendar className="h-4 w-4 text-primary" /> {match.date ? format(new Date(match.date), "eeee d 'de' MMMM", { locale: es }) : "Por definir"}</div>
                <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" /> {match.field_name || "Sede por definir"}</div>
                <div className="flex items-center gap-2"><ChevronRight className="h-4 w-4 text-primary" /> Hora: {match.date ? format(new Date(match.date), "HH:mm") : "--:--"}</div>
              </div>
            </div>
            <div className="flex flex-col items-center justify-center p-4 bg-muted/30 rounded-2xl border-2 border-dashed border-primary/20 min-w-[140px]">
              <p className="text-[10px] font-black uppercase text-muted-foreground mb-1">Citados</p>
              <div className="text-4xl font-black text-primary">
                {selectedIds.length} <span className="text-xl text-muted-foreground font-normal">/ {allTeamPlayers.length}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. CONFIGURACIÓN Y BUSCADOR */}
      <div className="space-y-4 sticky top-0 z-10 bg-background/95 backdrop-blur-sm py-2">
        <Tabs value={convocationType} onValueChange={setConvocationType} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="open" className="gap-2">
              <Globe className="h-3.5 w-3.5" /> Convocatoria Abierta
            </TabsTrigger>
            <TabsTrigger value="closed" className="gap-2">
              <Lock className="h-3.5 w-3.5" /> Convocatoria Cerrada
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Buscar jugador..." 
              className="pl-8 bg-white shadow-sm" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <Button variant="outline" size="sm" onClick={selectAll} className="flex-1 sm:flex-none text-[10px] font-bold h-8">TODOS</Button>
            <Button variant="outline" size="sm" onClick={clearAll} className="flex-1 sm:flex-none text-[10px] font-bold h-8">LIMPIAR</Button>
            <Button size="sm" onClick={handleSaveCallups} disabled={isSaving} className="flex-1 sm:flex-none text-[10px] font-bold h-8 gap-2 bg-slate-900 text-white">
              <Save className="h-3.5 w-3.5" /> {isSaving ? 'GUARDANDO...' : 'GUARDAR LISTA'}
            </Button>
            <Button size="sm" onClick={generateGroupMsg} disabled={isSaving || (convocationType === 'closed' && selectedIds.length === 0)} className="flex-1 sm:flex-none text-[10px] font-bold h-8 gap-2 bg-green-600 hover:bg-green-700 text-white">
              <Share2 className="h-3.5 w-3.5" /> WHATSAPP GRUPO
            </Button>
          </div>
        </div>
      </div>

      {/* 3. LISTA DE JUGADORES */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filteredPlayers.map((player) => {
          const isSelected = selectedIds.includes(player.id);
          return (
            <Card 
              key={player.id} 
              className={cn(
                "cursor-pointer transition-all duration-200 border-2",
                isSelected ? "border-primary bg-primary/5 shadow-md scale-[1.01]" : "border-transparent hover:border-muted"
              )}
              onClick={() => togglePlayer(player.id)}
            >
              <CardContent className="p-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className="relative">
                    <Avatar className="h-10 w-10 border-2 border-background shadow-sm">
                      <AvatarFallback className="bg-primary/10 text-primary font-black text-xs">
                        {player.first_name[0]}{player.last_name[0]}
                      </AvatarFallback>
                    </Avatar>
                    {isSelected && (
                      <div className="absolute -top-1 -right-1 bg-green-600 text-white rounded-full p-0.5 shadow-lg">
                        <Check className="h-2.5 w-2.5" />
                      </div>
                    )}
                  </div>
                  <div className="overflow-hidden text-left">
                    <p className="font-bold text-sm truncate leading-tight">{player.first_name} {player.last_name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="secondary" className="text-[8px] h-4 font-black uppercase px-1">{player.position}</Badge>
                      <span className="text-[10px] font-bold text-muted-foreground tracking-tighter">#{player.shirt_number || '--'}</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-1">
                  {isSelected && (
                    <Button 
                      size="icon" 
                      variant="ghost" 
                      className="h-8 w-8 text-green-600 hover:bg-green-50"
                      onClick={(e) => {
                        e.stopPropagation();
                        generateIndividualMsg(player);
                      }}
                    >
                      <MessageCircle className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {previewData && (
        <ConvocationMessageDialog 
          isOpen={!!previewData}
          onClose={() => setPreviewData(null)}
          initialMessage={previewData.body}
          title={previewData.title}
          phone={previewData.phone}
        />
      )}

      <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl flex items-start gap-3">
        <Info className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-800 space-y-1 text-left">
          <p className="font-bold">Modo Convocatoria:</p>
          <p>
            En modo <strong>Abierta</strong>, envías una citación general. 
            En modo <strong>Cerrada</strong>, el mensaje de WhatsApp listará automáticamente a los jugadores seleccionados arriba. 
            <strong> Importante:</strong> Al dar clic en "WhatsApp Grupo" los cambios se guardarán automáticamente en el sistema.
          </p>
        </div>
      </div>
    </div>
  );
}
