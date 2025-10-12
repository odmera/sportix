"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { barberPerformance } from "@/lib/placeholder-data"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from "@/components/ui/badge"

const services = [
  { id: '1', name: 'Corte de Caballero', price: 15.00 },
  { id: '2', name: 'Afeitado Clásico', price: 12.00 },
  { id: '3', name: 'Corte y Barba', price: 25.00 },
  { id: '4', name: 'Corte Infantil', price: 10.00 },
]

// Sample data for recent transactions
const recentTransactions = [
  { id: 'txn1', barber: 'Carlos', service: 'Corte de Caballero', amount: 15.00, time: '15:30' },
  { id: 'txn2', barber: 'Miguel', service: 'Afeitado Clásico', amount: 12.00, time: '15:15' },
  { id: 'txn3', barber: 'Javier', service: 'Corte y Barba', amount: 25.00, time: '14:50' },
]

const walkInFormSchema = z.object({
  barber: z.string({ required_error: "Por favor, selecciona un barbero." }),
  service: z.string({ required_error: "Por favor, selecciona un servicio." }),
  amount: z.coerce.number().min(0, { message: "El monto no puede ser negativo." }),
})

export default function CajaPage() {
  const { toast } = useToast()
  
  const form = useForm<z.infer<typeof walkInFormSchema>>({
    resolver: zodResolver(walkInFormSchema),
  })

  function onSubmit(values: z.infer<typeof walkInFormSchema>) {
    console.log(values)
    toast({
      title: "Venta Registrada",
      description: `Se ha registrado una venta de $${values.amount.toFixed(2)}.`,
    })
    form.reset({ barber: '', service: '', amount: 0 });
  }

  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="md:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Registrar Venta Rápida</CardTitle>
            <CardDescription>
              Añade un servicio realizado sin cita previa.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="barber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Barbero</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecciona un barbero" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {barberPerformance.map(barber => (
                            <SelectItem key={barber.name} value={barber.name}>
                              {barber.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="service"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Servicio</FormLabel>
                      <Select
                        onValueChange={(value) => {
                          field.onChange(value);
                          const selectedService = services.find(s => s.name === value);
                          if (selectedService) {
                            form.setValue('amount', selectedService.price);
                          }
                        }}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecciona un servicio" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {services.map(service => (
                            <SelectItem key={service.id} value={service.name}>
                              {service.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Monto ($)</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="0.00" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full">Registrar Venta</Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
      <div className="md:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Transacciones Recientes</CardTitle>
            <CardDescription>
              Últimas ventas y servicios registrados en caja.
            </CardDescription>
          </CardHeader>
          <CardContent>
             <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Hora</TableHead>
                  <TableHead>Barbero</TableHead>
                  <TableHead>Servicio</TableHead>
                  <TableHead className="text-right">Monto</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentTransactions.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell>{tx.time}</TableCell>
                    <TableCell className="font-medium">{tx.barber}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{tx.service}</Badge>
                    </TableCell>
                    <TableCell className="text-right">${tx.amount.toFixed(2)}</TableCell>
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
