
"use client"

import { useState, useMemo } from 'react'
import { Plus, Search, Filter, Users } from 'lucide-react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

const mockTeams = [
  { id: 't1', name: 'Real Amigos A', color: 'bg-red-500' },
  { id: 't2', name: 'Real Amigos B', color: 'bg-blue-500' },
  { id: 't3', name: 'Real Amigas', color: 'bg-pink-500' },
];

const positions = ['Portero', 'Defensa', 'Mediocentro', 'Delantero'] as const;

// Generador de 30 jugadores
const mockPlayers = Array.from({ length: 30 }, (_, i) => {
  const id = (i + 1).toString();
  const names = ['Carlos', 'Juan', 'Luis', 'Roberto', 'Andrés', 'Mateo', 'Diego', 'Santi', 'Marcos', 'Felipe', 'Ana', 'Lucía', 'María', 'Elena', 'Sofía'];
  const lastNames = ['Ruiz', 'Pérez', 'García', 'Gómez', 'Martínez', 'López', 'Rodríguez', 'Sánchez', 'Torres', 'Ramírez'];
  
  const name = `${names[i % names.length]} ${lastNames[i % lastNames.length]}`;
  const teamIds = i < 10 ? ['t1'] : i < 20 ? ['t2'] : i < 25 ? ['t3'] : ['t1', 't2']; // Algunos en dos equipos
  
  return {
    id,
    name,
    email: `${name.toLowerCase().replace(' ', '.')}@ejemplo.com`,
    position: positions[i % positions.length],
    number: (i + 1).toString(),
    teamIds,
    status: i % 7 === 0 ? 'Lesionado' : 'Activo',
    photo: `https://picsum.photos/seed/p${id}/40/40`
  };
});

export default function JugadoresPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedTeam, setSelectedTeam] = useState('all')

  const filteredPlayers = useMemo(() => {
    return mockPlayers.filter(player => {
      const matchesSearch = player.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           player.number.includes(searchTerm);
      const matchesTeam = selectedTeam === 'all' || player.teamIds.includes(selectedTeam);
      return matchesSearch && matchesTeam;
    });
  }, [searchTerm, selectedTeam]);

  const getTeamBadge = (teamId: string) => {
    const team = mockTeams.find(t => t.id === teamId);
    if (!team) return null;
    return (
      <Badge 
        key={teamId} 
        variant="outline" 
        className="flex items-center gap-1 font-normal text-[10px] py-0 px-1.5"
      >
        <div className={cn("h-1.5 w-1.5 rounded-full", team.color)} />
        {team.name}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold font-headline">Plantilla del Club</h2>
          <p className="text-muted-foreground">Administra la información de los {mockPlayers.length} jugadores.</p>
        </div>
        <Button className="bg-primary text-primary-foreground">
          <Plus className="mr-2 h-4 w-4" /> Nuevo Jugador
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nombre o dorsal..."
                className="pl-8 bg-white"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <div className="w-full md:w-64">
              <Select value={selectedTeam} onValueChange={setSelectedTeam}>
                <SelectTrigger className="bg-white">
                  <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
                  <SelectValue placeholder="Filtrar por equipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los equipos</SelectItem>
                  {mockTeams.map(team => (
                    <SelectItem key={team.id} value={team.id}>{team.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="w-[300px]">Jugador</TableHead>
                  <TableHead>Posición</TableHead>
                  <TableHead>Dorsal</TableHead>
                  <TableHead>Equipo(s)</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPlayers.length > 0 ? (
                  filteredPlayers.map((player) => (
                    <TableRow key={player.id} className="hover:bg-muted/30 transition-colors">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9 border">
                            <AvatarImage src={player.photo} alt={player.name} data-ai-hint="person face" />
                            <AvatarFallback>{player.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-sm">{player.name}</p>
                            <p className="text-xs text-muted-foreground">{player.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="font-normal">{player.position}</Badge>
                      </TableCell>
                      <TableCell className="font-mono font-bold text-primary">#{player.number}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {player.teamIds.map(id => getTeamBadge(id))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge 
                          className={cn(
                            "font-normal",
                            player.status === 'Activo' ? "bg-green-100 text-green-700 hover:bg-green-100" : "bg-yellow-100 text-yellow-700 hover:bg-yellow-100"
                          )}
                        >
                          {player.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm">Editar</Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                      No se encontraron jugadores.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
            <span>Mostrando {filteredPlayers.length} de {mockPlayers.length} jugadores</span>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              <span>Plantilla total del club</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
