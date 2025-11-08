
"use client"

import { useRef, useState } from "react"
import { format } from "date-fns"
import { es } from "date-fns/locale"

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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { formatNumber } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { ComingSoonOverlay } from "@/components/coming-soon-overlay"

// Datos de ejemplo para el diseño
const sampleExpenses = [
    { id: '1', date: new Date(), amount: 50000, category: 'Insumos', description: 'Compra de ceras y aceites' },
    { id: '2', date: new Date(), amount: 120000, category: 'Servicios', description: 'Pago de factura de luz' },
    { id: '3', date: new Date(), amount: 800000, category: 'Alquiler', description: 'Alquiler del local - Mayo' },
    { id: '4', date: new Date(), amount: 350000, category: 'Salarios', description: 'Pago quincena a cajero' },
];

export default function GastosPage() {
  const { toast } = useToast()
  const formRef = useRef<HTMLFormElement>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    // Simulación de envío
    setTimeout(() => {
        toast({
            title: "Gasto Registrado (Demo)",
            description: "El nuevo egreso ha sido guardado en el sistema.",
        });
        setIsSubmitting(false);
        formRef.current?.reset();
    }, 1000);
  };
  
  const getCategoryBadge = (category: string) => {
    switch (category) {
        case 'Insumos': return <Badge variant="secondary">{category}</Badge>;
        case 'Servicios': return <Badge className="bg-blue-500 text-white hover:bg-blue-600">{category}</Badge>;
        case 'Salarios': return <Badge className="bg-green-500 text-white hover:bg-green-600">{category}</Badge>;
        case 'Alquiler': return <Badge className="bg-purple-500 text-white hover:bg-purple-600">{category}</Badge>;
        default: return <Badge variant="outline">{category}</Badge>;
    }
  }

  return (
    <div className="relative">
      <ComingSoonOverlay />
      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="font-headline">Registrar Gasto o Egreso</CardTitle>
              <CardDescription>
                Añade un nuevo gasto operativo o compra del negocio.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form ref={formRef} onSubmit={onSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="amount">Monto del Gasto ($)</Label>
                  <Input name="amount" id="amount" type="number" placeholder="0" required disabled={isSubmitting} />
                </div>
                <div className="space-y-2">
                  <Label>Categoría</Label>
                  <Select name="category" required disabled={isSubmitting}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona una categoría" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Insumos">Insumos y Productos</SelectItem>
                      <SelectItem value="Salarios">Salarios</SelectItem>
                      <SelectItem value="Servicios">Servicios (Luz, Agua, etc.)</SelectItem>
                      <SelectItem value="Alquiler">Alquiler</SelectItem>
                      <SelectItem value="Marketing">Marketing y Publicidad</SelectItem>
                      <SelectItem value="Mantenimiento">Mantenimiento</SelectItem>
                      <SelectItem value="Otros">Otros</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Descripción</Label>
                  <Input name="description" id="description" placeholder="Ej: Compra de 10 ceras marca X" required disabled={isSubmitting} />
                </div>
                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? 'Registrando...' : 'Registrar Gasto'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
        <div className="md:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="font-headline">Historial de Gastos</CardTitle>
              <CardDescription>
                Lista de los últimos egresos registrados en el sistema.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {sampleExpenses.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Fecha</TableHead>
                        <TableHead>Descripción</TableHead>
                        <TableHead>Categoría</TableHead>
                        <TableHead className="text-right">Monto</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sampleExpenses.map((expense) => (
                        <TableRow key={expense.id}>
                          <TableCell>{format(expense.date, 'dd MMM, yyyy', { locale: es })}</TableCell>
                          <TableCell className="font-medium">{expense.description}</TableCell>
                          <TableCell>
                            {getCategoryBadge(expense.category)}
                          </TableCell>
                          <TableCell className="text-right text-destructive font-bold">-${formatNumber(expense.amount)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-4 text-center text-muted-foreground p-8 border-2 border-dashed rounded-lg">
                      <p>No se han registrado gastos todavía.</p>
                  </div>
                )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
