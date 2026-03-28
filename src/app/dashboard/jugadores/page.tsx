
"use client"

import { useState, useMemo, useEffect } from 'react'
import { Plus, Search, Filter, Users, Camera, Ruler, Weight, Activity, Phone, ShieldCheck, AlertCircle, CheckCircle2, UserMinus } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { differenceInYears } from 'date-fns'
import { createClient } from '@/lib/supabase/client'
import { useUserSession } from '@/contexts/user-role-context'
import { uploadFile } from '@/lib/supabase/storage'

const mockTeams = [
  { id: 't1', name: 'Real Amigos A', color: 'bg-red-500' },
  { id: 't2', name: 'Real Amigos B', color: 'bg-blue-500' },
  { id: 't3', name: 'Real Amigas', color: 'bg-pink-500' },
];

const positions = ['Portero', 'Defensa', 'Mediocentro', 'Delantero'] as const;
const docTypes = ['Cédula', 'Pasaporte', 'Tarjeta Identidad'] as const;
const playerStatuses = ['Activo', 'Lesionado', 'Suspendido'] as const;
const sizes = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL'] as const;
const lateralities = ['Derecho', 'Izquierdo', 'Ambidiestro'] as const;
const bloodTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;

export default function JugadoresPage() {
  const supabase = createClient();
  const { establishmentId } = useUserSession();
  
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedTeam, setSelectedTeam] = useState('all')
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [activeTab, setActiveTab] = useState('enabled')
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  const [birthDate, setBirthDate] = useState<string>('')
  const [age, setAge] = useState<number | null>(null)
  const [photoFile, setPhotoFile] = useState<File | null>(null)

  useEffect(() => {
    if (birthDate) {
      const calculatedAge = differenceInYears(new Date(), new Date(birthDate))
      setAge(calculatedAge)
    } else {
      setAge(null)
    }
  }, [birthDate])

  const PlayerTable = ({ players, isInactiveView = false }: { players: any[], isInactiveView?: boolean }) => (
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
          <TableRow>
            <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
              Mostrando datos de demostración... Conecta a Supabase para ver datos reales.
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  );

  const handleCreatePlayer = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!establishmentId) return;
    
    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    
    try {
      let photoUrl = '';
      
      // 1. Crear el registro en la DB primero para obtener el ID (simulado aquí por sencillez)
      const playerId = crypto.randomUUID();

      // 2. Subir foto si existe
      if (photoFile) {
        const fileExt = photoFile.name.split('.').pop();
        const path = `${establishmentId}/${playerId}.${fileExt}`;
        photoUrl = await uploadFile('players', path, photoFile);
      }

      // 3. Guardar todo en la tabla players
      // const { error } = await supabase.from('players').insert({ ...datos, photo_url: photoUrl });
      
      console.log('Jugador registrado con foto:', photoUrl);
      setIsDialogOpen(false);
      setPhotoFile(null);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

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
              <DialogDescription>Ingresa los datos para su ficha oficial y sube su foto.</DialogDescription>
            </DialogHeader>
            
            <form onSubmit={handleCreatePlayer} className="space-y-8 py-4">
              <div className="space-y-4">
                <h3 className="text-sm font-semibold flex items-center gap-2 text-primary">
                  <Users className="h-4 w-4" /> 1. Información Personal
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">Nombres</Label>
                    <Input id="firstName" name="firstName" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Apellidos</Label>
                    <Input id="lastName" name="lastName" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="photo">Foto del Jugador</Label>
                    <div className="flex gap-2">
                      <Input 
                        id="photo" 
                        type="file" 
                        accept="image/*" 
                        onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                      />
                      <Button type="button" variant="outline" size="icon"><Camera className="h-4 w-4" /></Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Tipo Documento</Label>
                    <Select name="docType">
                      <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                      <SelectContent>
                        {docTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="docNum">Número Documento</Label>
                    <Input id="docNum" name="docNum" required />
                  </div>
                  <div className="space-y-2">
                    <Label>Fecha de Nacimiento</Label>
                    <div className="flex items-center gap-2">
                      <Input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} required />
                      {age !== null && <Badge variant="secondary" className="h-10 px-3">{age} años</Badge>}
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
                    <Label>Estatura (cm)</Label>
                    <Input type="number" name="height" placeholder="175" />
                  </div>
                  <div className="space-y-2">
                    <Label>Peso (kg)</Label>
                    <Input type="number" name="weight" placeholder="70" />
                  </div>
                  <div className="space-y-2">
                    <Label>Talla Uniforme</Label>
                    <Select name="size">
                      <SelectTrigger><SelectValue placeholder="Talla" /></SelectTrigger>
                      <SelectContent>
                        {sizes.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Talla Calzado</Label>
                    <Input type="number" name="shoeSize" placeholder="40" />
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
                    <Select name="position">
                      <SelectTrigger><SelectValue placeholder="Principal" /></SelectTrigger>
                      <SelectContent>
                        {positions.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Lateralidad</Label>
                    <Select name="laterality">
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
                  <ShieldCheck className="h-4 w-4" /> 4. Gestión Administrativa
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label>Estado Deportivo Actual</Label>
                    <Select name="status" defaultValue="Activo">
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {playerStatuses.map(status => (
                          <SelectItem key={status} value={status}>{status}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg border">
                    <Label>Habilitado en Sistema</Label>
                    <Switch name="isEnabled" defaultChecked />
                  </div>
                </div>
              </div>

              <DialogFooter className="pt-6 border-t">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Guardando...' : 'Guardar Jugador'}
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
                  {mockTeams.map(team => <SelectItem key={team.id} value={team.id}>{team.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="mb-4">
              <TabsTrigger value="enabled">Activos</TabsTrigger>
              <TabsTrigger value="disabled">Inactivos</TabsTrigger>
            </TabsList>
            <TabsContent value="enabled" className="mt-0">
              <PlayerTable players={[]} />
            </TabsContent>
            <TabsContent value="disabled" className="mt-0">
              <PlayerTable players={[]} isInactiveView />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
