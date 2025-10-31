
"use client"

import { useState, useEffect } from "react"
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
import { recentTransactions as initialTransactions } from "@/lib/placeholder-data"
import { format } from "date-fns"
import { createClient } from "@/lib/supabase/client"
import type { TeamMember, Service } from "@/lib/types"
import { Skeleton } from "@/components/ui/skeleton"

export default function CajaPage() {
  const { toast } = useToast()
  const supabase = createClient()

  const [professionals, setProfessionals] = useState<TeamMember[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const [recentTransactions] = useState(initialTransactions);
  const [selectedServicePrice, setSelectedServicePrice] = useState(0);
  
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

        const establishmentId = userData.establishment_id;

        // Fetch active service professionals
        const { data: professionalsData, error: professionalsError } = await supabase
          .from('team_members')
          .select('*')
          .eq('establishment_id', establishmentId)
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
          .eq('establishment_id', establishmentId)
          .eq('enabled', true);
        
        if (servicesError) {
            toast({ variant: "destructive", title: "Error", description: "No se pudieron cargar los servicios." });
        } else {
            setServices(servicesData as Service[]);
        }
      }
      setIsLoading(false);
    };

    fetchInitialData();
  }, [supabase, toast]);


  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const amount = parseFloat(formData.get('amount') as string);
    
    // TODO: Implement saving logic to the 'sales' table
    toast({
      title: "Venta Registrada (Demo)",
      description: `Se ha registrado una venta de $${amount.toFixed(2)}.`,
    })
    event.currentTarget.reset();
    setSelectedServicePrice(0);
  }

  const handleServiceChange = (serviceId: string) => {
    const service = services.find(s => s.id === serviceId);
    if (service) {
      setSelectedServicePrice(service.price);
    }
  }

  const getProfessionalName = (professionalId: string) => {
    const professional = professionals.find(b => b.id === professionalId)
    return professional ? `${professional.first_name} ${professional.last_name}` : 'N/A'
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
            <form onSubmit={onSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label>Profesional</Label>
                {isLoading ? <Skeleton className="h-10 w-full" /> : (
                  <Select name="professionalId" required>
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
                  <Select name="serviceId" onValueChange={handleServiceChange} required>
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
                <Input name="amount" id="amount" type="number" placeholder="0.00" value={selectedServicePrice > 0 ? selectedServicePrice : undefined} onChange={(e) => setSelectedServicePrice(parseFloat(e.target.value))} required />
              </div>
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? 'Cargando...' : 'Registrar Venta'}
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
             {false && <p>Cargando transacciones...</p>}
             {recentTransactions && recentTransactions.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Hora</TableHead>
                      <TableHead>Profesional</TableHead>
                      <TableHead>Servicio</TableHead>
                      <TableHead className="text-right">Monto</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentTransactions?.map((tx) => (
                      <TableRow key={tx.id}>
                        <TableCell>{tx.dateTime ? format(new Date(tx.dateTime), 'HH:mm') : '...'}</TableCell>
                        <TableCell className="font-medium">{getProfessionalName(tx.barberId)}</TableCell>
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
