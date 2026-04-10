
"use client"

import { useState, useMemo, useEffect } from 'react'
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
  CreditCard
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
import { formatNumber } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { useUserSession } from '@/contexts/user-role-context'
import { Skeleton } from '@/components/ui/skeleton'
import type { CollectionEvent, EventPayment, Player } from '@/lib/types'

export default function PagosPage() {
  const { toast } = useToast();
  const supabase = createClient();
  const { clubId } = useUserSession();

  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [events, setEvents] = useState<CollectionEvent[]>([]);
  const [teams, setTeams] = useState<{id: string, name: string}[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [payments, setPayments] = useState<EventPayment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  
  const [isPartialDialogOpen, setIsPartialDialogOpen] = useState(false);
  const [activePaymentToUpdate, setActivePaymentToUpdate] = useState<EventPayment | null>(null);
  const [partialAmount, setPartialAmount] = useState<string>('');
  const [partialDate, setPartialDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));

  useEffect(() => {
    const fetchData = async () => {
      if (!clubId) return;
      setIsLoading(true);
      try {
        const [eventsRes, teamsRes, playersRes] = await Promise.all([
          supabase.from('collection_events').select('*').eq('club_id', clubId).order('deadline', { ascending: true }),
          supabase.from('teams').select('id, name').eq('club_id', clubId),
          supabase.from('players').select('*').eq('club_id', clubId).eq('enabled', true)
        ]);
        if (eventsRes.data) setEvents(eventsRes.data as CollectionEvent[]);
        if (teamsRes.data) setTeams(teamsRes.data);
        if (playersRes.data) setPlayers(playersRes.data as Player[]);
      } catch (error) {
        console.error("Error al cargar datos de pagos:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [clubId, supabase]);

  const activeEvent = useMemo(() => events.find(e => e.id === selectedEventId), [selectedEventId, events]);

  const handleSelectEvent = (id: string) => {
    setSelectedEventId(id);
    setPayments(players.map(p => ({
      id: `pay-${p.id}`,
      event_id: id,
      player_id: p.id,
      player_name: `${p.first_name} ${p.last_name}`,
      amount_paid: 0,
      status: 'pending'
    })));
  };

  const handleCreateEvent = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!clubId) return;
    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const eventData = {
      name: formData.get('name') as string,
      amount_required: Number(formData.get('amount')),
      deadline: formData.get('deadline') as string,
      team_id: formData.get('teamId') === 'all' ? null : formData.get('teamId'),
      club_id: clubId,
      status: 'active',
      description: formData.get('description') || ''
    };

    try {
      const { data, error } = await supabase
        .from('collection_events')
        .insert(eventData)
        .select()
        .single();

      if (error) throw error;

      setEvents(prev => [data as CollectionEvent, ...prev]);
      setIsCreateDialogOpen(false);
      toast({ title: "Evento Creado", description: `El recaudo "${eventData.name}" ha sido activado.` });
    } catch (error: any) {
      toast({ variant: 'destructive', title: "Error al crear", description: error.message });
    } finally {
      setIsSubmitting(false);
    }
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
        <div className="flex justify-end">
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2"><Plus className="h-4 w-4" /> Nuevo Evento</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Crear Evento de Cobro</DialogTitle>
                <DialogDescription>Define el monto y la fecha límite para el recaudo.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateEvent} className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nombre del Recaudo *</Label>
                  <Input id="name" name="name" placeholder="Ej: Inscripción Copa Trinches" required />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="amount">Monto por Jugador *</Label>
                    <Input id="amount" name="amount" type="number" placeholder="50000" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="deadline">Fecha Límite *</Label>
                    <Input id="deadline" name="deadline" type="date" required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Equipo Responsable (Opcional)</Label>
                  <Select name="teamId" defaultValue="all">
                    <SelectTrigger><SelectValue placeholder="Evento de todo el club" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todo el Club</SelectItem>
                      {teams.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Guardando..." : "Crear Evento"}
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
          ) : events.length > 0 ? (
            events.map(event => (
              <Card key={event.id} className="hover:shadow-md transition-all border-t-4 border-t-primary">
                <CardHeader>
                  <div className="flex justify-between mb-2">
                    <Badge variant="outline">{format(new Date(event.deadline), 'dd MMM', { locale: es })}</Badge>
                    <Badge className="bg-primary/10 text-primary">ACTIVO</Badge>
                  </div>
                  <CardTitle className="text-xl font-headline">{event.name}</CardTitle>
                  <Badge variant="secondary" className="mt-2 font-normal text-[10px] w-fit">
                    <Shield className="h-2.5 w-2.5 mr-1" /> 
                    {event.team_id ? teams.find(t => t.id === event.team_id)?.name : "Todo el Club"}
                  </Badge>
                </CardHeader>
                <CardContent>
                  <div className="flex justify-between items-end mb-2">
                    <p className="text-lg font-black text-primary">${formatNumber(event.amount_required)}</p>
                    <p className="text-[10px] font-bold">META: 0%</p>
                  </div>
                  <Progress value={0} className="h-1.5" />
                </CardContent>
                <CardFooter className="bg-muted/30 pt-4 border-t">
                  <Button className="w-full gap-2 font-headline" onClick={() => handleSelectEvent(event.id)}>
                    Gestionar Cobro <ChevronRight className="h-4 w-4" />
                  </Button>
                </CardFooter>
              </Card>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed rounded-xl bg-muted/30 text-muted-foreground col-span-full text-center">
              <CreditCard className="h-12 w-12 opacity-20 mb-4" />
              <p className="font-bold text-lg">Sin eventos de recaudo</p>
              <p className="text-sm max-w-xs mt-1">Crea un nuevo evento para gestionar las mensualidades o inscripciones de tus jugadores.</p>
            </div>
          )}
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
        <div className="flex flex-col">
          <h2 className="text-xl font-bold font-headline">{activeEvent?.name}</h2>
          <p className="text-muted-foreground text-xs flex items-center gap-2">
            <CalendarIcon className="h-3 w-3" /> Límite: {activeEvent?.deadline ? format(new Date(activeEvent.deadline), "PPP", { locale: es }) : 'N/A'}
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
        <CardContent className="p-0 overflow-auto">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>Jugador</TableHead>
                <TableHead>Progreso</TableHead>
                <TableHead className="text-right">Abonado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments
                .filter(p => p.player_name.toLowerCase().includes(searchTerm.toLowerCase()))
                .map((p) => {
                  const required = activeEvent?.amount_required || 0;
                  const percent = required > 0 ? (p.amount_paid / required) * 100 : 0;
                  return (
                    <TableRow key={p.id}>
                      <TableCell className="font-bold">{p.player_name}</TableCell>
                      <TableCell className="min-w-[120px]">
                        <div className="flex flex-col gap-1">
                          <Progress value={percent} className="h-1.5" />
                          <span className="text-[10px] text-muted-foreground">{Math.round(percent)}%</span>
                        </div>
                      </TableCell>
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
            <DialogDescription>Ingresa el pago parcial para {activePaymentToUpdate?.player_name}.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="partialAmount">Monto del Abono ($) *</Label>
              <Input id="partialAmount" name="partialAmount" type="number" value={partialAmount} onChange={(e) => setPartialAmount(e.target.value)} placeholder="0" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="partialDate">Fecha del Pago</Label>
              <Input id="partialDate" name="partialDate" type="date" value={partialDate} onChange={(e) => setPartialDate(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPartialDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSavePartialPayment} disabled={!partialAmount}>Guardar Pago</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
