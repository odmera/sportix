"use client"

import { useState } from "react"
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
import { profesionales, services as initialServices, recentTransactions as initialTransactions } from "@/lib/placeholder-data"
import { format } from "date-fns"


export default function CajaPage() {
  const { toast } = useToast()
  
  const [services] = useState(initialServices);
  const [recentTransactions] = useState(initialTransactions);
  const [selectedServicePrice, setSelectedServicePrice] = useState(0);
  const isLoading = false;
  
  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const amount = parseFloat(formData.get('amount') as string);
    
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
    const professional = profesionales.find(b => b.id === professionalId)
    return professional ? `${professional.firstName} ${professional.lastName}` : 'N/A'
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
                <Select name="professionalId" required>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona un profesional" />
                  </SelectTrigger>
                  <SelectContent>
                    {profesionales?.map(professional => (
                      <SelectItem key={professional.id} value={professional.id}>
                        {professional.firstName} {professional.lastName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Servicio</Label>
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
              </div>
              <div className="space-y-2">
                <Label htmlFor="amount">Monto ($)</Label>
                <Input name="amount" id="amount" type="number" placeholder="0.00" value={selectedServicePrice > 0 ? selectedServicePrice : undefined} onChange={(e) => setSelectedServicePrice(parseFloat(e.target.value))} required />
              </div>
              <Button type="submit" className="w-full">Registrar Venta</Button>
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
             {isLoading && <p>Cargando transacciones...</p>}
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
