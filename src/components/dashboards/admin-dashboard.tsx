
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
import { Badge } from '@/components/ui/badge'
import { appointments, lowStockItems } from '@/lib/placeholder-data'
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
  const [establishmentId, setEstablishmentId] = useState<string | null>(null);
  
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
            .select('establishment_id')
            .eq('id', user.id)
            .single();

        if (teamUserError || !teamUserData) {
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudo encontrar tu establecimiento.' });
            setIsLoading(false);
            return;
        }

        const currentEstablishmentId = teamUserData.establishment_id;
        setEstablishmentId(currentEstablishmentId);
        
        if (!currentEstablishmentId) {
          setIsLoading(false);
          return;
        }
        
        const todayStart = startOfDay(new Date()).toISOString();
        const todayEnd = endOfDay(new Date()).toISOString();

        const { data: sales, error: salesError } = await supabase.from('sales').select('*').eq('establishment_id', currentEstablishmentId).gte('created_at', todayStart).lte('created_at', todayEnd);
        const { data: vouchers, error: vouchersError } = await supabase.from('vouchers').select('*').eq('establishment_id', currentEstablishmentId).eq('status', 'approved').gte('created_at', todayStart).lte('created_at', todayEnd);
        const { data: members, error: membersError } = await supabase.from('team_members').select('*').eq('establishment_id', currentEstablishmentId).eq('enabled', true);

        if (salesError || vouchersError || membersError) {
            toast({ variant: 'destructive', title: 'Error', description: 'No se pudieron cargar todos los datos del dashboard.' });
        } else {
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

    if(establishmentId) fetchDashboardData();
  }, [supabase, toast, establishmentId]);

  useEffect(() => {
    const fetchEstablishmentId = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: teamUserData, error: teamUserError } = await supabase
          .from('team_users')
          .select('establishment_id')
          .eq('id', user.id)
          .single();
        if (teamUserData) {
          setEstablishmentId(teamUserData.establishment_id);
        }
      }
    };
    fetchEstablishmentId();
  }, [supabase]);

  if (isLoading) {
    return (
        <div className="grid gap-6">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                <Skeleton className="h-28" />
                <Skeleton className="h-28" />
                <Skeleton className="h-28" />
                <Skeleton className="h-28" />
            </div>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Skeleton className="h-80" />
                <Skeleton className="h-80" />
            </div>
        </div>
    )
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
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
              <p className="text-xs text-muted-foreground">Total de citas cobradas hoy</p>
          </CardContent>
          </Card>
          <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Próxima Cita</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
              <div className="text-2xl font-bold font-headline">{appointments[0]?.time || '--:--'}</div>
              <p className="text-xs text-muted-foreground">{appointments[0]?.client || 'Sin citas pendientes'}</p>
          </CardContent>
          </Card>
          <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Profesionales Activos</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
              <div className="text-2xl font-bold font-headline">+{activeProfessionals}</div>
              <p className="text-xs text-muted-foreground">Miembros del equipo habilitados</p>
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
                                          <AvatarImage src={prof.avatar} alt={prof.name} data-ai-hint="person portrait"/>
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
                          <div className="flex items-center justify-center h-full text-center text-sm text-muted-foreground p-8 border-2 border-dashed rounded-lg">
                              <p>No hay datos financieros para mostrar hoy.</p>
                          </div>
                      )}
                  </CardContent>
              </Card>
              <Card>
                  <CardHeader>
                      <CardTitle className="font-headline">Próximas Citas</CardTitle>
                      <CardDescription>Las siguientes citas programadas para hoy.</CardDescription>
                  </CardHeader>
                  <CardContent className="relative">
                    <div className="blur-sm opacity-40">
                      <Table>
                      <TableHeader>
                          <TableRow>
                          <TableHead>Cliente</TableHead>
                          <TableHead>Hora</TableHead>
                          <TableHead>Servicio</TableHead>
                          <TableHead>Profesional</TableHead>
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
                              <TableCell className="flex items-center gap-2">
                              <Avatar className="h-6 w-6">
                                  <AvatarImage src={appointment.barberAvatar} alt={appointment.barber} data-ai-hint="person face"/>
                                  <AvatarFallback>{appointment.barber.charAt(0)}</AvatarFallback>
                              </Avatar>
                              {appointment.barber}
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
          <div className="lg:col-span-1 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="font-headline">Estadísticas del Mes</CardTitle>
                  <CardDescription>Un resumen del rendimiento del negocio en lo que va del mes (Datos de ejemplo).</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4">
                    <div className="flex items-center gap-4 rounded-lg bg-secondary/50 p-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <Scissors className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Servicios Totales (Mes)</p>
                            <p className="text-2xl font-bold font-headline">213</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4 rounded-lg bg-secondary/50 p-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/10 text-accent-foreground">
                            <Star className="h-6 w-6 text-amber-500" />
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Servicio Más Rentable</p>
                            <p className="text-lg font-semibold font-headline">Corte y Barba</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4 rounded-lg bg-secondary/50 p-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500/10 text-green-600">
                            <Award className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Día de Mayor Ingreso</p>
                            <p className="text-lg font-semibold font-headline">Sábado</p>
                        </div>
                    </div>
                </CardContent>
              </Card>
              <Card>
                  <CardHeader>
                      <CardTitle className="font-headline">Inventario Bajo</CardTitle>
                      <CardDescription>Productos que necesitan ser reabastecidos pronto.</CardDescription>
                  </CardHeader>
                  <CardContent className="relative">
                      <div className="blur-sm opacity-40">
                        <Table>
                          <TableHeader>
                              <TableRow>
                              <TableHead>Producto</TableHead>
                              <TableHead className="text-right">En Stock</TableHead>
                              </TableRow>
                          </TableHeader>
                          <TableBody>
                              {lowStockItems.map((item) => (
                              <TableRow key={item.name}>
                                  <TableCell className="font-medium">{item.name}</TableCell>
                                  <TableCell className="text-right text-destructive font-bold">{item.stock}</TableCell>
                              </TableRow>
                              ))}
                          </TableBody>
                        </Table>
                      </div>
                      <ComingSoonOverlay />
                  </CardContent>
              </Card>
          </div>
      </div>
    </div>
  )
}

    