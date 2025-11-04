
"use client"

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
import { salesData, appointments, professionalPerformance, lowStockItems, professionalFinancials } from '@/lib/placeholder-data'
import { ChartContainer, ChartTooltipContent } from '@/components/ui/chart'
import { formatNumber } from '@/lib/utils'

interface DashboardPageProps {
  userRole: 'admin' | 'professional' | null;
}

export default function DashboardPage({ userRole }: DashboardPageProps) {
  
  if (userRole === 'professional') {
    // --- VISTA PARA EL PROFESIONAL ---
    const myFinancials = professionalFinancials[0]; // Simulating data for the first professional
    return (
       <div className="grid gap-6">
        <div className="grid gap-6 md:grid-cols-3">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Mis Ventas Hoy</CardTitle>
                    <Banknote className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold font-headline">${formatNumber(myFinancials.sales)}</div>
                    <Badge variant="outline" className="mt-1">Próximamente</Badge>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Mis Vales Hoy</CardTitle>
                    <Banknote className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold font-headline text-destructive">-${formatNumber(myFinancials.vouchers)}</div>
                    <Badge variant="outline" className="mt-1">Próximamente</Badge>
                </CardContent>
            </Card>
             <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Pago Neto Estimado</CardTitle>
                    <Banknote className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold font-headline text-green-600">${formatNumber(myFinancials.net)}</div>
                    <Badge variant="outline" className="mt-1">Próximamente</Badge>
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

  // --- VISTA PARA EL ADMINISTRADOR ---
  const totalSales = 452.32
  const totalAppointments = 28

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
            <p className="text-xs text-muted-foreground">+20.1% desde ayer</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Citas Atendidas</CardTitle>
            <Scissors className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-headline">+{totalAppointments}</div>
            <p className="text-xs text-muted-foreground">+12% desde la semana pasada</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Próxima Cita</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-headline">{appointments[0].time}</div>
            <p className="text-xs text-muted-foreground">{appointments[0].client}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Profesionales Activos</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-headline">+{professionalPerformance.length}</div>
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
                <Badge variant="outline">Próximamente</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {professionalFinancials.map((prof) => (
                <div key={prof.name} className="flex items-center">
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
