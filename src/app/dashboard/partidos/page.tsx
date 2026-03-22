
"use client"

import { useState } from 'react'
import { CalendarDays, MapPin, Plus, Filter, Trophy, Calendar as CalendarIcon, Clock } from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { cn } from '@/lib/utils'

const mockTeams = [
  { id: 't1', name: 'Real Amigos A', color: 'bg-red-500' },
  { id: 't2', name: 'Real Amigos B', color: 'bg-blue-500' },
  { id: 't3', name: 'Real Amigas', color: 'bg-pink-500' },
];

const initialMockMatches = [
  { id: 'm1', teamId: 't1', rival: 'Los Galácticos F.C.', date: '2024-05-25T18:00:00', location: 'Campo Municipal Nro. 3', type: 'Liga Amateur', status: 'upcoming' },
  { id: 'm2', teamId: 't2', rival: 'Barrio Norte', date: '2024-05-26T10:00:00', location: 'Polideportivo Central', type: 'Amistoso', status: 'upcoming' },
  { id: 'm3', teamId: 't1', rival: 'Dep. Amistad', date: '2024-05-12T16:00:00', location: 'Estadio Local', type: 'Liga', status: 'played', result: '2 - 1', win: true },
];

export default function PartidosPage() {
  const { toast } = useToast();
  const [selectedTeam, setSelectedTeam] = useState('all');
  const [matches, setMatches] = useState(initialMockMatches);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const filteredMatches = matches.filter(m => selectedTeam === 'all' || m.teamId === selectedTeam);

  const handleCreateMatch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const newMatch = {
      id: Math.random().toString(36).substr(2, 9),
      teamId: formData.get('teamId') as string,
      rival: formData.get('rival') as string,
      date: `${formData.get('date')}T${formData.get('time')}:00`,
      location: formData.get('location') as string,
      type: formData.get('type') as string,
      status: 'upcoming'
    };

    setMatches([newMatch, ...matches]);
    setIsDialogOpen(false);
    
    toast({
      title: "Partido Programado",
      description: `Encuentro contra ${newMatch.rival} ha sido registrado.`,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold font-headline">Calendario de Partidos</h2>
          <p className="text-muted-foreground">Gestiona los próximos encuentros y resultados.</p>
        </div>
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
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle className="text-2xl font-headline">Nuevo Encuentro</DialogTitle>
                <DialogDescription>
                  Completa los detalles para agendar el próximo partido del equipo.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateMatch} className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="teamId">Equipo Local</Label>
                    <Select name="teamId" required defaultValue={selectedTeam !== 'all' ? selectedTeam : undefined}>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccionar equipo" />
                      </SelectTrigger>
                      <SelectContent>
                        {mockTeams.map(t => (
                          <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="type">Tipo de Encuentro</Label>
                    <Select name="type" required>
                      <SelectTrigger>
                        <SelectValue placeholder="Ej: Liga" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Liga Amateur">Liga Amateur</SelectItem>
                        <SelectItem value="Torneo Local">Torneo Local</SelectItem>
                        <SelectItem value="Amistoso">Amistoso</SelectItem>
                        <SelectItem value="Copa">Copa</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="rival">Rival</Label>
                  <Input id="rival" name="rival" placeholder="Nombre del club rival" required />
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
                  <Label htmlFor="location">Ubicación / Cancha</Label>
                  <div className="relative">
                    <Input id="location" name="location" placeholder="Ej: Cancha Central Nro 1" required className="pl-10" />
                    <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  </div>
                </div>

                <DialogFooter className="pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
                  <Button type="submit">Agendar Partido</Button>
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
                        <Badge variant="outline" className="font-normal">{match.type}</Badge>
                      </div>
                      <Badge className="bg-primary/10 text-primary hover:bg-primary/10 border-primary/20">Programado</Badge>
                    </div>
                    <CardTitle className="text-xl mt-2">vs. {match.rival}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-col sm:flex-row gap-4 sm:gap-8 text-sm">
                      <div className="flex items-center text-muted-foreground">
                        <CalendarDays className="mr-2 h-4 w-4 text-primary" />
                        {format(new Date(match.date), "PPP 'a las' HH:mm'hs'", { locale: es })}
                      </div>
                      <div className="flex items-center text-muted-foreground">
                        <MapPin className="mr-2 h-4 w-4 text-primary" />
                        {match.location}
                      </div>
                    </div>
                    <div className="mt-4 flex gap-2">
                      <Button size="sm">Ver Convocatoria</Button>
                      <Button size="sm" variant="outline">Editar Detalles</Button>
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
                  <p className="font-bold text-lg">{match.rival}</p>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(match.date), "dd MMM, yyyy", { locale: es })} • {match.type}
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
    </div>
  );
}
