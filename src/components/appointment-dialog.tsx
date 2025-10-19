
"use client"

import { useMemo, FormEvent } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import type { Service } from "@/lib/types"
import { Card } from "./ui/card"

interface AppointmentDialogProps {
  isOpen: boolean
  onClose: () => void
  slot: { time: string; date: Date; duration: number } | null
  services: Service[]
  onCreateAppointment: (formData: { clientName: string, serviceId: string, notes: string }) => void
}

export function AppointmentDialog({ isOpen, onClose, slot, services, onCreateAppointment }: AppointmentDialogProps) {
  const { toast } = useToast()

  const availableServices = useMemo(() => {
    if (!slot) return [];
    return services.filter(service => (service.duration || 30) <= slot.duration);
  }, [services, slot]);

  const handleSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const clientName = formData.get('clientName') as string;
    const serviceId = formData.get('serviceId') as string;
    const notes = formData.get('notes') as string;
    
    if (!clientName || !serviceId) {
        toast({
            variant: "destructive",
            title: "Campos requeridos",
            description: "Por favor, completa el nombre del cliente y el servicio.",
        });
        return;
    }

    onCreateAppointment({ clientName, serviceId, notes });
    
    toast({
      title: "Cita Agendada",
      description: `Se agendó una cita para ${clientName} a las ${slot?.time}.`,
    })
  }

  if (!slot) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Agendar Nueva Cita</DialogTitle>
          <DialogDescription>
            Tiempo disponible en este hueco: <span className="font-bold">{slot.duration} minutos.</span>
          </DialogDescription>
        </DialogHeader>

        <div className="text-center space-y-2">
            <p className="text-sm text-muted-foreground">Cita para el {format(slot.date, "PPP", { locale: es })}</p>
            <Card className="p-4 w-fit mx-auto bg-secondary">
                 <p className="font-bold text-4xl text-primary font-headline">{slot.time}</p>
            </Card>
        </div>


        <form onSubmit={handleSave} className="space-y-4 pt-4">
            <div className="space-y-2">
                <Label htmlFor="clientName">Nombre del Cliente</Label>
                <Input id="clientName" name="clientName" placeholder="Ej: Juan Pérez" required />
            </div>
            <div className="space-y-2">
                <Label htmlFor="service">Servicio</Label>
                <Select name="serviceId" required>
                  <SelectTrigger id="service">
                    <SelectValue placeholder="Selecciona un servicio" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableServices.length > 0 ? availableServices.map(service => (
                      <SelectItem key={service.id} value={service.id}>
                        {service.name} ({service.duration ? `${service.duration} min` : '30 min'})
                      </SelectItem>
                    )) : (
                      <div className="p-4 text-sm text-muted-foreground text-center">No hay servicios que quepan en este horario.</div>
                    )}
                  </SelectContent>
                </Select>
            </div>
            <div className="space-y-2">
                <Label htmlFor="notes">Notas Adicionales (Opcional)</Label>
                <Textarea id="notes" name="notes" placeholder="Ej: Cliente prefiere no hablar mucho." />
            </div>
            <DialogFooter className="pt-4">
              <Button variant="outline" type="button" onClick={onClose}>Cancelar</Button>
              <Button type="submit" disabled={availableServices.length === 0}>Guardar Cita</Button>
            </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
