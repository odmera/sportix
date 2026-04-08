
"use client"

import { useState, useMemo } from 'react'
import { 
  Ticket, 
  Plus, 
  Search, 
  Share2, 
  Calendar as CalendarIcon,
  DollarSign,
  User,
  Phone,
  CheckCircle2,
  Clock,
  ChevronRight,
  Filter,
  Users,
  ArrowLeft,
  ChevronLeft
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from '@/hooks/use-toast'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { cn, formatNumber } from '@/lib/utils'
import type { Raffle, RaffleNumber, Player } from '@/lib/types'

// --- DATOS MOCK ---
const mockPlayers: Player[] = [
  { id: 'p1', first_name: 'Juan', last_name: 'Rodríguez', position: 'Delantero', enabled: true, club_id: 'c1', team_id: 't1', status: 'Activo', doc_num: '1', doc_type: 'C' },
  { id: 'p2', first_name: 'Mateo', last_name: 'Casas', position: 'Portero', enabled: true, club_id: 'c1', team_id: 't1', status: 'Activo', doc_num: '2', doc_type: 'C' }
];

const mockRaffles: Raffle[] = [
  { 
    id: 'r1', 
    name: 'Gran Rifa Pro-Uniformes', 
    draw_date: '2024-06-30', 
    price_per_number: 10000, 
    total_numbers: 100, 
    prize: 'Bicicleta de Montaña', 
    status: 'active',
    club_id: 'c1' 
  },
  { 
    id: 'r2', 
    name: 'Sorteo Día del Padre', 
    draw_date: '2024-06-15', 
    price_per_number: 5000, 
    total_numbers: 100, 
    prize: 'Asado para 10 personas', 
    status: 'active',
    club_id: 'c1' 
  },
];

const generateMockNumbers = (raffleId: string): RaffleNumber[] => {
  return Array.from({ length: 100 }, (_, i) => ({
    id: `num-${raffleId}-${i}`,
    raffle_id: raffleId,
    number: i.toString().padStart(2, '0'),
    status: i % 15 === 0 ? 'paid' : i % 7 === 0 ? 'reserved' : 'available',
    buyer_name: i % 15 === 0 ? 'Carlos Pérez' : i % 7 === 0 ? 'Ana Gómez' : undefined,
    seller_name: i % 7 === 0 || i % 15 === 0 ? 'Juan Rodríguez' : undefined
  }));
};

export default function RifasPage() {
  const { toast } = useToast();
  const [selectedRaffleId, setSelectedRaffleId] = useState<string | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingNumber, setEditingNumber] = useState<RaffleNumber | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [numbers, setNumbers] = useState<RaffleNumber[]>([]);

  const activeRaffle = useMemo(() => mockRaffles.find(r => r.id === selectedRaffleId), [selectedRaffleId]);

  const handleSelectRaffle = (id: string) => {
    setSelectedRaffleId(id);
    setNumbers(generateMockNumbers(id));
  };

  const stats = useMemo(() => {
    if (!activeRaffle) return null;
    const paid = numbers.filter(n => n.status === 'paid').length;
    const reserved = numbers.filter(n => n.status === 'reserved').length;
    const available = numbers.filter(n => n.status === 'available').length;
    const totalRevenue = paid * activeRaffle.price_per_number;
    const potentialRevenue = (paid + reserved) * activeRaffle.price_per_number;
    
    return { paid, reserved, available, totalRevenue, potentialRevenue };
  }, [numbers, activeRaffle]);

  const handleUpdateNumber = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    if (!editingNumber) return;

    const updatedNumbers = numbers.map(n => {
      if (n.id === editingNumber.id) {
        return {
          ...n,
          status: formData.get('status') as RaffleNumber['status'],
          buyer_name: formData.get('buyerName') as string,
          buyer_phone: formData.get('buyerPhone') as string,
          seller_id: formData.get('sellerId') as string,
          seller_name: mockPlayers.find(p => p.id === formData.get('sellerId'))?.first_name || n.seller_name
        };
      }
      return n;
    });

    setNumbers(updatedNumbers);
    setEditingNumber(null);
    toast({ title: "Número Actualizado", description: `El número ${editingNumber.number} ha sido guardado.` });
  };

  const shareOnWhatsApp = () => {
    if (!activeRaffle) return;
    const availableNumbers = numbers.filter(n => n.status === 'available').map(n => n.number).join(', ');
    const text = `*${activeRaffle.name}* ⚽\n\n🎁 *Premio:* ${activeRaffle.prize}\n📅 *Sorteo:* ${format(new Date(activeRaffle.draw_date), 'dd/MM/yyyy')}\n💰 *Precio:* $${formatNumber(activeRaffle.price_per_number)}\n\n🎟️ *Números Disponibles:* \n${availableNumbers}\n\n¡Apoya al equipo y participa!`;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  // --- VISTA DE LISTADO ---
  if (!selectedRaffleId) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold font-headline">Gestión de Rifas</h2>
            <p className="text-muted-foreground text-sm">Selecciona una rifa activa para gestionar sus números y ventas.</p>
          </div>
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" /> Nueva Rifa
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Configurar Nueva Rifa</DialogTitle>
                <DialogDescription>Define los parámetros para el sorteo.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Nombre de la Rifa</Label>
                  <Input placeholder="Ej: Rifa Pro-Uniformes" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Fecha Sorteo</Label>
                    <Input type="date" />
                  </div>
                  <div className="space-y-2">
                    <Label>Precio por Número</Label>
                    <Input type="number" placeholder="10000" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Premio Principal</Label>
                  <Input placeholder="Ej: Bicicleta de Montaña" />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>Cancelar</Button>
                <Button onClick={() => setIsCreateDialogOpen(false)}>Crear Rifa</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mockRaffles.map((raffle) => (
            <Card key={raffle.id} className="hover:shadow-md transition-all border-t-4 border-t-primary">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <Badge variant="secondary" className="font-normal">Activa</Badge>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <CalendarIcon className="h-3 w-3" /> {format(new Date(raffle.draw_date), 'dd MMM', { locale: es })}
                  </p>
                </div>
                <CardTitle className="text-xl mt-2 font-headline">{raffle.name}</CardTitle>
                <CardDescription className="flex items-center gap-1">
                  <Ticket className="h-3 w-3" /> Premio: {raffle.prize}
                </CardDescription>
              </CardHeader>
              <CardContent className="pb-4">
                <div className="space-y-2 mt-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground font-medium">Precio Boleta:</span>
                    <span className="font-bold text-primary">${formatNumber(raffle.price_per_number)}</span>
                  </div>
                  <div className="pt-2">
                    <p className="text-[10px] text-muted-foreground font-bold uppercase mb-1">Recaudación estimada</p>
                    <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary" style={{ width: '45%' }} />
                    </div>
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button className="w-full gap-2" onClick={() => handleSelectRaffle(raffle.id)}>
                  Gestionar Números <ChevronRight className="h-4 w-4" />
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // --- VISTA DE DETALLE ---
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => setSelectedRaffleId(null)} className="rounded-full h-8 w-8">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h2 className="text-2xl font-bold font-headline">{activeRaffle.name}</h2>
            <p className="text-muted-foreground text-sm flex items-center gap-2">
              Premio: {activeRaffle.prize} • Sorteo: {format(new Date(activeRaffle.draw_date), 'dd MMM, yyyy', { locale: es })}
            </p>
          </div>
        </div>
        
        <div className="flex gap-2">
          <Button variant="outline" onClick={shareOnWhatsApp} className="gap-2">
            <Share2 className="h-4 w-4" /> Compartir WhatsApp
          </Button>
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="bg-primary/5">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Pagados</p>
                <p className="text-2xl font-black">{stats.paid} / {activeRaffle.total_numbers}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-amber-50">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-600">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Reservados</p>
                <p className="text-2xl font-black">{stats.reserved}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-green-50">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                <DollarSign className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Recaudado</p>
                <p className="text-2xl font-black text-green-700">${formatNumber(stats.totalRevenue)}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-blue-50">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                <Ticket className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Meta</p>
                <p className="text-2xl font-black text-blue-700">${formatNumber(stats.potentialRevenue)}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="border-b pb-4">
            <CardTitle className="font-headline text-lg">Panel de Números</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2">
              {numbers.map((num) => (
                <button
                  key={num.id}
                  onClick={() => setEditingNumber(num)}
                  className={cn(
                    "h-10 flex items-center justify-center rounded-md border text-xs font-bold transition-all hover:scale-110",
                    num.status === 'available' ? "bg-white border-muted-foreground/20 text-muted-foreground" :
                    num.status === 'reserved' ? "bg-amber-100 border-amber-300 text-amber-700 shadow-sm" :
                    "bg-primary text-primary-foreground border-primary shadow-md"
                  )}
                >
                  {num.number}
                </button>
              ))}
            </div>
          </CardContent>
          <CardFooter className="bg-muted/30 border-t p-4 justify-center gap-6 text-[10px] font-bold uppercase">
            <div className="flex items-center gap-2 text-muted-foreground">
              <div className="h-3 w-3 bg-white border rounded" /> Disponible
            </div>
            <div className="flex items-center gap-2 text-amber-600">
              <div className="h-3 w-3 bg-amber-100 border border-amber-300 rounded" /> Reservado
            </div>
            <div className="flex items-center gap-2 text-primary">
              <div className="h-3 w-3 bg-primary rounded" /> Pagado
            </div>
          </CardFooter>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Search className="h-4 w-4 text-primary" /> Buscar Comprador
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input 
                placeholder="Nombre o número..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <div className="space-y-2">
                {numbers
                  .filter(n => n.buyer_name?.toLowerCase().includes(searchTerm.toLowerCase()) || n.number.includes(searchTerm))
                  .slice(0, 5)
                  .map(n => (
                    <div key={n.id} className="flex items-center justify-between p-2 rounded border bg-muted/20 text-sm">
                      <span className="font-black text-primary">#{n.number}</span>
                      <span className="flex-1 ml-3 truncate font-medium">{n.buyer_name || 'Sin asignar'}</span>
                      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setEditingNumber(n)}>
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  ))
                }
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={!!editingNumber} onOpenChange={(open) => !open && setEditingNumber(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Ticket className="h-5 w-5 text-primary" /> Número {editingNumber?.number}
            </DialogTitle>
            <DialogDescription>Actualiza la información de venta.</DialogDescription>
          </DialogHeader>
          {editingNumber && (
            <form onSubmit={handleUpdateNumber} className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Estado del Número</Label>
                <Select name="status" defaultValue={editingNumber.status}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">Disponible</SelectItem>
                    <SelectItem value="reserved">Reservado</SelectItem>
                    <SelectItem value="paid">Pagado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Comprador</Label>
                  <Input name="buyerName" defaultValue={editingNumber.buyer_name} placeholder="Nombre completo" />
                </div>
                <div className="space-y-2">
                  <Label>Teléfono</Label>
                  <Input name="buyerPhone" defaultValue={editingNumber.buyer_phone} placeholder="Ej: 300..." />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Vendedor (Jugador)</Label>
                <Select name="sellerId" defaultValue={editingNumber.seller_id}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona el jugador" />
                  </SelectTrigger>
                  <SelectContent>
                    {mockPlayers.map(p => (
                      <SelectItem key={p.id} value={p.id}>{p.first_name} {p.last_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter className="pt-4 border-t">
                <Button type="button" variant="outline" onClick={() => setEditingNumber(null)}>Cerrar</Button>
                <Button type="submit">Guardar Cambios</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
