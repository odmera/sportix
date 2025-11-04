
"use client"

import { useState, useEffect } from 'react';
import { Banknote, Calendar, Scissors, Users } from 'lucide-react'
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts'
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
import { salesData, appointments, lowStockItems } from '@/lib/placeholder-data'
import { ChartContainer, ChartTooltipContent } from '@/components/ui/chart'
import { formatNumber } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { startOfDay, endOfDay } from 'date-fns';
import type { TeamMember, Sale, Voucher, ProfessionalFinancials } from '@/lib/types';


interface DashboardPageProps {
  userRole: 'admin' | 'professional' | null;
}

export default function DashboardPage({ userRole }: DashboardPageProps) {
  const supabase = createClient();
  const { toast } = useToast();
  
  const [isLoading, setIsLoading] = useState(true);
  const [establishmentId, setEstablishmentId] = useState<string | null>(null);
  
  // Admin state
  const [totalSales, setTotalSales] = useState(0);
  const [totalAppointments, setTotalAppointments] = useState(0);
  const [activeProfessionals, setActiveProfessionals] = useState(0);
  const [financials, setFinancials] = useState<ProfessionalFinancials[]>([]);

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
        
        const todayStart = startOfDay(new Date()).toISOString();
        const todayEnd = endOfDay(new Date()).toISOString();

        if (userRole === 'admin') {
            // Fetch all data for the establishment
            const { data: sales, error: salesError } = await supabase.from('sales').select('*').eq('establishment_id', currentEstablishmentId).gte('created_at', todayStart).lte('created_at', todayEnd);
            const { data: vouchers, error: vouchersError } = await supabase.from('vouchers').select('*').eq('establishment_id', currentEstablishmentId).eq('status', 'approved').gte('created_at', todayStart).lte('created_at', todayEnd);
            const { data: members, error: membersError } = await supabase.from('team_members').select('*').eq('establishment_id', currentEstablishmentId).eq('enabled', true);

            if (salesError || vouchersError || membersError) {
                toast({ variant: 'destructive', title: 'Error', description: 'No se pudieron cargar todos los datos del dashboard.' });
            } else {
                const total = sales.reduce((acc, sale) => acc + sale.amount, 0);
                setTotalSales(total);
                setTotalAppointments(sales.length);
                setActiveProfessionals(members.length);

                const financialsByProfessional = members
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
                    .filter(prof => prof.sales > 0 || prof.vouchers > 0); // Only show professionals with financial activity
                
                setFinancials(financialsByProfessional);
            }
        } else if (userRole === 'professional') {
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
        }
        setIsLoading(false);
    };

    if (userRole) {
        fetchDashboardData();
    } else if (userRole === null) { 
        // Handles case where user might not have a role yet but is logged in.
        setIsLoading(false);
    }
  }, [userRole, supabase, toast]);

  if (isLoading) {
    return (
        <div className="grid gap-6">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                <Skeleton className="h-28" />
                <Skeleton className="h-28" />
                <Skeleton className="h-28" />
                <Skeleton className="h-28" />
            </div>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <Skeleton className="lg:col-span-2 h-80" />
                <Skeleton className="h-80" />
            </div>
        </div>
    )
  }
  
  if (userRole === 'professional') {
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

  if (userRole === 'admin') {
    return (
        <div className="grid gap-6">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Ventas Totales Hoy</CardTitle>
                <Banknote className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold font-headline">${totalSales.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground">Total de hoy</p>
            </CardContent>
            </Card>
            <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Citas Atendidas</CardTitle>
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
                <p className="text-xs text-muted-foreground">{appointments[0]?.client || 'Sin citas'}</p>
            </CardContent>
            </Card>
            <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Profesionales Activos</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold font-headline">+{activeProfessionals}</div>
                <p className="text-xs text-muted-foreground">En turno ahora mismo</p>
            </CardContent>
            </Card>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
            <CardHeader>
                <CardTitle className="font-headline">Actividad de Ventas</CardTitle>
                <CardDescription>Resumen de las ventas por hora de hoy.</CardDescription>
            </CardHeader>
            <CardContent className="pl-2">
                <ChartContainer config={{}} className="h-[300px] w-full">
                <ResponsiveContainer>
                    <BarChart data={salesData}>
                    <XAxis dataKey="time" stroke="#888888" fontSize={12} tickLine={false} axisLine={false}/>
                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value}`}/>
                    <Tooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                    <Bar dataKey="sales" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
                </ChartContainer>
            </CardContent>
            </Card>

            <Card>
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="font-headline">Rendimiento Financiero</CardTitle>
                        <CardDescription>Resumen financiero por profesional (Hoy).</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                {financials.length > 0 ? (
                    <div className="space-y-6">
                    {financials.map((prof) => (
                        <div key={prof.id} className="flex items-center">
                        <Avatar className="h-9 w-9">
                            <AvatarImage src={prof.avatar} alt={prof.name} data-ai-hint="person portrait"/>
                            <AvatarFallback>{prof.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div className="ml-4 space-y-1">
                            <p className="text-sm font-medium leading-none">{prof.name}</p>
                            <p className="text-xs text-muted-foreground">
                                <span className="text-green-600">${formatNumber(prof.sales)}</span> Ventas / <span className="text-destructive">${formatNumber(prof.vouchers)}</span> Vales
                            </p>
                        </div>
                        <div className="ml-auto font-medium font-headline text-green-700">${formatNumber(prof.net)}</div>
                        </div>
                    ))}
                    </div>
                ) : (
                    <div className="flex items-center justify-center h-full">
                        <p className="text-sm text-muted-foreground">No hay datos financieros para mostrar hoy.</p>
                    </div>
                )}
            </CardContent>
            </Card>
        </div>
        
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
            <CardHeader>
                <CardTitle className="font-headline">Próximas Citas</CardTitle>
                <CardDescription>Las siguientes citas programadas para hoy.</CardDescription>
            </CardHeader>
            <CardContent>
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
            </CardContent>
            </Card>

            <Card>
            <CardHeader>
                <CardTitle className="font-headline">Inventario Bajo</CardTitle>
                <CardDescription>Productos que necesitan ser reabastecidos pronto.</CardDescription>
            </CardHeader>
            <CardContent>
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
            </CardContent>
            </Card>
        </div>

        </div>
    )
  }

  // Fallback for when role is not determined yet or is neither admin nor professional
  return (
    <div className="flex items-center justify-center h-full">
        <p>No tienes un rol asignado para ver este dashboard.</p>
    </div>
  )
}

