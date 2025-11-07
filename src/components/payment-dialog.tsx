
"use client"

import { useState, useEffect, FormEvent } from "react"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import type { Appointment } from "@/lib/types"
import { formatNumber } from "@/lib/utils"

interface PaymentDialogProps {
  isOpen: boolean
  onClose: () => void
  appointment: Appointment | null
  onConfirmPayment: (finalAmount: number, paymentMethod: string) => void
}

export function PaymentDialog({ isOpen, onClose, appointment, onConfirmPayment }: PaymentDialogProps) {
  const { toast } = useToast()
  const [amount, setAmount] = useState<number | string>("")
  const [paymentMethod, setPaymentMethod] = useState("efectivo")

  useEffect(() => {
    if (appointment) {
      setAmount(appointment.price)
    }
  }, [appointment])

  const handleSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const finalAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    
    if (isNaN(finalAmount) || finalAmount < 0) {
      toast({
        variant: "destructive",
        title: "Monto inválido",
        description: "Por favor, ingresa un monto válido para la venta.",
      });
      return;
    }

    onConfirmPayment(finalAmount, paymentMethod);
  }

  if (!appointment) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Procesar Pago</DialogTitle>
          <DialogDescription>
            Confirma o ajusta el valor final para la cita de <span className="font-bold">{appointment.client_name}</span>.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 py-4">
          <p className="text-sm"><strong>Servicio:</strong> {appointment.service}</p>
          <p className="text-sm text-muted-foreground"><strong>Precio Original:</strong> ${formatNumber(appointment.price)}</p>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="finalAmount">Monto Final a Pagar ($)</Label>
            <Input 
              id="finalAmount" 
              name="finalAmount" 
              type="number"
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              required 
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="paymentMethod">Método de Pago</Label>
            <Select name="paymentMethod" value={paymentMethod} onValueChange={setPaymentMethod} required>
              <SelectTrigger id="paymentMethod">
                <SelectValue placeholder="Selecciona un método" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="efectivo">Efectivo</SelectItem>
                <SelectItem value="tarjeta">Tarjeta</SelectItem>
                <SelectItem value="transferencia">Transferencia</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter className="pt-4">
            <Button variant="outline" type="button" onClick={onClose}>Cancelar</Button>
            <Button type="submit">Confirmar Pago</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

    