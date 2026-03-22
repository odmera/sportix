
"use client"

import { useState } from 'react'
import { 
  Users, 
  Calendar, 
  Trophy, 
  TrendingUp, 
  Plus, 
  Shield, 
  ArrowRight, 
  ChevronLeft,
  Search
} from 'lucide-react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useUserSession } from '@/contexts/user-role-context'
import { cn } from '@/lib/utils'

// Datos de ejemplo para los equipos del club con colores dinámicos
const mockTeams = [
  {
    id: '1',
    name: 'Real Amigos A',
    category: 'Masculino',
    level: 'Semiprofesional',
    ageCategory: 'Juvenil A',
    dt: 'Juan Pérez',
    playerCount: 22,
    color: 'bg-red-500',
  },
  {
    id: '2',
    name: 'Real Amigos B',
    category: 'Masculino',
    level: 'Amateur',
    ageCategory: 'Libre',
    dt: 'Carlos Ruiz',
    playerCount: 18,
    color: 'bg-blue-500',
  },
  {
    id: '3',
    name: 'Real Amigas',
    category: 'Femenino',
    level: 'Profesional',
    ageCategory: 'Libre',
    dt: 'Ana Martínez',
    playerCount: 20,
    color: 'bg-pink-500',
  }
];

export default function TeamDashboard() {
  const { isLoading } = useUserSession();
  const [selectedTeam, setSelectedTeam] = useState<typeof mockTeams[0] | null>(null);
  const [searchTerm, setSearchInput] = useState('');

  if (isLoading) {
    return (
      <div className="grid gap-6">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28" />)}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="lg:col-span-2 h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  // --- VISTA DE SELECTOR DE EQUIPOS ---
  if (!selectedTeam) {
    return (
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold font-headline">Panel Principal</h2>
            <p className="text-muted-foreground">Selecciona un equipo para gestionar sus actividades.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar equipo..."
                className="pl-8 w-full md:w-64 bg-white"
                value={searchTerm}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
            <Button className="gap-2">
              <Plus className="h-4 w-4" /> Nuevo Equipo
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mockTeams
            .filter(t => t.name.toLowerCase().includes(searchTerm.toLowerCase()))
            .map((team) => (
            <Card 
              key={team.id} 
              className="group cursor-pointer hover:shadow-lg transition-all hover:border-primary/50 relative overflow-hidden"
              onClick={() => setSelectedTeam(team)}
            >
              <div className={cn("absolute top-0 left-0 w-1.5 h-full", team.color)} />
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <div className={cn("h-12 w-12 rounded-lg flex items-center justify-center text-white group-hover:scale-110 transition-transform", team.color)}>
                    <Shield className="h-7 w-7" />
                  </div>
                  <Badge variant="outline" className="font-normal">{team.level}</Badge>
                </div>
                <CardTitle className="text-xl mt-4 font-headline">{team.name}</CardTitle>
                <CardDescription>{team.category} • {team.ageCategory}</CardDescription>
              </CardHeader>
              <CardContent className="pb-4">
                <div className="space-y-3 mt-2">
                  <div className="flex items-center text-sm text-muted-foreground">
                    <Users className="mr-2 h-4 w-4" />
                    <span className="font-medium text-foreground mr-1">{team.playerCount}</span> jugadores en plantilla
                  </div>
                  <div className="flex items-center text-sm text-muted-foreground">
                    <Shield className="mr-2 h-4 w-4" />
                    DT: <span className="font-medium text-foreground ml-1">{team.dt}</span>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="pt-0">
                <Button variant="ghost" className="w-full justify-between group-hover:text-primary p-0 h-auto">
                  <span>Ver estadísticas y gestión</span>
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // --- VISTA DETALLADA DEL EQUIPO SELECCIONADO ---
  return (
    <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button 
            variant="outline" 
            size="icon" 
            onClick={() => setSelectedTeam(null)}
            className="rounded-full h-8 w-8"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div>
            <h2 className="text-2xl font-bold font-headline flex items-center gap-2">
              {selectedTeam.name}
              <Badge className={cn("ml-2 font-normal text-white text-xs", selectedTeam.color)}>{selectedTeam.ageCategory}</Badge>
            </h2>
            <p className="text-muted-foreground text-sm">Resumen de rendimiento y gestión del equipo.</p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => setSelectedTeam(null)}>
          Cambiar de Equipo
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Jugadores</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{selectedTeam.playerCount}</div>
            <p className="text-xs text-muted-foreground">Plantilla completa</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Próximo Partido</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">En 3 días</div>
            <p className="text-xs text-muted-foreground">vs. Rival F.C.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Partidos Ganados</CardTitle>
            <Trophy className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">8</div>
            <p className="text-xs text-muted-foreground">Esta temporada</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Asistencia Promedio</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">92%</div>
            <p className="text-xs text-muted-foreground">Últimos 5 partidos</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="font-headline">Últimos Resultados</CardTitle>
            <CardDescription>Resumen de los encuentros recientes de {selectedTeam.name}.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Rival</TableHead>
                  <TableHead>Resultado</TableHead>
                  <TableHead>Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell>20 Mayo</TableCell>
                  <TableCell className="font-medium">Los Galácticos</TableCell>
                  <TableCell className="font-bold">3 - 1</TableCell>
                  <TableCell><Badge className="bg-green-600">Victoria</Badge></TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>13 Mayo</TableCell>
                  <TableCell className="font-medium">Barrio Norte</TableCell>
                  <TableCell className="font-bold">1 - 1</TableCell>
                  <TableCell><Badge variant="secondary">Empate</Badge></TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>06 Mayo</TableCell>
                  <TableCell className="font-medium">Dep. Amistad</TableCell>
                  <TableCell className="font-bold">0 - 2</TableCell>
                  <TableCell><Badge variant="destructive">Derrota</Badge></TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Mejores Asistidores</CardTitle>
            <CardDescription>Top jugadores por asistencia a partidos.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-4">
                <Avatar>
                  <AvatarImage src={`https://picsum.photos/seed/${i + 10}/40/40`} />
                  <AvatarFallback>J{i}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <p className="text-sm font-medium">Jugador Ejemplo {i}</p>
                  <p className="text-xs text-muted-foreground">15 partidos jugados</p>
                </div>
                <div className="text-sm font-bold text-green-600">100%</div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
