"use client"

import { useState, useMemo, useEffect } from 'react'
import { 
  Plus, 
  Search, 
  Users, 
  Camera, 
  Activity, 
  ShieldCheck, 
  UserCircle,
  CalendarDays,
  FileText,
  Smartphone,
  ChevronRight,
  ArrowLeft
} from 'lucide-react'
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
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { differenceInYears, format } from 'date-fns'
import { es } from 'date-fns/locale'
import { createClient } from '@/lib/supabase/client'
import { useUserSession } from '@/contexts/user-role-context'
import { uploadFile } from '@/lib/supabase/storage'
import { useToast } from '@/hooks/use-toast'
import type { Player, PlayerPosition } from '@/lib/types'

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
  const supabase = createClient();
  const { clubId } = useUserSession();
  
  const [searchTerm, setSearchTerm] = useState('')
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [viewingPlayer, setViewingPlayer] = useState<Player | null>(null)
  const [activeTab, setActiveTab] = useState('enabled')
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  const [birthDate, setBirthDate] = useState<string>('')
  const [age, setAge] = useState<number | null>(null)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [players, setPlayers] = useState<Player[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (birthDate) {
      const calculatedAge = differenceInYears(new Date(), new Date(birthDate))
      setAge(calculatedAge)
    } else {
      setAge(null)
    }
  }, [birthDate])

  useEffect(() => {
    const fetchPlayers = async () => {
      if (!clubId) return;
      setIsLoading(true);
      const { data, error } = await supabase
        .from('players')
        .select('*')
        .eq('club_id', clubId);
      
      if (error) {
        console.error('Error fetching players:', error);
      } else {
        setPlayers(data as Player[]);
      }
      setIsLoading(false);
    };

    fetchPlayers();
  }, [clubId, supabase]);

  const filteredPlayers = useMemo(() => {
    return players.filter(p => {
      const fullName = `${p.first_name} ${p.last_name}`.toLowerCase();
      const matchesSearch = fullName.includes(searchTerm.toLowerCase()) || 
                           p.doc_num?.includes(searchTerm);
      const matchesStatus = activeTab === 'enabled' ? p.enabled : !p.enabled;
      return matchesSearch && matchesStatus;
    });
  }, [players, searchTerm, activeTab]);

  const handleCreatePlayer = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!clubId) {
      toast({ variant: "destructive", title: "Error", description: "No se identificó el club." });
      return;
    }
    
    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    const playerId = crypto.randomUUID();
    
    try {
      let photoUrl = '';
      if (photoFile) {
        const fileExt = photoFile.name.split('.').pop();
        const path = `${clubId}/${playerId}.${fileExt}`;
        photoUrl = await uploadFile('players', path, photoFile);
      }

      const newPlayerData = {
        id: playerId,
        first_name: formData.get('firstName'),
        last_name: formData.get('lastName'),
        doc_type: formData.get('docType'),
        doc_num: formData.get('docNum'),
        birth_date: formData.get('birthDate') || null,
        position: formData.get('position'),
        position_secondary: formData.get('positionSecondary') || null,
        height: formData.get('height') ? parseFloat(formData.get('height') as string) : null,
        weight: formData.get('weight') ? parseFloat(formData.get('weight') as string) : null,
        status: formData.get('status') || 'Activo',
        enabled: formData.get('isEnabled') === 'on',
        photo_url: photoUrl,
        club_id: clubId,
      };

      const { data, error } = await supabase.from('players').insert([newPlayerData]).select().single();
      
      if (error) throw error;

      setPlayers(prev => [...prev, data as Player]);
      toast({ title: "Jugador Registrado", description: `${newPlayerData.first_name} ha sido añadido a la plantilla.` });
      setIsDialogOpen(false);
      setPhotoFile(null);
      setBirthDate('');
    } catch (err: any) {
      console.error(err);
      toast({ variant: "destructive", title: "Error", description: err.message || "No se pudo registrar al jugador." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const togglePlayerStatus = async (player: Player) => {
    const newEnabled = !player.enabled;
    const { error } = await supabase.from('players').update({ enabled: newEnabled }).eq('id', player.id);
    
    if (!error) {
      setPlayers(prev => prev.map(p => p.id === player.id ? { ...p, enabled: newEnabled } : p));
      toast({ title: "Estado Actualizado", description: `${player.first_name} ha sido ${newEnabled ? 'habilitado' : 'deshabilitado'}.` });
    }
  };

  const handleViewProfile = (player: Player) => {
    setViewingPlayer(player);
    setIsProfileOpen(true);
  };

  const PlayerTable = ({ playersList, isInactiveView = false }: { playersList: Player[], isInactiveView?: boolean }) => (
    <div className="rounded-md border overflow-hidden bg-white">
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow>
            <TableHead className="w-[250px]">Jugador</TableHead>
            <TableHead>Documento</TableHead>
            <TableHead>Posición</TableHead>
            <TableHead>Condición</TableHead>
            <TableHead className="text-center">{isInactiveView ? 'Habilitar' : 'Estado'}</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow><TableCell colSpan={6} className="text-center py-10">Cargando plantilla...</TableCell></TableRow>
          ) : playersList.length === 0 ? (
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
                      <span className="font-bold text-sm">{player.first_name} {player.last_name}</span>
                      <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">{player.position}</span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-xs font-mono">
                  <span className="text-muted-foreground">{player.doc_type}:</span> {player.doc_num}
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="font-normal text-[10px] uppercase">{player.position}</Badge>
                </TableCell>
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
          <p className="text-muted-foreground">Administra la información de los jugadores del club.</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary text-primary-foreground font-headline">
              <Plus className="mr-2 h-4 w-4" /> Nuevo Jugador
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl font-headline">Registro de Jugador</DialogTitle>
              <DialogDescription>Ingresa los datos obligatorios (*) y sube su foto oficial.</DialogDescription>
            </DialogHeader>
            
            <form onSubmit={handleCreatePlayer} className="space-y-8 py-4">
              <div className="space-y-4">
                <h3 className="text-sm font-semibold flex items-center gap-2 text-primary">
                  <Users className="h-4 w-4" /> 1. Información Personal (Obligatoria)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">Nombres *</Label>
                    <Input id="firstName" name="firstName" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Apellidos *</Label>
                    <Input id="lastName" name="lastName" required />
                  </div>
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
                    <Input id="docNum" name="docNum" required />
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t">
                <h3 className="text-sm font-semibold flex items-center gap-2 text-primary">
                  <Camera className="h-4 w-4" /> 2. Foto y Perfil Físico
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="photo">Foto del Jugador</Label>
                    <Input id="photo" type="file" accept="image/*" onChange={(e) => setPhotoFile(e.target.files?.[0] || null)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Fecha de Nacimiento</Label>
                    <div className="flex items-center gap-2">
                      <Input type="date" name="birthDate" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
                      {age !== null && <Badge variant="secondary" className="h-10 px-3">{age} años</Badge>}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Estatura (cm)</Label>
                    <Input type="number" name="height" placeholder="175" />
                  </div>
                  <div className="space-y-2">
                    <Label>Peso (kg)</Label>
                    <Input type="number" name="weight" placeholder="70" />
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t">
                <h3 className="text-sm font-semibold flex items-center gap-2 text-primary">
                  <Activity className="h-4 w-4" /> 3. Perfil Deportivo
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Posición Natural *</Label>
                    <Select name="position" defaultValue="Mediocentro" required>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {positions.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Posición Secundaria</Label>
                    <Select name="positionSecondary">
                      <SelectTrigger><SelectValue placeholder="Opcional" /></SelectTrigger>
                      <SelectContent>
                        {positions.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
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
                    <Label>Condición Física Actual</Label>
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
                placeholder="Buscar por nombre o documento..."
                className="pl-8 bg-white"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="mb-4">
              <TabsTrigger value="enabled">Habilitados</TabsTrigger>
              <TabsTrigger value="disabled">Inactivos / Salidas</TabsTrigger>
            </TabsList>
            <TabsContent value="enabled" className="mt-0">
              <PlayerTable playersList={filteredPlayers} />
            </TabsContent>
            <TabsContent value="disabled" className="mt-0">
              <PlayerTable playersList={filteredPlayers} isInactiveView />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* --- FICHA TÉCNICA DEL JUGADOR --- */}
      <Dialog open={isProfileOpen} onOpenChange={setIsProfileOpen}>
        <DialogContent className="max-w-2xl p-0 overflow-hidden">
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

              <div className="pt-16 px-8 pb-8 space-y-6">
                <div className="flex justify-between items-start">
                  <div>
                    <h2 className="text-3xl font-bold font-headline">{viewingPlayer.first_name} {viewingPlayer.last_name}</h2>
                    <p className="text-primary font-bold uppercase tracking-widest text-sm">{viewingPlayer.position}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground uppercase font-bold">Estado Sistema</p>
                    <Badge variant={viewingPlayer.enabled ? "outline" : "secondary"} className={cn(viewingPlayer.enabled ? "text-green-600 border-green-200" : "")}>
                      {viewingPlayer.enabled ? 'Habilitado' : 'Deshabilitado'}
                    </Badge>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold flex items-center gap-2 border-b pb-2">
                      <FileText className="h-4 w-4 text-primary" /> Información Personal
                    </h3>
                    <div className="space-y-3">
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
                        <span className="text-muted-foreground">Teléfono</span>
                        <span className="font-medium flex items-center gap-1">
                          <Smartphone className="h-3 w-3" /> {viewingPlayer.phone || 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-sm font-bold flex items-center gap-2 border-b pb-2">
                      <Activity className="h-4 w-4 text-primary" /> Perfil Físico
                    </h3>
                    <div className="space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Estatura</span>
                        <span className="font-medium">{viewingPlayer.height ? `${viewingPlayer.height} cm` : 'N/A'}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Peso</span>
                        <span className="font-medium">{viewingPlayer.weight ? `${viewingPlayer.weight} kg` : 'N/A'}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Posición Secundaria</span>
                        <Badge variant="secondary" className="text-[10px]">{viewingPlayer.position_secondary || 'Ninguna'}</Badge>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-4 flex gap-3">
                  <Button className="flex-1 font-headline" variant="outline" onClick={() => setIsProfileOpen(false)}>Cerrar Ficha</Button>
                  <Button className="flex-1 font-headline">Editar Información</Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
