
"use client"

import { useState, useMemo, useEffect } from 'react'
import { Plus, Search, Filter, Users, Camera, Ruler, Weight, Activity, Phone, ShieldCheck, AlertCircle, CheckCircle2, UserMinus } from 'lucide-react'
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
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { differenceInYears } from 'date-fns'

const mockTeams = [
  { id: 't1', name: 'Real Amigos A', color: 'bg-red-500' },
  { id: 't2', name: 'Real Amigos B', color: 'bg-blue-500' },
  { id: 't3', name: 'Real Amigas', color: 'bg-pink-500' },
];

const positions = ['Portero', 'Defensa', 'Mediocentro', 'Delantero'] as const;
const docTypes = ['Cédula', 'Pasaporte', 'Tarjeta Identidad', 'RUC'] as const;
const playerStatuses = ['Activo', 'Lesionado', 'Suspendido'] as const;
const sizes = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL'] as const;
const lateralities = ['Derecho', 'Izquierdo', 'Ambidiestro'] as const;
const bloodTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;

// Generador de 30 jugadores (mock inicial)
const initialMockPlayers = Array.from({ length: 30 }, (_, i) => {
  const id = (i + 1).toString();
  const names = ['Carlos', 'Juan', 'Luis', 'Roberto', 'Andrés', 'Mateo', 'Diego', 'Santi', 'Marcos', 'Felipe', 'Ana', 'Lucía', 'María', 'Elena', 'Sofía'];
  const lastNames = ['Ruiz', 'Pérez', 'García', 'Gómez', 'Martínez', 'López', 'Rodríguez', 'Sánchez', 'Torres', 'Ramírez'];
  
  const name = `${names[i % names.length]} ${lastNames[i % lastNames.length]}`;
  const teamIds = i < 10 ? ['t1'] : i < 20 ? ['t2'] : i < 25 ? ['t3'] : ['t1', 't2'];
  
  let status: typeof playerStatuses[number] = 'Activo';
  if (i % 8 === 0) status = 'Lesionado';
  if (i % 12 === 0) status = 'Suspendido';

  return {
    id,
    name,
    firstName: names[i % names.length],
    lastName: lastNames[i % lastNames.length],
    email: `${name.toLowerCase().replace(' ', '.')}@ejemplo.com`,
    position: positions[i % positions.length],
    number: (i + 1).toString(),
    teamIds,
    status,
    isEnabled: i % 6 !== 0, // Algunos deshabilitados para el ejemplo
    photo: `https://picsum.photos/seed/p${id}/40/40`,
    birthDate: '1995-05-15',
    age: 28,
    docType: 'Cédula',
    docNumber: `1723456${i}`,
    height: 175 + (i % 10),
    weight: 70 + (i % 15),
    size: 'M',
    laterality: 'Derecho'
  };
});

export default function JugadoresPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedTeam, setSelectedTeam] = useState('all')
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [activeTab, setActiveTab] = useState('enabled')
  
  const [birthDate, setBirthDate] = useState<string>('')
  const [age, setAge] = useState<number | null>(null)

  useEffect(() => {
    if (birthDate) {
      const calculatedAge = differenceInYears(new Date(), new Date(birthDate))
      setAge(calculatedAge)
    } else {
      setAge(null)
    }
  }, [birthDate])

  const playersByStatus = useMemo(() => {
    const filtered = initialMockPlayers.filter(player => {
      const matchesSearch = player.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           player.number.includes(searchTerm);
      const matchesTeam = selectedTeam === 'all' || player.teamIds.includes(selectedTeam);
      return matchesSearch && matchesTeam;
    });

    return {
      enabled: filtered.filter(p => p.isEnabled),
      disabled: filtered.filter(p => !p.isEnabled)
    };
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

  const getStatusBadge = (status: typeof playerStatuses[number]) => {
    switch (status) {
      case 'Activo':
        return <Badge className="bg-green-100 text-green-700 hover:bg-green-100 font-normal">Activo</Badge>;
      case 'Lesionado':
        return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 font-normal">Lesionado</Badge>;
      case 'Suspendido':
        return <Badge className="bg-red-100 text-red-700 hover:bg-red-100 font-normal">Suspendido</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const PlayerTable = ({ players, isInactiveView = false }: { players: typeof initialMockPlayers, isInactiveView?: boolean }) => (
    <div className="rounded-md border overflow-hidden">
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow>
            <TableHead className="w-[250px]">Jugador</TableHead>
            <TableHead>Posición</TableHead>
            <TableHead>Dorsal</TableHead>
            <TableHead>Equipo(s)</TableHead>
            <TableHead>Condición Física</TableHead>
            <TableHead className="text-center">{isInactiveView ? 'Habilitar' : 'Estado'}</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {players.length > 0 ? (
            players.map((player) => (
              <TableRow key={player.id} className={cn("hover:bg-muted/30 transition-colors", !player.isEnabled && "opacity-75 bg-gray-50/50")}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-9 w-9 border">
                      <AvatarImage src={player.photo} alt={player.name} data-ai-hint="person face" />
                      <AvatarFallback>{player.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-sm">{player.name}</p>
                      <p className="text-[10px] text-muted-foreground">{player.age} años • {player.email}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className="font-normal text-[10px]">{player.position}</Badge>
                </TableCell>
                <TableCell className="font-mono font-bold text-primary">#{player.number}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {player.teamIds.map(id => getTeamBadge(id))}
                  </div>
                </TableCell>
                <TableCell>
                  {getStatusBadge(player.status)}
                </TableCell>
                <TableCell className="text-center">
                  <div className="flex justify-center">
                    {isInactiveView ? (
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600 hover:text-green-700 hover:bg-green-50">
                        <CheckCircle2 className="h-5 w-5" />
                      </Button>
                    ) : (
                      player.isEnabled ? (
                        <ShieldCheck className="h-4 w-4 text-green-600" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-muted-foreground" />
                      )
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="sm" className="h-8">
                    {isInactiveView ? 'Rehabilitar' : 'Editar'}
                  </Button>
                </TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                No hay jugadores en esta lista.
              </TableCell>
            </TableRow>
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
          <p className="text-muted-foreground">Administra la información de los jugadores del club.</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary text-primary-foreground">
              <Plus className="mr-2 h-4 w-4" /> Nuevo Jugador
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl font-headline">Registro de Jugador</DialogTitle>
              <DialogDescription>
                Ingresa todos los datos del deportista para su ficha oficial.
              </DialogDescription>
            </DialogHeader>
            
            <form className="space-y-8 py-4">
              <div className="space-y-4">
                <h3 className="text-sm font-semibold flex items-center gap-2 text-primary">
                  <Users className="h-4 w-4" /> 1. Información Personal
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">Nombres</Label>
                    <Input id="firstName" placeholder="Ej: Juan Andrés" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Apellidos</Label>
                    <Input id="lastName" placeholder="Ej: Pérez García" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="photo">URL de Foto</Label>
                    <div className="flex gap-2">
                      <Input id="photo" placeholder="https://..." />
                      <Button type="button" variant="outline" size="icon"><Camera className="h-4 w-4" /></Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Tipo Documento</Label>
                    <Select>
                      <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                      <SelectContent>
                        {docTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="docNum">Número Documento</Label>
                    <Input id="docNum" placeholder="Ej: 1723456789" required />
                  </div>
                  <div className="space-y-2">
                    <Label>Fecha de Nacimiento</Label>
                    <div className="flex items-center gap-2">
                      <Input 
                        type="date" 
                        value={birthDate} 
                        onChange={(e) => setBirthDate(e.target.value)} 
                        required 
                      />
                      {age !== null && (
                        <Badge variant="secondary" className="h-10 px-3 whitespace-nowrap">
                          {age} años
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t">
                <h3 className="text-sm font-semibold flex items-center gap-2 text-primary">
                  <Ruler className="h-4 w-4" /> 2. Perfil Físico e Indumentaria
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1">Estatura <span className="text-[10px] text-muted-foreground">(cm)</span></Label>
                    <div className="relative">
                      <Input type="number" placeholder="175" className="pl-8" />
                      <Ruler className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1">Peso <span className="text-[10px] text-muted-foreground">(kg)</span></Label>
                    <div className="relative">
                      <Input type="number" placeholder="70" className="pl-8" />
                      <Weight className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Talla Uniforme</Label>
                    <Select>
                      <SelectTrigger><SelectValue placeholder="Talla" /></SelectTrigger>
                      <SelectContent>
                        {sizes.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="shoeSize">Talla Calzado</Label>
                    <Input id="shoeSize" type="number" placeholder="40" />
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t">
                <h3 className="text-sm font-semibold flex items-center gap-2 text-primary">
                  <Activity className="h-4 w-4" /> 3. Perfil Deportivo
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Posición Natural</Label>
                    <Select>
                      <SelectTrigger><SelectValue placeholder="Principal" /></SelectTrigger>
                      <SelectContent>
                        {positions.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Posición Secundaria</Label>
                    <Select>
                      <SelectTrigger><SelectValue placeholder="Opcional" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Ninguna</SelectItem>
                        {positions.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Lateralidad</Label>
                    <Select>
                      <SelectTrigger><SelectValue placeholder="Pie hábil" /></SelectTrigger>
                      <SelectContent>
                        {lateralities.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t">
                <h3 className="text-sm font-semibold flex items-center gap-2 text-primary">
                  <Phone className="h-4 w-4" /> 4. Salud y Emergencias
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Grupo Sanguíneo</Label>
                    <Select>
                      <SelectTrigger><SelectValue placeholder="RH" /></SelectTrigger>
                      <SelectContent>
                        {bloodTypes.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="emContact">Contacto de Emergencia</Label>
                    <Input id="emContact" placeholder="Nombre completo" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="emPhone">Teléfono de Emergencia</Label>
                    <Input id="emPhone" placeholder="Ej: 0991234567" />
                  </div>
                  <div className="space-y-2 md:col-span-3">
                    <Label htmlFor="allergies">Alergias o Condiciones Médicas</Label>
                    <Textarea id="allergies" placeholder="Describe alergias, cirugías previas o medicación actual..." className="resize-none" />
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t">
                <h3 className="text-sm font-semibold flex items-center gap-2 text-primary">
                  <ShieldCheck className="h-4 w-4" /> 5. Gestión Administrativa
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label>Estado Deportivo Actual</Label>
                    <Select defaultValue="Activo">
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccionar estado" />
                      </SelectTrigger>
                      <SelectContent>
                        {playerStatuses.map(status => (
                          <SelectItem key={status} value={status}>
                            <div className="flex items-center gap-2">
                              <div className={cn(
                                "h-2 w-2 rounded-full",
                                status === 'Activo' ? "bg-green-500" : status === 'Lesionado' ? "bg-amber-500" : "bg-red-500"
                              )} />
                              {status}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg border">
                    <div className="space-y-0.5">
                      <Label className="text-sm font-medium">Habilitado en Sistema</Label>
                      <p className="text-[10px] text-muted-foreground">Define si el jugador puede ser convocado.</p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                </div>
              </div>

              <DialogFooter className="pt-6 border-t">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
                <Button type="submit">Guardar Jugador</Button>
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
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <div className="flex items-center justify-between mb-4">
              <TabsList className="grid grid-cols-2 w-[300px]">
                <TabsTrigger value="enabled" className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4" /> Activos ({playersByStatus.enabled.length})
                </TabsTrigger>
                <TabsTrigger value="disabled" className="flex items-center gap-2">
                  <UserMinus className="h-4 w-4" /> Inactivos ({playersByStatus.disabled.length})
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="enabled" className="mt-0">
              <PlayerTable players={playersByStatus.enabled} />
            </TabsContent>
            
            <TabsContent value="disabled" className="mt-0">
              <PlayerTable players={playersByStatus.disabled} isInactiveView />
            </TabsContent>
          </Tabs>

          <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
            <span>
              Mostrando {activeTab === 'enabled' ? playersByStatus.enabled.length : playersByStatus.disabled.length} jugadores
            </span>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <div className="h-2 w-2 rounded-full bg-green-500" />
                <span className="text-[10px]">Activo</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="h-2 w-2 rounded-full bg-amber-500" />
                <span className="text-[10px]">Lesionado</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="h-2 w-2 rounded-full bg-red-500" />
                <span className="text-[10px]">Suspendido</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
