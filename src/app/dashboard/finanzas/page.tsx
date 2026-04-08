
"use client"

import { useMemo } from 'react'
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Users, 
  Ticket, 
  CreditCard,
  ArrowUpRight,
  ArrowDownRight,
  PieChart,
  BarChart3,
  Calendar,
  AlertCircle
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip as RechartsTooltip, CartesianGrid, Cell } from "recharts"
import { formatNumber } from '@/lib/utils'

// --- DATOS MOCK ---
const monthlyData = [
  { month: "Ene", revenue: 450000, expenses: 300000 },
  { month: "Feb", revenue: 520000, expenses: 350000 },
  { month: "Mar", revenue: 480000, expenses: 400000 },
  { month: "Abr", revenue: 610000, expenses: 380000 },
  { month: "May", revenue: 750000, expenses: 420000 },
  { month: "Jun", revenue: 890000, expenses: 450000 },
];

const playerSales = [
  { name: "Juan Rodríguez", sales: 12, total: 120000 },
  { name: "Mateo Casas", sales: 8, total: 80000 },
  { name: "Carlos Ruiz", sales: 15, total: 150000 },
  { name: "Andrés Silva", sales: 5, total: 50000 },
  { name: "Lucas Mora", sales: 10, total: 100000 },
];

const categoryData = [
  { name: "Rifas", value: 450000, color: "#1F6E6E" },
  { name: "Mensualidades", value: 380000, color: "#4580.5" },
  { name: "Inscripciones", value: 250000, color: "#22C55E" },
  { name: "Otros", value: 120000, color: "#EAB308" },
];

export default function FinanzasPage() {
  
  const totalBalance = useMemo(() => {
    return monthlyData.reduce((acc, curr) => acc + (curr.revenue - curr.expenses), 0);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold font-headline">Panel Financiero</h2>
          <p className="text-muted-foreground text-sm">Resumen de ingresos, egresos y recaudación por rifas.</p>
        </div>
        <div className="flex items-center gap-2 text-sm font-bold bg-white px-4 py-2 rounded-lg border">
          <Calendar className="h-4 w-4 text-primary" /> Período: Mayo - Junio 2024
        </div>
      </div>

      {/* TOP CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 opacity-10">
            <DollarSign className="h-12 w-12" />
          </div>
          <CardHeader className="pb-2">
            <CardDescription className="text-[10px] font-bold uppercase tracking-widest">Saldo Disponible</CardDescription>
            <CardTitle className="text-3xl font-black text-primary">${formatNumber(totalBalance)}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center text-xs text-green-600 font-bold">
              <TrendingUp className="h-3 w-3 mr-1" /> +15.2% vs mes anterior
            </div>
          </CardContent>
        </Card>

        <Card className="relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 opacity-10">
            <Users className="h-12 w-12" />
          </div>
          <CardHeader className="pb-2">
            <CardDescription className="text-[10px] font-bold uppercase tracking-widest">Recaudo Mensualidades</CardDescription>
            <CardTitle className="text-3xl font-black">$380.000</CardTitle>
          </CardHeader>
          <CardContent>
            <Progress value={75} className="h-1.5 mb-1" />
            <p className="text-[10px] text-muted-foreground font-bold">18 de 24 JUGADORES AL DÍA</p>
          </CardContent>
        </Card>

        <Card className="relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 opacity-10">
            <Ticket className="h-12 w-12" />
          </div>
          <CardHeader className="pb-2">
            <CardDescription className="text-[10px] font-bold uppercase tracking-widest">Ventas de Rifas</CardDescription>
            <CardTitle className="text-3xl font-black text-amber-600">$450.000</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between text-[10px] font-bold">
              <span className="text-amber-600">META: 65% LOGRADA</span>
              <ArrowUpRight className="h-3 w-3 text-amber-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="relative overflow-hidden border-destructive/20 bg-destructive/5">
          <div className="absolute top-0 right-0 p-3 opacity-10">
            <AlertCircle className="h-12 w-12" />
          </div>
          <CardHeader className="pb-2">
            <CardDescription className="text-[10px] font-bold uppercase tracking-widest text-destructive">Por Recaudar (Mora)</CardDescription>
            <CardTitle className="text-3xl font-black text-destructive">$125.000</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center text-xs text-destructive font-bold">
              <Clock className="h-3 w-3 mr-1" /> 6 pagos pendientes
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* GRÁFICO DE BARRAS */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg font-headline">Flujo de Caja (6 meses)</CardTitle>
            <CardDescription>Comparativa entre ingresos y egresos mensuales.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `$${val/1000}k`} />
                <RechartsTooltip 
                  formatter={(value: number) => `$${formatNumber(value)}`}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="revenue" fill="#1F6E6E" radius={[4, 4, 0, 0]} name="Ingresos" />
                <Bar dataKey="expenses" fill="#EF4444" radius={[4, 4, 0, 0]} name="Egresos" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* DISTRIBUCIÓN DE INGRESOS */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-headline">Distribución de Ingresos</CardTitle>
            <CardDescription>Por categorías este mes.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              {categoryData.map((cat) => (
                <div key={cat.name} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full" style={{ backgroundColor: cat.color }} />
                      {cat.name}
                    </span>
                    <span>${formatNumber(cat.value)}</span>
                  </div>
                  <Progress 
                    value={(cat.value / 1200000) * 100} 
                    className="h-1.5" 
                    style={{ "--progress-background": cat.color } as any}
                  />
                </div>
              ))}
            </div>
            
            <div className="pt-4 border-t">
              <h4 className="text-xs font-bold uppercase text-muted-foreground mb-3 tracking-widest">Últimos Movimientos</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                      <ArrowUpRight className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-bold">Pago Mensualidad</p>
                      <p className="text-[10px] text-muted-foreground">Hace 2 horas</p>
                    </div>
                  </div>
                  <span className="font-black text-green-600">+$50.000</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-full bg-red-100 flex items-center justify-center text-red-600">
                      <ArrowDownRight className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-bold">Alquiler Cancha</p>
                      <p className="text-[10px] text-muted-foreground">Ayer</p>
                    </div>
                  </div>
                  <span className="font-black text-red-600">-$120.000</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* TOP VENDEDORES DE RIFAS */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-headline flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" /> Top Vendedores (Rifas)
            </CardTitle>
            <CardDescription>Jugadores con mayor recaudación en el sorteo actual.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {playerSales.sort((a, b) => b.total - a.total).map((player, index) => (
                <div key={player.name} className="flex items-center justify-between group">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "h-8 w-8 rounded-full flex items-center justify-center text-xs font-black",
                      index === 0 ? "bg-amber-100 text-amber-600 border border-amber-300" : "bg-muted text-muted-foreground"
                    )}>
                      {index + 1}
                    </div>
                    <div>
                      <p className="text-sm font-bold">{player.name}</p>
                      <p className="text-[10px] text-muted-foreground uppercase font-bold">{player.sales} BOLETAS VENDIDAS</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-black text-primary">${formatNumber(player.total)}</p>
                    <Badge variant="outline" className="text-[9px] h-4 py-0 font-normal">Meta: 100%</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* PRÓXIMAS OBLIGACIONES */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-headline flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" /> Próximos Pagos / Gastos
            </CardTitle>
            <CardDescription>Compromisos financieros programados para el club.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="p-4 rounded-lg border bg-muted/10 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <Badge className="bg-amber-500 mb-1">PROGRAMADO</Badge>
                    <h4 className="font-bold text-sm text-foreground">Inscripción Torneo Copa Trinches</h4>
                  </div>
                  <span className="font-black text-lg">$450.000</span>
                </div>
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> 15 Jun, 2024</span>
                  <span className="flex items-center gap-1"><CreditCard className="h-3 w-3" /> Pago en Efectivo/Transf</span>
                </div>
                <Button size="sm" className="w-full mt-2">Registrar Como Pagado</Button>
              </div>

              <div className="p-4 rounded-lg border bg-white space-y-3 opacity-60">
                <div className="flex justify-between items-start">
                  <div>
                    <Badge variant="secondary" className="mb-1">PRESUPUESTADO</Badge>
                    <h4 className="font-bold text-sm text-foreground">Hidratación y Logística</h4>
                  </div>
                  <span className="font-black text-lg">$80.000</span>
                </div>
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> 22 Jun, 2024</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
