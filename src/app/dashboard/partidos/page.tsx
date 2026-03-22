
"use client"

import { useState } from 'react'
import { CalendarDays, MapPin, Plus, Filter, Trophy } from 'lucide-react'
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

const mockTeams = [
  { id: 't1', name: 'Real Amigos A', color: 'bg-red-500' },
  { id: 't2', name: 'Real Amigos B', color: 'bg-blue-500' },
  { id: 't3', name: 'Real Amigas', color: 'bg-pink-500' },
];

const mockMatches = [
  { id: 'm1', teamId: 't1', rival: 'Los Galácticos F.C.', date: '25 Mayo, 2024 - 18:00', location: 'Campo Municipal Nro. 3', type: 'Liga Amateur', status: 'upcoming' },
  { id: 'm2', teamId: 't2', rival: 'Barrio Norte', date: '26 Mayo, 2024 - 10:00', location: 'Polideportivo Central', type: 'Amistoso', status: 'upcoming' },
  { id: 'm3', teamId: 't1', rival: 'Dep. Amistad', date: '12 Mayo, 2024', location: 'Estadio Local', type: 'Liga', status: 'played', result: '2 - 1', win: true },
];

export default function PartidosPage() {
  const [selectedTeam, setSelectedTeam] = useState('all');

  const filteredMatches = mockMatches.filter(m => selectedTeam === 'all' || m.teamId === selectedTeam);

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
          <Button className="bg-primary text-primary-foreground">
            <Plus className="mr-2 h-4 w-4" /> Programar Partido
          </Button>
        </div>
      </div>

      <div className="grid gap-6">
        <h3 className="font-bold text-lg flex items-center gap-2">
          <CalendarDays className="h-5 w-5 text-primary" /> Próximos Encuentros
        </h3>
        
        {filteredMatches.filter(m => m.status === 'upcoming').map((match) => {
          const team = mockTeams.find(t => t.id === match.teamId);
          return (
            <Card key={match.id} className={cn("border-l-4", team?.color.replace('bg-', 'border-'))}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="font-normal">{team?.name}</Badge>
                    <Badge variant="outline">{match.type}</Badge>
                  </div>
                  <Badge className="bg-primary">Próximo</Badge>
                </div>
                <CardTitle className="text-xl mt-2">vs. {match.rival}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row gap-4 sm:gap-8 text-sm">
                  <div className="flex items-center text-muted-foreground">
                    <CalendarDays className="mr-2 h-4 w-4" />
                    {match.date}
                  </div>
                  <div className="flex items-center text-muted-foreground">
                    <MapPin className="mr-2 h-4 w-4" />
                    {match.location}
                  </div>
                </div>
                <div className="mt-4 flex gap-2">
                  <Button size="sm">Ver Convocatoria</Button>
                  <Button size="sm" variant="outline">Cambiar Fecha</Button>
                </div>
              </CardContent>
            </Card>
          );
        })}

        <h3 className="font-bold text-lg flex items-center gap-2 mt-4">
          <Trophy className="h-5 w-5 text-primary" /> Historial Reciente
        </h3>

        <div className="space-y-4">
          {filteredMatches.filter(m => m.status === 'played').map((match) => (
            <div key={match.id} className="flex items-center justify-between p-4 rounded-lg bg-card border shadow-sm">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                   <Badge variant="outline" className="text-[10px] py-0 h-4">
                    {mockTeams.find(t => t.id === match.teamId)?.name}
                   </Badge>
                </div>
                <p className="font-bold">{match.rival}</p>
                <p className="text-xs text-muted-foreground">{match.date} • {match.type}</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-2xl font-bold">{match.result}</div>
                <Badge className={match.win ? "bg-green-600" : "bg-gray-500"}>
                  {match.win ? "Victoria" : "Empate"}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Helper para concatenar clases
function cn(...classes: any[]) {
  return classes.filter(Boolean).join(' ');
}
