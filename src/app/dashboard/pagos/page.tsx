"use client"

import { useState, useMemo } from 'react'
import { 
  Plus, 
  Search, 
  ArrowLeft,
  Calendar as CalendarIcon,
  DollarSign,
  CheckCircle2,
  ChevronRight,
  Shield,
  History,
  AlertCircle
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from '@/hooks/use-toast'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { cn, formatNumber } from '@/lib/utils'
import type { CollectionEvent, EventPayment, Player } from '@/lib/types'

// Mock Data
const mockTeams = [
  { id: 't1', name: 'Real Amigos A' },
  { id: 't2', name: 'Real Amigos B' },
];

const mockPlayers: Player[] = [
  { id: 'p1', first_name: 'Juan', last_name: 'Rodríguez', position: 'Delantero', enabled: true, club_id: 'c1', team_id: 't1', status: 'Activo', doc_num: '1', doc_type: 'C' },
  { id: 'p2', first_name: 'Mateo', last_name: 'Casas', position: 'Portero', enabled: true, club_id: 'c1', team_id: 't1', status: 'Activo', doc_num: '2', doc_type: 'C' },
];

const mockEvents: CollectionEvent[] = [
  { id: 'e1', name: 'Inscripción Copa Trinches', deadline: '2024-06-15', amount_required: 50000, description: 'Pago oficial.', status: 'active', club_id: 'c1', team_id: 't1' },
];

export default function PagosPage() {
  const { toast } = useToast();
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [payments, setPayments] = useState<EventPayment[]>([]);
  
  const [isPartialDialogOpen, setIsPartialDialogOpen] = useState(false);
  const [activePaymentToUpdate, setActivePaymentToUpdate] = useState<EventPayment | null>(null);
  const [partialAmount, setPartialAmount] = useState<string>('');
  const [partialDate, setPartialDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));

  const activeEvent = useMemo(() => mockEvents.find(e => e.id === selectedEventId), [selectedEventId]);

  const handleSelectEvent = (id: string) => {
    setSelectedEventId(id);
    setPayments(mockPlayers.map(p => ({
      id: `pay-${p.id}`,
      event_id: id,
      player_id: p.id,
      player_name: `${p.first_name} ${p.last_name}`,
      amount_paid: p.id === 'p1' ? 20000 : 0,
      status: 'pending'
    })));
  };

  const handleTotalPayment = (paymentId: string) => {
    if (!activeEvent) return;
    setPayments(prev => prev.map(p => p.id === paymentId ? { ...p, status: 'paid', amount_paid: activeEvent.amount_required } : p));
    toast({ title: "Pago Completado" });
  };

  const handleSavePartialPayment = () => {
    if (!activePaymentToUpdate || !activeEvent || !partialAmount) return;
    const amountToAdd = parseFloat(partialAmount);
    setPayments(prev => prev.map(p => {
      if (p.id === activePaymentToUpdate.id) {
        const newTotal = p.amount_paid + amountToAdd;
        return {
          ...p,
          amount_paid: newTotal,
          status: newTotal >= activeEvent.amount_required ? 'paid' : 'pending',
          date: partialDate
        };
      }
      return p;
    }));
    setIsPartialDialogOpen(false);
    setPartialAmount('');
    toast({ title: "Abono Registrado", description: `+$${formatNumber(amountToAdd)}` });
  };

  if (!selectedEventId) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold font-headline">Control de Recaudos</h2>
          <Button className="gap-2"><Plus className="h-4 w-4" /> Nuevo Evento</Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mockEvents.map(event => (
            <Card key={event.id} className="hover:shadow-md transition-all border-t-4 border-t-primary">
              <CardHeader>
                <div className="flex justify-between mb-2">
                  <Badge variant="outline">{format(new Date(event.deadline), 'dd MMM', { locale: es })}</Badge>
                  <Badge className="bg-primary/10 text-primary">ACTIVO</Badge>
                </div>
                <CardTitle className="text-xl font-headline">{event.name}</CardTitle>
                <Badge variant="secondary" className="mt-2 font-normal text-[10px]">
                  <Shield className="h-2.5 w-2.5 mr-1" /> {event.team_id ? mockTeams.find(t => t.id === event.team_id)?.name : "Todo el Club"}
                </Badge>
              </CardHeader>
              <CardContent>
                <div className="flex justify-between items-end mb-2">
                  <p className="text-lg font-black text-primary">${formatNumber(event.amount_required)}</p>
                  <p className="text-sm font-bold">Meta: 40%</p>
                </div>
                <Progress value={40} className="h-2" />
              </CardContent>
              <CardFooter className="bg-muted/30 pt-4 border-t">
                <Button className="w-full gap-2 font-headline" onClick={() => handleSelectEvent(event.id)}>
                  Gestionar Recaudo <ChevronRight className="h-4 w-4" />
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
        <Button variant="outline" size="icon" onClick={() => setSelectedEventId(null)} className="rounded-full h-8 w-8">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h2 className="text-2xl font-bold font-headline">{activeEvent?.name}</h2>
          <p className="text-muted-foreground text-sm flex items-center gap-2">
            <CalendarIcon className="h-3.5 w-3.5" /> Límite: {activeEvent?.deadline}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="bg-green-50 border-green-100">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center text-green-600">
              <DollarSign className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground font-black uppercase">Recaudado</p>
              <p className="text-2xl font-black text-green-700">
                ${formatNumber(payments.reduce((acc, p) => acc + p.amount_paid, 0))}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="border-b">
          <div className="relative w-full">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar jugador..." className="pl-8 bg-white" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>Jugador</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Pagado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments
                .filter(p => p.player_name.toLowerCase().includes(searchTerm.toLowerCase()))
                .map((p) => {
                  const required = activeEvent?.amount_required || 0;
                  const percent = (p.amount_paid / required) * 100;
                  return (
                    <TableRow key={p.id}>
                      <TableCell className="font-bold">{p.player_name}</TableCell>
                      <TableCell className="w-[200px]"><Progress value={percent} className="h-1.5" /></TableCell>
                      <TableCell className="text-right font-black">${formatNumber(p.amount_paid)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {p.status === 'pending' ? (
                            <>
                              <Button variant="outline" size="sm" onClick={() => { setActivePaymentToUpdate(p); setIsPartialDialogOpen(true); }}>
                                <History className="mr-1 h-3 w-3" /> Abono
                              </Button>
                              <Button size="sm" onClick={() => handleTotalPayment(p.id)}>
                                <CheckCircle2 className="mr-1 h-3 w-3" /> Total
                              </Button>
                            </>
                          ) : <Badge className="bg-green-600">PAGADO</Badge>}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isPartialDialogOpen} onOpenChange={setIsPartialDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Registrar Abono</DialogTitle>
            <DialogDescription>Pago parcial para {activePaymentToUpdate?.player_name}.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Monto ($)</Label>
              <Input type="number" value={partialAmount} onChange={(e) => setPartialAmount(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Fecha</Label>
              <Input type="date" value={partialDate} onChange={(e) => setPartialDate(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPartialDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSavePartialPayment} disabled={!partialAmount}>Guardar Abono</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
