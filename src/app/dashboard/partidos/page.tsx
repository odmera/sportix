
"use client"

import { useState, useMemo } from 'react'
import { CalendarDays, MapPin, Plus, Filter, Trophy, Calendar as CalendarIcon, Clock, Sword, PlusCircle, Search, Check, ClipboardCheck } from 'lucide-react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { cn } from '@/lib/utils'
import { ScrollArea } from '@/components/ui/scroll-area'
import { AttendanceDialog } from '@/components/attendance-dialog'
import type { Field, League, Opponent, Match } from '@/lib/types'

const mockTeams = [
  { id: 't1', name: 'Real Amigos A', color: 'bg-red-500' },
  { id: 't2', name: 'Real Amigos B', color: 'bg-blue-500' },
  { id: 't3', name: 'Real Amigas', color: 'bg-pink-500' },
];

const initialFields: Field[] = [
  { id: 'f1', name: 'La Troja', city: 'Cali', location: 'Pance' },
  { id: 'f2', name: 'Super Bowl', city: 'Cali', location: 'Av. Cañasgordas' },
  { id: 'f3', name: 'Estadio Jamundí', city: 'Jamundí', location: 'Centro' },
  { id: 'f4', name: 'El Dorado', city: 'Cali', location: 'Sur' },
];

const initialLeagues: League[] = [
  { id: 'l1', name: 'Copa Trinches' },
  { id: 'l2', name: 'LFA - Liga Fútbol Amateur' },
  { id: 'l3', name: 'Liga Premier' },
  { id: 'l4', name: 'Amistoso' },
];

const initialOpponents: Opponent[] = [
  { id: 'o1', name: 'Galaty F.C.' },
  { id: 'o2', name: 'Ciudad Modelo' },
  { id: 'o3', name: 'Talen F.C.' },
  { id: 'o4', name: 'Los Galácticos' },
  { id: 'o5', name: 'Dep. Cali Amateur' },
  { id: 'o6', name: 'America Libre' },
  { id: 'o7', name: 'Barrio Unido' },
  { id: 'o8', name: 'Inter de Pance' },
];

const initialMockMatches: Match[] = [
  { id: 'm1', teamId: 't1', rivalId: 'o1', rivalName: 'Galaty F.C.', date: '2024-05-25T18:00:00', fieldId: 'f1', fieldName: 'La Troja', leagueId: 'l1', leagueName: 'Copa Trinches', type: 'Liga Amateur', status: 'upcoming', club_id: '' },
];

export default function PartidosPage() {
  const { toast } = useToast();
  const [selectedTeam, setSelectedTeam] = useState('all');
  const [matches, setMatches] = useState<Match[]>(initialMockMatches);
  const [fields, setFields] = useState<Field[]>(initialFields);
  const [leagues, setLeagues] = useState<League[]>(initialLeagues);
  const [opponents, setOpponents] = useState<Opponent[]>(initialOpponents);
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isAttendanceOpen, setIsAttendanceOpen] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);

  const [newFieldName, setNewFieldName] = useState('');
  const [newLeagueName, setNewLeagueName] = useState('');
  const [newOpponentName, setNewOpponentName] = useState('');

  const [rivalSearch, setRivalSearch] = useState('');
  const [selectedRivalId, setSelectedRivalId] = useState<string>('');
  const [isRivalPopoverOpen, setIsRivalPopoverOpen] = useState(false);

  const filteredOpponents = useMemo(() => {
    return opponents.filter(o => 
      o.name.toLowerCase().includes(rivalSearch.toLowerCase())
    );
  }, [opponents, rivalSearch]);

  const handleCreateMatch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    if (!selectedRivalId) {
      toast({ variant: "destructive", title: "Falta Rival", description: "Debes seleccionar un equipo contrincante." });
      return;
    }

    const fieldId = formData.get('fieldId') as string;
    const leagueId = formData.get('leagueId') as string;

    const rival = opponents.find(o => o.id === selectedRivalId)?.name || 'Rival Desconocido';
    const field = fields.find(f => f.id === fieldId)?.name || 'Campo Desconocido';
    const league = leagues.find(l => l.id === leagueId)?.name || 'Torneo Desconocido';

    const newMatch: Match = {
      id: Math.random().toString(36).substr(2, 9),
      teamId: formData.get('teamId') as string,
      rivalId: selectedRivalId,
      rivalName: rival,
      date: `${formData.get('date')}T${formData.get('time')}:00`,
      fieldId,
      fieldName: field,
      leagueId,
      leagueName: league,
      type: league,
      status: 'upcoming',
      club_id: ''
    };

    setMatches([newMatch, ...matches]);
    setIsDialogOpen(false);
    setSelectedRivalId('');
    setRivalSearch('');
    
    toast({
      title: "Partido Programado",
      description: `Encuentro contra ${newMatch.rivalName} ha sido registrado.`,
    });
  };

  const addNewOpponent = () => {
    if (!newOpponentName) return;
    const newItem = { id: `new-o-${Date.now()}`, name: newOpponentName };
    setOpponents([...opponents, newItem]);
    setSelectedRivalId(newItem.id);
    setNewOpponentName('');
    toast({ title: "Rival Creado", description: `"${newItem.name}" añadido y seleccionado.` });
  };

  const addNewField = () => {
    if (!newFieldName) return;
    const newItem = { id: `new-f-${Date.now()}`, name: newFieldName, city: 'Cali', location: 'Por definir' };
    setFields([...fields, newItem]);
    setNewFieldName('');
    toast({ title: "Cancha Creada", description: `"${newItem.name}" añadida a la lista.` });
  };

  const addNewLeague = () => {
    if (!newLeagueName) return;
    const newItem = { id: `new-l-${Date.now()}`, name: newLeagueName };
    setLeagues([...leagues, newItem]);
    setNewLeagueName('');
    toast({ title: "Liga Creada", description: `"${newItem.name}" añadida a la lista.` });
  };

  const openAttendance = (match: Match) => {
    setSelectedMatch(match);
    setIsAttendanceOpen(true);
  };

  const filteredMatches = matches.filter(m => selectedTeam === 'all' || m.teamId === selectedTeam);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-2">
          <Select value={selectedTeam} onValueChange={setSelectedTeam}>
            <SelectTrigger className="w-[200px] bg-white">
              <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
              <SelectValue placeholder="Filtrar por equipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los equipos</SelectItem>
              {mockTeams.map(t => (
                <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary text-primary-foreground">
                <Plus className="mr-2 h-4 w-4" /> Programar Partido
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-2xl font-headline">Nuevo Encuentro</DialogTitle>
                <DialogDescription>
                  Agenda los detalles del próximo partido. Busca al rival o créalo si es nuevo.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateMatch} className="space-y-6 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Equipo Local</Label>
                    <Select name="teamId" required defaultValue={selectedTeam !== 'all' ? selectedTeam : undefined}>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccionar" />
                      </SelectTrigger>
                      <SelectContent>
                        {mockTeams.map(t => (
                          <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Torneo / Liga</Label>
                    <div className="flex gap-2">
                      <Select name="leagueId" required>
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder="Ej: Copa Trinches" />
                        </SelectTrigger>
                        <SelectContent>
                          {leagues.map(l => (
                            <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button type="button" variant="outline" size="icon"><PlusCircle className="h-4 w-4"/></Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader><DialogTitle>Crear Liga</DialogTitle></DialogHeader>
                          <Input value={newLeagueName} onChange={e => setNewLeagueName(e.target.value)} placeholder="Nombre de la liga..." />
                          <Button type="button" onClick={addNewLeague} className="mt-2">Guardar</Button>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Rival (Buscador)</Label>
                  <div className="flex gap-2">
                    <Popover open={isRivalPopoverOpen} onOpenChange={setIsRivalPopoverOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={isRivalPopoverOpen}
                          className="flex-1 justify-between text-left font-normal"
                        >
                          {selectedRivalId
                            ? opponents.find((o) => o.id === selectedRivalId)?.name
                            : "Busca un club rival..."}
                          <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[400px] p-0" align="start">
                        <div className="flex items-center border-b px-3">
                          <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                          <Input
                            placeholder="Escribe para buscar..."
                            value={rivalSearch}
                            onChange={(e) => setRivalSearch(e.target.value)}
                            className="flex h-10 w-full border-0 bg-transparent py-3 text-sm outline-none focus-visible:ring-0 disabled:cursor-not-allowed disabled:opacity-50"
                          />
                        </div>
                        <ScrollArea className="h-[200px]">
                          <div className="p-1">
                            {filteredOpponents.length === 0 ? (
                              <p className="p-4 text-center text-sm text-muted-foreground">No se encontró el rival.</p>
                            ) : (
                              filteredOpponents.map((o) => (
                                <div
                                  key={o.id}
                                  className={cn(
                                    "relative flex cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none hover:bg-accent hover:text-accent-foreground",
                                    selectedRivalId === o.id && "bg-accent text-accent-foreground"
                                  )}
                                  onClick={() => {
                                    setSelectedRivalId(o.id);
                                    setIsRivalPopoverOpen(false);
                                  }}
                                >
                                  <Sword className="mr-2 h-4 w-4 opacity-50" />
                                  {o.name}
                                  {selectedRivalId === o.id && <Check className="ml-auto h-4 w-4" />}
                                </div>
                              ))
                            )}
                          </div>
                        </ScrollArea>
                      </PopoverContent>
                    </Popover>

                    <Dialog>
                      <DialogTrigger asChild>
                        <Button type="button" variant="outline" size="icon" title="Crear nuevo rival"><PlusCircle className="h-4 w-4"/></Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader><DialogTitle>Crear Nuevo Rival</DialogTitle></DialogHeader>
                        <div className="space-y-4 py-2">
                          <Label>Nombre del Club</Label>
                          <Input value={newOpponentName} onChange={e => setNewOpponentName(e.target.value)} placeholder="Ej: Real Amigos F.C." />
                          <Button type="button" onClick={addNewOpponent} className="w-full">Guardar y Seleccionar</Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="date">Fecha</Label>
                    <div className="relative">
                      <Input id="date" name="date" type="date" required className="pl-10" />
                      <CalendarIcon className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="time">Hora</Label>
                    <div className="relative">
                      <Input id="time" name="time" type="time" required className="pl-10" />
                      <Clock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Cancha / Sede</Label>
                  <div className="flex gap-2">
                    <Select name="fieldId" required>
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Busca una cancha..." />
                      </SelectTrigger>
                      <SelectContent>
                        {fields.map(f => (
                          <SelectItem key={f.id} value={f.id}>{f.name} ({f.location})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button type="button" variant="outline" size="icon"><PlusCircle className="h-4 w-4"/></Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader><DialogTitle>Crear Cancha</DialogTitle></DialogHeader>
                        <Input value={newFieldName} onChange={e => setNewFieldName(e.target.value)} placeholder="Nombre de la sede..." />
                        <Button type="button" onClick={addNewField} className="mt-2">Guardar</Button>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>

                <DialogFooter className="pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
                  <Button type="submit">Agendar Encuentro</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid gap-6">
        <h3 className="font-bold text-lg flex items-center gap-2">
          <CalendarDays className="h-5 w-5 text-primary" /> Próximos Encuentros
        </h3>
        
        <div className="grid gap-4">
          {filteredMatches.filter(m => m.status === 'upcoming').length > 0 ? (
            filteredMatches.filter(m => m.status === 'upcoming').map((match) => {
              const team = mockTeams.find(t => t.id === match.teamId);
              return (
                <Card key={match.id} className={cn("border-l-4 transition-all hover:shadow-md", team?.color.replace('bg-', 'border-'))}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="font-normal">{team?.name}</Badge>
                        <Badge variant="outline" className="font-normal">{match.leagueName}</Badge>
                      </div>
                      <Badge className="bg-primary/10 text-primary hover:bg-primary/10 border-primary/20">Programado</Badge>
                    </div>
                    <CardTitle className="text-xl mt-2 flex items-center gap-3">
                      vs. {match.rivalName}
                      <Sword className="h-4 w-4 text-muted-foreground" />
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                      <div className="flex items-center text-muted-foreground">
                        <CalendarDays className="mr-2 h-4 w-4 text-primary" />
                        {format(new Date(match.date), "PPP 'a las' HH:mm'hs'", { locale: es })}
                      </div>
                      <div className="flex items-center text-muted-foreground">
                        <MapPin className="mr-2 h-4 w-4 text-primary" />
                        {match.fieldName}
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" className="gap-2" onClick={() => openAttendance(match)}>
                        <ClipboardCheck className="h-4 w-4" /> Registrar Asistencia
                      </Button>
                      <Button size="sm">Ver Convocatoria</Button>
                      <Button size="sm" variant="ghost">Editar Detalles</Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          ) : (
            <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed rounded-xl bg-muted/30 text-muted-foreground">
              <CalendarDays className="h-12 w-12 opacity-20 mb-4" />
              <p>No hay partidos programados para este equipo.</p>
              <Button variant="link" onClick={() => setIsDialogOpen(true)}>Programar el primero ahora</Button>
            </div>
          )}
        </div>

        <h3 className="font-bold text-lg flex items-center gap-2 mt-4">
          <Trophy className="h-5 w-5 text-primary" /> Historial Reciente
        </h3>

        <div className="space-y-4">
          {filteredMatches.filter(m => m.status === 'played').length > 0 ? (
            filteredMatches.filter(m => m.status === 'played').map((match) => (
              <div key={match.id} className="flex items-center justify-between p-4 rounded-lg bg-card border shadow-sm hover:shadow-md transition-shadow">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                     <Badge variant="outline" className="text-[10px] py-0 h-4 font-normal">
                      {mockTeams.find(t => t.id === match.teamId)?.name}
                     </Badge>
                  </div>
                  <p className="font-bold text-lg">{match.rivalName}</p>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(match.date), "dd MMM, yyyy", { locale: es })} • {match.leagueName}
                  </p>
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-3xl font-black font-mono tracking-tighter text-primary">{match.result}</div>
                  <Badge className={cn(
                    "px-3 py-1 font-bold",
                    match.win ? "bg-green-600" : "bg-gray-500"
                  )}>
                    {match.win ? "Victoria" : "Empate"}
                  </Badge>
                </div>
              </div>
            ))
          ) : (
            <p className="text-center text-muted-foreground py-8 border rounded-lg bg-muted/10">No hay registros de partidos jugados.</p>
          )}
        </div>
      </div>

      {/* Attendance Module */}
      <AttendanceDialog 
        isOpen={isAttendanceOpen} 
        onClose={() => setIsAttendanceOpen(false)} 
        match={selectedMatch} 
      />
    </div>
  );
}
