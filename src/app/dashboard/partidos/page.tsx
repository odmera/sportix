
"use client"

import { useState, useMemo } from 'react'
import { CalendarDays, MapPin, Plus, Filter, Trophy, Calendar as CalendarIcon, Clock, Sword, PlusCircle, Search, Check, ClipboardCheck, LayoutList, Edit3, Users, MessageCircle, Share2, ChevronRight, UserCheck } from 'lucide-react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { format, addDays } from 'date-fns'
import { es } from 'date-fns/locale'
import { cn } from '@/lib/utils'
import { AttendanceDialog } from '@/components/attendance-dialog'
import { MatchResultDialog } from '@/components/match-result-dialog'
import { ConvocationMessageDialog } from '@/components/convocation-message-dialog'
import Link from 'next/link'
import type { Field, League, Opponent, Match, MatchPlayerStats } from '@/lib/types'

const mockTeams = [
  { id: 't1', name: 'Real Amigos A', color: 'bg-red-500' },
  { id: 't2', name: 'Real Amigos B', color: 'bg-blue-500' },
  { id: 't3', name: 'Real Amigas', color: 'bg-pink-500' },
];

const initialFields: Field[] = [
  { id: 'f1', name: 'La Troja', city: 'Cali', location: 'Pance', club_id: '', enabled: true },
  { id: 'f2', name: 'Super Bowl', city: 'Cali', location: 'Av. Cañasgordas', club_id: '', enabled: true },
];

const initialLeagues: League[] = [
  { id: 'l1', name: 'Copa Trinches', season_year: '2024', tournament_status: 'En curso', club_id: '', enabled: true },
  { id: 'l2', name: 'LFA - Liga Amateur', season_year: '2024', tournament_status: 'En curso', club_id: '', enabled: true },
];

const initialOpponents: Opponent[] = [
  { id: 'o1', name: 'Galaty F.C.', club_id: '', enabled: true },
  { id: 'o2', name: 'Los Galácticos', club_id: '', enabled: true },
  { id: 'o3', name: 'Dep. Norte', club_id: '', enabled: true },
  { id: 'o4', name: 'Barrio Unido', club_id: '', enabled: true },
  { id: 'o5', name: 'Titanes F.C.', club_id: '', enabled: true },
];

const generateUpcomingMatches = (): Match[] => {
  const upcoming: Match[] = [];
  const baseDate = new Date();
  
  for (let i = 1; i <= 22; i++) {
    const rivalIndex = (i % 5);
    const rival = initialOpponents[rivalIndex];
    const teamIndex = (i % 3);
    const team = mockTeams[teamIndex];
    
    upcoming.push({
      id: `upcoming-${i}`,
      teamId: team.id,
      rivalId: rival.id,
      rivalName: rival.name,
      date: format(addDays(baseDate, i * 7), "yyyy-MM-dd'T'18:00:00"),
      fieldId: i % 2 === 0 ? 'f1' : 'f2',
      fieldName: i % 2 === 0 ? 'La Troja' : 'Super Bowl',
      leagueId: 'l1',
      leagueName: 'Copa Trinches',
      type: 'Liga',
      status: 'upcoming',
      club_id: ''
    });
  }
  return upcoming;
};

const initialMockMatches: Match[] = [
  ...generateUpcomingMatches(),
  { 
    id: 'm-hist-1', 
    teamId: 't1', 
    rivalId: 'o2', 
    rivalName: 'Los Galácticos', 
    date: '2024-05-18T10:00:00', 
    fieldId: 'f2', 
    fieldName: 'Super Bowl', 
    leagueId: 'l1', 
    leagueName: 'Copa Trinches', 
    type: 'Liga', 
    status: 'played', 
    goals_for: 8,
    goals_against: 2,
    result: '8 - 2',
    win: true,
    club_id: '',
    goalscorers: 'Barbas (3), Andrés (2), Óscar (1), Sebas (2)'
  },
];

export default function PartidosPage() {
  const { toast } = useToast();
  const [selectedTeam, setSelectedTeam] = useState('all');
  const [matches, setMatches] = useState<Match[]>(initialMockMatches);
  
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isAttendanceOpen, setIsAttendanceOpen] = useState(false);
  const [isResultOpen, setIsResultOpen] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [previewMsgData, setPreviewMsgData] = useState<{title: string, body: string} | null>(null);

  const [opponents] = useState<Opponent[]>(initialOpponents);
  const [fields] = useState<Field[]>(initialFields);
  const [leagues] = useState<League[]>(initialLeagues);

  const handleCreateMatch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const rivalId = formData.get('rivalId') as string;
    const rivalName = opponents.find(o => o.id === rivalId)?.name || 'Rival';
    
    const newMatch: Match = {
      id: Math.random().toString(36).substr(2, 9),
      teamId: formData.get('teamId') as string,
      rivalId,
      rivalName,
      date: `${formData.get('date')}T${formData.get('time')}:00`,
      fieldId: formData.get('fieldId') as string,
      fieldName: fields.find(f => f.id === formData.get('fieldId'))?.name,
      leagueId: formData.get('leagueId') as string,
      leagueName: leagues.find(l => l.id === formData.get('leagueId'))?.name,
      type: formData.get('type') as string,
      status: 'upcoming',
      club_id: ''
    };

    setMatches([newMatch, ...matches]);
    setIsCreateOpen(false);
    toast({ title: "Partido Programado", description: `Encuentro vs ${newMatch.rivalName} creado.` });
  };

  const handleSaveResult = (matchId: string, result: { goals_for: number, goals_against: number }, stats: MatchPlayerStats[]) => {
    setMatches(prev => prev.map(m => {
      if (m.id === matchId) {
        const isWin = result.goals_for > result.goals_against;
        const goalscorersStr = stats.filter(s => s.goals > 0).map(s => `Jugador (x${s.goals})`).join(', ');
        return { ...m, status: 'played', goals_for: result.goals_for, goals_against: result.goals_against, result: `${result.goals_for} - ${result.goals_against}`, win: isWin, goalscorers: goalscorersStr || 'Sin goles registrados' };
      }
      return m;
    }));
    toast({ title: "Resultado Guardado" });
  };

  const handleOpenGroupPreview = (match: Match) => {
    const text = `BUENAS TARDES 📣\n\nPRÓXIMA FECHA DE ${match.leagueName} ⚽️🥅\n\nPARTIDO EL *${format(new Date(match.date), "eeee d 'de' MMMM", { locale: es }).toUpperCase()}*\n\nVS *${match.rivalName?.toUpperCase()}*\n\nCANCHA: *${match.fieldName?.toUpperCase()}* 🏟️\nHORA: *${format(new Date(match.date), "HH:mm")}* 🕣\n\nRESPONSABILIDAD Y COMPROMISO ✅\n\nFavor confirmar asistencia en la plataforma.`;
    setPreviewMsgData({ title: "WhatsApp Grupo", body: text });
  };

  const filteredMatches = useMemo(() => matches.filter(m => selectedTeam === 'all' || m.teamId === selectedTeam), [matches, selectedTeam]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-background/95 backdrop-blur-sm sticky top-[-1.5rem] z-20 pb-4 border-b">
        <div className="flex items-center gap-2">
          <Select value={selectedTeam} onValueChange={setSelectedTeam}>
            <SelectTrigger className="w-[200px] bg-white">
              <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
              <SelectValue placeholder="Filtrar por equipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los equipos</SelectItem>
              {mockTeams.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
            </SelectContent>
          </Select>

          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary text-primary-foreground font-headline shadow-md">
                <Plus className="mr-2 h-4 w-4" /> Programar
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle className="text-2xl font-headline">Nuevo Partido</DialogTitle>
                <DialogDescription>Completa los detalles básicos del encuentro.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateMatch} className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2"><Label>Tu Equipo</Label><Select name="teamId" required><SelectTrigger><SelectValue placeholder="Elegir" /></SelectTrigger><SelectContent>{mockTeams.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent></Select></div>
                  <div className="space-y-2"><Label>Rival</Label><Select name="rivalId" required><SelectTrigger><SelectValue placeholder="Elegir" /></SelectTrigger><SelectContent>{opponents.map(o => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}</SelectContent></Select></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2"><Label>Fecha</Label><Input name="date" type="date" required /></div>
                  <div className="space-y-2"><Label>Hora</Label><Input name="time" type="time" required /></div>
                </div>
                <div className="space-y-2"><Label>Torneo / Liga</Label><Select name="leagueId" required><SelectTrigger><SelectValue placeholder="Seleccionar liga" /></SelectTrigger><SelectContent>{leagues.map(l => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}</SelectContent></Select></div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2"><Label>Cancha</Label><Select name="fieldId" required><SelectTrigger><SelectValue placeholder="Sede" /></SelectTrigger><SelectContent>{fields.map(f => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}</SelectContent></Select></div>
                  <div className="space-y-2"><Label>Tipo</Label><Select name="type" required defaultValue="Liga"><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Liga">Liga</SelectItem><SelectItem value="Amistoso">Amistoso</SelectItem><SelectItem value="Torneo">Torneo</SelectItem></SelectContent></Select></div>
                </div>
                <DialogFooter className="pt-4"><Button type="submit" className="w-full font-headline">Guardar Partido</Button></DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs defaultValue="upcoming" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-6">
          <TabsTrigger value="upcoming" className="flex items-center gap-2">Calendar Próximos <Badge variant="secondary" className="ml-1">{filteredMatches.filter(m => m.status === 'upcoming').length}</Badge></TabsTrigger>
          <TabsTrigger value="history" className="flex items-center gap-2">Trophy Historial <Badge variant="secondary" className="ml-1">{filteredMatches.filter(m => m.status === 'played').length}</Badge></TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming" className="space-y-4">
          <div className="grid gap-4">
            {filteredMatches.filter(m => m.status === 'upcoming').map((match) => {
              const team = mockTeams.find(t => t.id === match.teamId);
              return (
                <Card key={match.id} className={cn("border-l-4 transition-all hover:shadow-md", team?.color.replace('bg-', 'border-'))}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-[10px]">{team?.name}</Badge>
                        <Badge variant="outline" className="text-[10px]">{match.leagueName}</Badge>
                      </div>
                      <Badge className="bg-primary/10 text-primary text-[10px] uppercase font-black">PROGRAMADO</Badge>
                    </div>
                    <CardTitle className="text-xl mt-2 flex items-center gap-3 font-headline">vs. {match.rivalName} <Sword className="h-4 w-4 text-muted-foreground opacity-50" /></CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2"><CalendarIcon className="h-3.5 w-3.5 text-primary" />{format(new Date(match.date), "dd MMM, yyyy HH:mm", { locale: es })}hs</div>
                      <div className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 text-primary" />{match.fieldName}</div>
                    </div>
                    <div className="mt-6 flex flex-wrap gap-2">
                      <Button size="sm" variant="default" className="gap-2 font-headline" onClick={() => { setSelectedMatch(match); setIsResultOpen(true); }}><Trophy className="h-4 w-4" /> Resultados</Button>
                      <Button size="sm" variant="outline" className="gap-2" asChild>
                        <Link href="/dashboard/convocatorias">
                          <Users className="h-4 w-4" /> Preparar convocatoria
                        </Link>
                      </Button>
                      <Button size="sm" variant="outline" className="gap-2 text-primary border-primary/20 hover:bg-primary/5" asChild>
                        <Link href="/dashboard/confirmaciones">
                          <UserCheck className="h-4 w-4" /> Confirmaciones
                        </Link>
                      </Button>
                      <Button size="sm" variant="outline" className="gap-2" onClick={() => { setSelectedMatch(match); setIsAttendanceOpen(true); }}><LayoutList className="h-4 w-4" /> Asistencia</Button>
                      <Button size="sm" variant="outline" className="gap-2 border-green-600 text-green-600 hover:bg-green-50" onClick={() => handleOpenGroupPreview(match)}>
                        <Share2 className="h-4 w-4" /> WhatsApp Grupo
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <div className="space-y-4">
            {filteredMatches.filter(m => m.status === 'played').map((match) => (
              <div key={match.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-lg bg-card border shadow-sm hover:shadow-md transition-shadow gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                     <Badge variant="outline" className="text-[10px]">{mockTeams.find(t => t.id === match.teamId)?.name}</Badge>
                     <span className="text-[10px] uppercase font-bold text-muted-foreground">{format(new Date(match.date), "dd MMM, yyyy", { locale: es })} • {match.leagueName}</span>
                  </div>
                  <p className="font-bold text-lg font-headline">{match.rivalName}</p>
                  {match.goalscorers && <p className="text-xs text-muted-foreground italic mt-1 truncate">Goles: {match.goalscorers}</p>}
                </div>
                <div className="flex items-center gap-6">
                  <div className="flex flex-col items-center">
                    <div className="text-3xl font-black font-mono text-primary">{match.result}</div>
                    <Badge className={cn("px-3 py-0.5 text-[9px] mt-1", match.win ? "bg-green-600" : "bg-slate-500")}>{match.win ? "Victoria" : "Empate"}</Badge>
                  </div>
                  <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full" onClick={() => { setSelectedMatch(match); setIsResultOpen(true); }}><Edit3 className="h-4 w-4" /></Button>
                </div>
              </div>
            ))}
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
