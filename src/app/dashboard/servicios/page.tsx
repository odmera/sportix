
"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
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
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { cn, formatNumber } from "@/lib/utils"
import { createClient } from "@/lib/supabase/client"
import { Skeleton } from "@/components/ui/skeleton"

interface Service {
    id: string;
    name: string;
    price: number;
    enabled: boolean;
    duration?: number;
    establishment_id: string;
}

export default function ServiciosPage() {
  const { toast } = useToast()
  const supabase = createClient();
  const formRef = useRef<HTMLFormElement>(null);
  
  const [services, setServices] = useState<Service[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [establishmentId, setEstablishmentId] = useState<string | null>(null);

  useEffect(() => {
    const fetchUserDataAndServices = async () => {
      setIsLoading(true);
      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        // Find the user in the public users_team table to get their establishment_id
        const { data: userData, error: userError } = await supabase
          .from('users_team')
          .select('establishment_id')
          .eq('id', user.id)
          .single();

        if (userError || !userData) {
          console.error('Error fetching user data:', userError);
          toast({ variant: "destructive", title: "Error", description: "No se pudo obtener la información de tu establecimiento." });
          setIsLoading(false);
          return;
        }

        const currentEstablishmentId = userData.establishment_id;
        setEstablishmentId(currentEstablishmentId);
        
        // Fetch services for that establishment
        const { data: servicesData, error: servicesError } = await supabase
          .from('services')
          .select('*')
          .eq('establishment_id', currentEstablishmentId);

        if (servicesError) {
          console.error('Error fetching services:', servicesError);
          toast({ variant: "destructive", title: "Error", description: "No se pudieron cargar los servicios." });
        } else {
          setServices(servicesData as Service[]);
        }
      }
      setIsLoading(false);
    };

    fetchUserDataAndServices();
  }, [supabase, toast]);
  

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!establishmentId) {
      toast({ variant: "destructive", title: "Error", description: "No se ha podido identificar tu establecimiento." });
      return;
    }
    setIsSubmitting(true);
    const formData = new FormData(event.currentTarget);
    const name = formData.get('name') as string;
    const price = parseFloat(formData.get('price') as string);
    const duration = formData.get('duration') ? parseInt(formData.get('duration') as string) : undefined;
    const enabled = formData.get('enabled') === 'on';

    const { data, error } = await supabase
        .from('services')
        .insert({
            name,
            price,
            duration,
            enabled,
            establishment_id: establishmentId,
        })
        .select()
        .single();
    
    if (error) {
      toast({
        variant: "destructive",
        title: "Error al crear el servicio",
        description: error.message,
      })
    } else {
      toast({
        title: "Servicio Creado",
        description: `El servicio "${name}" ha sido añadido.`,
      });
      setServices(prevServices => [...prevServices, data as Service]);
      formRef.current?.reset();
    }
    setIsSubmitting(false);
  }

  const handleEnabledChange = async (service: Service, enabled: boolean) => {
    // Optimistically update the UI
    setServices(services.map(s => s.id === service.id ? { ...s, enabled } : s));

    const { error } = await supabase
      .from('services')
      .update({ enabled })
      .eq('id', service.id);

    if (error) {
      // Revert UI change on error
      setServices(services.map(s => s.id === service.id ? { ...s, enabled: !enabled } : s));
      toast({
        variant: "destructive",
        title: "Error al actualizar",
        description: `No se pudo cambiar el estado del servicio: ${error.message}`,
      });
    }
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
            <form ref={formRef} onSubmit={onSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name">Nombre del Servicio</Label>
                <Input id="name" name="name" placeholder="Ej: Corte de Barba" required disabled={isSubmitting} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="price">Precio ($)</Label>
                  <Input id="price" name="price" type="number" step="1" placeholder="25.000" required disabled={isSubmitting} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="duration">Duración (min)</Label>
                  <Input id="duration" name="duration" type="number" placeholder="Ej: 30" disabled={isSubmitting} />
                </div>
              </div>
              <div className="flex items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <Label htmlFor="enabled" className="text-base">Habilitado</Label>
                    <p className="text-sm text-muted-foreground">
                      Indica si el servicio está activo y disponible para la venta.
                    </p>
                  </div>
                  <Switch id="enabled" name="enabled" defaultChecked disabled={isSubmitting} />
              </div>
              <Button type="submit" className="w-full" disabled={isSubmitting || !establishmentId}>
                {isSubmitting ? 'Añadiendo...' : 'Añadir Servicio'}
              </Button>
            </form>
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
            {isLoading ? (
                <div className="space-y-2">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                </div>
            ) : services && services.length > 0 ? (
               <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Servicio</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Duración</TableHead>
                      <TableHead className="text-right">Precio</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {services.map((service) => (
                      <TableRow key={service.id} className={!service.enabled ? 'text-muted-foreground' : ''}>
                        <TableCell className="font-medium">{service.name}</TableCell>
                        <TableCell>
                           <Switch
                              checked={service.enabled}
                              onCheckedChange={(checked) => handleEnabledChange(service, checked)}
                              aria-label="Habilitar servicio"
                            />
                        </TableCell>
                        <TableCell>
                            {service.duration ? `${service.duration} min` : '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge variant="secondary">${formatNumber(service.price)}</Badge>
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
