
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
  Search,
  Briefcase,
  UserCircle,
  MoreVertical,
  Edit2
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
import type { StaffAssignment, StaffRole } from '@/lib/types'

// Helper para traducir roles de staff
const getStaffRoleLabel = (role: StaffRole) => {
  const roles: Record<StaffRole, string> = {
    'DIRECTOR_TECNICO': 'DT',
    'ASISTENTE_TECNICO': 'Asistente',
    'DELEGADO': 'Delegado',
    'COMMUNITY_MANAGER': 'Community'
  };
  return roles[role];
};

const getStaffRoleBadgeClass = (role: StaffRole) => {
  switch (role) {
    case 'DIRECTOR_TECNICO': return 'bg-blue-600';
    case 'ASISTENTE_TECNICO': return 'bg-sky-500';
    case 'DELEGADO': return 'bg-amber-600';
    case 'COMMUNITY_MANAGER': return 'bg-purple-600';
    default: return 'bg-slate-500';
  }
};

// Datos de ejemplo para los equipos del club con staff asociado
const mockTeams = [
  {
    id: '1',
    name: 'Real Amigos A',
    category: 'Masculino',
    level: 'Semiprofesional',
    ageCategory: 'Juvenil A',
    playerCount: 22,
    color: 'bg-red-600',
    staff: [
      { id: 's1', member_name: 'Juan Pérez', role: 'DIRECTOR_TECNICO' as StaffRole, enabled: true },
      { id: 's2', member_name: 'Carlos Ruiz', role: 'DELEGADO' as StaffRole, enabled: true }
    ]
  },
  {
    id: '2',
    name: 'Real Amigos B',
    category: 'Masculino',
    level: 'Amateur',
    ageCategory: 'Libre',
    playerCount: 18,
    color: 'bg-blue-600',
    staff: [
      { id: 's3', member_name: 'Roberto Gómez', role: 'DIRECTOR_TECNICO' as StaffRole, enabled: true },
      { id: 's4', member_name: 'Ana Martínez', role: 'COMMUNITY_MANAGER' as StaffRole, enabled: true }
    ]
  },
  {
    id: '3',
    name: 'Real Amigas',
    category: 'Femenino',
    level: 'Profesional',
    ageCategory: 'Libre',
    playerCount: 20,
    color: 'bg-pink-500',
    staff: [
      { id: 's5', member_name: 'Ana Martínez', role: 'DIRECTOR_TECNICO' as StaffRole, enabled: true },
      { id: 's6', member_name: 'Luis Méndez', role: 'ASISTENTE_TECNICO' as StaffRole, enabled: true },
      { id: 's7', member_name: 'Marta Soler', role: 'DELEGADO' as StaffRole, enabled: true }
    ]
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
        <div className="flex flex-col md:flex-row md:items-center justify-end gap-4">
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:flex-none">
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
                    <span className="font-medium text-foreground mr-1">{team.playerCount}</span> jugadores
                  </div>
                  <div className="flex -space-x-2 overflow-hidden py-1">
                    {team.staff.map((s, i) => (
                      <Avatar key={s.id} className="h-7 w-7 border-2 border-background ring-1 ring-slate-100" title={`${getStaffRoleLabel(s.role)}: ${s.member_name}`}>
                        <AvatarFallback className={cn("text-[8px] font-black text-white", getStaffRoleBadgeClass(s.role))}>
                          {s.member_name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                    ))}
                    <div className="pl-6 text-[10px] text-muted-foreground flex items-center">
                      {team.staff.length} staff
                    </div>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="pt-0">
                <Button variant="ghost" className="w-full justify-between group-hover:text-primary p-0 h-auto">
                  <span>Gestión de equipo</span>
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
          </div>
        </div>
        <div className="flex gap-2">
           <Button variant="outline" size="sm" className="gap-2">
             <Edit2 className="h-3.5 w-3.5" /> Editar
           </Button>
           <Button variant="outline" size="sm" onClick={() => setSelectedTeam(null)}>
            Cambiar de Equipo
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Plantilla</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{selectedTeam.playerCount}</div>
            <p className="text-xs text-muted-foreground">Jugadores inscritos</p>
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
            <CardTitle className="text-sm font-medium">Staff Técnico</CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{selectedTeam.staff.length}</div>
            <p className="text-xs text-muted-foreground">Encargados asignados</p>
          </CardContent>
        </Card>
      </div>

      {/* --- SECCIÓN CUERPO TÉCNICO --- */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
           <div>
              <CardTitle className="text-lg font-headline">Cuerpo Técnico y Staff</CardTitle>
              <CardDescription>Equipo administrativo y deportivo encargado de la división.</CardDescription>
           </div>
           <Button variant="secondary" size="sm" className="gap-2">
              <Plus className="h-3.5 w-3.5" /> Gestionar Staff
           </Button>
        </CardHeader>
        <CardContent>
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {selectedTeam.staff.map((s) => (
                <div key={s.id} className="flex items-center justify-between p-3 rounded-xl border bg-muted/20">
                   <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10 border shadow-sm">
                         <AvatarFallback className={cn("text-white font-black text-xs", getStaffRoleBadgeClass(s.role))}>
                            {s.member_name.charAt(0)}
                         </AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col">
                         <span className="font-bold text-sm leading-tight">{s.member_name}</span>
                         <Badge className={cn("mt-1 w-fit text-[8px] font-black h-4 px-1.5 uppercase", getStaffRoleBadgeClass(s.role))}>
                            {getStaffRoleLabel(s.role)}
                         </Badge>
                      </div>
                   </div>
                   <Button variant="ghost" size="icon" className="h-8 w-8">
                      <MoreVertical className="h-4 w-4 text-muted-foreground" />
                   </Button>
                </div>
              ))}
              {selectedTeam.staff.length === 0 && (
                <p className="col-span-full text-center py-4 text-sm text-muted-foreground italic border-2 border-dashed rounded-xl">
                   No hay staff técnico asignado a este equipo.
                </p>
              )}
           </div>
        </CardContent>
      </Card>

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
            <CardTitle className="font-headline">Rendimiento</CardTitle>
            <CardDescription>Asistencia promedio por partido.</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-center py-6">
             <div className="flex flex-col items-center">
                <div className="relative h-32 w-32">
                   <svg className="h-full w-full" viewBox="0 0 36 36">
                      <path
                        className="stroke-muted fill-none"
                        strokeWidth="3"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      <path
                        className="stroke-primary fill-none"
                        strokeWidth="3"
                        strokeDasharray="92, 100"
                        strokeLinecap="round"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                   </svg>
                   <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-black">92%</span>
                   </div>
                </div>
                <p className="mt-4 text-xs font-bold uppercase tracking-widest text-muted-foreground">Compromiso Plantilla</p>
             </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
