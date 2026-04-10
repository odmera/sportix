
"use client"

import { useState, useMemo, useEffect } from 'react'
import { 
  Ticket, 
  Plus, 
  Search, 
  Calendar as CalendarIcon,
  ChevronRight,
  Shield,
  Trophy,
  ArrowLeft
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from '@/hooks/use-toast'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { cn, formatNumber } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { useUserSession } from '@/contexts/user-role-context'
import { Skeleton } from '@/components/ui/skeleton'
import type { Raffle, RaffleNumber } from '@/lib/types'

export default function RifasPage() {
  const { toast } = useToast();
  const supabase = createClient();
  const { clubId } = useUserSession();
  
  const [selectedRaffleId, setSelectedRaffleId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [raffles, setRaffles] = useState<Raffle[]>([]);
  const [teams, setTeams] = useState<{id: string, name: string}[]>([
    { id: 't1', name: 'Real Amigos A' },
    { id: 't2', name: 'Real Amigos B' },
    { id: 't3', name: 'Real Amigas' },
  ]);
  const [numbers, setNumbers] = useState< RaffleNumber[]>([]);
  const [editingNumber, setEditingNumber] = useState<RaffleNumber | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!clubId) return;
      setIsLoading(true);
      try {
        const [rafflesRes, teamsRes] = await Promise.all([
          supabase.from('raffles').select('*').eq('idclub', clubId).order('draw_date', { ascending: true }),
          supabase.from('teams').select('id, name').eq('club_id', clubId)
        ]);
        if (rafflesRes.data) setRaffles(rafflesRes.data as Raffle[]);
        if (teamsRes.data && teamsRes.data.length > 0) setTeams(teamsRes.data);
      } catch (error) {
        console.error("Error al cargar rifas:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [clubId, supabase]);

  const activeRaffle = useMemo(() => raffles.find(r => r.id === selectedRaffleId), [selectedRaffleId, raffles]);

  const handleSelectRaffle = (id: string) => {
    setSelectedRaffleId(id);
    setNumbers(Array.from({ length: 100 }, (_, i) => ({
      id: `n-${i}`, raffle_id: id, number: i.toString().padStart(2, '0'), status: 'available'
    })));
  };

  const handleCreateRaffle = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!clubId) return;
    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const raffleData = {
      name: formData.get('name') as string,
      draw_date: formData.get('drawDate') as string,
      price_per_number: Number(formData.get('price')),
      prize: formData.get('prize') as string,
      idteam: formData.get('teamId') === 'all' ? null : formData.get('teamId'),
      idclub: clubId,
      status: 'active',
      total_numbers: 100
    };

    try {
      const { data, error } = await supabase
        .from('raffles')
        .insert(raffleData)
        .select()
        .single();

      if (error) throw error;

      setRaffles(prev => [data as Raffle, ...prev]);
      setIsCreateDialogOpen(false);
      toast({ title: "Rifa Creada", description: `"${raffleData.name}" ha sido registrada exitosamente.` });
    } catch (error: any) {
      toast({ variant: 'destructive', title: "Error al crear", description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateNumber = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingNumber) return;
    const formData = new FormData(e.currentTarget);
    setNumbers(prev => prev.map(n => n.id === editingNumber.id ? { ...n, status: formData.get('status') as any, buyer_name: formData.get('buyerName') as string } : n));
    setEditingNumber(null);
    toast({ title: "Número Guardado" });
  };

  if (!selectedRaffleId) {
    return (
      <div className="space-y-6">
        <div className="flex justify-end">
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2"><Plus className="h-4 w-4" /> Nueva Rifa</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Crear Nueva Rifa</DialogTitle>
                <DialogDescription>Define los premios y reglas del sorteo.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateRaffle} className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nombre de la Rifa *</Label>
                  <Input id="name" name="name" placeholder="Ej: Rifa Pro-Uniformes" required />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="price">Precio por Número *</Label>
                    <Input id="price" name="price" type="number" placeholder="10000" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="drawDate">Fecha del Sorteo *</Label>
                    <Input id="drawDate" name="drawDate" type="date" required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="prize">Premio Principal *</Label>
                  <Input id="prize" name="prize" placeholder="Ej: Bicicleta de montaña" required />
                </div>
                <div className="space-y-2">
                  <Label>Equipo Responsable (Opcional)</Label>
                  <Select name="teamId" defaultValue="all">
                    <SelectTrigger>
                      <SelectValue placeholder="Rifa de todo el club" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todo el Club</SelectItem>
                      {teams.map(t => (
                        <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Guardando..." : "Crear Rifa"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {isLoading ? (
            <>
              <Skeleton className="h-48 w-full" />
              <Skeleton className="h-48 w-full" />
              <Skeleton className="h-48 w-full" />
            </>
          ) : raffles.length > 0 ? (
            raffles.map(raffle => (
              <Card key={raffle.id} className="hover:shadow-md transition-all border-t-4 border-t-primary overflow-hidden">
                <CardHeader>
                  <div className="flex justify-between mb-2">
                    <Badge className="bg-primary/10 text-primary">ACTIVA</Badge>
                    <p className="text-xs font-bold text-primary flex items-center gap-1">
                      <CalendarIcon className="h-3 w-3" /> {format(new Date(raffle.draw_date), 'dd MMM', { locale: es })}
                    </p>
                  </div>
                  <CardTitle className="text-xl font-headline">{raffle.name}</CardTitle>
                  <CardDescription className="flex items-center gap-1 mt-1">
                    <Trophy className="h-3.5 w-3.5 text-amber-500" /> {raffle.prize}
                  </CardDescription>
                  <Badge variant="secondary" className="mt-2 font-normal text-[10px] w-fit">
                    <Shield className="h-2.5 w-2.5 mr-1" /> 
                    {raffle.idteam ? teams.find(t => t.id === raffle.idteam)?.name : "Rifa del Club"}
                  </Badge>
                </CardHeader>
                <CardContent>
                  <div className="flex justify-between text-[10px] font-black uppercase text-muted-foreground mb-2">
                    <span>Progreso de Venta</span>
                    <span>0%</span>
                  </div>
                  <Progress value={0} className="h-1.5" />
                </CardContent>
                <CardFooter className="bg-muted/30 pt-4 border-t">
                  <Button className="w-full gap-2 font-headline" onClick={() => handleSelectRaffle(raffle.id)}>
                    Gestionar Números <ChevronRight className="h-4 w-4" />
                  </Button>
                </CardFooter>
              </Card>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed rounded-xl bg-muted/30 text-muted-foreground col-span-full text-center">
              <Ticket className="h-12 w-12 opacity-20 mb-4" />
              <p className="font-bold text-lg">No hay rifas activas</p>
              <p className="text-sm max-w-xs mt-1">¡Crea el primer sorteo para empezar a recaudar fondos para tu club!</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => setSelectedRaffleId(null)} className="rounded-full h-8 w-8">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex flex-col">
          <h2 className="text-xl font-bold font-headline">{activeRaffle?.name}</h2>
          <p className="text-muted-foreground text-xs">Premio: {activeRaffle?.prize} • Sorteo: {activeRaffle?.draw_date ? format(new Date(activeRaffle.draw_date), "PPP", { locale: es }) : '...'}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="border-b">
            <CardTitle>Panel de Números (00-99)</CardTitle>
            <CardDescription>Haz clic en un número para registrar el comprador.</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
              {numbers.map(num => (
                <button
                  key={num.id}
                  onClick={() => setEditingNumber(num)}
                  className={cn(
                    "h-10 flex items-center justify-center rounded border font-black text-xs transition-all",
                    num.status === 'available' ? "bg-white hover:border-primary" : "bg-primary text-primary-foreground border-primary"
                  )}
                >
                  {num.number}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Control de Búsqueda</CardTitle></CardHeader>
            <CardContent>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Buscar por nombre o número..." className="pl-8" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-primary text-primary-foreground">
            <CardHeader>
              <CardTitle className="text-lg">Resumen de Ventas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Números Vendidos:</span>
                <span className="font-bold">0 / 100</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Total Recaudado:</span>
                <span className="font-bold text-xl">$0</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={!!editingNumber} onOpenChange={open => !open && setEditingNumber(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Gestionar Número {editingNumber?.number}</DialogTitle></DialogHeader>
          {editingNumber && (
            <form onSubmit={handleUpdateNumber} className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Estado de la Boleta</Label>
                <Select name="status" defaultValue={editingNumber.status}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">Disponible</SelectItem>
                    <SelectItem value="reserved">Reservado (Apartado)</SelectItem>
                    <SelectItem value="paid">Pagado (Vendido)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="buyerName">Nombre del Comprador</Label>
                <Input id="buyerName" name="buyerName" defaultValue={editingNumber.buyer_name} placeholder="Ej: Carlos Ruiz" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="buyerPhone">Teléfono de Contacto</Label>
                <Input id="buyerPhone" name="buyerPhone" placeholder="300..." />
              </div>
              <DialogFooter><Button type="submit">Guardar Cambios</Button></DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
