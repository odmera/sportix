
"use client"

import { useState } from "react"
import { DateRange } from "react-day-picker"
import { addDays, format, subDays } from "date-fns"
import { es } from "date-fns/locale"
import { Calendar as CalendarIcon, DollarSign, Users, Scissors, TrendingUp, Wallet, ArrowDown, ArrowUp, Activity } from "lucide-react"
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts"

import { Button } from "@/components/ui/button"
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn, formatNumber } from "@/lib/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Calendar } from "@/components/ui/calendar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ComingSoonOverlay } from "@/components/coming-soon-overlay"

// Datos de ejemplo
const salesByDay = [
  { date: "Lun", total: 120000 },
  { date: "Mar", total: 180000 },
  { date: "Mié", total: 160000 },
  { date: "Jue", total: 220000 },
  { date: "Vie", total: 350000 },
  { date: "Sáb", total: 480000 },
  { date: "Dom", total: 90000 },
]

const professionalsData = [
  { id: "1", name: "Jean PI", services: 45, sales: 550000, avatar: "/avatars/01.png" },
  { id: "2", name: "Jefferson Arango", services: 38, sales: 420000, avatar: "/avatars/02.png" },
  { id: "3", name: "Oscar Mera", services: 35, sales: 390000, avatar: "/avatars/03.png" },
]

const servicesData = [
    { id: '1', name: 'Corte y Barba', count: 150, sales: 4500000 },
    { id: '2', name: 'Corte de Caballero', count: 210, sales: 4200000 },
    { id: '3', name: 'Afeitado Clásico', count: 80, sales: 1200000 },
    { id: '4', name: 'Tinte de Cabello', count: 30, sales: 1200000 },
]

const totalIncome = 1850000;
const totalExpenses = 450000;
const netProfit = totalIncome - totalExpenses;

export default function ReportesPage() {
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: subDays(new Date(), 6),
    to: new Date(),
  })
  const [singleDate, setSingleDate] = useState<Date | undefined>(new Date());
  const [activeTab, setActiveTab] = useState("day");


  return (
    <div className="relative">
      <ComingSoonOverlay />
      <div className="flex-1 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <h2 className="text-3xl font-bold tracking-tight font-headline">Reportes del Negocio</h2>
          <div className="flex flex-col md:flex-row items-center gap-4">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full md:w-auto">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="day">Por Día</TabsTrigger>
                    <TabsTrigger value="range">Por Rango</TabsTrigger>
                </TabsList>
            </Tabs>

            {activeTab === 'day' ? (
                <Popover>
                    <PopoverTrigger asChild>
                        <Button
                            variant={"outline"}
                            className="w-full md:w-[260px] justify-start text-left font-normal"
                        >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {singleDate ? format(singleDate, "PPP", { locale: es }) : <span>Elige una fecha</span>}
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="end">
                        <Calendar mode="single" selected={singleDate} onSelect={setSingleDate} />
                    </PopoverContent>
                </Popover>
            ) : (
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      id="date"
                      variant={"outline"}
                      className={cn(
                        "w-full md:w-[300px] justify-start text-left font-normal",
                        !dateRange && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {dateRange?.from ? (
                        dateRange.to ? (
                          <>
                            {format(dateRange.from, "LLL dd, y", {locale: es})} -{" "}
                            {format(dateRange.to, "LLL dd, y", {locale: es})}
                          </>
                        ) : (
                          format(dateRange.from, "LLL dd, y", {locale: es})
                        )
                      ) : (
                        <span>Elige un rango de fechas</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="end">
                    <Calendar
                      mode="range"
                      defaultMonth={dateRange?.from}
                      selected={dateRange}
                      onSelect={setDateRange}
                      numberOfMonths={2}
                    />
                  </PopoverContent>
                </Popover>
            )}

            <Button className="w-full md:w-auto">Generar Reporte</Button>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Ingresos Totales
              </CardTitle>
              <ArrowUp className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">${formatNumber(totalIncome)}</div>
              <p className="text-xs text-muted-foreground">
                +20.1% desde el mes pasado
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Egresos
              </CardTitle>
              <ArrowDown className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">${formatNumber(totalExpenses)}</div>
              <p className="text-xs text-muted-foreground">
                -5.2% desde el mes pasado
              </p>
            </CardContent>
          </Card>
          <Card className="md:col-span-2 lg:col-span-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Servicios Realizados</CardTitle>
              <Scissors className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">+470</div>
              <p className="text-xs text-muted-foreground">
                +180.1% desde el mes pasado
              </p>
            </CardContent>
          </Card>
          <Card className="md:col-span-2 lg:col-span-1 bg-primary text-primary-foreground">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Utilidad Neta
              </CardTitle>
              <Activity className="h-4 w-4 text-primary-foreground/80" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">${formatNumber(netProfit)}</div>
              <p className="text-xs text-primary-foreground/80">
                Ingresos menos Egresos
              </p>
            </CardContent>
          </Card>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="lg:col-span-4">
            <CardHeader>
              <CardTitle className="font-headline">Ingresos por Día</CardTitle>
            </CardHeader>
            <CardContent className="pl-2">
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={salesByDay}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="date"
                    stroke="#888888"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#888888"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `$${formatNumber(value as number)}`}
                  />
                  <Tooltip 
                      cursor={{fill: 'hsl(var(--muted))'}}
                      contentStyle={{backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))'}}
                  />
                  <Bar dataKey="total" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle className="font-headline">Rendimiento por Profesional</CardTitle>
              <CardDescription>
                Resumen de ventas y servicios en el período seleccionado.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                  <TableHeader>
                      <TableRow>
                      <TableHead>Profesional</TableHead>
                      <TableHead className="text-center">Servicios</TableHead>
                      <TableHead className="text-right">Ventas</TableHead>
                      </TableRow>
                  </TableHeader>
                  <TableBody>
                      {professionalsData.map((prof) => (
                      <TableRow key={prof.id}>
                          <TableCell>
                          <div className="flex items-center gap-2">
                              <Avatar className="hidden h-9 w-9 sm:flex">
                              <AvatarImage src={prof.avatar} alt="Avatar" data-ai-hint="person portrait"/>
                              <AvatarFallback>{prof.name.charAt(0)}</AvatarFallback>
                              </Avatar>
                              <div className="font-medium">{prof.name}</div>
                          </div>
                          </TableCell>
                          <TableCell className="text-center">{prof.services}</TableCell>
                          <TableCell className="text-right">${formatNumber(prof.sales)}</TableCell>
                      </TableRow>
                      ))}
                  </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader>
              <CardTitle className="font-headline">Servicios Populares</CardTitle>
              <CardDescription>
                  Ranking de servicios por cantidad de ventas e ingresos generados.
              </CardDescription>
          </CardHeader>
          <CardContent>
              <Table>
                  <TableHeader>
                      <TableRow>
                          <TableHead>Servicio</TableHead>
                          <TableHead className="text-center">Veces Realizado</TableHead>
                          <TableHead className="text-right">Ingresos Generados</TableHead>
                      </TableRow>
                  </TableHeader>
                  <TableBody>
                      {servicesData.map((service) => (
                          <TableRow key={service.id}>
                              <TableCell className="font-medium">{service.name}</TableCell>
                              <TableCell className="text-center">{service.count}</TableCell>
                              <TableCell className="text-right font-semibold">${formatNumber(service.sales)}</TableCell>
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
