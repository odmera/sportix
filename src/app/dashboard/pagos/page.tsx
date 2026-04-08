
"use client"

import { useState, useMemo } from 'react'
import { 
  DollarSign, 
  Plus, 
  Search, 
  Filter, 
  Calendar as CalendarIcon,
  CreditCard,
  History,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  MoreVertical,
  Download
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { cn, formatNumber } from '@/lib/utils'
import type { Payment, Player } from '@/lib/types'

// --- DATOS MOCK ---
const mockPlayers: Player[] = [
  { id: 'p1', first_name: 'Juan', last_name: 'Rodríguez', position: 'Delantero', enabled: true, club_id: 'c1', team_id: 't1', status: 'Activo', doc_num: '1', doc_type: 'C' },
  { id: 'p2', first_name: 'Mateo', last_name: 'Casas', position: 'Portero', enabled: true, club_id: 'c1', team_id: 't1', status: 'Activo', doc_num: '2', doc_type: 'C' }
];

const initialPayments: Payment[] = [
  { id: 'pay1', player_id: 'p1', player_name: 'Juan Rodríguez', amount: 50000, date: '2024-05-15', type: 'Mensualidad', status: 'Pagado', concept: 'Mayo 2024', club_id: 'c1' },
  { id: 'pay2', player_id: 'p2', player_name: 'Mateo Casas', amount: 80000, date: '2024-05-10', type: 'Inscripción', status: 'Pagado', concept: 'Torneo Apertura', club_id: 'c1' },
  { id: 'pay3', player_id: 'p1', player_name: 'Juan Rodríguez', amount: 30000, date: '2024-05-20', type: 'Otro', status: 'Pendiente', concept: 'Uniforme Suplente', club_id: 'c1' },
];

export default function PagosPage() {
  const { toast } = useToast();
  const [payments, setPayments] = useState<Payment[]>(initialPayments);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const stats = useMemo(() => {
    const totalPaid = payments.filter(p => p.status === 'Pagado').reduce((acc, p) => acc + p.amount, 0);
    const totalPending = payments.filter(p => p.status === 'Pendiente').reduce((acc, p) => acc + p.amount, 0);
    return { totalPaid, totalPending };
  }, [payments]);

  const filteredPayments = useMemo(() => {
    return payments.filter(p => {
      const matchesSearch = p.player_name.toLowerCase().includes(searchTerm.toLowerCase()) || p.concept.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [payments, searchTerm, statusFilter]);

  const handleRegisterPayment = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const playerId = formData.get('playerId') as string;
    const player = mockPlayers.find(p => p.id === playerId);

    const newPayment: Payment = {
      id: crypto.randomUUID(),
      player_id: playerId,
      player_name: player ? `${player.first_name} ${player.last_name}` : 'Desconocido',
      amount: Number(formData.get('amount')),
      date: formData.get('date') as string,
      type: formData.get('type') as any,
      status: formData.get('status') as any,
      concept: formData.get('concept') as string,
      club_id: 'c1'
    };

    setPayments([newPayment, ...payments]);
    setIsDialogOpen(false);
    toast({ title: "Pago Registrado", description: `Se ha registrado el pago de ${newPayment.player_name}.` });
  };

  const exportToCSV = () => {
    const headers = "ID,Jugador,Monto,Fecha,Tipo,Estado,Concepto\n";
    const csvContent = filteredPayments.map(p => 
      `${p.id},${p.player_name},${p.amount},${p.date},${p.type},${p.status},${p.concept}`
    ).join("\n");
    
    const blob = new Blob([headers + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `reporte_pagos_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold font-headline">Control de Pagos</h2>
          <p className="text-muted-foreground text-sm">Administra inscripciones, mensualidades y deudas de los jugadores.</p>
        </div>
        
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportToCSV} className="gap-2">
            <Download className="h-4 w-4" /> Exportar CSV
          </Button>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" /> Registrar Pago
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Registrar Nuevo Pago / Deuda</DialogTitle>
                <DialogDescription>Ingresa los detalles financieros del jugador.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleRegisterPayment} className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Jugador</Label>
                  <Select name="playerId" required>
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccionar jugador" />
                    </SelectTrigger>
                    <SelectContent>
                      {mockPlayers.map(p => (
                        <SelectItem key={p.id} value={p.id}>{p.first_name} {p.last_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Monto ($)</Label>
                    <Input type="number" name="amount" placeholder="0" required />
                  </div>
                  <div className="space-y-2">
                    <Label>Tipo</Label>
                    <Select name="type" defaultValue="Mensualidad">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Inscripción">Inscripción</SelectItem>
                        <SelectItem value="Mensualidad">Mensualidad</SelectItem>
                        <SelectItem value="Uniforme">Uniforme</SelectItem>
                        <SelectItem value="Otro">Otro</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Fecha</Label>
                    <Input type="date" name="date" defaultValue={format(new Date(), 'yyyy-MM-dd')} required />
                  </div>
                  <div className="space-y-2">
                    <Label>Estado</Label>
                    <Select name="status" defaultValue="Pagado">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Pagado">Pagado</SelectItem>
                        <SelectItem value="Pendiente">Pendiente</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Concepto / Notas</Label>
                  <Input name="concept" placeholder="Ej: Pago mes de Junio" required />
                </div>
                <DialogFooter className="pt-4 border-t">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
                  <Button type="submit">Guardar Registro</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-green-50 border-green-100">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-xs font-bold uppercase text-green-600 tracking-wider">Recaudado (Total)</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-3xl font-black text-green-700">${formatNumber(stats.totalPaid)}</div>
          </CardContent>
        </Card>
        <Card className="bg-destructive/5 border-destructive/10">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-xs font-bold uppercase text-destructive tracking-wider">Cuentas por Cobrar</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-3xl font-black text-destructive">${formatNumber(stats.totalPending)}</div>
          </CardContent>
        </Card>
        <Card className="bg-primary/5 border-primary/10">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-xs font-bold uppercase text-primary tracking-wider">Último Mes</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 flex items-center justify-between">
            <div className="text-3xl font-black text-primary">${formatNumber(stats.totalPaid * 0.4)}</div>
            <Badge className="bg-primary/20 text-primary hover:bg-primary/20">+12%</Badge>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="border-b">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por jugador o concepto..."
                className="pl-8 bg-white"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[150px] bg-white">
                  <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
                  <SelectValue placeholder="Estado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="Pagado">Pagado</SelectItem>
                  <SelectItem value="Pendiente">Pendiente</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-[200px]">Jugador</TableHead>
                <TableHead>Concepto</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead className="text-right">Monto</TableHead>
                <TableHead className="text-center">Estado</TableHead>
                <TableHead className="text-right"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPayments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-10 text-muted-foreground italic">
                    No se encontraron registros de pagos.
                  </TableCell>
                </TableRow>
              ) : (
                filteredPayments.map((p) => (
                  <TableRow key={p.id} className="hover:bg-muted/30">
                    <TableCell className="font-bold">{p.player_name}</TableCell>
                    <TableCell className="text-sm">{p.concept}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-normal text-[10px] uppercase">
                        {p.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {format(new Date(p.date), 'dd/MM/yyyy')}
                    </TableCell>
                    <TableCell className="text-right font-black">
                      ${formatNumber(p.amount)}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className={cn(
                        "text-[10px] font-bold uppercase",
                        p.status === 'Pagado' ? "bg-green-600" : "bg-destructive animate-pulse"
                      )}>
                        {p.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
