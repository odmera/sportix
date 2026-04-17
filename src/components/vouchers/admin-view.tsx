"use client"

import { useState, useEffect, FormEvent, useRef, useMemo, useCallback } from "react"
import { DateRange } from "react-day-picker"
import { format, startOfDay, endOfDay } from "date-fns"
import { es } from "date-fns/locale"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
import {
  CheckCircle,
  XCircle,
  PlusCircle,
  DollarSign,
  Calendar as CalendarIcon,
  Undo2,
} from "lucide-react"

import { useToast } from "@/hooks/use-toast"
import { formatNumber } from "@/lib/utils"
import type { Voucher, ClubMember } from "@/lib/types"
import { createClient } from "@/lib/supabase/client"
import { Skeleton } from "../ui/skeleton"
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover"
import { Calendar } from "../ui/calendar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"


export function AdminView() {
  const { toast } = useToast()
  const supabase = createClient()
  const formRef = useRef<HTMLFormElement>(null)

  const [vouchers, setVouchers] = useState<Voucher[]>([])
  const [professionals, setProfessionals] = useState<ClubMember[]>([])
  const [clubId, setClubId] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  const [actionToConfirm, setActionToConfirm] = useState<{ voucher: Voucher, status: 'approved' | 'rejected' | 'voided' } | null>(null)
  const [dateRange, setDateRange] = useState<DateRange | undefined>()
  const [singleDate, setSingleDate] = useState<Date | undefined>(new Date());
  const [activeTab, setActiveTab] = useState("day");


  const fetchVouchers = useCallback(async (cId: string) => {
    setIsLoading(true);

    let query = supabase
      .from('vouchers')
      .select('*')
      .eq('club_id', cId);
    
    let fromDate, toDate;

    if (activeTab === 'range' && dateRange?.from) {
        fromDate = dateRange.from;
        toDate = dateRange.to || dateRange.from;
    } else {
        fromDate = singleDate || new Date();
        toDate = singleDate || new Date();
    }

    query = query.gte('created_at', startOfDay(fromDate).toISOString());
    query = query.lte('created_at', endOfDay(toDate).toISOString());

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) {
      toast({ variant: "destructive", title: "Error", description: "No se pudieron cargar los vales." });
    } else {
      setVouchers(data as Voucher[]);
    }
    setIsLoading(false);
  }, [supabase, toast, dateRange, singleDate, activeTab]);


  useEffect(() => {
    const fetchInitialData = async () => {
      setIsLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setIsLoading(false);
        return;
      }
      setUserId(user.id);

      const { data: teamUserData, error: teamUserError } = await supabase
        .from('team_users')
        .select('club_id')
        .eq('id', user.id)
        .single();
      
      if (teamUserError || !userData) {
        toast({ variant: "destructive", title: "Error", description: "No se encontró tu club." });
        setIsLoading(false);
        return;
      }
      const currentClubId = teamUserData.club_id;
      setClubId(currentClubId);

      const { data: membersData, error: membersError } = await supabase
        .from('club_members')
        .select('*')
        .eq('club_id', currentClubId)
        .eq('enabled', true);

      if (!membersError) {
        setProfessionals(membersData as ClubMember[]);
      }
    };

    fetchInitialData();
  }, [supabase, toast]);

  useEffect(() => {
    if (clubId) {
      fetchVouchers(clubId);
    }
  }, [clubId, singleDate, dateRange, activeTab, fetchVouchers]);
  
  const totalVouchersToday = useMemo(() => {
    return vouchers
        .filter(v => v.status === 'approved')
        .reduce((acc, v) => acc + v.amount, 0)
  }, [vouchers]);

  const handleCreateVoucher = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!clubId || !userId) return;
    setIsSubmitting(true)
    const formData = new FormData(e.currentTarget)
    const professional_id = formData.get('professionalId') as string
    const amount = parseFloat(formData.get('amount') as string)
    const reason = formData.get('reason') as string

    const { data: newVoucher, error } = await supabase
      .from('vouchers')
      .insert({
        club_id: clubId,
        professional_id,
        amount,
        reason,
        status: 'approved',
        processed_by: userId,
        processed_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      toast({ variant: "destructive", title: "Error", description: error.message })
    } else {
      setVouchers(prev => [newVoucher as Voucher, ...prev])
      formRef.current?.reset()
    }
    setIsSubmitting(false)
  }

  const confirmAction = async () => {
    if (!actionToConfirm || !userId) return;
    const { voucher, status } = actionToConfirm;
    
    setVouchers(prev => prev.map(v => v.id === voucher.id ? { ...v, status } : v));

    const { error } = await supabase
      .from('vouchers')
      .update({ status, processed_by: userId, processed_at: new Date().toISOString() })
      .eq('id', voucher.id);
    
    if (error) {
      toast({ variant: "destructive", title: "Error", description: error.message })
    }
    setActionToConfirm(null);
  }
  
  const getProfessionalName = (professionalId: string) => {
    const p = professionals.find(prof => prof.id === professionalId);
    return p ? `${p.first_name} ${p.last_name}` : 'N/A';
  }

  const renderStatusBadge = (status: Voucher['status']) => {
    switch (status) {
      case 'approved': return <Badge className="bg-green-600">Aprobado</Badge>
      case 'pending': return <Badge variant="secondary" className="bg-yellow-500 text-white">Pendiente</Badge>
      case 'rejected': return <Badge variant="destructive">Rechazado</Badge>
      case 'voided': return <Badge variant="outline">Anulado</Badge>
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form ref={formRef} onSubmit={handleCreateVoucher} className="space-y-4 rounded-lg border bg-card p-6 shadow-sm">
            <h3 className="font-semibold text-lg">Crear Vale Directo</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <div className="space-y-2">
                    <Label>Miembro</Label>
                    <Select name="professionalId" required disabled={isSubmitting}>
                        <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                        <SelectContent>{professionals.map(p => <SelectItem key={p.id} value={p.id}>{p.first_name} {p.last_name}</SelectItem>)}</SelectContent>
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label>Monto</Label>
                    <Input name="amount" type="number" required disabled={isSubmitting} />
                </div>
            </div>
             <Button type="submit" className="w-full" disabled={isSubmitting || professionals.length === 0}>Crear Vale</Button>
        </form>
        <Card>
            <CardHeader><CardTitle className="text-sm">Total Vales Aprobados</CardTitle></CardHeader>
            <CardContent><div className="text-2xl font-bold">${formatNumber(totalVouchersToday)}</div></CardContent>
        </Card>
      </div>

      <Card>
          <CardHeader><CardTitle className="font-headline">Vales del Período</CardTitle></CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2"><Skeleton className="h-12 w-full" /><Skeleton className="h-12 w-full" /></div>
            ) : vouchers.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Miembro</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Monto</TableHead>
                    <TableHead className="text-center">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {vouchers.map((voucher) => (
                    <TableRow key={voucher.id}>
                      <TableCell>{format(new Date(voucher.created_at), "dd MMM, HH:mm", { locale: es })}</TableCell>
                      <TableCell>{getProfessionalName(voucher.professional_id)}</TableCell>
                      <TableCell>{renderStatusBadge(voucher.status)}</TableCell>
                      <TableCell className="text-right font-bold">${formatNumber(voucher.amount)}</TableCell>
                      <TableCell className="text-center">
                        {voucher.status === 'pending' && (
                          <div className="flex gap-2 justify-center">
                            <Button variant="outline" size="sm" onClick={() => setActionToConfirm({ voucher, status: 'approved' })}><CheckCircle className="h-4 w-4" /></Button>
                            <Button variant="outline" size="sm" onClick={() => setActionToConfirm({ voucher, status: 'rejected' })}><XCircle className="h-4 w-4" /></Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
                <div className="text-center p-8 border-2 border-dashed rounded-lg text-muted-foreground">No hay vales.</div>
            )}
          </CardContent>
        </Card>

        <AlertDialog open={!!actionToConfirm} onOpenChange={() => setActionToConfirm(null)}>
          <AlertDialogContent>
              <AlertDialogHeader><AlertDialogTitle>¿Confirmar Acción?</AlertDialogTitle></AlertDialogHeader>
              <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={confirmAction}>Confirmar</AlertDialogAction>
              </AlertDialogFooter>
          </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}