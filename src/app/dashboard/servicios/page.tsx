
"use client"

import { useState } from "react"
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
import { services as initialServices } from "@/lib/placeholder-data"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"

export default function ServiciosPage() {
  const { toast } = useToast()
  const [services, setServices] = useState(initialServices);
  const isLoading = false;

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = formData.get('name') as string;
    
    toast({
      title: "Función no conectada",
      description: `En una app real, el servicio "${name}" sería añadido a la base de datos.`,
    })
    event.currentTarget.reset();
  }

  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="md-col-span-1">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Añadir Nuevo Servicio</CardTitle>
            <CardDescription>
              Define los servicios que ofreces en tu barbería.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name">Nombre del Servicio</Label>
                <Input id="name" name="name" placeholder="Ej: Corte de Barba" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="price">Precio ($)</Label>
                  <Input id="price" name="price" type="number" step="0.01" placeholder="25.00" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="duration">Duración (min)</Label>
                  <Input id="duration" name="duration" type="number" placeholder="Ej: 30" />
                </div>
              </div>
              <div className="flex items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <Label htmlFor="enabled" className="text-base">Habilitado</Label>
                    <p className="text-sm text-muted-foreground">
                      Indica si el servicio está activo y disponible para la venta.
                    </p>
                  </div>
                  <Switch id="enabled" name="enabled" defaultChecked />
              </div>
              <Button type="submit" className="w-full">Añadir Servicio</Button>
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
            {isLoading && <p>Cargando servicios...</p>}
            {services && services.length > 0 ? (
               <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Servicio</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="text-right">Precio</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {services.map((service) => (
                      <TableRow key={service.id}>
                        <TableCell className="font-medium">{service.name}</TableCell>
                        <TableCell>
                          <Badge variant={service.id === '3' ? 'destructive' : 'default'} className={cn(service.id === '3' ? '' : 'bg-green-600')}>{service.id === '3' ? 'Inactivo' : 'Activo'}</Badge>
                        </TableCell>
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
