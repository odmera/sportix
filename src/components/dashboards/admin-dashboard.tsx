"use client"

import { useState, useEffect } from 'react';
import { Banknote, Calendar, Scissors, Users, Award, Star } from 'lucide-react'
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { formatNumber } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { startOfDay, endOfDay } from 'date-fns';
import type { ProfessionalFinancials } from '@/lib/types';
import { ComingSoonOverlay } from '../coming-soon-overlay';


export default function AdminDashboard() {
  const supabase = createClient();
  const { toast } = useToast();
  
  const [isLoading, setIsLoading] = useState(true);
  const [clubId, setClubId] = useState<string | null>(null);
  
  const [totalSales, setTotalSales] = useState(0);
  const [totalAppointments, setTotalAppointments] = useState(0);
  const [activeProfessionals, setActiveProfessionals] = useState(0);
  const [financials, setFinancials] = useState<ProfessionalFinancials[]>([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
        setIsLoading(true);
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudo identificar al usuario.' });
            setIsLoading(false);
            return;
        }

        const { data: teamUserData, error: teamUserError } = await supabase
            .from('team_users')
            .select('club_id')
            .eq('id', user.id)
            .single();

        if (teamUserError || !userData) {
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudo encontrar tu club.' });
            setIsLoading(false);
            return;
        }

        const currentClubId = teamUserData.club_id;
        setClubId(currentClubId);
        
        const todayStart = startOfDay(new Date()).toISOString();
        const todayEnd = endOfDay(new Date()).toISOString();

        const [salesRes, vouchersRes, membersRes] = await Promise.all([
          supabase.from('sales').select('*').eq('club_id', currentClubId).gte('created_at', todayStart).lte('created_at', todayEnd),
          supabase.from('vouchers').select('*').eq('club_id', currentClubId).eq('status', 'approved').gte('created_at', todayStart).lte('created_at', todayEnd),
          supabase.from('club_members').select('*').eq('club_id', currentClubId).eq('enabled', true)
        ]);

        if (salesRes.error || vouchersRes.error || membersRes.error) {
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudieron cargar los datos del dashboard.' });
        } else {
            const sales = salesRes.data || [];
            const vouchers = vouchersRes.data || [];
            const members = membersRes.data || [];

            const total = sales.reduce((acc, sale) => acc + sale.amount, 0);
            setTotalSales(total);
            setTotalAppointments(sales.length);
            setActiveProfessionals(members.filter(m => m.member_function === 'PROFESIONAL_SERVICIOS').length);

            const financialsByProfessional = members
                .filter(m => m.member_function === 'PROFESIONAL_SERVICIOS')
                .map(member => {
                    const memberSales = sales.filter(s => s.professional_id === member.id).reduce((acc, s) => acc + s.amount, 0);
                    const memberVouchers = vouchers.filter(v => v.professional_id === member.id).reduce((acc, v) => acc + v.amount, 0);
                    return {
                        id: member.id,
                        name: `${member.first_name} ${member.last_name}`,
                        avatar: `https://picsum.photos/seed/${member.id}/100/100`,
                        sales: memberSales,
                        vouchers: memberVouchers,
                        net: memberSales - memberVouchers,
                    };
                })
                .filter(prof => prof.sales > 0 || prof.vouchers > 0); 
            
            setFinancials(financialsByProfessional);
        }
        setIsLoading(false);
    };

    fetchDashboardData();
  }, [supabase, toast]);

  if (isLoading) {
    return (
        <div className="grid gap-6">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                <Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" />
            </div>
        </div>
    )
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Ventas Totales Hoy</CardTitle>
              <Banknote className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
              <div className="text-2xl font-bold font-headline">${formatNumber(totalSales)}</div>
              <p className="text-xs text-muted-foreground">Total de hoy</p>
          </CardContent>
          </Card>
          <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Servicios Cobrados</CardTitle>
              <Scissors className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
              <div className="text-2xl font-bold font-headline">+{totalAppointments}</div>
              <p className="text-xs text-muted-foreground">Total de hoy</p>
          </CardContent>
          </Card>
          <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Profesionales Activos</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
              <div className="text-2xl font-bold font-headline">+{activeProfessionals}</div>
          </CardContent>
          </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
              <Card>
                  <CardHeader>
                      <CardTitle className="font-headline">Rendimiento Financiero</CardTitle>
                      <CardDescription>Resumen financiero por profesional (Hoy).</CardDescription>
                  </CardHeader>
                  <CardContent>
                      {financials.length > 0 ? (
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Profesional</TableHead>
                                <TableHead className="text-right">Ventas</TableHead>
                                <TableHead className="text-right">Vales</TableHead>
                                <TableHead className="text-right">Neto</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                            {financials.map((prof) => (
                                <TableRow key={prof.id}>
                                  <TableCell className="flex items-center gap-2">
                                      <Avatar className="h-9 w-9">
                                          <AvatarFallback>{prof.name.charAt(0)}</AvatarFallback>
                                      </Avatar>
                                      <span className="font-medium">{prof.name}</span>
                                  </TableCell>
                                  <TableCell className="text-right text-green-600">${formatNumber(prof.sales)}</TableCell>
                                  <TableCell className="text-right text-destructive">${formatNumber(prof.vouchers)}</TableCell>
                                  <TableCell className="text-right font-bold">${formatNumber(prof.net)}</TableCell>
                                </TableRow>
                            ))}
                            </TableBody>
                          </Table>
                      ) : (
                          <div className="text-center p-8 border-2 border-dashed rounded-lg text-muted-foreground">No hay datos hoy.</div>
                      )}
                  </CardContent>
              </Card>
          </div>
          <div className="lg:col-span-1 space-y-6">
              <Card>
                <CardHeader><CardTitle className="font-headline">Estadísticas del Mes</CardTitle></CardHeader>
                <CardContent className="grid gap-4">
                    <div className="flex items-center gap-4 rounded-lg bg-secondary/50 p-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary"><Scissors className="h-6 w-6" /></div>
                        <div><p className="text-sm text-muted-foreground">Servicios (Mes)</p><p className="text-2xl font-bold">213</p></div>
                    </div>
                </CardContent>
              </Card>
              <Card>
                  <CardHeader><CardTitle className="font-headline">Inventario Bajo</CardTitle></CardHeader>
                  <CardContent className="relative"><div className="blur-sm opacity-40"><p>Cargando...</p></div><ComingSoonOverlay /></CardContent>
              </Card>
          </div>
      </div>
    </div>
  )
}