
"use client"

import { useState, useEffect } from 'react';
import { Banknote, Scissors, Star, Award } from 'lucide-react'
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
import { ComingSoonOverlay } from '../coming-soon-overlay';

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
            setIsLoading(false); // Fix: Ensure loading is stopped on error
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
            setIsLoading(false); // Fix: Ensure loading is stopped after successful fetch
        }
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
            <Skeleton className="h-60" />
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
          <CardTitle className="font-headline">Mis Estadísticas del Mes</CardTitle>
          <CardDescription>Un resumen de tu rendimiento en lo que va del mes (Datos de ejemplo).</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
            <div className="flex items-center gap-4 rounded-lg bg-secondary/50 p-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Scissors className="h-6 w-6" />
                </div>
                <div>
                    <p className="text-sm text-muted-foreground">Servicios Este Mes</p>
                    <p className="text-2xl font-bold font-headline">45</p>
                </div>
            </div>
            <div className="flex items-center gap-4 rounded-lg bg-secondary/50 p-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/10 text-accent-foreground">
                    <Star className="h-6 w-6 text-amber-500" />
                </div>
                <div>
                    <p className="text-sm text-muted-foreground">Servicio Más Popular</p>
                    <p className="text-lg font-semibold font-headline">Corte y Barba</p>
                </div>
            </div>
            <div className="flex items-center gap-4 rounded-lg bg-secondary/50 p-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500/10 text-green-600">
                    <Award className="h-6 w-6" />
                </div>
                <div>
                    <p className="text-sm text-muted-foreground">Día Más Productivo</p>
                    <p className="text-lg font-semibold font-headline">Viernes</p>
                </div>
            </div>
        </CardContent>
       </Card>

       <Card>
        <CardHeader>
          <CardTitle className="font-headline">Próximas Citas</CardTitle>
          <CardDescription>Tus siguientes citas programadas para hoy.</CardDescription>
        </CardHeader>
        <CardContent className="relative">
          <div className="blur-sm opacity-40">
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
          </div>
          <ComingSoonOverlay />
        </CardContent>
      </Card>
    </div>
  )
}

    