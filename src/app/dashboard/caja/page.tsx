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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from "@/components/ui/badge"
import { addDocumentNonBlocking, useCollection, useFirestore, useUser, useMemoFirebase } from "@/firebase"
import { collection, serverTimestamp, query, where, orderBy, Timestamp } from "firebase/firestore"
import { format, startOfDay, endOfDay } from "date-fns"


const walkInFormSchema = z.object({
  barberId: z.string({ required_error: "Por favor, selecciona un barbero." }),
  serviceId: z.string({ required_error: "Por favor, selecciona un servicio." }),
  amount: z.coerce.number().min(0, { message: "El monto no puede ser negativo." }),
})

export default function CajaPage() {
  const { toast } = useToast()
  const firestore = useFirestore()
  const { user } = useUser()

  const barbersCollection = useMemoFirebase(() => user ? collection(firestore, `barbershops/${user.uid}/barbers`) : null, [user, firestore])
  const { data: barbers } = useCollection(barbersCollection)

  const servicesCollection = useMemoFirebase(() => user ? collection(firestore, `barbershops/${user.uid}/services`) : null, [user, firestore])
  const { data: services } = useCollection(servicesCollection)

  const salesQuery = useMemoFirebase(() => {
    if (!user) return null;
    const salesCollection = collection(firestore, `barbershops/${user.uid}/sales`);
    const todayStart = startOfDay(new Date());
    const todayEnd = endOfDay(new Date());
    return query(
      salesCollection,
      where('dateTime', '>=', Timestamp.fromDate(todayStart)),
      where('dateTime', '<=', Timestamp.fromDate(todayEnd)),
      orderBy('dateTime', 'desc')
    );
  }, [user, firestore]);
  const { data: recentTransactions, isLoading } = useCollection(salesQuery);
  
  const form = useForm<z.infer<typeof walkInFormSchema>>({
    resolver: zodResolver(walkInFormSchema),
    defaultValues: {
        barberId: "",
        serviceId: "",
        amount: 0,
    }
  })

  function onSubmit(values: z.infer<typeof walkInFormSchema>) {
    if (!user) return

    const salesCollection = collection(firestore, `barbershops/${user.uid}/sales`);

    const saleData = {
      ...values,
      cashierId: user.uid,
      dateTime: serverTimestamp()
    }

    addDocumentNonBlocking(salesCollection, saleData)
    
    toast({
      title: "Venta Registrada",
      description: `Se ha registrado una venta de $${values.amount.toFixed(2)}.`,
    })
    form.reset({ barberId: '', serviceId: '', amount: 0 });
  }

  const getBarberName = (barberId: string) => {
    const barber = barbers?.find(b => b.id === barberId)
    return barber ? `${barber.firstName} ${barber.lastName}` : 'N/A'
  }

  const getServiceName = (serviceId: string) => {
    return services?.find(s => s.id === serviceId)?.name || 'N/A'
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
                  name="barberId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Barbero</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecciona un barbero" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {barbers?.map(barber => (
                            <SelectItem key={barber.id} value={barber.id}>
                              {barber.firstName} {barber.lastName}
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
                  name="serviceId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Servicio</FormLabel>
                      <Select
                        onValueChange={(value) => {
                          field.onChange(value);
                          const selectedService = services?.find(s => s.id === value);
                          if (selectedService) {
                            form.setValue('amount', selectedService.price);
                          }
                        }}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecciona un servicio" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {services?.map(service => (
                            <SelectItem key={service.id} value={service.id}>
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
            <CardTitle className="font-headline">Transacciones de Hoy</CardTitle>
            <CardDescription>
              Últimas ventas y servicios registrados en caja hoy.
            </CardDescription>
          </CardHeader>
          <CardContent>
             {isLoading && <p>Cargando transacciones...</p>}
             {recentTransactions && recentTransactions.length > 0 ? (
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
                    {recentTransactions?.map((tx) => (
                      <TableRow key={tx.id}>
                        <TableCell>{tx.dateTime ? format(tx.dateTime.toDate(), 'HH:mm') : '...'}</TableCell>
                        <TableCell className="font-medium">{getBarberName(tx.barberId)}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{getServiceName(tx.serviceId)}</Badge>
                        </TableCell>
                        <TableCell className="text-right">${tx.amount.toFixed(2)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="flex flex-col items-center justify-center gap-4 text-center text-muted-foreground p-8 border-2 border-dashed rounded-lg">
                    <p>No se han registrado ventas hoy.</p>
                </div>
              )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
