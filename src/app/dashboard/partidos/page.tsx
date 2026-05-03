
"use client"

import { useState, useMemo, useEffect, useCallback } from 'react'
import { 
  CalendarDays, 
  MapPin, 
  Plus, 
  Filter, 
  Trophy, 
  Calendar as CalendarIcon, 
  Clock, 
  Sword, 
  PlusCircle, 
  Check, 
  LayoutList, 
  Edit3, 
  Users, 
  Share2, 
  ChevronRight, 
  UserCheck,
  Shield,
  Map,
  AlertCircle,
  CalendarCheck2,
  TrendingUp,
  Edit2,
  MoreVertical,
  Trash2,
  Settings2,
  Layout,
  Zap
} from 'lucide-react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  TooltipProvider,
} from "@/components/ui/tooltip"
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { useToast } from '@/hooks/use-toast'
import { format, addDays, isAfter, isBefore } from 'date-fns'
import { es } from 'date-fns/locale'
import { cn } from '@/lib/utils'
import { AttendanceDialog } from '@/components/attendance-dialog'
import { MatchResultDialog } from '@/components/match-result-dialog'
import { ConvocationMessageDialog } from '@/components/convocation-message-dialog'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { SearchSelect, type SearchSelectItem } from '@/components/search-select'
import { createClient } from '@/lib/supabase/client'
import { useUserSession } from '@/contexts/user-role-context'
import { Skeleton } from '@/components/ui/skeleton'
import Link from 'next/link'
import type { Field, League, Opponent, Match, MatchPlayerStats, Team } from '@/lib/types'

export default function PartidosPage() {
  const { toast } = useToast();
  const supabase = createClient();
  const { clubId } = useUserSession();

  const [selectedTeamFilter, setSelectedTeamFilter] = useState('all');
  const [matches, setMatches] = useState<Match[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [opponents, setOpponents] = useState<Opponent[]>([]);
  const [fields, setFields] = useState<Field[]>([]);
  const [leagues, setLeagues] = useState<League[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isAttendanceOpen, setIsAttendanceOpen] = useState(false);
  const [isResultOpen, setIsResultOpen] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [editingMatchData, setEditingMatchData] = useState<Match | null>(null);
  const [previewMsgData, setPreviewMsgData] = useState<{title: string, body: string} | null>(null);

  const [formRivalId, setFormRivalId] = useState<string>('');
  const [formMyTeamId, setFormMyTeamId] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    if (!clubId) return;
    setIsLoading(true);
    try {
      const [teamsRes, opponentsRes, fieldsRes, leaguesRes, matchesRes] = await Promise.all([
        supabase.from('teams').select('*').eq('club_id', clubId),
        supabase.from('opponents').select('*').eq('club_id', clubId).eq('enabled', true),
        supabase.from('fields').select('*').eq('club_id', clubId).eq('enabled', true),
        supabase.from('leagues').select('*').eq('club_id', clubId).eq('enabled', true),
        supabase.from('matches').select(`
          *,
          rival:opponents(name, logo_url),
          field:fields(name),
          league:leagues(name),
          team:teams(name, identity_color)
        `).eq('club_id', clubId).order('date', { ascending: true, nullsLast: true })
      ]);

      if (teamsRes.data) setTeams(teamsRes.data);
      if (opponentsRes.data) setOpponents(opponentsRes.data);
      if (fieldsRes.data) setFields(fieldsRes.data);
      if (leaguesRes.data) setLeagues(leaguesRes.data);
      
      if (matchesRes.data) {
        const formattedMatches = matchesRes.data.map((m: any) => ({
          ...m,
          rival_name: m.rival?.name,
          rival_logo: m.rival?.logo_url,
          field_name: m.field?.name,
          league_name: m.league?.name,
          team_name: m.team?.name,
          team_color: m.team?.identity_color,
          rsvp_confirmed: 0,
          rsvp_total: 25
        }));
        setMatches(formattedMatches);
      }
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error al cargar datos', description: error.message });
    } finally {
      setIsLoading(false);
    }
  }, [clubId, supabase, toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSaveMatch = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!clubId || isSubmitting) return;
    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const fieldId = formData.get('fieldId') as string;
    const leagueId = formData.get('leagueId') as string;
    const matchType = formData.get('type') as string;
    
    const rawDate = formData.get('date') as string;
    const rawTime = formData.get('time') as string;
    
    let matchDate = null;
    if (rawDate) {
      matchDate = rawTime ? `${rawDate}T${rawTime}:00` : `${rawDate}T00:00:00`;
    }

    const matchPayload = {
      team_id: formMyTeamId,
      rival_id: formRivalId,
      field_id: fieldId === 'none' || !fieldId ? null : fieldId,
      league_id: leagueId,
      date: matchDate,
      match_type: matchType,
      club_id: clubId,
    };

    try {
      if (editingMatchData) {
        const { error } = await supabase
          .from('matches')
          .update(matchPayload)
          .eq('id', editingMatchData.id);
        
        if (error) throw error;
        toast({ title: "Partido Actualizado", description: "Los cambios han sido guardados." });
      } else {
        const { error } = await supabase.from('matches').insert({ ...matchPayload, status: 'upcoming' });
        if (error) throw error;
        toast({ title: "Partido Programado", description: "El encuentro ha sido registrado exitosamente." });
      }

      setIsCreateOpen(false);
      setEditingMatchData(null);
      setFormRivalId('');
      setFormMyTeamId('');
      fetchData();
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error al guardar', description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditDialog = (match: Match) => {
    setEditingMatchData(match);
    setFormMyTeamId(match.team_id);
    setFormRivalId(match.rival_id);
    setIsCreateOpen(true);
  };

  const handleSaveResult = async (matchId: string, result: { goals_for: number, goals_against: number, is_walkover: boolean }, stats: MatchPlayerStats[]) => {
    try {
      // 1. Actualizar el partido
      const { error: matchError } = await supabase
        .from('matches')
        .update({ 
          status: 'played', 
          goals_for: result.goals_for, 
          goals_against: result.goals_against,
          is_walkover: result.is_walkover,
          win: result.goals_for > result.goals_against
        })
        .eq('id', matchId);

      if (matchError) throw matchError;

      // 2. Guardar estadísticas de jugadores (Upsert)
      if (stats.length > 0) {
        const { error: statsError } = await supabase
          .from('match_player_stats')
          .upsert(stats, { onConflict: 'match_id, player_id' });

        if (statsError) throw statsError;
      }

      toast({ title: "Ficha del Partido Guardada", description: "Los resultados y estadísticas individuales han sido registrados." });
      fetchData();
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error al guardar resultado', description: error.message });
    }
  };

  const filteredMatches = useMemo(() => 
    matches.filter(m => selectedTeamFilter === 'all' || m.team_id === selectedTeamFilter), 
    [matches, selectedTeamFilter]
  );

  const rivalOptions: SearchSelectItem[] = useMemo(() => 
    opponents.map(o => ({
      id: o.id,
      label: o.name,
      image: o.logo_url
    })), [opponents]);

  const upcomingMatchesSorted = useMemo(() => 
    filteredMatches.filter(m => m.status === 'upcoming'), 
    [filteredMatches]
  );

  const historyMatchesSorted = useMemo(() => 
    filteredMatches.filter(m => m.status === 'played').sort((a, b) => {
      if (!a.date) return 1;
      if (!b.date) return -1;
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    }), 
    [filteredMatches]
  );

  const groupedUpcoming = useMemo(() => {
    const now = new Date();
    const nextWeek = addDays(now, 7);
    const thisWeek = upcomingMatchesSorted.filter(m => m.date && isBefore(new Date(m.date), nextWeek));
    const later = upcomingMatchesSorted.filter(m => !m.date || isAfter(new Date(m.date), nextWeek));
    return { thisWeek, later };
  }, [upcomingMatchesSorted]);

  const handleOpenGroupPreview = (match: Match) => {
    const dateStr = match.date ? format(new Date(match.date), "eeee d 'de' MMMM", { locale: es }).toUpperCase() : "POR DEFINIR";
    const timeStr = match.date ? format(new Date(match.date), "HH:mm") : "--:--";
    const venueStr = match.field_name?.toUpperCase() || "POR DEFINIR";

    const text = `BUENAS TARDES 📣\n\nPRÓXIMA FECHA DE ${match.league_name} ⚽️🥅\n\nPARTIDO EL *${dateStr}*\n\nVS *${match.rival_name?.toUpperCase()}*\n\nCANCHA: *${venueStr}* 🏟️\nHORA: *${timeStr}* 🕣\n\nRESPONSABILIDAD Y COMPROMISO ✅\n\nFavor confirmar asistencia en la plataforma.`;
    setPreviewMsgData({ title: "WhatsApp Grupo", body: text });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-background/95 backdrop-blur-sm sticky top-[-1.5rem] z-20 pb-4 border-b">
        <div className="flex items-center gap-2">
          <Select value={selectedTeamFilter} onValueChange={setSelectedTeamFilter}>
            <SelectTrigger className="w-[200px] bg-white">
              <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
              <SelectValue placeholder="Filtrar por equipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los equipos</SelectItem>
              {teams.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
            </SelectContent>
          </Select>

          <Dialog open={isCreateOpen} onOpenChange={(open) => {
            setIsCreateOpen(open);
            if(!open) { setEditingMatchData(null); setFormRivalId(''); setFormMyTeamId(''); }
          }}>
            <DialogTrigger asChild>
              <Button className="bg-primary text-primary-foreground font-headline shadow-md">
                <Plus className="mr-2 h-4 w-4" /> Programar
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[550px] p-0 overflow-hidden">
              <DialogHeader className="p-6 bg-muted/30 border-b">
                <DialogTitle className="text-2xl font-headline flex items-center gap-2">
                   {editingMatchData ? <Edit2 className="h-6 w-6 text-primary" /> : <PlusCircle className="h-6 w-6 text-primary" />}
                   {editingMatchData ? "Editar Partido" : "Nuevo Partido"}
                </DialogTitle>
                <DialogDescription>Completa la ficha técnica para {editingMatchData ? "actualizar" : "programar"} el encuentro.</DialogDescription>
              </DialogHeader>
              
              <form onSubmit={handleSaveMatch} className="space-y-0">
                <div className="max-h-[70vh] overflow-y-auto px-6 py-6 space-y-8">
                  <div className="flex items-center justify-between gap-4 bg-primary/5 p-6 rounded-2xl border-2 border-dashed border-primary/20">
                    <div className="flex flex-col items-center gap-2 flex-1 overflow-hidden">
                      <Avatar className="h-16 w-16 border-2 border-white shadow-md">
                        <AvatarFallback className={cn("text-white font-black", teams.find(t => t.id === formMyTeamId)?.identity_color || "bg-slate-300")}>
                           <Shield className="h-8 w-8" />
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-[10px] font-black uppercase text-center truncate w-full">
                        {teams.find(t => t.id === formMyTeamId)?.name || "Tu Equipo"}
                      </span>
                    </div>
                    <div className="flex flex-col items-center">
                       <span className="text-2xl font-black text-primary/40 italic">VS</span>
                    </div>
                    <div className="flex flex-col items-center gap-2 flex-1 overflow-hidden">
                      <Avatar className="h-16 w-16 border-2 border-white shadow-md bg-white">
                        <AvatarImage src={opponents.find(o => o.id === formRivalId)?.logo_url} className="object-contain p-2" />
                        <AvatarFallback className="bg-slate-100 text-slate-400">
                           <Shield className="h-8 w-8" />
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-[10px] font-black uppercase text-center truncate w-full">
                        {opponents.find(o => o.id === formRivalId)?.name || "Rival"}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary flex items-center gap-2">
                       <Sword className="h-3 w-3" /> Configuración Deportiva
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-xs">Selecciona tu equipo *</Label>
                        <Select name="teamId" required value={formMyTeamId} onValueChange={setFormMyTeamId}>
                          <SelectTrigger className="h-11"><SelectValue placeholder="Elegir equipo" /></SelectTrigger>
                          <SelectContent>
                            {teams.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs">Club Rival *</Label>
                        <SearchSelect 
                          items={rivalOptions}
                          value={formRivalId}
                          onValueChange={setFormRivalId}
                          placeholder="Buscar o seleccionar rival..."
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs">Torneo / Liga *</Label>
                        <Select name="leagueId" required defaultValue={editingMatchData?.league_id}>
                          <SelectTrigger className="h-11"><SelectValue placeholder="Seleccionar liga" /></SelectTrigger>
                          <SelectContent>{leagues.map(l => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs">Tipo de Encuentro *</Label>
                        <Select name="type" required defaultValue={editingMatchData?.match_type || "Liga"}>
                          <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Liga">Liga Oficial</SelectItem>
                            <SelectItem value="Amistoso">Amistoso / Preparación</SelectItem>
                            <SelectItem value="Torneo">Copa / Eliminatoria</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                       <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary flex items-center gap-2">
                          <MapPin className="h-3 w-3" /> Logística del Campo
                       </h4>
                       <Badge variant="outline" className="text-[8px] font-black uppercase py-0 border-primary/20">Opcional</Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-xs">Fecha del Partido</Label>
                        <div className="relative">
                          <CalendarIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                          <Input 
                            name="date" 
                            type="date" 
                            className="pl-10 h-11" 
                            defaultValue={editingMatchData?.date ? editingMatchData.date.split('T')[0] : ''}
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs">Hora de Inicio</Label>
                        <div className="relative">
                          <Clock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                          <Input 
                            name="time" 
                            type="time" 
                            className="pl-10 h-11" 
                            defaultValue={editingMatchData?.date && editingMatchData.date.includes('T') ? editingMatchData.date.split('T')[1].substring(0, 5) : ''}
                          />
                        </div>
                      </div>
                      <div className="space-y-2 col-span-2">
                        <Label className="text-xs">Sede / Cancha</Label>
                        <Select name="fieldId" defaultValue={editingMatchData?.field_id || "none"}>
                          <SelectTrigger className="h-11">
                             <div className="flex items-center gap-2">
                               <Map className="h-4 w-4 text-muted-foreground" />
                               <SelectValue placeholder="Por definir..." />
                             </div>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Por definir</SelectItem>
                            {fields.map(f => <SelectItem key={f.id} value={f.id}>{f.name} - {f.city}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </div>

                <DialogFooter className="p-6 bg-muted/30 border-t">
                  <Button type="submit" className="w-full h-12 text-lg font-headline gap-2" disabled={isSubmitting}>
                    {isSubmitting ? "Guardando..." : <><Check className="h-5 w-5" /> {editingMatchData ? "Actualizar Partido" : "Guardar y Programar"}</>}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs defaultValue="upcoming" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-8 bg-muted/50 p-1 rounded-xl h-12">
          <TabsTrigger value="upcoming" className="rounded-lg data-[state=active]:shadow-md gap-2 font-bold">
            <CalendarCheck2 className="h-4 w-4" /> Próximos 
            <Badge variant="secondary" className="ml-1 h-5 px-1.5 min-w-[20px] justify-center">{upcomingMatchesSorted.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="history" className="rounded-lg data-[state=active]:shadow-md gap-2 font-bold">
            <Trophy className="h-4 w-4" /> Historial
            <Badge variant="secondary" className="ml-1 h-5 px-1.5 min-w-[20px] justify-center">{historyMatchesSorted.length}</Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming" className="space-y-8">
          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-48 w-full" />
              <Skeleton className="h-48 w-full" />
            </div>
          ) : (
            <>
              {groupedUpcoming.thisWeek.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary flex items-center gap-2 px-1">
                    <TrendingUp className="h-3 w-3" /> ESTA SEMANA
                  </h3>
                  <div className="grid gap-4">
                    {groupedUpcoming.thisWeek.map((match) => (
                      <Card key={match.id} className={cn(
                        "group overflow-hidden transition-all hover:shadow-xl border-l-8 relative", 
                        match.team_color?.replace('bg-', 'border-')
                      )}>
                        {/* Menú de Acciones Secundarias */}
                        <div className="absolute top-3 right-3 z-10">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full bg-white/50 backdrop-blur-sm shadow-sm">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuLabel>Gestión</DropdownMenuLabel>
                              <DropdownMenuItem onClick={() => openEditDialog(match)}>
                                <Edit2 className="mr-2 h-4 w-4" /> Editar Partido
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => { setSelectedMatch(match); setIsAttendanceOpen(true); }}>
                                <LayoutList className="mr-2 h-4 w-4" /> Control de Asistencia
                              </DropdownMenuItem>
                              <DropdownMenuItem asChild>
                                <Link href={`/dashboard/alineacion?matchId=${match.id}`}>
                                  <Layout className="mr-2 h-4 w-4" /> Armar Alineación
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="text-green-600" onClick={() => handleOpenGroupPreview(match)}>
                                <Share2 className="mr-2 h-4 w-4" /> WhatsApp Grupo
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>

                        <CardHeader className="pb-3 bg-muted/10">
                          <div className="flex items-center justify-between">
                             <Badge variant="outline" className="text-[10px] bg-white">{match.league_name}</Badge>
                             <div className="flex items-center gap-1.5 mr-8">
                                <MapPin className="h-3 w-3 text-muted-foreground" />
                                <span className="text-[10px] font-bold text-muted-foreground uppercase">{match.field_name || "Por definir"}</span>
                             </div>
                          </div>
                          <div className="flex items-center justify-between gap-4 mt-4 px-2">
                             <div className="flex flex-col items-center gap-2 flex-1 overflow-hidden">
                                <Avatar className="h-12 w-12 border-2 border-white shadow-sm bg-white">
                                  <AvatarFallback className={cn("text-white font-black text-xs", match.team_color)}>
                                    {match.team_name?.[0]}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="text-[10px] font-black uppercase text-center truncate w-full">{match.team_name}</span>
                             </div>
                             <div className="flex flex-col items-center"><span className="text-xl font-black text-primary/30 italic">VS</span></div>
                             <div className="flex flex-col items-center gap-2 flex-1 overflow-hidden">
                                <Avatar className="h-12 w-12 border-2 border-white shadow-sm bg-white">
                                  <AvatarImage src={match.rival_logo} className="object-contain p-1" />
                                  <AvatarFallback className="bg-slate-100 text-slate-400">{match.rival_name?.[0]}</AvatarFallback>
                                </Avatar>
                                <span className="text-[10px] font-black uppercase text-center truncate w-full">{match.rival_name}</span>
                             </div>
                          </div>
                        </CardHeader>
                        <CardContent className="pt-4 space-y-4">
                          <div className="flex items-center justify-between text-xs font-bold px-2">
                             <div className="flex items-center gap-2">
                                <CalendarIcon className="h-3.5 w-3.5 text-primary" />
                                <span className="capitalize">{match.date ? format(new Date(match.date), "eeee d 'de' MMM", { locale: es }) : "Fecha por definir"}</span>
                             </div>
                             <div className="flex items-center gap-2">
                                <Clock className="h-3.5 w-3.5 text-primary" />
                                <span>{match.date ? format(new Date(match.date), "HH:mm") + "hs" : "--:--"}</span>
                             </div>
                          </div>
                          
                          <div className="flex flex-col gap-2 pt-2">
                            <div className="flex gap-2">
                              <Button 
                                size="sm" 
                                variant="outline" 
                                className="flex-1 gap-2 h-10 border-primary/20 text-primary hover:bg-primary/5"
                                asChild
                              >
                                <Link href={`/dashboard/convocatorias?matchId=${match.id}`}>
                                  <Users className="h-4 w-4" /> Convocatoria
                                </Link>
                              </Button>
                              <Button 
                                size="sm" 
                                variant="outline" 
                                className="flex-1 gap-2 h-10 border-primary/20 text-primary hover:bg-primary/5"
                                asChild
                              >
                                <Link href={`/dashboard/confirmaciones?matchId=${match.id}`}>
                                  <UserCheck className="h-4 w-4" /> Confirmaciones
                                </Link>
                              </Button>
                              <Button 
                                size="sm" 
                                className="flex-1 gap-2 font-headline h-10 shadow-sm"
                                onClick={() => { setSelectedMatch(match); setIsResultOpen(true); }}
                              >
                                <Trophy className="h-4 w-4" /> Resultado
                              </Button>
                            </div>
                            <Button 
                              asChild
                              className="w-full gap-2 bg-amber-600 hover:bg-amber-700 text-white font-headline h-10"
                            >
                              <Link href={`/dashboard/gestion-partido-v2?matchId=${match.id}`}>
                                <Zap className="h-4 w-4" /> Nueva gestión de partido (V2)
                              </Link>
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {groupedUpcoming.later.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2 px-1">
                    <CalendarDays className="h-3 w-3" /> MÁS ADELANTE
                  </h3>
                  <div className="grid gap-3">
                    {groupedUpcoming.later.map((match) => (
                      <div key={match.id} className="flex items-center gap-4 p-4 rounded-xl border bg-white shadow-sm hover:shadow-md transition-shadow group relative">
                        <div className="flex flex-col items-center justify-center min-w-[50px] border-r pr-4">
                            <span className="text-[10px] font-black text-muted-foreground uppercase">{match.date ? format(new Date(match.date), "MMM", { locale: es }) : "TBD"}</span>
                            <span className="text-xl font-black text-primary">{match.date ? format(new Date(match.date), "dd") : "?"}</span>
                        </div>
                        <div className="flex-1 overflow-hidden text-left">
                            <div className="flex items-center gap-2 mb-1">
                              <Badge variant="outline" className="text-[8px] h-4 py-0 uppercase font-black tracking-tighter opacity-70">{match.league_name}</Badge>
                              <span className="text-[9px] font-bold text-muted-foreground uppercase">{match.field_name || "Sede por definir"}</span>
                            </div>
                            <p className="font-bold text-sm truncate">vs. {match.rival_name}</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-green-600" onClick={() => handleOpenGroupPreview(match)}>
                              <Share2 className="h-4 w-4" />
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem asChild>
                                   <Link href={`/dashboard/gestion-partido-v2?matchId=${match.id}`} className="text-amber-600 font-bold">
                                      <Zap className="mr-2 h-4 w-4" /> Gestión V2
                                   </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => openEditDialog(match)}>
                                  <Edit2 className="mr-2 h-4 w-4" /> Editar Datos
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                  <Link href={`/dashboard/convocatorias?matchId=${match.id}`}>
                                    <Users className="mr-2 h-4 w-4" /> Convocatoria
                                  </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                  <Link href={`/dashboard/confirmaciones?matchId=${match.id}`}>
                                    <UserCheck className="mr-2 h-4 w-4" /> Confirmaciones
                                  </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                  <Link href={`/dashboard/alineacion?matchId=${match.id}`}>
                                    <Layout className="mr-2 h-4 w-4" /> Alineación
                                  </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => { setSelectedMatch(match); setIsResultOpen(true); }}>
                                  <Trophy className="mr-2 h-4 w-4" /> Registrar Resultado
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <div className="space-y-3">
            {historyMatchesSorted.length > 0 ? (
              historyMatchesSorted.map((match) => (
                <div key={match.id} className="relative overflow-hidden p-4 rounded-xl bg-white border shadow-sm hover:shadow-md transition-all group">
                  <div className={cn(
                    "absolute top-0 left-0 w-1.5 h-full",
                    match.win ? "bg-green-600" : (match.goals_for === match.goals_against ? "bg-slate-400" : "bg-destructive")
                  )} />
                  
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      <div className="flex items-center gap-3 bg-slate-900 px-4 py-2 rounded-lg shadow-inner shrink-0">
                         <span className="text-xl font-black text-white tabular-nums">{match.goals_for}</span>
                         <span className="text-slate-500 font-bold opacity-30">:</span>
                         <span className="text-xl font-black text-white tabular-nums">{match.goals_against}</span>
                      </div>
                      
                      <div className="flex-1 overflow-hidden">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-black uppercase text-muted-foreground truncate">
                            {match.date ? format(new Date(match.date), "dd MMM, yyyy", { locale: es }) : "S/F"}
                          </span>
                          {match.is_walkover && <Badge className="bg-amber-600 text-[8px] h-4">W.O.</Badge>}
                        </div>
                        <p className="font-bold text-sm truncate">vs. {match.rival_name}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                       <Button 
                        variant="outline" 
                        size="sm" 
                        className="h-9 gap-2 font-headline hidden sm:flex border-primary/20 text-primary hover:bg-primary/5" 
                        onClick={() => { setSelectedMatch(match); setIsResultOpen(true); }}
                       >
                          <Trophy className="h-4 w-4" /> Ficha Técnica
                       </Button>
                       
                       <DropdownMenu>
                         <DropdownMenuTrigger asChild>
                           <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full">
                             <MoreVertical className="h-4 w-4" />
                           </Button>
                         </DropdownMenuTrigger>
                         <DropdownMenuContent align="end" className="w-48">
                           <DropdownMenuLabel>Opciones</DropdownMenuLabel>
                           <DropdownMenuItem asChild>
                             <Link href={`/dashboard/convocatorias?matchId=${match.id}`}>
                               <Users className="mr-2 h-4 w-4" /> Ver Convocatoria
                             </Link>
                           </DropdownMenuItem>
                           <DropdownMenuItem asChild>
                             <Link href={`/dashboard/confirmaciones?matchId=${match.id}`}>
                               <UserCheck className="mr-2 h-4 w-4" /> Ver Confirmaciones
                             </Link>
                           </DropdownMenuItem>
                           <DropdownMenuItem className="sm:hidden" onClick={() => { setSelectedMatch(match); setIsResultOpen(true); }}>
                             <Trophy className="mr-2 h-4 w-4" /> Ver Ficha Técnica
                           </DropdownMenuItem>
                           <DropdownMenuItem onClick={() => openEditDialog(match)}>
                             <Edit2 className="mr-2 h-4 w-4" /> Editar Detalles
                           </DropdownMenuItem>
                           <DropdownMenuSeparator />
                           <DropdownMenuItem onClick={() => { setSelectedMatch(match); setIsAttendanceOpen(true); }}>
                             <LayoutList className="mr-2 h-4 w-4" /> Ver Asistencia
                           </DropdownMenuItem>
                         </DropdownMenuContent>
                       </DropdownMenu>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-20 text-muted-foreground italic">No hay partidos jugados registrados.</div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      <AttendanceDialog isOpen={isAttendanceOpen} onClose={() => setIsAttendanceOpen(false)} match={selectedMatch} />
      <MatchResultDialog isOpen={isResultOpen} onClose={() => setIsResultOpen(false)} match={selectedMatch} onSave={handleSaveResult} />
      
      {previewMsgData && (
        <ConvocationMessageDialog 
          isOpen={!!previewMsgData}
          onClose={() => setPreviewMsgData(null)}
          initialMessage={previewMsgData.body}
          title={previewMsgData.title}
        />
      )}
    </div>
  );
}
