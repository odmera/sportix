"use client"

import { useState, useMemo } from 'react'
import { 
  Plus, 
  Search, 
  Users, 
  Camera, 
  Activity, 
  CalendarDays,
  FileText,
  ChevronRight,
  Filter,
  AlertTriangle,
  History,
  CheckCircle2,
  XCircle,
  Trophy,
  Target,
  Shield,
  Dumbbell,
  Phone,
  Mail,
  HeartPulse,
  Droplets
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'
import { differenceInYears, format } from 'date-fns'
import { es } from 'date-fns/locale'
import { useToast } from '@/hooks/use-toast'
import type { Player, PlayerPosition } from '@/lib/types'

// --- DATOS MOCK ---
const mockTeams = [
  { id: 't1', name: 'Real Amigos A', category: 'Juvenil' },
  { id: 't2', name: 'Real Amigos B', category: 'Libre' },
  { id: 't3', name: 'Real Amigas', category: 'Femenino' },
];

const initialPlayers: Player[] = [
  {
    id: '1',
    first_name: 'Juan',
    last_name: 'Rodríguez',
    nickname: 'El Toro',
    doc_type: 'Cédula',
    doc_num: '12345678',
    position: 'Mediocentro',
    position_secondary: 'Volante Creación',
    team_id: 't1',
    status: 'Activo',
    enabled: true,
    club_id: 'c1',
    attendance_rate: 95,
    yellow_cards: 2,
    red_cards: 0,
    matches_played: 12,
    height: 175,
    weight: 70,
    email: 'juan.rodriguez@email.com',
    phone: '3001234567',
    health_provider: 'Sura',
    blood_type: 'O+',
    photo_url: 'https://picsum.photos/seed/p1/200/200'
  },
  {
    id: '2',
    first_name: 'Mateo',
    last_name: 'Casas',
    nickname: 'Cerrojo',
    doc_type: 'Tarjeta Identidad',
    doc_num: '87654321',
    position: 'Portero',
    team_id: 't1',
    status: 'Activo',
    enabled: true,
    club_id: 'c1',
    attendance_rate: 80,
    yellow_cards: 0,
    red_cards: 0,
    matches_played: 8,
    clean_sheets: 4,
    penalties_saved: 2,
    penalties_conceded: 1,
    height: 188,
    weight: 82,
    photo_url: 'https://picsum.photos/seed/p2/200/200'
  }
];

const positions: PlayerPosition[] = [
  'Portero', 
  'Defensa', 
  'Lateral', 
  'Mediocentro', 
  'Volante Mixto', 
  'Volante Creación', 
  'Extremo', 
  'Delantero'
];

const docTypes = ['Cédula', 'Pasaporte', 'Tarjeta Identidad'] as const;
const playerStatuses = ['Activo', 'Lesionado', 'Suspendido'] as const;

export default function JugadoresPage() {
  const { toast } = useToast();
  
  const [players, setPlayers] = useState<Player[]>(initialPlayers)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedTeam, setSelectedTeam] = useState('all')
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [viewingPlayer, setViewingPlayer] = useState<Player | null>(null)
  const [activeTab, setActiveTab] = useState('enabled')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const filteredPlayers = useMemo(() => {
    return players.filter(p => {
      const fullName = `${p.first_name} ${p.last_name} ${p.nickname || ''}`.toLowerCase();
      const matchesSearch = fullName.includes(searchTerm.toLowerCase()) || p.doc_num.includes(searchTerm);
      const matchesTeam = selectedTeam === 'all' || p.team_id === selectedTeam;
      const matchesStatus = activeTab === 'enabled' ? p.enabled : !p.enabled;
      return matchesSearch && matchesTeam && matchesStatus;
    });
  }, [players, searchTerm, selectedTeam, activeTab]);

  const handleCreatePlayer = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    
    // Simulación de guardado
    setTimeout(() => {
      const pos = formData.get('position') as PlayerPosition;
      const posSec = formData.get('position_secondary') as PlayerPosition | "";
      
      const newPlayer: Player = {
        id: crypto.randomUUID(),
        first_name: formData.get('firstName') as string,
        last_name: formData.get('lastName') as string,
        nickname: formData.get('nickname') as string || undefined,
        doc_type: formData.get('docType') as string,
        doc_num: formData.get('docNum') as string,
        birth_date: (formData.get('birthDate') as string) || undefined,
        height: formData.get('height') ? Number(formData.get('height')) : undefined,
        weight: formData.get('weight') ? Number(formData.get('weight')) : undefined,
        email: (formData.get('email') as string) || undefined,
        phone: (formData.get('phone') as string) || undefined,
        health_provider: (formData.get('health_provider') as string) || undefined,
        blood_type: (formData.get('blood_type') as string) || undefined,
        position: pos,
        position_secondary: (posSec && posSec !== 'none') ? (posSec as PlayerPosition) : undefined,
        team_id: formData.get('teamId') as string,
        status: (formData.get('status') as any) || 'Activo',
        enabled: formData.get('isEnabled') === 'on',
        club_id: 'mock-club',
        attendance_rate: 100,
        yellow_cards: 0,
        red_cards: 0,
        matches_played: 0,
        ...(pos === 'Portero' ? { clean_sheets: 0, penalties_saved: 0, penalties_conceded: 0 } : {})
      };

      setPlayers([newPlayer, ...players]);
      toast({ title: "Jugador Registrado", description: `${newPlayer.first_name} ha sido añadido a la plantilla.` });
      setIsCreateDialogOpen(false);
      setIsSubmitting(false);
    }, 800);
  };

  const togglePlayerStatus = (player: Player) => {
    setPlayers(players.map(p => p.id === player.id ? { ...p, enabled: !p.enabled } : p));
    toast({ 
      title: "Estado Actualizado", 
      description: `${player.first_name} ha sido ${!player.enabled ? 'habilitado' : 'deshabilitado'}.` 
    });
  };

  const handleViewProfile = (player: Player) => {
    setViewingPlayer(player);
    setIsProfileOpen(true);
  };

  const PlayerTable = ({ playersList }: { playersList: Player[] }) => (
    <div className="rounded-md border overflow-hidden bg-white">
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow>
            <TableHead className="w-[250px]">Jugador</TableHead>
            <TableHead>Equipo</TableHead>
            <TableHead>Posición</TableHead>
            <TableHead>Condición</TableHead>
            <TableHead className="text-center">Estado</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {playersList.length === 0 ? (
            <TableRow><TableCell colSpan={6} className="text-center py-10 text-muted-foreground">No se encontraron jugadores.</TableCell></TableRow>
          ) : (
            playersList.map(player => (
              <TableRow key={player.id} className={cn(!player.enabled && "opacity-60")}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10 border shadow-sm">
                      <AvatarImage src={player.photo_url} alt={player.first_name} />
                      <AvatarFallback className="bg-primary/10 text-primary font-bold">
                        {player.first_name[0]}{player.last_name[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col">
                      <span className="font-bold text-sm">
                        {player.first_name} {player.last_name}
                        {player.nickname && <span className="ml-1 text-primary italic text-[10px]">[{player.nickname}]</span>}
                      </span>
                      <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">{player.position}</span>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className="font-normal text-[10px]">
                    {mockTeams.find(t => t.id === player.team_id)?.name || 'Sin equipo'}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs uppercase font-medium">{player.position}</TableCell>
                <TableCell>
                  <Badge className={cn(
                    "text-[10px] font-bold uppercase px-2 py-0",
                    player.status === 'Activo' ? 'bg-green-600' : 
                    player.status === 'Lesionado' ? 'bg-amber-500' : 'bg-destructive'
                  )}>
                    {player.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-center">
                  <Switch checked={player.enabled} onCheckedChange={() => togglePlayerStatus(player)} />
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="sm" className="h-8 gap-1" onClick={() => handleViewProfile(player)}>
                    Ver Ficha <ChevronRight className="h-3 w-3" />
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold font-headline">Gestión de Plantilla</h2>
          <p className="text-muted-foreground">Administra la información, asistencia y disciplina de los jugadores.</p>
        </div>
        
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary text-primary-foreground font-headline">
              <Plus className="mr-2 h-4 w-4" /> Nuevo Jugador
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl font-headline">Registro de Jugador</DialogTitle>
              <DialogDescription>Ingresa los datos del nuevo miembro del club según el sistema oficial.</DialogDescription>
            </DialogHeader>
            
            <form onSubmit={handleCreatePlayer} className="space-y-8 py-4">
              {/* 1. INFORMACIÓN DE IDENTIDAD */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold flex items-center gap-2 text-primary border-b pb-2 uppercase tracking-wider">
                  <Users className="h-4 w-4" /> 1. Información de Identidad
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">Nombres *</Label>
                    <Input id="firstName" name="firstName" required placeholder="Ej: Juan" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Apellidos *</Label>
                    <Input id="lastName" name="lastName" required placeholder="Ej: Rodríguez" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="nickname">Apodo / Seudónimo</Label>
                    <Input id="nickname" name="nickname" placeholder="Ej: El Toro" />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Tipo Documento *</Label>
                    <Select name="docType" required>
                      <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                      <SelectContent>
                        {docTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="docNum">Número Documento *</Label>
                    <Input id="docNum" name="docNum" required placeholder="12345678" />
                  </div>
                </div>
              </div>

              {/* 2. ASIGNACIÓN DEPORTIVA */}
              <div className="space-y-4 pt-4 border-t">
                <h3 className="text-sm font-semibold flex items-center gap-2 text-primary border-b pb-2 uppercase tracking-wider">
                  <Trophy className="h-4 w-4" /> 2. Asignación Deportiva
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Equipo / Categoría *</Label>
                    <Select name="teamId" required>
                      <SelectTrigger><SelectValue placeholder="Elegir equipo" /></SelectTrigger>
                      <SelectContent>
                        {mockTeams.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Posición Natural *</Label>
                    <Select name="position" required>
                      <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                      <SelectContent>
                        {positions.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Posición Secundaria</Label>
                    <Select name="position_secondary">
                      <SelectTrigger><SelectValue placeholder="Opcional" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Sin posición secundaria</SelectItem>
                        {positions.map(p => <SelectItem key={`sec-${p}`} value={p}>{p}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* 3. PERFIL FÍSICO Y OTROS */}
              <div className="space-y-4 pt-4 border-t">
                <h3 className="text-sm font-semibold flex items-center gap-2 text-primary border-b pb-2 uppercase tracking-wider">
                  <Dumbbell className="h-4 w-4" /> 3. Perfil Físico y Otros
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label>Estatura (cm)</Label>
                    <Input type="number" name="height" placeholder="175" />
                  </div>
                  <div className="space-y-2">
                    <Label>Peso (kg)</Label>
                    <Input type="number" name="weight" placeholder="70" />
                  </div>
                  <div className="space-y-2">
                    <Label>Fecha de Nacimiento</Label>
                    <Input type="date" name="birthDate" />
                  </div>
                  <div className="space-y-2">
                    <Label>Condición Actual *</Label>
                    <Select name="status" defaultValue="Activo" required>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {playerStatuses.map(status => <SelectItem key={status} value={status}>{status}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* 4. CONTACTO Y SALUD */}
              <div className="space-y-4 pt-4 border-t">
                <h3 className="text-sm font-semibold flex items-center gap-2 text-primary border-b pb-2 uppercase tracking-wider">
                  <HeartPulse className="h-4 w-4" /> 4. Contacto y Salud
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Correo Electrónico</Label>
                    <Input id="email" name="email" type="email" placeholder="ejemplo@correo.com" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Teléfono de Contacto</Label>
                    <Input id="phone" name="phone" placeholder="300 123 4567" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="health_provider">EPS / Aseguradora</Label>
                    <Input id="health_provider" name="health_provider" placeholder="Ej: Sura, Sanitas" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="blood_type">Tipo de Sangre (RH)</Label>
                    <Select name="blood_type">
                      <SelectTrigger><SelectValue placeholder="Seleccionar RH" /></SelectTrigger>
                      <SelectContent>
                        {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(rh => (
                          <SelectItem key={rh} value={rh}>{rh}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2"><Camera className="h-4 w-4" /> Foto del Jugador</Label>
                    <Input type="file" accept="image/*" className="bg-muted/20" />
                  </div>
                  <div className="flex items-end pb-1">
                    <div className="flex items-center justify-between p-2 bg-muted/30 rounded-lg border w-full h-10">
                      <Label className="text-xs font-bold uppercase">Habilitar en el sistema</Label>
                      <Switch name="isEnabled" defaultChecked />
                    </div>
                  </div>
                </div>
              </div>

              <DialogFooter className="pt-6 border-t">
                <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Guardando...' : 'Registrar Jugador'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader className="pb-3 border-b mb-4">
          <div className="flex flex-col md:flex-row gap-4 items-center">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nombre, apodo o documento..."
                className="pl-8 bg-white"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="w-full md:w-64">
              <Select value={selectedTeam} onValueChange={setSelectedTeam}>
                <SelectTrigger className="bg-white">
                  <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
                  <SelectValue placeholder="Todos los equipos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los equipos</SelectItem>
                  {mockTeams.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="mb-4">
              <TabsTrigger value="enabled">Plantilla Activa</TabsTrigger>
              <TabsTrigger value="disabled">Jugadores Inactivos</TabsTrigger>
            </TabsList>
            <TabsContent value="enabled" className="mt-0">
              <PlayerTable playersList={filteredPlayers} />
            </TabsContent>
            <TabsContent value="disabled" className="mt-0">
              <PlayerTable playersList={filteredPlayers} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* --- FICHA TÉCNICA DEL JUGADOR --- */}
      <Dialog open={isProfileOpen} onOpenChange={setIsProfileOpen}>
        <DialogContent className="max-w-3xl p-0 overflow-hidden">
          {viewingPlayer && (
            <div className="flex flex-col">
              {/* Header Visual */}
              <div className="h-32 bg-primary relative">
                <div className="absolute -bottom-12 left-8 border-4 border-white rounded-full overflow-hidden shadow-xl bg-white">
                  <Avatar className="h-24 w-24">
                    <AvatarImage src={viewingPlayer.photo_url} alt={viewingPlayer.first_name} className="object-cover" />
                    <AvatarFallback className="bg-muted text-primary text-2xl font-bold">
                      {viewingPlayer.first_name[0]}{viewingPlayer.last_name[0]}
                    </AvatarFallback>
                  </Avatar>
                </div>
                <div className="absolute top-4 right-4">
                  <Badge className={cn(
                    "text-xs px-3",
                    viewingPlayer.status === 'Activo' ? 'bg-green-500' : 'bg-destructive'
                  )}>
                    {viewingPlayer.status}
                  </Badge>
                </div>
              </div>

              <div className="pt-16 px-8 pb-8">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h2 className="text-3xl font-bold font-headline">
                      {viewingPlayer.first_name} {viewingPlayer.last_name}
                    </h2>
                    {viewingPlayer.nickname && (
                      <p className="text-primary font-bold italic text-lg -mt-1">
                        "{viewingPlayer.nickname}"
                      </p>
                    )}
                    <p className="text-muted-foreground font-bold uppercase tracking-widest text-xs flex items-center gap-2 mt-1">
                      {viewingPlayer.position} 
                      {viewingPlayer.position_secondary && (
                        <span className="text-muted-foreground">/ {viewingPlayer.position_secondary}</span>
                      )}
                      • {mockTeams.find(t => t.id === viewingPlayer.team_id)?.name}
                    </p>
                  </div>
                  <Button variant="outline" size="sm">Editar Perfil</Button>
                </div>

                <Tabs defaultValue="general" className="w-full">
                  <TabsList className="w-full justify-start border-b rounded-none bg-transparent h-auto p-0 mb-6">
                    <TabsTrigger value="general" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent pb-2 px-4">Información</TabsTrigger>
                    <TabsTrigger value="stats" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent pb-2 px-4">Estadísticas</TabsTrigger>
                    <TabsTrigger value="discipline" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent pb-2 px-4">Disciplina</TabsTrigger>
                  </TabsList>

                  <TabsContent value="general" className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      {/* Datos de Identidad */}
                      <div className="space-y-4">
                        <h3 className="text-sm font-bold flex items-center gap-2 border-b pb-2">
                          <FileText className="h-4 w-4 text-primary" /> Datos Personales
                        </h3>
                        <div className="space-y-3">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Nombre Real</span>
                            <span className="font-medium">{viewingPlayer.first_name} {viewingPlayer.last_name}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Documento</span>
                            <span className="font-medium">{viewingPlayer.doc_type}: {viewingPlayer.doc_num}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Fecha Nacimiento</span>
                            <span className="font-medium">
                              {viewingPlayer.birth_date ? format(new Date(viewingPlayer.birth_date), "dd/MM/yyyy", { locale: es }) : 'N/A'}
                            </span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Edad</span>
                            <span className="font-medium">
                              {viewingPlayer.birth_date ? `${differenceInYears(new Date(), new Date(viewingPlayer.birth_date))} años` : 'N/A'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Perfil Físico */}
                      <div className="space-y-4">
                        <h3 className="text-sm font-bold flex items-center gap-2 border-b pb-2">
                          <Activity className="h-4 w-4 text-primary" /> Perfil Físico
                        </h3>
                        <div className="space-y-3">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Estatura</span>
                            <span className="font-medium">{viewingPlayer.height ? `${viewingPlayer.height} cm` : 'No registrada'}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Peso</span>
                            <span className="font-medium">{viewingPlayer.weight ? `${viewingPlayer.weight} kg` : 'No registrado'}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Tipo de Sangre</span>
                            <Badge variant="outline" className="text-destructive border-destructive/20 bg-destructive/5 font-bold">
                              {viewingPlayer.blood_type || 'No reg.'}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      {/* Contacto */}
                      <div className="space-y-4">
                        <h3 className="text-sm font-bold flex items-center gap-2 border-b pb-2">
                          <Phone className="h-4 w-4 text-primary" /> Contacto
                        </h3>
                        <div className="space-y-3">
                          <div className="flex items-center gap-2 text-sm">
                            <Mail className="h-3 w-3 text-muted-foreground" />
                            <span className="text-muted-foreground w-20">Email:</span>
                            <span className="font-medium truncate">{viewingPlayer.email || 'No registrado'}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm">
                            <Phone className="h-3 w-3 text-muted-foreground" />
                            <span className="text-muted-foreground w-20">Teléfono:</span>
                            <span className="font-medium">{viewingPlayer.phone || 'No registrado'}</span>
                          </div>
                        </div>
                      </div>

                      {/* Salud */}
                      <div className="space-y-4">
                        <h3 className="text-sm font-bold flex items-center gap-2 border-b pb-2">
                          <HeartPulse className="h-4 w-4 text-primary" /> Salud y Seguridad
                        </h3>
                        <div className="space-y-3">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">EPS / Aseguradora</span>
                            <span className="font-medium">{viewingPlayer.health_provider || 'No registrado'}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Partidos Jugados</span>
                            <Badge variant="secondary" className="text-[10px] font-bold">{viewingPlayer.matches_played || 0}</Badge>
                          </div>
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="stats" className="space-y-6">
                    {/* Sección Especial para Porteros */}
                    {viewingPlayer.position === 'Portero' && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                        <Card className="bg-blue-50 border-blue-100 shadow-none">
                          <CardContent className="p-4 flex flex-col items-center">
                            <Shield className="h-5 w-5 text-blue-600 mb-1" />
                            <span className="text-2xl font-black text-blue-700">{viewingPlayer.clean_sheets || 0}</span>
                            <span className="text-[10px] font-bold uppercase text-blue-600">Vallas Invictas</span>
                          </CardContent>
                        </Card>
                        <Card className="bg-green-50 border-green-100 shadow-none">
                          <CardContent className="p-4 flex flex-col items-center">
                            <Target className="h-5 w-5 text-green-600 mb-1" />
                            <span className="text-2xl font-black text-green-700">{viewingPlayer.penalties_saved || 0}</span>
                            <span className="text-[10px] font-bold uppercase text-green-600">Penales Atajados</span>
                          </CardContent>
                        </Card>
                        <Card className="bg-gray-50 border-gray-100 shadow-none">
                          <CardContent className="p-4 flex flex-col items-center">
                            <XCircle className="h-5 w-5 text-gray-600 mb-1" />
                            <span className="text-2xl font-black text-gray-700">{viewingPlayer.penalties_conceded || 0}</span>
                            <span className="text-[10px] font-bold uppercase text-gray-600">Penales Recibidos</span>
                          </CardContent>
                        </Card>
                      </div>
                    )}

                    <div className="p-4 rounded-xl border bg-muted/30">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium">Tasa de Asistencia Global</span>
                        <span className="text-2xl font-bold text-primary">{viewingPlayer.attendance_rate}%</span>
                      </div>
                      <Progress value={viewingPlayer.attendance_rate} className="h-2" />
                    </div>

                    <div className="space-y-4">
                      <h3 className="text-sm font-bold flex items-center gap-2">
                        <History className="h-4 w-4 text-primary" /> Últimos 5 Encuentros
                      </h3>
                      <div className="grid grid-cols-5 gap-2">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <div key={i} className="flex flex-col items-center gap-2 p-3 rounded-lg border bg-white shadow-sm">
                            <span className="text-[10px] text-muted-foreground font-bold">FECHA {i}</span>
                            {i < 4 ? <CheckCircle2 className="h-6 w-6 text-green-500" /> : <XCircle className="h-6 w-6 text-destructive" />}
                            <span className="text-[9px] font-bold uppercase">{i < 4 ? 'Presente' : 'Faltó'}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="discipline" className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-6 rounded-xl border bg-yellow-50 border-yellow-100 flex flex-col items-center">
                        <div className="h-12 w-8 bg-yellow-400 rounded-sm mb-2 shadow-md"></div>
                        <span className="text-2xl font-black text-yellow-700">{viewingPlayer.yellow_cards}</span>
                        <span className="text-[10px] font-bold uppercase text-yellow-600">Tarjetas Amarillas</span>
                      </div>
                      <div className="p-6 rounded-xl border bg-red-50 border-red-100 flex flex-col items-center">
                        <div className="h-12 w-8 bg-red-500 rounded-sm mb-2 shadow-md"></div>
                        <span className="text-2xl font-black text-red-700">{viewingPlayer.red_cards}</span>
                        <span className="text-[10px] font-bold uppercase text-red-600">Tarjetas Rojas</span>
                      </div>
                    </div>

                    {viewingPlayer.status === 'Suspendido' && (
                      <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20 flex items-start gap-3">
                        <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
                        <div>
                          <p className="text-sm font-bold text-destructive">Jugador en Sanción</p>
                          <p className="text-xs text-destructive/80">El jugador tiene una sanción vigente y no puede ser convocado para el próximo encuentro oficial.</p>
                        </div>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>

                <div className="pt-8 flex gap-3">
                  <Button className="flex-1 font-headline" variant="outline" onClick={() => setIsProfileOpen(false)}>Cerrar Ficha</Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
