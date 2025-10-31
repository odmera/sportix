
"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
import { format, startOfDay, endOfDay } from "date-fns"
import { createClient } from "@/lib/supabase/client"
import type { TeamMember, Service, Sale } from "@/lib/types"
import { Skeleton } from "@/components/ui/skeleton"

export default function CajaPage() {
  const { toast } = useToast()
  const supabase = createClient()
  const formRef = useRef<HTMLFormElement>(null)

  const [professionals, setProfessionals] = useState<TeamMember[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [recentTransactions, setRecentTransactions] = useState<Sale[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [selectedServicePrice, setSelectedServicePrice] = useState<number | ''>('');
  const [establishmentId, setEstablishmentId] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState('efectivo');
  
  useEffect(() => {
    const fetchInitialData = async () => {
      setIsLoading(true);
      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        const { data: userData, error: userError } = await supabase
          .from('team_users')
          .select('establishment_id')
          .eq('id', user.id)
          .single();

        if (userError || !userData) {
          toast({ variant: "destructive", title: "Error", description: "No se pudo obtener la información de tu establecimiento." });
          setIsLoading(false);
          return;
        }

        const currentEstablishmentId = userData.establishment_id;
        setEstablishmentId(currentEstablishmentId);

        // Fetch active service professionals
        const { data: professionalsData, error: professionalsError } = await supabase
          .from('team_members')
          .select('*')
          .eq('establishment_id', currentEstablishmentId)
          .eq('member_function', 'PROFESIONAL_SERVICIOS')
          .eq('enabled', true);

        if (professionalsError) {
          toast({ variant: "destructive", title: "Error", description: "No se pudieron cargar los profesionales." });
        } else {
          setProfessionals(professionalsData as TeamMember[]);
        }

        // Fetch active services
        const { data: servicesData, error: servicesError } = await supabase
          .from('services')
          .select('*')
          .eq('establishment_id', currentEstablishmentId)
          .eq('enabled', true);
        
        if (servicesError) {
            toast({ variant: "destructive", title: "Error", description: "No se pudieron cargar los servicios." });
        } else {
            setServices(servicesData as Service[]);
        }

        // Fetch today's transactions
        const todayStart = startOfDay(new Date()).toISOString();
        const todayEnd = endOfDay(new Date()).toISOString();

        const { data: salesData, error: salesError } = await supabase
          .from('sales')
          .select('*')
          .eq('establishment_id', currentEstablishmentId)
          .gte('created_at', todayStart)
          .lte('created_at', todayEnd)
          .order('created_at', { ascending: false });

        if (salesError) {
            toast({ variant: "destructive", title: "Error", description: "No se pudieron cargar las transacciones de hoy." });
        } else {
            setRecentTransactions(salesData as Sale[]);
        }

      }
      setIsLoading(false);
    };

    fetchInitialData();
  }, [supabase, toast]);


  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    const formData = new FormData(event.currentTarget);
    
    const professional_id = formData.get('professionalId') as string;
    const service_id = formData.get('serviceId') as string;
    const amount = parseFloat(formData.get('amount') as string);
    const payment_method = formData.get('paymentMethod') as string;

    if (!professional_id || !service_id || !amount || !establishmentId || !payment_method) {
        toast({ variant: "destructive", title: "Error", description: "Faltan datos para registrar la venta." });
        setIsSubmitting(false);
        return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        toast({ variant: "destructive", title: "Error", description: "No se ha podido identificar al usuario." });
        setIsSubmitting(false);
        return;
    }

    const selectedService = services.find(s => s.id === service_id);
    const duration = selectedService?.duration;

    const { data: saleData, error } = await supabase
      .from('sales')
      .insert({
        establishment_id: establishmentId,
        professional_id,
        service_id,
        amount,
        duration,
        created_by: user.id,
        payment_method
      })
      .select()
      .single();

    if (error) {
        toast({
            variant: "destructive",
            title: "Error al registrar la venta",
            description: error.message,
        });
    } else {
        toast({
            title: "Venta Registrada",
            description: `Se ha registrado una venta de $${amount.toFixed(2)}.`,
        });
        
        // Add new transaction to the top of the list
        setRecentTransactions(prev => [saleData as Sale, ...prev]);

        formRef.current?.reset();
        setSelectedServicePrice('');
        setPaymentMethod('efectivo');
    }
    
    setIsSubmitting(false);
  }

  const handleServiceChange = (serviceId: string) => {
    const service = services.find(s => s.id === serviceId);
    if (service) {
      setSelectedServicePrice(service.price);
    } else {
      setSelectedServicePrice('');
    }
  }

  const getProfessionalName = (professionalId: string) => {
    const professional = professionals.find(b => b.id === professionalId)
    return professional ? `${professional.first_name} ${professional.last_name}` : 'N/A'
  }

  const getServiceName = (serviceId: string) => {
    return services?.find(s => s.id === serviceId)?.name || 'N/A'
  }
  
  const getPaymentMethodName = (methodKey: string) => {
    switch (methodKey) {
      case 'efectivo': return 'Efectivo';
      case 'tarjeta': return 'Tarjeta';
      case 'transferencia': return 'Transferencia';
      default: return 'N/A';
    }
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
            <form ref={formRef} onSubmit={onSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label>Profesional</Label>
                {isLoading ? <Skeleton className="h-10 w-full" /> : (
                  <Select name="professionalId" required disabled={isSubmitting}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona un profesional" />
                    </SelectTrigger>
                    <SelectContent>
                      {professionals?.map(professional => (
                        <SelectItem key={professional.id} value={professional.id}>
                          {professional.first_name} {professional.last_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
              <div className="space-y-2">
                <Label>Servicio</Label>
                {isLoading ? <Skeleton className="h-10 w-full" /> : (
                  <Select name="serviceId" onValueChange={handleServiceChange} required disabled={isSubmitting}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona un servicio" />
                    </SelectTrigger>
                    <SelectContent>
                      {services?.map(service => (
                        <SelectItem key={service.id} value={service.id}>
                          {service.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="amount">Monto ($)</Label>
                <Input name="amount" id="amount" type="number" placeholder="0.00" value={selectedServicePrice || ''} onChange={(e) => setSelectedServicePrice(parseFloat(e.target.value))} required disabled={isSubmitting} />
              </div>
              <div className="space-y-2">
                <Label>Método de Pago</Label>
                <Select name="paymentMethod" value={paymentMethod} onValueChange={setPaymentMethod} required disabled={isSubmitting}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona un método" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="efectivo">Efectivo</SelectItem>
                    <SelectItem value="tarjeta">Tarjeta</SelectItem>
                    <SelectItem value="transferencia">Transferencia</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full" disabled={isLoading || isSubmitting}>
                {isSubmitting ? 'Registrando...' : (isLoading ? 'Cargando...' : 'Registrar Venta')}
              </Button>
            </form>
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
             {isLoading ? <p>Cargando transacciones...</p> : 
             recentTransactions && recentTransactions.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Hora</TableHead>
                      <TableHead>Profesional</TableHead>
                      <TableHead>Servicio</TableHead>
                      <TableHead>Método</TableHead>
                      <TableHead className="text-right">Monto</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentTransactions?.map((tx) => (
                      <TableRow key={tx.id}>
                        <TableCell>{tx.created_at ? format(new Date(tx.created_at), 'HH:mm') : '...'}</TableCell>
                        <TableCell className="font-medium">{getProfessionalName(tx.professional_id)}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{getServiceName(tx.service_id)}</Badge>
                        </TableCell>
                        <TableCell>{getPaymentMethodName(tx.payment_method)}</TableCell>
                        <TableCell className="text-right">${Number(tx.amount).toFixed(2)}</TableCell>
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

    