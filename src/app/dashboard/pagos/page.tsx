"use client"

import { useState, useMemo } from 'react'
import { 
  Plus, 
  Search, 
  Download,
  ArrowLeft,
  Calendar as CalendarIcon,
  DollarSign,
  CheckCircle2,
  ChevronRight,
  Trophy,
  AlertCircle,
  History,
  Shield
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

// --- DATOS MOCK ---
const mockTeams = [
  { id: 't1', name: 'Real Amigos A' },
  { id: 't2', name: 'Real Amigos B' },
  { id: 't3', name: 'Real Amigas' },
];

const mockPlayers: Player[] = [
  { id: 'p1', first_name: 'Juan', last_name: 'Rodríguez', position: 'Delantero', enabled: true, club_id: 'c1', team_id: 't1', status: 'Activo', doc_num: '1', doc_type: 'C' },
  { id: 'p2', first_name: 'Mateo', last_name: 'Casas', position: 'Portero', enabled: true, club_id: 'c1', team_id: 't1', status: 'Activo', doc_num: '2', doc_type: 'C' },
  { id: 'p3', first_name: 'Carlos', last_name: 'Ruiz', position: 'Defensa', enabled: true, club_id: 'c1', team_id: 't1', status: 'Activo', doc_num: '3', doc_type: 'C' },
];

const mockEvents: CollectionEvent[] = [
  { id: 'e1', name: 'Inscripción Copa Trinches', deadline: '2024-06-15', amount_required: 50000, description: 'Pago de entrada al torneo oficial del semestre.', status: 'active', club_id: 'c1', team_id: 't1' },
  { id: 'e2', name: 'Nuevos Uniformes 2024', deadline: '2024-07-01', amount_required: 120000, description: 'Kit completo: Camiseta, pantaloneta y medias.', status: 'active', club_id: 'c1' },
];

const generateMockPayments = (eventId: string): EventPayment[] => {
  return mockPlayers.map(p => ({
    id: `pay-${eventId}-${p.id}`,
    event_id: eventId,
    player_id: p.id,
    player_name: `${p.first_name} ${p.last_name}`,
    amount_paid: p.id === 'p1' ? 50000 : p.id === 'p2' ? 15000 : 0,
    status: p.id === 'p1' ? 'paid' : 'pending',
    date: p.id === 'p1' ? '2024-05-20' : p.id === 'p2' ? '2024-05-22' : undefined
  }));
};

export default function PagosPage() {
  const { toast } = useToast();
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [payments, setPayments] = useState<EventPayment[]>([]);
  
  // Estados para pago parcial
  const [isPartialDialogOpen, setIsPartialDialogOpen] = useState(false);
  const [activePaymentToUpdate, setActivePaymentToUpdate] = useState<EventPayment | null>(null);
  const [partialAmount, setPartialAmount] = useState<string>('');
  const [partialDate, setPartialDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));

  const activeEvent = useMemo(() => mockEvents.find(e => e.id === selectedEventId), [selectedEventId]);

  const handleSelectEvent = (id: string) => {
    setSelectedEventId(id);
    setPayments(generateMockPayments(id));
  };

  const stats = useMemo(() => {
    if (!activeEvent) return null;
    const paidFullCount = payments.filter(p => p.amount_paid >= activeEvent.amount_required).length;
    const totalCollected = payments.reduce((acc, p) => acc + p.amount_paid, 0);
    const targetTotal = mockPlayers.length * activeEvent.amount_required;
    const progress = (totalCollected / targetTotal) * 100;

    return { paidFullCount, totalCollected, targetTotal, progress };
  }, [payments, activeEvent]);

  const handleTotalPayment = (paymentId: string) => {
    if (!activeEvent) return;
    setPayments(prev => prev.map(p => {
      if (p.id === paymentId) {
        return {
          ...p,
          status: 'paid',
          amount_paid: activeEvent.amount_required,
          date: format(new Date(), 'yyyy-MM-dd')
        };
      }
      return p;
    }));
    toast({ title: "Pago Total Registrado", description: "Se ha completado el pago del jugador." });
  };

  const handleOpenPartialDialog = (payment: EventPayment) => {
    setActivePaymentToUpdate(payment);
    setPartialAmount('');
    setIsPartialDialogOpen(true);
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
    setActivePaymentToUpdate(null);
    toast({ title: "Abono Registrado", description: `Se sumaron $${formatNumber(amountToAdd)} al saldo del jugador.` });
  };

  // --- VISTA DE LISTADO DE EVENTOS ---
  if (!selectedEventId) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold font-headline">Recaudos por Evento</h2>
            <p className="text-muted-foreground text-sm">Gestiona cobros específicos como inscripciones, uniformes o cuotas extra.</p>
          </div>
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 shadow-sm">
                <Plus className="h-4 w-4" /> Nuevo Evento de Cobro
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Crear Nuevo Evento de Pago</DialogTitle>
                <DialogDescription>Define el concepto, el equipo responsable y el valor a recaudar.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Nombre del Evento</Label>
                  <Input placeholder="Ej: Inscripción Torneo Verano" className="bg-white" />
                </div>
                <div className="space-y-2">
                  <Label>Equipo Responsable (Opcional)</Label>
                  <Select defaultValue="all">
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder="Selecciona un equipo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todo el Club</SelectItem>
                      {mockTeams.map(t => (
                        <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Monto por Jugador ($)</Label>
                    <Input type="number" placeholder="0" className="bg-white" />
                  </div>
                  <div className="space-y-2">
                    <Label>Fecha Límite</Label>
                    <Input type="date" className="bg-white" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Descripción Breve</Label>
                  <Input placeholder="Detalles sobre el recaudo..." className="bg-white" />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>Cancelar</Button>
                <Button onClick={() => setIsCreateDialogOpen(false)}>Crear Evento</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mockEvents.map((event) => {
            const team = event.team_id ? mockTeams.find(t => t.id === event.team_id) : null;
            return (
              <Card key={event.id} className="hover:shadow-md transition-all border-t-4 border-t-primary group">
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start mb-2">
                    <Badge className="bg-primary/10 text-primary hover:bg-primary/10 border-primary/20">ACTIVO</Badge>
                    <div className="text-right">
                      <p className="text-[10px] font-black uppercase text-muted-foreground tracking-tight">LIMITE</p>
                      <p className="text-xs font-bold text-primary flex items-center gap-1">
                        <CalendarIcon className="h-3 w-3" /> {format(new Date(event.deadline), 'dd MMM', { locale: es })}
                      </p>
                    </div>
                  </div>
                  <CardTitle className="text-xl font-headline group-hover:text-primary transition-colors">{event.name}</CardTitle>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="secondary" className="font-normal text-[10px] bg-muted/50">
                      <Shield className="h-2.5 w-2.5 mr-1" />
                      {team ? team.name : "Recaudo del Club"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="pb-4">
                  <div className="mt-4 space-y-4">
                    <div className="flex justify-between items-end">
                      <div>
                        <p className="text-[10px] text-muted-foreground font-black uppercase mb-0.5">VALOR POR CUPO</p>
                        <p className="text-lg font-black text-primary leading-none">${formatNumber(event.amount_required)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] text-muted-foreground font-black uppercase mb-0.5">PROGRESO</p>
                        <p className="text-sm font-bold text-green-600 leading-none">33%</p>
                      </div>
                    </div>
                    <Progress value={33} className="h-2" />
                  </div>
                </CardContent>
                <CardFooter className="bg-muted/30 pt-4 border-t">
                  <Button className="w-full gap-2 font-headline" onClick={() => handleSelectEvent(event.id)}>
                    Gestionar Cobros <ChevronRight className="h-4 w-4" />
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  // --- VISTA DE DETALLE DE EVENTO ---
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => setSelectedEventId(null)} className="rounded-full h-8 w-8">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h2 className="text-2xl font-bold font-headline">{activeEvent.name}</h2>
            <div className="flex items-center gap-3">
              <p className="text-muted-foreground text-sm flex items-center gap-2">
                <CalendarIcon className="h-3.5 w-3.5" /> Límite: {format(new Date(activeEvent.deadline), 'dd MMM, yyyy', { locale: es })}
              </p>
              <Badge variant="outline" className="text-[10px] font-bold">
                {activeEvent.team_id ? mockTeams.find(t => t.id === activeEvent.team_id)?.name : "General del Club"}
              </Badge>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2">
            <Download className="h-4 w-4" /> Reporte PDF
          </Button>
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="bg-primary/5 border-primary/10">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground font-black uppercase tracking-wider">Completados</p>
                <p className="text-2xl font-black">{stats.paidFullCount} / {mockPlayers.length}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-green-50 border-green-100">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                <DollarSign className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground font-black uppercase tracking-wider">Recaudado</p>
                <p className="text-2xl font-black text-green-700">${formatNumber(stats.totalCollected)}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-amber-50 border-amber-100">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-600">
                <AlertCircle className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground font-black uppercase tracking-wider">Faltante</p>
                <p className="text-2xl font-black text-amber-700">${formatNumber(stats.targetTotal - stats.totalCollected)}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-blue-50 border-blue-100">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground font-black uppercase tracking-wider">Meta Total</p>
                <p className="text-2xl font-black text-blue-700">{Math.round(stats.progress)}%</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader className="border-b">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar jugador..."
                className="pl-8 bg-white"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-[250px]">Jugador</TableHead>
                <TableHead>Estado de Pago</TableHead>
                <TableHead className="text-right">Total Pagado</TableHead>
                <TableHead className="text-right">Faltante</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments
                .filter(p => p.player_name.toLowerCase().includes(searchTerm.toLowerCase()))
                .map((p) => {
                  const remaining = activeEvent.amount_required - p.amount_paid;
                  const isFullyPaid = p.amount_paid >= activeEvent.amount_required;
                  const percent = (p.amount_paid / activeEvent.amount_required) * 100;

                  return (
                    <TableRow key={p.id} className="hover:bg-muted/30">
                      <TableCell className="font-bold">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-[10px] font-black uppercase">
                            {p.player_name.split(' ').map(n => n[0]).join('')}
                          </div>
                          <div className="flex flex-col">
                            <span>{p.player_name}</span>
                            <span className="text-[10px] font-normal text-muted-foreground">Último: {p.date ? format(new Date(p.date), 'dd/MM/yy') : '---'}</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="w-[200px]">
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] font-bold uppercase">
                            <span className={isFullyPaid ? "text-green-600" : "text-amber-600"}>{isFullyPaid ? 'Completado' : 'En proceso'}</span>
                            <span>{Math.round(percent)}%</span>
                          </div>
                          <Progress value={percent} className="h-1.5" />
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-black">
                        ${formatNumber(p.amount_paid)}
                      </TableCell>
                      <TableCell className="text-right font-bold text-destructive">
                        {remaining > 0 ? `$${formatNumber(remaining)}` : '---'}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {!isFullyPaid && (
                            <>
                              <Button variant="outline" size="sm" className="h-8 text-[10px] font-bold uppercase" onClick={() => handleOpenPartialDialog(p)}>
                                <History className="mr-1 h-3 w-3" /> Abono
                              </Button>
                              <Button size="sm" className="h-8 text-[10px] font-bold uppercase" onClick={() => handleTotalPayment(p.id)}>
                                <CheckCircle2 className="mr-1 h-3 w-3" /> Total
                              </Button>
                            </>
                          )}
                          {isFullyPaid && (
                            <Badge className="bg-green-600">PAGADO</Badge>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Diálogo de Pago Parcial */}
      <Dialog open={isPartialDialogOpen} onOpenChange={setIsPartialDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Registrar Abono</DialogTitle>
            <DialogDescription>
              Registra un pago parcial para <b>{activePaymentToUpdate?.player_name}</b>.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="p-3 bg-muted rounded-lg text-sm">
              <div className="flex justify-between mb-1">
                <span>Meta del evento:</span>
                <span className="font-bold">${formatNumber(activeEvent?.amount_required || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span>Ya pagado:</span>
                <span className="font-bold text-green-600">${formatNumber(activePaymentToUpdate?.amount_paid || 0)}</span>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="part-amount">Monto del abono ($)</Label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input 
                  id="part-amount" 
                  type="number" 
                  placeholder="0" 
                  className="pl-10 bg-white" 
                  value={partialAmount}
                  onChange={(e) => setPartialAmount(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="part-date">Fecha del pago</Label>
              <div className="relative">
                <CalendarIcon className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input 
                  id="part-date" 
                  type="date" 
                  className="pl-10 bg-white" 
                  value={partialDate}
                  onChange={(e) => setPartialDate(e.target.value)}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPartialDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSavePartialPayment} disabled={!partialAmount}>Registrar Abono</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
