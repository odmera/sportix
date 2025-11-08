
"use client"

import { useState } from "react"
import { DateRange } from "react-day-picker"
import { format, subDays } from "date-fns"
import { es } from "date-fns/locale"
import { Calendar as CalendarIcon, DollarSign, HandCoins, Minus, Percent } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn, formatNumber } from "@/lib/utils"
import { Calendar } from "@/components/ui/calendar"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { ComingSoonOverlay } from "@/components/coming-soon-overlay"

// Datos de ejemplo
const professionalsData = [
  { id: "1", name: "Jean PI" },
  { id: "2", name: "Jefferson Arango" },
  { id: "3", name: "Oscar Mera" },
]

const salesData = [
    { id: '1', date: '2024-05-20', service: 'Corte y Barba', amount: 30000, paymentMethod: 'Efectivo' },
    { id: '2', date: '2024-05-20', service: 'Corte de Caballero', amount: 20000, paymentMethod: 'Tarjeta' },
    { id: '3', date: '2024-05-21', service: 'Corte de Caballero', amount: 20000, paymentMethod: 'Efectivo' },
    { id: '4', date: '2024-05-22', service: 'Afeitado Clásico', amount: 15000, paymentMethod: 'Transferencia' },
]

const vouchersData = [
    { id: '1', date: '2024-05-20', reason: 'Almuerzo', amount: 15000 },
    { id: '2', date: '2024-05-22', reason: 'Adelanto', amount: 50000 },
]

export default function ComisionesPage() {
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: subDays(new Date(), 6),
    to: new Date(),
  })
  const [singleDate, setSingleDate] = useState<Date | undefined>(new Date());
  const [activeTab, setActiveTab] = useState("day");
  const [commissionPercentage, setCommissionPercentage] = useState(40)

  const totalSales = salesData.reduce((acc, sale) => acc + sale.amount, 0);
  const totalVouchers = vouchersData.reduce((acc, voucher) => acc + voucher.amount, 0);
  const commissionBase = totalSales; // Podría cambiar según reglas de negocio
  const calculatedCommission = commissionBase * (commissionPercentage / 100);
  const totalToPay = calculatedCommission - totalVouchers;

  return (
    <div className="relative">
        <ComingSoonOverlay />
        <div className="flex-1 space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle className="font-headline">Gestión de Comisiones</CardTitle>
                    <CardDescription>Calcula la liquidación para un profesional en un período específico.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                        <div className="space-y-2">
                            <Label>Profesional</Label>
                            <Select defaultValue={professionalsData[0].id}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Selecciona un profesional" />
                                </SelectTrigger>
                                <SelectContent>
                                    {professionalsData.map((prof) => (
                                        <SelectItem key={prof.id} value={prof.id}>{prof.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Período de Cálculo</Label>
                            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                                <TabsList className="grid w-full grid-cols-2">
                                    <TabsTrigger value="day">Por Día</TabsTrigger>
                                    <TabsTrigger value="range">Por Rango</TabsTrigger>
                                </TabsList>
                                <TabsContent value="day" className="mt-4">
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <Button
                                                variant={"outline"}
                                                className="w-full justify-start text-left font-normal"
                                            >
                                                <CalendarIcon className="mr-2 h-4 w-4" />
                                                {singleDate ? format(singleDate, "PPP", { locale: es }) : <span>Elige una fecha</span>}
                                            </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0" align="start">
                                            <Calendar mode="single" selected={singleDate} onSelect={setSingleDate} />
                                        </PopoverContent>
                                    </Popover>
                                </TabsContent>
                                <TabsContent value="range" className="mt-4">
                                    <Popover>
                                        <PopoverTrigger asChild>
                                        <Button
                                            id="date"
                                            variant={"outline"}
                                            className={cn(
                                            "w-full justify-start text-left font-normal",
                                            !dateRange && "text-muted-foreground"
                                            )}
                                        >
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {dateRange?.from ? (
                                            dateRange.to ? (
                                                <>
                                                {format(dateRange.from, "LLL dd, y", { locale: es })} -{" "}
                                                {format(dateRange.to, "LLL dd, y", { locale: es })}
                                                </>
                                            ) : (
                                                format(dateRange.from, "LLL dd, y", { locale: es })
                                            )
                                            ) : (
                                            <span>Elige un rango</span>
                                            )}
                                        </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0" align="start">
                                        <Calendar
                                            mode="range"
                                            defaultMonth={dateRange?.from}
                                            selected={dateRange}
                                            onSelect={setDateRange}
                                            numberOfMonths={2}
                                        />
                                        </PopoverContent>
                                    </Popover>
                                </TabsContent>
                            </Tabs>
                        </div>
                        <div>
                            <Button className="w-full mt-8">Calcular Liquidación</Button>
                        </div>
                    </div>
                </CardContent>
            </Card>
            
            <div className="grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2">
                    <Tabs defaultValue="sales">
                        <TabsList className="mb-4">
                            <TabsTrigger value="sales">Ventas del Período</TabsTrigger>
                            <TabsTrigger value="vouchers">Vales del Período</TabsTrigger>
                        </TabsList>
                        <TabsContent value="sales">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="font-headline">Detalle de Ventas</CardTitle>
                                    <CardDescription>Ventas realizadas por el profesional seleccionado en el período.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Fecha</TableHead>
                                                <TableHead>Servicio</TableHead>
                                                <TableHead>Método de Pago</TableHead>
                                                <TableHead className="text-right">Monto</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {salesData.map(sale => (
                                                <TableRow key={sale.id}>
                                                    <TableCell>{sale.date}</TableCell>
                                                    <TableCell>{sale.service}</TableCell>
                                                    <TableCell><Badge variant="secondary">{sale.paymentMethod}</Badge></TableCell>
                                                    <TableCell className="text-right">${formatNumber(sale.amount)}</TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>
                        </TabsContent>
                        <TabsContent value="vouchers">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="font-headline">Detalle de Vales</CardTitle>
                                    <CardDescription>Vales o adelantos aprobados para el profesional en el período.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Fecha</TableHead>
                                                <TableHead>Motivo</TableHead>
                                                <TableHead className="text-right">Monto</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {vouchersData.map(voucher => (
                                                <TableRow key={voucher.id}>
                                                    <TableCell>{voucher.date}</TableCell>
                                                    <TableCell>{voucher.reason}</TableCell>
                                                    <TableCell className="text-right text-destructive">-${formatNumber(voucher.amount)}</TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>
                </div>
                <div className="lg:col-span-1">
                    <Card className="sticky top-20">
                        <CardHeader>
                            <CardTitle className="font-headline">Resumen de Liquidación</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex justify-between items-center text-lg">
                                <span className="text-muted-foreground flex items-center gap-2"><DollarSign className="h-5 w-5"/> Total Ventas</span>
                                <span className="font-bold text-green-600">${formatNumber(totalSales)}</span>
                            </div>
                            <div className="flex justify-between items-center text-lg">
                                <span className="text-muted-foreground flex items-center gap-2"><HandCoins className="h-5 w-5"/> Total Vales</span>
                                <span className="font-bold text-destructive">-${formatNumber(totalVouchers)}</span>
                            </div>
                            
                            <hr/>

                            <div className="flex justify-between items-center text-lg">
                                <span className="text-muted-foreground">Base para Comisión</span>
                                <span className="font-bold">${formatNumber(commissionBase)}</span>
                            </div>

                            <div className="flex items-center gap-4">
                                <Label htmlFor="commission" className="text-muted-foreground whitespace-nowrap">Porcentaje Comisión</Label>
                                <div className="relative flex-1">
                                    <Input 
                                        id="commission" 
                                        type="number" 
                                        value={commissionPercentage}
                                        onChange={(e) => setCommissionPercentage(Number(e.target.value))}
                                        className="pr-8"
                                    />
                                    <Percent className="absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                </div>
                            </div>

                            <div className="flex justify-between items-center text-lg">
                                <span className="text-muted-foreground">Comisión Calculada</span>
                                <span className="font-bold">${formatNumber(calculatedCommission)}</span>
                            </div>

                            <hr />
                            
                            <div className="flex justify-between items-center text-2xl font-headline">
                                <span>Total a Pagar</span>
                                <span className="font-bold text-primary">${formatNumber(totalToPay)}</span>
                            </div>
                        </CardContent>
                        <CardFooter>
                            <Button className="w-full">Marcar como Pagado</Button>
                        </CardFooter>
                    </Card>
                </div>
            </div>
        </div>
    </div>
  )
}
