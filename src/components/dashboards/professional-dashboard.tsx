
"use client"

import { useState, useEffect } from 'react';
import { Banknote } from 'lucide-react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { appointments } from '@/lib/placeholder-data'
import { formatNumber } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { startOfDay, endOfDay } from 'date-fns';

export default function ProfessionalDashboard() {
  const supabase = createClient();
  const { toast } = useToast();
  
  const [isLoading, setIsLoading] = useState(true);
  
  // Professional state
  const [mySales, setMySales] = useState(0);
  const [myVouchers, setMyVouchers] = useState(0);

  useEffect(() => {
    const fetchDashboardData = async () => {
        setIsLoading(true);
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudo identificar al usuario.' });
            setIsLoading(false);
            return;
        }

        const todayStart = startOfDay(new Date()).toISOString();
        const todayEnd = endOfDay(new Date()).toISOString();

        const { data: memberData, error: memberError } = await supabase.from('team_members').select('id').eq('user_id', user.id).single();
        if (memberError || !memberData) {
            toast({ variant: 'destructive', title: 'Error', description: 'No se encontró tu perfil de profesional.' });
        } else {
            const professionalId = memberData.id;
            const { data: mySalesData, error: mySalesError } = await supabase.from('sales').select('amount').eq('professional_id', professionalId).gte('created_at', todayStart).lte('created_at', todayEnd);
            const { data: myVouchersData, error: myVouchersError } = await supabase.from('vouchers').select('amount').eq('professional_id', professionalId).eq('status', 'approved').gte('created_at', todayStart).lte('created_at', todayEnd);
            
            if (mySalesError || myVouchersError) {
                toast({ variant: 'destructive', title: 'Error', description: 'No se pudieron cargar tus datos financieros.' });
            } else {
                setMySales(mySalesData.reduce((acc, s) => acc + s.amount, 0));
                setMyVouchers(myVouchersData.reduce((acc, v) => acc + v.amount, 0));
            }
        }
        setIsLoading(false);
    };

    fetchDashboardData();
  }, [supabase, toast]);

  if (isLoading) {
    return (
        <div className="grid gap-6">
            <div className="grid gap-6 md:grid-cols-3">
                <Skeleton className="h-28" />
                <Skeleton className="h-28" />
                <Skeleton className="h-28" />
            </div>
            <Skeleton className="h-80" />
        </div>
    )
  }
  
  return (
     <div className="grid gap-6">
      <div className="grid gap-6 md:grid-cols-3">
          <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Mis Ventas Hoy</CardTitle>
                  <Banknote className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                  <div className="text-2xl font-bold font-headline">${formatNumber(mySales)}</div>
              </CardContent>
          </Card>
          <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Mis Vales Hoy</CardTitle>
                  <Banknote className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                  <div className="text-2xl font-bold font-headline text-destructive">-${formatNumber(myVouchers)}</div>
              </CardContent>
          </Card>
           <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Pago Neto Estimado</CardTitle>
                  <Banknote className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                  <div className="text-2xl font-bold font-headline text-green-600">${formatNumber(mySales - myVouchers)}</div>
              </CardContent>
          </Card>
      </div>
       <Card>
        <CardHeader>
          <CardTitle className="font-headline">Próximas Citas</CardTitle>
          <CardDescription>Tus siguientes citas programadas para hoy.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead>Hora</TableHead>
                <TableHead>Servicio</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {appointments.slice(0, 4).map((appointment) => (
                <TableRow key={appointment.id}>
                  <TableCell className="font-medium">{appointment.client}</TableCell>
                  <TableCell>{appointment.time}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{appointment.service}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
