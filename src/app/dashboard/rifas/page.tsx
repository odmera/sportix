"use client"

import { useState, useMemo } from 'react'
import { 
  Ticket, 
  Plus, 
  Search, 
  Share2, 
  Calendar as CalendarIcon,
  DollarSign,
  CheckCircle2,
  Clock,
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
import type { Raffle, RaffleNumber, Player } from '@/lib/types'

// Mock Data
const mockTeams = [
  { id: 't1', name: 'Real Amigos A' },
  { id: 't2', name: 'Real Amigos B' },
];

const mockPlayers: Player[] = [
  { id: 'p1', first_name: 'Juan', last_name: 'Rodríguez', position: 'Delantero', enabled: true, club_id: 'c1', team_id: 't1', status: 'Activo', doc_num: '1', doc_type: 'C' },
];

const mockRaffles: Raffle[] = [
  { id: 'r1', name: 'Rifa Pro-Uniformes', draw_date: '2024-06-30', price_per_number: 10000, total_numbers: 100, prize: 'Bicicleta Specialized', status: 'active', club_id: 'c1', team_id: 't1' },
];

export default function RifasPage() {
  const { toast } = useToast();
  const [selectedRaffleId, setSelectedRaffleId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [numbers, setNumbers] = useState<RaffleNumber[]>([]);
  const [editingNumber, setEditingNumber] = useState<RaffleNumber | null>(null);

  const activeRaffle = useMemo(() => mockRaffles.find(r => r.id === selectedRaffleId), [selectedRaffleId]);

  const handleSelectRaffle = (id: string) => {
    setSelectedRaffleId(id);
    setNumbers(Array.from({ length: 100 }, (_, i) => ({
      id: `n-${i}`, raffle_id: id, number: i.toString().padStart(2, '0'), status: 'available'
    })));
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
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold font-headline">Gestión de Rifas</h2>
          <Button className="gap-2"><Plus className="h-4 w-4" /> Nueva Rifa</Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mockRaffles.map(raffle => (
            <Card key={raffle.id} className="hover:shadow-md transition-all border-t-4 border-t-primary">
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
                <Badge variant="secondary" className="mt-2 font-normal text-[10px]">
                  <Shield className="h-2.5 w-2.5 mr-1" /> {raffle.team_id ? mockTeams.find(t => t.id === raffle.team_id)?.name : "Rifa del Club"}
                </Badge>
              </CardHeader>
              <CardContent>
                <div className="flex justify-between text-xs font-black uppercase text-muted-foreground mb-2">
                  <span>Progreso: 15%</span>
                  <span>$150.000 / $1.000.000</span>
                </div>
                <Progress value={15} className="h-2" />
              </CardContent>
              <CardFooter className="bg-muted/30 pt-4 border-t">
                <Button className="w-full gap-2 font-headline" onClick={() => handleSelectRaffle(raffle.id)}>
                  Gestionar Números <ChevronRight className="h-4 w-4" />
                </Button>
              </CardFooter>
            </Card>
          ))}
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
        <div>
          <h2 className="text-2xl font-bold font-headline">{activeRaffle?.name}</h2>
          <p className="text-muted-foreground text-sm">Premio: {activeRaffle?.prize} • Sorteo: {activeRaffle?.draw_date}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="border-b">
            <CardTitle>Panel de Números</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
              {numbers.map(num => (
                <button
                  key={num.id}
                  onClick={() => setEditingNumber(num)}
                  className={cn(
                    "h-10 flex items-center justify-center rounded border font-black text-xs transition-all",
                    num.status === 'available' ? "bg-white" : "bg-primary text-primary-foreground border-primary"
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
            <CardHeader><CardTitle className="text-base">Buscar Comprador</CardTitle></CardHeader>
            <CardContent>
              <Input placeholder="Nombre o número..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={!!editingNumber} onOpenChange={open => !open && setEditingNumber(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Número {editingNumber?.number}</DialogTitle></DialogHeader>
          {editingNumber && (
            <form onSubmit={handleUpdateNumber} className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Estado</Label>
                <Select name="status" defaultValue={editingNumber.status}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">Disponible</SelectItem>
                    <SelectItem value="paid">Pagado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Comprador</Label>
                <Input name="buyerName" defaultValue={editingNumber.buyer_name} placeholder="Nombre completo" />
              </div>
              <DialogFooter><Button type="submit">Guardar</Button></DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
