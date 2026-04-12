
"use client"

import { useState, useMemo, useEffect, useCallback } from 'react'
import { 
  Ticket, 
  Plus, 
  Search, 
  Calendar as CalendarIcon,
  ChevronRight, 
  Shield,
  Trophy,
  ArrowLeft,
  User,
  Check,
  Phone,
  AlertCircle,
  RefreshCcw,
  DollarSign,
  Share2,
  MessageCircle,
  Dices,
  Medal,
  TrendingUp,
  Copy,
  Trash2,
  Lock,
  Calculator,
  XCircle,
  MoreVertical,
  CircleDollarSign
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useToast } from '@/hooks/use-toast'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { cn, formatNumber } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { useUserSession } from '@/contexts/user-role-context'
import { Skeleton } from '@/components/ui/skeleton'
import type { Raffle, RaffleNumber, Player } from '@/lib/types'

export default function RifasPage() {
  const { toast } = useToast();
  const supabase = createClient();
  const { clubId } = useUserSession();
  
  const [selectedRaffleId, setSelectedRaffleId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [raffles, setRaffles] = useState<Raffle[]>([]);
  const [teams, setTeams] = useState<{id: string, name: string}[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [numbers, setNumbers] = useState<RaffleNumber[]>([]);
  
  const [editingNumber, setEditingNumber] = useState<RaffleNumber | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingNumbers, setIsLoadingNumbers] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [raffleToDelete, setRaffleToDelete] = useState<string | null>(null);
  const [raffleToFinalize, setRaffleToFinalize] = useState<string | null>(null);

  // Drawing state
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawProgress, setDrawProgress] = useState(0);

  // Search state for seller
  const [sellerSearch, setSellerSearch] = useState('');
  const [isSellerPopoverOpen, setIsSellerPopoverOpen] = useState(false);

  const fetchData = useCallback(async () => {
    if (!clubId) return;
    setIsLoading(true);
    try {
      const [rafflesRes, teamsRes, playersRes] = await Promise.all([
        supabase.from('raffles').select('*').eq('club_id', clubId).order('draw_date', { ascending: true }),
        supabase.from('teams').select('id, name').eq('club_id', clubId),
        supabase.from('players').select('*').eq('club_id', clubId).eq('enabled', true)
      ]);
      if (rafflesRes.data) setRaffles(rafflesRes.data as Raffle[]);
      if (teamsRes.data) setTeams(teamsRes.data);
      if (playersRes.data) setPlayers(playersRes.data as Player[]);
    } catch (error) {
      console.error("Error al cargar rifas:", error);
    } finally {
      setIsLoading(false);
    }
  }, [clubId, supabase]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const activeRaffle = useMemo(() => raffles.find(r => r.id === selectedRaffleId), [selectedRaffleId, raffles]);

  const fetchRaffleNumbers = async (raffleId: string) => {
    setIsLoadingNumbers(true);
    try {
      const { data, error } = await supabase
        .from('raffle_numbers')
        .select('*')
        .eq('raffle_id', raffleId);
      
      if (error) throw error;

      const total = activeRaffle?.total_numbers || 100;
      const fullGrid: RaffleNumber[] = Array.from({ length: total }, (_, i) => {
        const numStr = i.toString().padStart(2, '0');
        const existing = data?.find(n => n.number === numStr);
        return existing || {
          id: `temp-${numStr}`,
          raffle_id: raffleId,
          club_id: clubId!,
          number: numStr,
          status: 'available'
        };
      });

      setNumbers(fullGrid);
    } catch (error) {
      console.error("Error al cargar números:", error);
    } finally {
      setIsLoadingNumbers(false);
    }
  };

  const handleSelectRaffle = (id: string) => {
    setSelectedRaffleId(id);
    fetchRaffleNumbers(id);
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
      prize_2: formData.get('prize2') as string,
      prize_3: formData.get('prize3') as string,
      prize_cost: Number(formData.get('prizeCost') || 0),
      team_id: formData.get('teamId') === 'all' ? null : formData.get('teamId'),
      club_id: clubId,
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

  const handleUpdateNumber = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingNumber || !clubId || !selectedRaffleId || activeRaffle?.status === 'finished') return;
    
    if (!editingNumber.seller_id) {
      toast({ variant: "destructive", title: "Vendedor Obligatorio", description: "Debes asignar un vendedor para gestionar el número." });
      return;
    }

    setIsSubmitting(true);
    
    const updateData = {
      raffle_id: selectedRaffleId,
      club_id: clubId,
      number: editingNumber.number,
      status: editingNumber.status === 'available' ? 'reserved' : editingNumber.status,
      buyer_name: editingNumber.buyer_name || null,
      buyer_phone: editingNumber.buyer_phone || null,
      seller_id: editingNumber.seller_id || null,
    };

    try {
      const { data, error } = await supabase
        .from('raffle_numbers')
        .upsert(updateData, { onConflict: 'raffle_id,number' })
        .select()
        .single();

      if (error) throw error;

      setNumbers(prev => prev.map(n => n.number === editingNumber.number ? data as RaffleNumber : n));
      setEditingNumber(null);
      toast({ title: "Número Actualizado", description: `El número ${editingNumber.number} ha sido guardado.` });
    } catch (error: any) {
      toast({ variant: 'destructive', title: "Error al guardar", description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReleaseNumber = async () => {
    if (!editingNumber || !selectedRaffleId || !clubId || activeRaffle?.status === 'finished') return;
    
    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('raffle_numbers')
        .delete()
        .eq('raffle_id', selectedRaffleId)
        .eq('number', editingNumber.number);

      if (error) throw error;

      setNumbers(prev => prev.map(n => n.number === editingNumber.number ? {
        id: `temp-${n.number}`,
        raffle_id: selectedRaffleId,
        club_id: clubId,
        number: n.number,
        status: 'available'
      } : n));
      
      setEditingNumber(null);
      toast({ title: "Número Liberado", description: "El número ahora está disponible de nuevo." });
    } catch (error: any) {
      toast({ variant: 'destructive', title: "Error al liberar", description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFinalizeRaffle = async () => {
    const id = raffleToFinalize;
    if (!id) return;
    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('raffles')
        .update({ status: 'finished' })
        .eq('id', id);

      if (error) throw error;

      setRaffles(prev => prev.map(r => r.id === id ? { ...r, status: 'finished' } : r));
      toast({ title: "Rifa Finalizada", description: "Se han cerrado las ventas para este sorteo." });
      setRaffleToFinalize(null);
    } catch (error: any) {
      toast({ variant: 'destructive', title: "Error", description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteRaffle = async () => {
    const id = raffleToDelete;
    if (!id) return;
    
    // Safety check: Don't allow deletion if numbers are managed
    if (selectedRaffleId === id) {
      const hasManagedNumbers = numbers.some(n => n.status !== 'available');
      if (hasManagedNumbers) {
        toast({ variant: "destructive", title: "No se puede eliminar", description: "Esta rifa ya tiene números comprometidos." });
        setRaffleToDelete(null);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('raffles')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setRaffles(prev => prev.filter(r => r.id !== id));
      if (selectedRaffleId === id) setSelectedRaffleId(null);
      toast({ title: "Rifa Eliminada", description: "El sorteo ha sido borrado exitosamente." });
      setRaffleToDelete(null);
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error al eliminar', description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWhatsAppReminder = () => {
    if (!editingNumber || !editingNumber.buyer_phone || !activeRaffle) return;
    
    const message = `Hola ${editingNumber.buyer_name || 'comprador'}, te recordamos que tienes el número *${editingNumber.number}* apartado para la rifa *${activeRaffle.name}*. El premio es: *${activeRaffle.prize}*. Puedes realizar el pago para asegurar tu participación. ¡Gracias!`;
    const encodedMessage = encodeURIComponent(message);
    const phone = editingNumber.buyer_phone.replace(/\D/g, ''); 
    
    window.open(`https://wa.me/${phone}?text=${encodedMessage}`, '_blank');
  };

  const handleShareBoleta = async () => {
    if (!editingNumber || !activeRaffle) return;

    const text = `🎟️ *BOLETA DIGITAL* 🎟️\n\nRifa: *${activeRaffle.name}*\nNúmero: *${editingNumber.number}*\nEstado: *${editingNumber.status === 'paid' ? 'PAGADO ✅' : 'RESERVADO ⏳'}*\nPremio: *${activeRaffle.prize}*\nSorteo: ${format(new Date(activeRaffle.draw_date), "dd/MM/yyyy")}\n\n¡Mucha suerte!`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `Boleta ${editingNumber.number} - ${activeRaffle.name}`,
          text: text,
        });
      } catch (err) {
        console.error("Error sharing:", err);
      }
    } else {
      await navigator.clipboard.writeText(text);
      toast({ title: "Copiado", description: "Detalles de la boleta copiados al portapapeles." });
    }
  };

  const handleRealizarSorteo = () => {
    const paidNumbers = numbers.filter(n => n.status === 'paid');
    
    if (paidNumbers.length === 0) {
      toast({ 
        variant: "destructive", 
        title: "No hay boletas pagas", 
        description: "El sorteo solo se realiza entre los números que ya han sido pagados." 
      });
      return;
    }

    setIsDrawing(true);
    setDrawProgress(0);

    const duration = 3000;
    const intervalTime = 50;
    const steps = duration / intervalTime;
    let currentStep = 0;

    const interval = setInterval(() => {
      currentStep++;
      const progress = Math.min((currentStep / steps) * 100, 100);
      setDrawProgress(progress);

      if (currentStep >= steps) {
        clearInterval(interval);
        
        // Pick winner after animation
        const winnerIndex = Math.floor(Math.random() * paidNumbers.length);
        const winner = paidNumbers[winnerIndex];
        
        toast({
          title: "🎉 ¡TENEMOS GANADOR! 🎉",
          description: `El número ganador es el ${winner.number} a nombre de ${winner.buyer_name || 'un comprador anónimo'}.`,
          duration: 10000,
        });

        setIsDrawing(false);
        setDrawProgress(0);
      }
    }, intervalTime);
  };

  const filteredPlayersList = useMemo(() => {
    return players.filter(p => 
      `${p.first_name} ${p.last_name}`.toLowerCase().includes(sellerSearch.toLowerCase())
    );
  }, [players, sellerSearch]);

  const stats = useMemo(() => {
    const sold = numbers.filter(n => n.status === 'paid').length;
    const reserved = numbers.filter(n => n.status === 'reserved').length;
    const totalCollected = sold * (activeRaffle?.price_per_number || 0);
    const netProfit = totalCollected - (activeRaffle?.prize_cost || 0);
    const progress = (sold / (activeRaffle?.total_numbers || 100)) * 100;
    const isDeletable = sold === 0 && reserved === 0;
    return { sold, reserved, totalCollected, netProfit, progress, isDeletable };
  }, [numbers, activeRaffle]);

  const topSellers = useMemo(() => {
    const salesMap: Record<string, number> = {};
    numbers.forEach(n => {
      if (n.seller_id) {
        salesMap[n.seller_id] = (salesMap[n.seller_id] || 0) + 1;
      }
    });
    
    return Object.entries(salesMap)
      .map(([id, count]) => {
        const p = players.find(player => player.id === id);
        return { 
          name: p ? `${p.first_name} ${p.last_name}` : 'Desconocido', 
          count 
        };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [numbers, players]);

  if (!selectedRaffleId) {
    return (
      <div className="space-y-6">
        <div className="flex justify-end">
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 font-headline"><Plus className="h-4 w-4" /> Nueva Rifa</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="font-headline text-xl">Configurar Sorteo</DialogTitle>
                <DialogDescription>Completa los detalles para lanzar una nueva rifa de recaudación.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateRaffle} className="space-y-6 py-4">
                <div className="space-y-4">
                  <h4 className="text-xs font-black uppercase tracking-widest flex items-center gap-2 text-primary border-b pb-2">Información Básica</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="name">Nombre del Evento *</Label>
                      <Input id="name" name="name" placeholder="Ej: Rifa Pro-Uniformes 2024" required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="price">Valor de la Boleta ($) *</Label>
                      <Input id="price" name="price" type="number" placeholder="10000" required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="drawDate">Fecha del Sorteo *</Label>
                      <Input id="drawDate" name="drawDate" type="date" required />
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <h4 className="text-xs font-black uppercase tracking-widest flex items-center gap-2 text-primary border-b pb-2"><Trophy className="h-4 w-4" /> Plan de Premios</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="prize">Premio Mayor (1er Lugar) *</Label>
                      <Input id="prize" name="prize" placeholder="Ej: Bicicleta de montaña" required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="prize2">Segundo Premio</Label>
                      <Input id="prize2" name="prize2" placeholder="Opcional" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="prize3">Tercer Premio</Label>
                      <Input id="prize3" name="prize3" placeholder="Opcional" />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-xs font-black uppercase tracking-widest flex items-center gap-2 text-primary border-b pb-2"><CircleDollarSign className="h-4 w-4" /> Inversión y Gestión</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="prizeCost">Inversión en Premios ($)</Label>
                      <Input id="prizeCost" name="prizeCost" type="number" placeholder="Costo para el club" />
                    </div>
                    <div className="space-y-2">
                      <Label>Equipo Responsable</Label>
                      <Select name="teamId" defaultValue="all">
                        <SelectTrigger>
                          <SelectValue placeholder="Todo el Club" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Todo el Club</SelectItem>
                          {teams.map(t => (
                            <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                <DialogFooter className="pt-4 border-t gap-2">
                  <Button variant="outline" type="button" onClick={() => setIsCreateDialogOpen(false)}>Cancelar</Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Creando..." : "Lanzar Rifa"}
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
              <Card key={raffle.id} className="hover:shadow-md transition-all border-t-4 border-t-primary overflow-hidden relative group">
                <div className="absolute top-2 right-2 z-10">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                        <MoreVertical className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {raffle.status === 'active' && (
                        <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setRaffleToFinalize(raffle.id); }}>
                          <Lock className="mr-2 h-4 w-4" /> Finalizar Ventas
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem 
                        onSelect={(e) => { e.preventDefault(); setRaffleToDelete(raffle.id); }}
                        className="text-destructive focus:text-destructive"
                      >
                        <Trash2 className="mr-2 h-4 w-4" /> Eliminar Rifa
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                
                <CardHeader>
                  <div className="flex justify-between mb-2">
                    <Badge className={cn(
                      "font-bold text-[10px]",
                      raffle.status === 'finished' ? "bg-slate-100 text-slate-600" : "bg-primary/10 text-primary"
                    )}>
                      {raffle.status === 'finished' ? "FINALIZADA" : "ACTIVA"}
                    </Badge>
                    <p className="text-xs font-bold text-primary flex items-center gap-1 pr-6">
                      <CalendarIcon className="h-3 w-3" /> {raffle.draw_date ? format(new Date(raffle.draw_date), 'dd MMM', { locale: es }) : 'Por definir'}
                    </p>
                  </div>
                  <CardTitle className="text-xl font-headline">{raffle.name}</CardTitle>
                  <div className="space-y-1 mt-2">
                    <CardDescription className="flex items-center gap-1 text-[10px] font-bold uppercase text-amber-600">
                      <Trophy className="h-3 w-3" /> 1º: {raffle.prize}
                    </CardDescription>
                  </div>
                  <Badge variant="secondary" className="mt-2 font-normal text-[10px] w-fit">
                    <Shield className="h-2.5 w-2.5 mr-1" /> 
                    {raffle.team_id ? teams.find(t => t.id === raffle.team_id)?.name : "Rifa del Club"}
                  </Badge>
                </CardHeader>
                <CardContent>
                  <div className="flex justify-between text-[10px] font-black uppercase text-muted-foreground mb-2">
                    <span>Precio: ${raffle.price_per_number ? formatNumber(raffle.price_per_number) : '0'}</span>
                    <span>Meta: {raffle.total_numbers} boletas</span>
                  </div>
                  <Progress value={0} className="h-1.5" />
                </CardContent>
                <CardFooter className="bg-muted/30 pt-4 border-t">
                  <Button className="w-full gap-2 font-headline" onClick={() => handleSelectRaffle(raffle.id)}>
                    {raffle.status === 'finished' ? 'Ver Resultados' : 'Gestionar Números'} <ChevronRight className="h-4 w-4" />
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
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => setSelectedRaffleId(null)} className="rounded-full h-8 w-8">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold font-headline">{activeRaffle?.name}</h2>
              {activeRaffle?.status === 'finished' && <Badge variant="secondary" className="h-5 px-1.5 text-[9px]"><Lock className="h-2 w-2 mr-1"/> BLOQUEADA</Badge>}
            </div>
            <p className="text-muted-foreground text-xs">
              Premio: {activeRaffle?.prize} • Sorteo: {activeRaffle?.draw_date ? format(new Date(activeRaffle.draw_date), "PPP", { locale: es }) : '...'}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {activeRaffle?.status === 'active' && (
            <Button variant="outline" size="sm" onClick={() => setRaffleToFinalize(activeRaffle.id)} className="h-8 gap-2 text-xs">
              <Lock className="h-3 w-3" /> Finalizar Ventas
            </Button>
          )}
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => setRaffleToDelete(selectedRaffleId)} 
            disabled={!stats.isDeletable}
            className="h-8 gap-2 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="h-3 w-3" /> Eliminar Rifa
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="border-b">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <CardTitle className="font-headline text-lg">Malla de Números (00-99)</CardTitle>
                <CardDescription>
                  {activeRaffle?.status === 'finished' ? 'Consulta de boletas vendidas (Solo lectura)' : 'Busca números o compradores para actualizar datos.'}
                </CardDescription>
              </div>
              <div className="flex gap-3 text-[10px] font-bold uppercase tracking-tight">
                <div className="flex items-center gap-1.5"><div className="h-3 w-3 rounded border bg-white" /> Libre</div>
                <div className="flex items-center gap-1.5"><div className="h-3 w-3 rounded bg-slate-100/50 border border-slate-200/50" /> Ocupado</div>
                <div className="flex items-center gap-1.5"><DollarSign className="h-3 w-3 text-green-600" /> Pagado</div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            {isLoadingNumbers ? (
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                {Array.from({ length: 50 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : (
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                {numbers.map(num => {
                  const isMatch = searchTerm && (
                    num.number.includes(searchTerm) || 
                    num.buyer_name?.toLowerCase().includes(searchTerm.toLowerCase())
                  );
                  
                  return (
                    <button
                      key={num.id}
                      onClick={() => {
                        setEditingNumber({
                          ...num,
                          status: num.status === 'available' ? 'reserved' : num.status
                        });
                      }}
                      className={cn(
                        "h-10 flex flex-col items-center justify-center rounded border font-black text-xs transition-all relative overflow-hidden group shadow-sm",
                        num.status === 'available' && "bg-white border-slate-200 text-slate-600 hover:border-primary hover:text-primary",
                        (num.status === 'reserved' || num.status === 'paid') && "bg-slate-50/50 text-slate-900/10 border-slate-100 shadow-none",
                        isMatch && "ring-2 ring-primary ring-offset-1 scale-110 z-10 animate-pulse border-primary shadow-lg"
                      )}
                    >
                      {num.status === 'paid' && (
                        <DollarSign className="h-2.5 w-2.5 absolute top-0.5 right-0.5 text-green-600 animate-in zoom-in duration-300" />
                      )}
                      {num.number}
                    </button>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="bg-primary text-primary-foreground shadow-xl border-none overflow-hidden relative">
            <div className="absolute -right-4 -top-4 h-24 w-24 bg-white/10 rounded-full blur-2xl" />
            <CardHeader>
              <CardTitle className="text-lg font-headline flex items-center gap-2">
                <TrendingUp className="h-5 w-5" /> Análisis Financiero
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold uppercase opacity-80">
                  <span>Progreso de Recaudo</span>
                  <span>{Math.round(stats.progress)}%</span>
                </div>
                <Progress value={stats.progress} className="h-2 bg-white/20" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white/10 p-3 rounded-lg border border-white/10">
                  <p className="text-[10px] uppercase font-bold opacity-70">Total Recaudado</p>
                  <p className="text-2xl font-black">${formatNumber(stats.totalCollected)}</p>
                </div>
                <div className="bg-white/10 p-3 rounded-lg border border-white/10">
                  <p className="text-[10px] uppercase font-bold opacity-70">Ganancia Neta</p>
                  <p className={cn(
                    "text-2xl font-black",
                    stats.netProfit > 0 ? "text-green-300" : "text-red-300"
                  )}>${formatNumber(stats.netProfit)}</p>
                </div>
              </div>

              <div className="pt-2 border-t border-white/10 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="opacity-80">Inversión en Premios:</span>
                  <span className="font-bold">${formatNumber(activeRaffle?.prize_cost || 0)}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="opacity-80">Boletas Pagas:</span>
                  <span className="font-bold">{stats.sold}</span>
                </div>
              </div>
              
              {isDrawing ? (
                <div className="space-y-2 mt-2">
                  <div className="flex justify-between text-[10px] font-bold uppercase animate-pulse">
                    <span>Generando ganador...</span>
                    <span>{Math.round(drawProgress)}%</span>
                  </div>
                  <Progress value={drawProgress} className="h-2 bg-white/20" />
                </div>
              ) : (
                <Button 
                  variant="secondary" 
                  className="w-full font-headline bg-white text-primary hover:bg-white/90 mt-2 gap-2"
                  onClick={handleRealizarSorteo}
                >
                  <Dices className="h-4 w-4" /> Realizar Sorteo
                </Button>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Buscador Maestro</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Número, comprador o vendedor..." 
                  className="pl-8 bg-muted/30" 
                  value={searchTerm} 
                  onChange={e => setSearchTerm(e.target.value)} 
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                <Medal className="h-4 w-4 text-amber-500" /> Top Vendedores
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 px-4">
              <div className="space-y-4">
                {topSellers.length > 0 ? topSellers.map((seller, idx) => (
                  <div key={idx} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-muted-foreground w-4">{idx + 1}.</span>
                      <span className="text-xs font-bold truncate max-w-[120px]">{seller.name}</span>
                    </div>
                    <Badge variant="secondary" className="text-[10px] font-black">{seller.count} boletas</Badge>
                  </div>
                )) : (
                  <p className="text-[10px] text-center text-muted-foreground py-2">Sin ventas registradas aún.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={!!editingNumber} onOpenChange={open => !open && setEditingNumber(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-headline text-2xl flex items-center gap-4">
              <div className="h-20 w-20 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-4xl font-black shadow-sm border border-slate-200">
                {editingNumber?.number}
              </div>
              <div className="flex flex-col">
                <span>Gestionar Número</span>
                {activeRaffle?.status === 'finished' && <Badge variant="secondary" className="w-fit text-[9px] mt-1">LECTURA RESTRINGIDA</Badge>}
              </div>
            </DialogTitle>
            <DialogDescription>
              {activeRaffle?.status === 'finished' ? 'Rifa finalizada. No se permiten cambios.' : 'Asigna un vendedor y registra los datos del comprador.'}
            </DialogDescription>
          </DialogHeader>
          
          {editingNumber && (
            <form onSubmit={handleUpdateNumber} className="space-y-6 py-4">
              <fieldset disabled={activeRaffle?.status === 'finished'} className="space-y-6">
                <div className="space-y-2">
                  <Label className="text-slate-700 font-bold">1. Vendedor (Jugador del Club) *</Label>
                  <Popover open={isSellerPopoverOpen} onOpenChange={setIsSellerPopoverOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        className="w-full justify-between text-left font-normal bg-muted/20 border-slate-200"
                      >
                        {editingNumber.seller_id
                          ? `${players.find(p => p.id === editingNumber.seller_id)?.first_name} ${players.find(p => p.id === editingNumber.seller_id)?.last_name}`
                          : "Seleccionar vendedor..."}
                        <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[400px] p-0" align="start">
                      <div className="flex items-center border-b px-3">
                        <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                        <Input
                          placeholder="Escribe el nombre del jugador..."
                          value={sellerSearch}
                          onChange={(e) => setSellerSearch(e.target.value)}
                          className="flex h-10 w-full border-0 bg-transparent py-3 text-sm outline-none focus-visible:ring-0"
                        />
                      </div>
                      <ScrollArea className="h-[250px]">
                        <div className="p-1">
                          {filteredPlayersList.length === 0 ? (
                            <p className="p-4 text-center text-sm text-muted-foreground">No se encontraron jugadores.</p>
                          ) : (
                            filteredPlayersList.map((p) => (
                              <div
                                key={p.id}
                                className={cn(
                                  "relative flex cursor-pointer select-none items-center rounded-sm px-2 py-2 text-sm outline-none hover:bg-accent",
                                  editingNumber.seller_id === p.id && "bg-accent"
                                )}
                                onClick={() => {
                                  // Update seller AND force update buyer fields with new seller data
                                  setEditingNumber({
                                    ...editingNumber, 
                                    seller_id: p.id,
                                    buyer_name: `${p.first_name} ${p.last_name}`,
                                    buyer_phone: p.phone || ''
                                  });
                                  setIsSellerPopoverOpen(false);
                                }}
                              >
                                <User className="mr-2 h-4 w-4 opacity-50" />
                                <div className="flex flex-col">
                                  <span className="font-bold">{p.first_name} {p.last_name}</span>
                                  <span className="text-[10px] text-muted-foreground uppercase">{p.position}</span>
                                </div>
                                {editingNumber.seller_id === p.id && <Check className="ml-auto h-4 w-4 text-slate-600" />}
                              </div>
                            ))
                          )}
                        </div>
                      </ScrollArea>
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-4 pt-2 border-t">
                  <Label className="text-muted-foreground uppercase text-[10px] font-black tracking-widest">2. Datos del Comprador</Label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="buyerName" className="flex items-center gap-2">Nombre</Label>
                      <Input 
                        id="buyerName" 
                        value={editingNumber.buyer_name || ''} 
                        onChange={(e) => setEditingNumber({...editingNumber, buyer_name: e.target.value})}
                        placeholder="Ej: Carlos Ruiz" 
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <Label htmlFor="buyerPhone" className="flex items-center gap-2">Teléfono</Label>
                      </div>
                      <Input 
                        id="buyerPhone" 
                        value={editingNumber.buyer_phone || ''} 
                        onChange={(e) => setEditingNumber({...editingNumber, buyer_phone: e.target.value})}
                        placeholder="300..." 
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t">
                  <Label className="text-slate-700 font-bold">3. Estado de la Boleta</Label>
                  <Select 
                    value={editingNumber.status === 'available' ? 'reserved' : editingNumber.status} 
                    onValueChange={(val) => setEditingNumber({...editingNumber, status: val as any})}
                  >
                    <SelectTrigger className="font-bold border-slate-200">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="reserved">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-2 rounded-full bg-amber-500" /> Reservado (Apartado)
                        </div>
                      </SelectItem>
                      <SelectItem value="paid">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-2 rounded-full bg-green-600" /> Pagado (Vendido)
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </fieldset>

              <div className="flex gap-2 pt-2">
                <Button 
                  variant="outline" 
                  className="flex-1 gap-2 text-xs" 
                  type="button"
                  onClick={handleShareBoleta}
                >
                  <Share2 className="h-3 w-3" /> Compartir Boleta
                </Button>
                {editingNumber.status === 'reserved' && editingNumber.buyer_phone && (
                  <Button 
                    variant="outline" 
                    className="flex-1 gap-2 text-xs text-green-600 border-green-200" 
                    type="button"
                    onClick={handleWhatsAppReminder}
                  >
                    <MessageCircle className="h-3 w-3" /> Recordar Pago
                  </Button>
                )}
              </div>

              <DialogFooter className="pt-4 border-t flex flex-col sm:flex-row gap-2">
                <div className="flex-1">
                  {editingNumber.id && !editingNumber.id.startsWith('temp-') && activeRaffle?.status !== 'finished' && (
                    <Button 
                      type="button" 
                      variant="ghost" 
                      className="text-destructive hover:text-destructive hover:bg-destructive/10 w-full sm:w-auto"
                      onClick={handleReleaseNumber}
                      disabled={isSubmitting}
                    >
                      <RefreshCcw className="h-4 w-4 mr-2" /> Liberar Número
                    </Button>
                  )}
                </div>
                <div className="flex gap-2 w-full sm:w-auto">
                  <Button type="button" variant="outline" className="flex-1 sm:flex-none" onClick={() => setEditingNumber(null)}>
                    {activeRaffle?.status === 'finished' ? 'Cerrar' : 'Cancelar'}
                  </Button>
                  {activeRaffle?.status !== 'finished' && (
                    <Button type="submit" className="flex-1 sm:flex-none" disabled={isSubmitting || !editingNumber.seller_id}>
                      {isSubmitting ? "Guardando..." : "Guardar Cambios"}
                    </Button>
                  )}
                </div>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!raffleToDelete} onOpenChange={open => !open && setRaffleToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <XCircle className="h-5 w-5" /> ¿Eliminar Rifa Permanentemente?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. La rifa será borrada de todos los registros del club.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteRaffle} className="bg-destructive hover:bg-destructive/90">
              Eliminar Definitivamente
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!raffleToFinalize} onOpenChange={open => !open && setRaffleToFinalize(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-primary" /> ¿Finalizar Período de Ventas?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Al finalizar la rifa, la malla de números quedará en modo **Solo Lectura**. No se podrán registrar nuevas ventas ni modificar compradores. Esto garantiza que los datos sean inalterables antes del sorteo.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Volver</AlertDialogCancel>
            <AlertDialogAction onClick={handleFinalizeRaffle}>
              Cerrar Rifa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
