
"use client"

import { useState, useEffect, FormEvent, useRef, useMemo } from "react"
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
import { Textarea } from "@/components/ui/textarea"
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
  Calendar as CalendarIcon
} from "lucide-react"

import { useToast } from "@/hooks/use-toast"
import { formatNumber } from "@/lib/utils"
import type { Voucher, TeamMember } from "@/lib/types"
import { createClient } from "@/lib/supabase/client"
import { Skeleton } from "../ui/skeleton"
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover"
import { Calendar } from "../ui/calendar"


export function AdminView() {
  const { toast } = useToast()
  const supabase = createClient()
  const formRef = useRef<HTMLFormElement>(null)

  const [vouchers, setVouchers] = useState<Voucher[]>([])
  const [professionals, setProfessionals] = useState<TeamMember[]>([])
  const [establishmentId, setEstablishmentId] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  const [actionToConfirm, setActionToConfirm] = useState<{ voucher: Voucher, status: 'approved' | 'rejected' } | null>(null)
  const [date, setDate] = useState<Date | undefined>(new Date())

  useEffect(() => {
    const fetchInitialData = async () => {
      setIsLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({ variant: "destructive", title: "Error de autenticación", description: "No se pudo identificar al usuario." });
        setIsLoading(false);
        return;
      }
      setUserId(user.id);

      const { data: teamUserData, error: teamUserError } = await supabase
        .from('team_users')
        .select('establishment_id')
        .eq('id', user.id)
        .single();
      
      if (teamUserError || !teamUserData) {
        toast({ variant: "destructive", title: "Error de datos", description: "No se encontró la configuración de tu establecimiento." });
        setIsLoading(false);
        return;
      }
      const currentEstablishmentId = teamUserData.establishment_id;
      setEstablishmentId(currentEstablishmentId);

      // --- Sequential Data Fetching ---

      // 1. Fetch team members first and wait
      const { data: membersData, error: membersError } = await supabase
        .from('team_members')
        .select('*')
        .eq('establishment_id', currentEstablishmentId)
        .eq('enabled', true);

      if (membersError) {
        toast({ variant: "destructive", title: "Error", description: "No se pudieron cargar los miembros del equipo." });
        setIsLoading(false);
        return; // Stop execution if members fail to load
      }
      setProfessionals(membersData as TeamMember[]);

      // 2. Now that members are loaded, fetch Vouchers
      const todayStart = startOfDay(new Date()).toISOString();
      const todayEnd = endOfDay(new Date()).toISOString();

      const { data: vouchersData, error: vouchersError } = await supabase
        .from('vouchers')
        .select('*')
        .eq('establishment_id', currentEstablishmentId)
        .gte('created_at', todayStart)
        .lte('created_at', todayEnd)
        .order('created_at', { ascending: false });

      if (vouchersError) {
        toast({ variant: "destructive", title: "Error", description: "No se pudieron cargar los vales de hoy." });
      } else {
        setVouchers(vouchersData as Voucher[]);
      }

      setIsLoading(false);
    };

    fetchInitialData();
  }, [supabase, toast]);
  
  const totalVouchersToday = useMemo(() => {
    return vouchers
        .filter(v => v.status === 'approved')
        .reduce((acc, v) => acc + v.amount, 0)
  }, [vouchers]);

  const handleCreateVoucher = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!establishmentId || !userId) {
      toast({ variant: "destructive", title: "Error de sistema", description: "No se puede identificar al usuario o establecimiento." })
      return
    }
    setIsSubmitting(true)
    const formData = new FormData(e.currentTarget)
    const professional_id = formData.get('professionalId') as string
    const amount = parseFloat(formData.get('amount') as string)
    const reason = formData.get('reason') as string

    if (!professional_id || !amount) {
        toast({ variant: "destructive", title: "Datos incompletos", description: "Debes seleccionar un profesional y un monto." })
        setIsSubmitting(false)
        return
    }

    const { data: newVoucher, error } = await supabase
      .from('vouchers')
      .insert({
        establishment_id: establishmentId,
        professional_id,
        amount,
        reason,
        status: 'approved', // Created directly as approved
        processed_by: userId,
        processed_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      toast({ variant: "destructive", title: "Error al crear vale", description: error.message })
    } else {
      toast({
        title: "Vale Creado y Aprobado",
        description: "Se ha registrado un nuevo vale.",
      })
      const isToday = new Date(newVoucher.created_at).toDateString() === new Date().toDateString();
      if (isToday) {
        setVouchers(prev => [newVoucher as Voucher, ...prev])
      }
      formRef.current?.reset()
    }
    setIsSubmitting(false)
  }

  const confirmAction = async () => {
    if (!actionToConfirm || !userId) return;

    const { voucher, status } = actionToConfirm;
    
    // Optimistic update
    const originalVouchers = vouchers
    const updatedVouchers = vouchers.map(v => 
        v.id === voucher.id 
        ? { ...v, status, processed_by: userId, processed_at: new Date().toISOString() } 
        : v
    )
    setVouchers(updatedVouchers)

    const { error } = await supabase
      .from('vouchers')
      .update({
        status,
        processed_by: userId,
        processed_at: new Date().toISOString(),
      })
      .eq('id', voucher.id)
    
    if (error) {
      setVouchers(originalVouchers) // Revert on error
      toast({ variant: "destructive", title: `Error al ${status === 'approved' ? 'aprobar' : 'rechazar'}`, description: error.message })
    } else {
      toast({ title: `Vale ${status === 'approved' ? 'Aprobado' : 'Rechazado'}` })
    }
    setActionToConfirm(null);
  }
  
  const getProfessionalName = (professionalId: string) => {
    const p = professionals.find(prof => prof.id === professionalId);
    return p ? `${p.first_name} ${p.last_name}` : professionalId;
  }

  const renderStatusBadge = (status: Voucher['status']) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-green-600 hover:bg-green-700">Aprobado</Badge>
      case 'pending':
        return <Badge variant="secondary" className="bg-yellow-500 hover:bg-yellow-600 text-white">Pendiente</Badge>
      case 'rejected':
        return <Badge variant="destructive">Rechazado</Badge>
    }
  }

  return (
    <>
      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="font-headline">Crear Vale Directo</CardTitle>
            <CardDescription>
              Registra un vale sin solicitud previa. Se aprobará automáticamente.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form ref={formRef} onSubmit={handleCreateVoucher} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                <div className="space-y-2 lg:col-span-1">
                  <Label>Miembro del equipo</Label>
                  {isLoading ? <Skeleton className="h-10 w-full" /> : (
                    <Select name="professionalId" required disabled={isSubmitting}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecciona un miembro" />
                      </SelectTrigger>
                      <SelectContent>
                        {professionals.map(p => (
                          <SelectItem key={p.id} value={p.id}>{p.first_name} {p.last_name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="amount">Monto ($)</Label>
                  <Input name="amount" id="amount" type="number" placeholder="0" required disabled={isSubmitting} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reason">Motivo (Opcional)</Label>
                  <Input name="reason" id="reason" placeholder="Ej: Almuerzo, transporte..." disabled={isSubmitting} />
                </div>
                <Button type="submit" className="w-full lg:w-auto" disabled={isSubmitting || isLoading}>
                  {isSubmitting ? "Creando..." : <><PlusCircle className="mr-2 h-4 w-4" /> Crear Vale</>}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
         <Card className="md:col-span-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Vales Aprobados Hoy</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">${formatNumber(totalVouchersToday)}</div>
                <p className="text-xs text-muted-foreground">
                    Suma de todos los vales en estado "aprobado" para hoy.
                </p>
            </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
              <div className="mb-4 sm:mb-0">
                <CardTitle className="font-headline">Vales de Hoy</CardTitle>
                <CardDescription>
                  Vales solicitados y creados en el día de hoy.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                  <Popover>
                      <PopoverTrigger asChild>
                          <Button
                          variant={"outline"}
                          className="w-[200px] justify-start text-left font-normal"
                          >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {date ? format(date, "PPP", { locale: es }) : <span>Elige una fecha</span>}
                          </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                          <Calendar
                          mode="single"
                          selected={date}
                          onSelect={setDate}
                          initialFocus
                          />
                      </PopoverContent>
                  </Popover>
                  <Button disabled>Filtrar</Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : vouchers.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Hora</TableHead>
                    <TableHead>Miembro del equipo</TableHead>
                    <TableHead>Motivo</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Monto</TableHead>
                    <TableHead className="text-center">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {vouchers.map((voucher) => (
                    <TableRow key={voucher.id}>
                      <TableCell>{format(new Date(voucher.created_at), "HH:mm", { locale: es })}</TableCell>
                      <TableCell className="font-medium">{getProfessionalName(voucher.professional_id)}</TableCell>
                      <TableCell className="text-muted-foreground">{voucher.reason || '-'}</TableCell>
                      <TableCell>{renderStatusBadge(voucher.status)}</TableCell>
                      <TableCell className="text-right font-bold">${formatNumber(voucher.amount)}</TableCell>
                      <TableCell className="text-center">
                        {voucher.status === 'pending' ? (
                          <div className="flex gap-2 justify-center">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600" onClick={() => setActionToConfirm({ voucher, status: 'approved' })}>
                              <CheckCircle />
                              <span className="sr-only">Aprobar</span>
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600" onClick={() => setActionToConfirm({ voucher, status: 'rejected' })}>
                              <XCircle />
                              <span className="sr-only">Rechazar</span>
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">Procesado</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
                <div className="flex flex-col items-center justify-center gap-4 text-center text-muted-foreground p-8 border-2 border-dashed rounded-lg">
                    <p>No hay vales registrados hoy.</p>
                </div>
            )}
          </CardContent>
        </Card>

        <AlertDialog open={!!actionToConfirm} onOpenChange={(open) => !open && setActionToConfirm(null)}>
          <AlertDialogContent>
              <AlertDialogHeader>
                  <AlertDialogTitle>¿Confirmar Acción?</AlertDialogTitle>
                  <AlertDialogDescription>
                      ¿Estás seguro de que deseas <span className="font-bold">{actionToConfirm?.status === 'approved' ? 'APROBAR' : 'RECHAZAR'}</span> el vale por un monto de <span className="font-bold">${formatNumber(actionToConfirm?.voucher.amount || 0)}</span> para <span className="font-bold">{actionToConfirm ? getProfessionalName(actionToConfirm.voucher.professional_id) : ''}</span>?
                  </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                  <AlertDialogCancel onClick={() => setActionToConfirm(null)}>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={confirmAction} className={actionToConfirm?.status === 'rejected' ? "bg-destructive hover:bg-destructive/90" : ""}>
                      Confirmar
                  </AlertDialogAction>
              </AlertDialogFooter>
          </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

    