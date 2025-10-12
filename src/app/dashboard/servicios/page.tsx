"use client"

import { useState } from 'react'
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
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'

const serviceFormSchema = z.object({
  name: z.string().min(3, {
    message: "El nombre del servicio debe tener al menos 3 caracteres.",
  }),
  price: z.coerce.number().min(0, {
    message: "El precio no puede ser negativo.",
  }),
})

type Service = z.infer<typeof serviceFormSchema> & { id: string }

const initialServices: Service[] = [
  { id: '1', name: 'Corte de Caballero', price: 15.00 },
  { id: '2', name: 'Afeitado Clásico', price: 12.00 },
  { id: '3', name: 'Corte y Barba', price: 25.00 },
  { id: '4', name: 'Corte Infantil', price: 10.00 },
]

export default function ServiciosPage() {
  const { toast } = useToast()
  const [services, setServices] = useState<Service[]>(initialServices)

  const form = useForm<z.infer<typeof serviceFormSchema>>({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: {
      name: "",
      price: 0,
    },
  })

  function onSubmit(values: z.infer<typeof serviceFormSchema>) {
    const newService = { ...values, id: crypto.randomUUID() }
    setServices(prev => [newService, ...prev])
    toast({
      title: "Servicio Añadido",
      description: `El servicio "${values.name}" ha sido agregado.`,
    })
    form.reset()
  }

  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="md:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Añadir Nuevo Servicio</CardTitle>
            <CardDescription>
              Define los servicios que ofreces en tu barbería.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre del Servicio</FormLabel>
                      <FormControl>
                        <Input placeholder="Ej: Corte de Barba" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Precio ($)</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" placeholder="0.00" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full">Añadir Servicio</Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
      <div className="md:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Lista de Servicios</CardTitle>
            <CardDescription>
              Estos son los servicios actualmente disponibles.
            </CardDescription>
          </CardHeader>
          <CardContent>
             <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Servicio</TableHead>
                    <TableHead className="text-right">Precio</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {services.map((service) => (
                    <TableRow key={service.id}>
                      <TableCell className="font-medium">{service.name}</TableCell>
                      <TableCell className="text-right">
                        <Badge variant="secondary">${service.price.toFixed(2)}</Badge>
                      </TableCell>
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
