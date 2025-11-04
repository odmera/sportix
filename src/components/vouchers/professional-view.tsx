
"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { format, startOfDay, endOfDay } from "date-fns"
import { es } from "date-fns/locale"
import { DateRange } from "react-day-picker"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Clock, Calendar as CalendarIcon } from "lucide-react"

import { useToast } from "@/hooks/use-toast"
import { formatNumber } from "@/lib/utils"
import type { Voucher } from "@/lib/types"
import { createClient } from "@/lib/supabase/client"
import { Skeleton } from "../ui/skeleton"
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover"
import { Calendar } from "../ui/calendar"

export function ProfessionalView() {
  const { toast } = useToast()
  const supabase = createClient()
  const formRef = useRef<HTMLFormElement>(null)

  const [myVouchers, setMyVouchers] = useState<Voucher[]>([])
  const [establishmentId, setEstablishmentId] = useState<string | null>(null)
  const [professionalId, setProfessionalId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [dateRange, setDateRange] = useState<DateRange | undefined>()

  const fetchMyVouchers = useCallback(async (profId: string) => {
    setIsLoading(true);
    let query = supabase
        .from('vouchers')
        .select('*')
        .eq('professional_id', profId);

    if (dateRange?.from) {
      query = query.gte('created_at', dateRange.from.toISOString());
    }
    
    if (dateRange?.to) {
      query = query.lte('created_at', endOfDay(dateRange.to).toISOString());
    }

    const { data: vouchersData, error: vouchersError } = await query.order('created_at', { ascending: false });

    if (vouchersError) {
      toast({ variant: "destructive", title: "Error", description: "No se pudieron cargar tus vales anteriores." })
    } else {
      setMyVouchers(vouchersData as Voucher[])
    }
    setIsLoading(false)
  }, [supabase, toast, dateRange]);


  useEffect(() => {
    const fetchUserData = async () => {
      setIsLoading(true)
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        toast({ variant: "destructive", title: "Error de autenticación", description: "No se pudo identificar al usuario." })
        setIsLoading(false)
        return
      }

      // 1. Get establishment_id from team_users
      const { data: teamUserData, error: teamUserError } = await supabase
        .from('team_users')
        .select('establishment_id')
        .eq('id', user.id)
        .single()
      
      if (teamUserError || !teamUserData) {
        toast({ variant: "destructive", title: "Error de datos", description: "No se encontró la configuración de tu establecimiento." })
        setIsLoading(false)
        return
      }
      setEstablishmentId(teamUserData.establishment_id)
      
      // 2. Get the professional's ID from the team_members table using the auth user's ID
      const { data: teamMemberData, error: teamMemberError } = await supabase
        .from('team_members')
        .select('id')
        .eq('user_id', user.id)
        .single()

      if (teamMemberError || !teamMemberData) {
        toast({ variant: "destructive", title: "Error de perfil", description: "No se encontró tu perfil de miembro de equipo." })
        setIsLoading(false)
        return
      }
      const currentProfessionalId = teamMemberData.id;
      setProfessionalId(currentProfessionalId)

      await fetchMyVouchers(currentProfessionalId);
    }

    fetchUserData()
  }, [supabase, toast, fetchMyVouchers])


  const handleRequestVoucher = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!professionalId || !establishmentId) {
      toast({ variant: "destructive", title: "Error", description: "No se ha podido verificar tu información. Recarga la página." })
      return
    }

    setIsSubmitting(true)
    const formData = new FormData(e.currentTarget)
    const amount = parseFloat(formData.get('amount') as string)
    const reason = formData.get('reason') as string

    const { data: newVoucher, error } = await supabase
      .from('vouchers')
      .insert({
        establishment_id: establishmentId,
        professional_id: professionalId,
        amount,
        reason,
        status: 'pending',
      })
      .select()
      .single()

    if (error) {
      toast({
        variant: "destructive",
        title: "Error al enviar la solicitud",
        description: error.message,
      })
    } else {
      toast({
        title: "Solicitud Enviada",
        description: "Tu solicitud de vale ha sido enviada para aprobación.",
      })
      // Add new voucher to the top of the list
      setMyVouchers(prev => [newVoucher as Voucher, ...prev])
      formRef.current?.reset()
    }
    setIsSubmitting(false)
  }

  const renderStatusBadge = (status: Voucher['status']) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-green-600 hover:bg-green-700">Aprobado</Badge>
      case 'pending':
        return <Badge variant="secondary" className="bg-yellow-500 hover:bg-yellow-600 text-white">Pendiente</Badge>
      case 'rejected':
        return <Badge variant="destructive">Rechazado</Badge>
      case 'voided':
        return <Badge variant="outline" className="bg-gray-500 text-white">Anulado</Badge>
    }
  }

   const handleFilterClick = () => {
    if (professionalId) {
        fetchMyVouchers(professionalId);
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <Card>
            <CardHeader>
                <CardTitle className="font-headline">Solicitar Vale</CardTitle>
                <CardDescription>
                Pide un adelanto a la administración.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form ref={formRef} onSubmit={handleRequestVoucher} className="space-y-6">
                <div className="space-y-2">
                    <Label htmlFor="amount-req">Monto ($)</Label>
                    <Input name="amount" id="amount-req" type="number" step="0.01" placeholder="Ej: 20000" required disabled={isSubmitting} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="reason-req">Motivo (Opcional)</Label>
                    <Textarea name="reason" id="reason-req" placeholder="Ej: Almuerzo, transporte..." disabled={isSubmitting} />
                </div>
                <Button type="submit" className="w-full" disabled={isSubmitting || isLoading}>
                    {isSubmitting ? 'Enviando...' : (<><Clock className="mr-2 h-4 w-4" /> Enviar Solicitud</>)}
                </Button>
                </form>
            </CardContent>
        </Card>
      </div>
      <div>
        <Card>
            <CardHeader>
               <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                <div className="mb-4 sm:mb-0">
                  <CardTitle className="font-headline">Mis Solicitudes</CardTitle>
                  <CardDescription>
                  Historial de tus vales solicitados.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                            id="date"
                            variant={"outline"}
                            className="w-[260px] justify-start text-left font-normal"
                            >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {dateRange?.from ? (
                              dateRange.to ? (
                                <>
                                  {format(dateRange.from, "LLL dd, y")} -{" "}
                                  {format(dateRange.to, "LLL dd, y")}
                                </>
                              ) : (
                                format(dateRange.from, "LLL dd, y")
                              )
                            ) : (
                              <span>Elige un rango</span>
                            )}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="end">
                           <Calendar
                            initialFocus
                            mode="range"
                            defaultMonth={dateRange?.from}
                            selected={dateRange}
                            onSelect={setDateRange}
                            numberOfMonths={2}
                          />
                        </PopoverContent>
                    </Popover>
                    <Button onClick={handleFilterClick} disabled={isLoading}>
                      {isLoading ? 'Filtrando...' : 'Filtrar'}
                    </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-2">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                </div>
              ) : myVouchers.length > 0 ? (
                <Table>
                  <TableHeader>
                      <TableRow>
                      <TableHead>Fecha</TableHead>
                      <TableHead>Motivo</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="text-right">Monto</TableHead>
                      </TableRow>
                  </TableHeader>
                  <TableBody>
                      {myVouchers.map((voucher) => (
                      <TableRow key={voucher.id} className={voucher.status === 'voided' ? 'opacity-50' : ''}>
                          <TableCell>{format(new Date(voucher.created_at), "dd MMM, HH:mm", { locale: es })}</TableCell>
                          <TableCell className="text-muted-foreground">{voucher.reason || '-'}</TableCell>
                          <TableCell>{renderStatusBadge(voucher.status)}</TableCell>
                          <TableCell className="text-right font-bold">${formatNumber(voucher.amount)}</TableCell>
                      </TableRow>
                      ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="flex flex-col items-center justify-center gap-4 text-center text-muted-foreground p-8 border-2 border-dashed rounded-lg">
                    <p>No has solicitado vales en este período.</p>
                </div>
              )}
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
