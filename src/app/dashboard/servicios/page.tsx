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
import { addDocumentNonBlocking, useCollection, useFirestore, useUser, useMemoFirebase } from "@/firebase"
import { collection } from "firebase/firestore"

const serviceFormSchema = z.object({
  name: z.string().min(3, {
    message: "El nombre del servicio debe tener al menos 3 caracteres.",
  }),
  price: z.coerce.number().min(0, {
    message: "El precio no puede ser negativo.",
  }),
})

export default function ServiciosPage() {
  const { toast } = useToast()
  const firestore = useFirestore()
  const { user } = useUser()
  
  const servicesCollection = useMemoFirebase(() => 
    user ? collection(firestore, `barbershops/${user.uid}/services`) : null
  , [user, firestore]);
  const { data: services, isLoading } = useCollection(servicesCollection)

  const form = useForm<z.infer<typeof serviceFormSchema>>({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: {
      name: "",
      price: 0,
    },
  })

  function onSubmit(values: z.infer<typeof serviceFormSchema>) {
    if (!servicesCollection) return

    addDocumentNonBlocking(servicesCollection, values)
    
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
            {isLoading && <p>Cargando servicios...</p>}
            {services && services.length > 0 ? (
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
             ) : (
                <div className="flex flex-col items-center justify-center gap-4 text-center text-muted-foreground p-8 border-2 border-dashed rounded-lg">
                    <p>No has añadido ningún servicio todavía.</p>
                </div>
             )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
