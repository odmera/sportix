"use client"

import { useState } from "react"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Clock } from "lucide-react"

import { initialVouchers } from "@/lib/placeholder-data"
import { useToast } from "@/hooks/use-toast"
import { formatNumber } from "@/lib/utils"
import type { Voucher } from "@/lib/types"

export function ProfessionalView() {
  const { toast } = useToast()
  // In a real app, '2' would be the logged-in professional's ID.
  const myVouchers = initialVouchers.filter(v => v.professionalId === '2');

  const handleRequestVoucher = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    toast({
      title: "Solicitud Enviada (Demo)",
      description: "Tu solicitud de vale ha sido enviada para aprobación.",
    })
     // In a real app, you would create a new voucher with 'pending' status here.
  }

  const renderStatusBadge = (status: Voucher['status']) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-green-600 hover:bg-green-700">Aprobado</Badge>
      case 'pending':
        return <Badge variant="secondary" className="bg-yellow-500 hover:bg-yellow-600 text-white">Pendiente</Badge>
      case 'rejected':
        return <Badge variant="destructive">Rechazado</Badge>
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <Card>
            <CardHeader>
                <CardTitle className="font-headline">Solicitar Vale</CardTitle>
                <CardDescription>
                Pide un adelanto a la administración.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleRequestVoucher} className="space-y-6">
                <div className="space-y-2">
                    <Label htmlFor="amount-req">Monto ($)</Label>
                    <Input name="amount" id="amount-req" type="number" placeholder="Ej: 20000" required />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="reason-req">Motivo (Opcional)</Label>
                    <Textarea name="reason" id="reason-req" placeholder="Ej: Almuerzo, transporte..." />
                </div>
                <Button type="submit" className="w-full">
                    <Clock className="mr-2 h-4 w-4" /> Enviar Solicitud
                </Button>
                </form>
            </CardContent>
        </Card>
      </div>
      <div>
        <Card>
            <CardHeader>
                <CardTitle className="font-headline">Mis Solicitudes de Vales</CardTitle>
                <CardDescription>
                Historial de tus vales solicitados.
                </CardDescription>
            </CardHeader>
            <CardContent>
              {myVouchers.length > 0 ? (
                <Table>
                  <TableHeader>
                      <TableRow>
                      <TableHead>Fecha</TableHead>
                      <TableHead>Motivo</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="text-right">Monto</TableHead>
                      </TableRow>
                  </TableHeader>
                  <TableBody>
                      {myVouchers.map((voucher) => (
                      <TableRow key={voucher.id}>
                          <TableCell>{format(new Date(voucher.createdAt), "dd MMM, HH:mm", { locale: es })}</TableCell>
                          <TableCell className="text-muted-foreground">{voucher.reason || '-'}</TableCell>
                          <TableCell>{renderStatusBadge(voucher.status)}</TableCell>
                          <TableCell className="text-right font-bold">${formatNumber(voucher.amount)}</TableCell>
                      </TableRow>
                      ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="flex flex-col items-center justify-center gap-4 text-center text-muted-foreground p-8 border-2 border-dashed rounded-lg">
                    <p>No has solicitado vales todavía.</p>
                </div>
              )}
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
