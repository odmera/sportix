"use client"

import { useState, useEffect } from 'react'
import { 
  Users, 
  Calendar, 
  Trophy, 
  Plus, 
  Shield, 
  ArrowRight, 
  ChevronLeft,
  Search,
  Briefcase,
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
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useUserSession } from '@/contexts/user-role-context'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/hooks/use-toast'
import type { Team, StaffRole } from '@/lib/types'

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

// Mock Staff for details (since assignments table integration is next step)
const mockStaff = [
  { id: 's1', member_name: 'Juan Pérez', role: 'DIRECTOR_TECNICO' as StaffRole },
  { id: 's2', member_name: 'Carlos Ruiz', role: 'DELEGADO' as StaffRole }
];

export default function TeamDashboard() {
  const { clubId, isLoading: isSessionLoading } = useUserSession();
  const { toast } = useToast();
  const supabase = createClient();

  const [teams, setTeams] = useState<Team[]>([]);
  const [isLoadingTeams, setIsLoadingTeams] = useState(true);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [searchTerm, setSearchInput] = useState('');

  useEffect(() => {
    const fetchTeams = async () => {
      if (!clubId) {
        setIsLoadingTeams(false);
        return;
      }
      setIsLoadingTeams(true);
      try {
        const { data, error } = await supabase
          .from('teams')
          .select('*')
          .eq('club_id', clubId)
          .order('name', { ascending: true });
        
        if (error) throw error;
        setTeams(data || []);
      } catch (error: any) {
        toast({ variant: 'destructive', title: 'Error', description: 'No se pudieron cargar los equipos.' });
      } finally {
        setIsLoadingTeams(false);
      }
    };

    if (!isSessionLoading) {
      fetchTeams();
    }
  }, [clubId, isSessionLoading, supabase, toast]);

  if (isSessionLoading || isLoadingTeams) {
    return (
      <div className="grid gap-6">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-48" />)}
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
          {teams
            .filter(t => t.name.toLowerCase().includes(searchTerm.toLowerCase()))
            .map((team) => (
            <Card 
              key={team.id} 
              className="group cursor-pointer hover:shadow-lg transition-all hover:border-primary/50 relative overflow-hidden"
              onClick={() => setSelectedTeam(team)}
            >
              <div className={cn("absolute top-0 left-0 w-1.5 h-full", team.identity_color || "bg-primary")} />
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <div className={cn("h-12 w-12 rounded-lg flex items-center justify-center text-white group-hover:scale-110 transition-transform", team.identity_color || "bg-primary")}>
                    <Shield className="h-7 w-7" />
                  </div>
                  <Badge variant="outline" className="font-normal">{team.level}</Badge>
                </div>
                <CardTitle className="text-xl mt-4 font-headline">{team.name}</CardTitle>
                <CardDescription>{team.category} • {team.age_category}</CardDescription>
              </CardHeader>
              <CardContent className="pb-4">
                <div className="space-y-3 mt-2">
                  <div className="flex items-center text-sm text-muted-foreground">
                    <Users className="mr-2 h-4 w-4" />
                    <span className="font-medium text-foreground mr-1">--</span> jugadores
                  </div>
                  <div className="flex -space-x-2 overflow-hidden py-1">
                    {mockStaff.map((s) => (
                      <Avatar key={s.id} className="h-7 w-7 border-2 border-background ring-1 ring-slate-100" title={`${getStaffRoleLabel(s.role)}: ${s.member_name}`}>
                        <AvatarFallback className={cn("text-[8px] font-black text-white", getStaffRoleBadgeClass(s.role))}>
                          {s.member_name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                    ))}
                    <div className="pl-6 text-[10px] text-muted-foreground flex items-center">
                      Staff asignado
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
          {teams.length === 0 && (
            <div className="col-span-full py-12 text-center border-2 border-dashed rounded-xl bg-muted/30">
              <Shield className="mx-auto h-12 w-12 text-muted-foreground/30 mb-4" />
              <p className="text-muted-foreground font-medium">No se han registrado equipos en este club.</p>
              <Button variant="link" className="mt-2">Crear el primer equipo</Button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- VISTA DETALLADA DEL EQUIPO SELECCIONADO (MOCK PARA DATOS NO DISPONIBLES) ---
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
              <Badge className={cn("ml-2 font-normal text-white text-xs", selectedTeam.identity_color)}>{selectedTeam.age_category}</Badge>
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
            <div className="text-2xl font-bold">--</div>
            <p className="text-xs text-muted-foreground">Jugadores inscritos</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Próximo Partido</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Sin programar</div>
            <p className="text-xs text-muted-foreground">--</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Partidos Ganados</CardTitle>
            <Trophy className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground">Esta temporada</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Staff Técnico</CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{mockStaff.length}</div>
            <p className="text-xs text-muted-foreground">Encargados asignados</p>
          </CardContent>
        </Card>
      </div>

      {/* --- SECCIÓN CUERPO TÉCNICO (MOCK) --- */}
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
              {mockStaff.map((s) => (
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
           </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="font-headline">Resultados Recientes</CardTitle>
            <CardDescription>Resumen de los encuentros de {selectedTeam.name}.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="py-8 text-center text-muted-foreground text-sm italic">
              No hay partidos jugados registrados para este equipo.
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Asistencia</CardTitle>
            <CardDescription>Compromiso promedio de la plantilla.</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-center py-6">
             <div className="flex flex-col items-center opacity-50">
                <div className="h-32 w-32 rounded-full border-4 border-muted flex items-center justify-center">
                   <span className="text-xl font-bold">0%</span>
                </div>
                <p className="mt-4 text-xs font-bold uppercase tracking-widest text-muted-foreground">Sin datos</p>
             </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}