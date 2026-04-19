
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export function ProfessionalView() {
  const { toast } = useToast()
  const supabase = createClient()
  const formRef = useRef<HTMLFormElement>(null)

  const [myVouchers, setMyVouchers] = useState<Voucher[]>([])
  const [clubId, setClubId] = useState<string | null>(null)
  const [professionalId, setProfessionalId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [dateRange, setDateRange] = useState<DateRange | undefined>()
  const [singleDate, setSingleDate] = useState<Date | undefined>(new Date());
  const [activeTab, setActiveTab] = useState("day");

  const fetchMyVouchers = useCallback(async (profId: string) => {
    setIsLoading(true);
    let query = supabase
        .from('vouchers')
        .select('*')
        .eq('professional_id', profId);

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

    const { data: vouchersData, error: vouchersError } = await query.order('created_at', { ascending: false });

    if (!vouchersError) {
      setMyVouchers(vouchersData as Voucher[])
    }
    setIsLoading(false)
  }, [supabase, dateRange, singleDate, activeTab]);


  useEffect(() => {
    const fetchUserData = async () => {
      setIsLoading(true)
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        setIsLoading(false)
        return
      }

      const { data: clubUserData, error: clubUserError } = await supabase
        .from('club_users')
        .select('club_id')
        .eq('id', user.id)
        .single()
      
      if (clubUserError || !clubUserData) {
        setIsLoading(false)
        return
      }
      setClubId(clubUserData.club_id)
      
      const { data: clubMemberData, error: clubMemberError } = await supabase
        .from('club_members')
        .select('id')
        .eq('user_id', user.id)
        .single()

      if (clubMemberError || !clubMemberData) {
        setIsLoading(false)
        return
      }
      setProfessionalId(clubMemberData.id)
    }

    fetchUserData()
  }, [supabase]);

  useEffect(() => {
    if (professionalId) {
      fetchMyVouchers(professionalId);
    }
  }, [professionalId, singleDate, dateRange, activeTab, fetchMyVouchers]);


  const handleRequestVoucher = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!professionalId || !clubId) {
      toast({ variant: "destructive", title: "Error", description: "No se ha podido verificar tu información." })
      return
    }

    setIsSubmitting(true)
    const formData = new FormData(e.currentTarget)
    const amount = parseFloat(formData.get('amount') as string)
    const reason = formData.get('reason') as string

    const { data: newVoucher, error } = await supabase
      .from('vouchers')
      .insert({
        club_id: clubId,
        professional_id: professionalId,
        amount,
        reason,
        status: 'pending',
      })
      .select()
      .single()

    if (error) {
      toast({ variant: "destructive", title: "Error", description: error.message })
    } else {
      toast({ title: "Solicitud Enviada" })
      setMyVouchers(prev => [newVoucher as Voucher, ...prev])
      formRef.current?.reset()
    }
    setIsSubmitting(false)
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
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader><CardTitle className="font-headline">Solicitar Vale</CardTitle></CardHeader>
        <CardContent>
            <form ref={formRef} onSubmit={handleRequestVoucher} className="space-y-6">
            <div className="space-y-2">
                <Label>Monto ($)</Label>
                <Input name="amount" type="number" step="0.01" required disabled={isSubmitting} />
            </div>
            <div className="space-y-2">
                <Label>Motivo</Label>
                <Textarea name="reason" placeholder="Ej: Almuerzo, transporte..." disabled={isSubmitting} />
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting || isLoading}>
                {isSubmitting ? 'Enviando...' : (<><Clock className="mr-2 h-4 w-4" /> Enviar Solicitud</>)}
            </Button>
            </form>
        </CardContent>
      </Card>
      <Card>
          <CardHeader><CardTitle className="font-headline">Mis Solicitudes</CardTitle></CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2"><Skeleton className="h-12 w-full" /></div>
            ) : myVouchers.length > 0 ? (
              <Table>
                <TableHeader>
                    <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Monto</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {myVouchers.map((voucher) => (
                    <TableRow key={voucher.id}>
                        <TableCell>{format(new Date(voucher.created_at), "dd MMM", { locale: es })}</TableCell>
                        <TableCell>{renderStatusBadge(voucher.status)}</TableCell>
                        <TableCell className="text-right font-bold">${formatNumber(voucher.amount)}</TableCell>
                    </TableRow>
                    ))}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center p-8 border-2 border-dashed rounded-lg text-muted-foreground">No has solicitado vales aún.</div>
            )}
          </CardContent>
      </Card>
    </div>
  );
}
