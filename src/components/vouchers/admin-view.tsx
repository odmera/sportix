"use client"

import { useState, useMemo } from "react"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  CheckCircle,
  XCircle,
  PlusCircle,
} from "lucide-react"

import { initialVouchers, profesionales as allProfessionals } from "@/lib/placeholder-data"
import { useToast } from "@/hooks/use-toast"
import { cn, formatNumber } from "@/lib/utils"
import type { Voucher, TeamMember } from "@/lib/types"

export function AdminView() {
  const { toast } = useToast()
  const [vouchers, setVouchers] = useState<Voucher[]>(initialVouchers)

  const professionals = useMemo(() => {
    return allProfessionals.filter(p => p.member_function === 'PROFESIONAL_SERVICIOS');
  }, []);
  

  const handleCreateVoucher = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    toast({
      title: "Vale Creado (Demo)",
      description: "Se ha registrado un nuevo vale.",
    })
    // In a real app, you would add the new voucher to the state here
  }

  const handleApprove = (voucherId: string) => {
    setVouchers(vouchers.map(v => v.id === voucherId ? { ...v, status: 'approved', processedBy: 'Ana Lopez' } : v))
    toast({
        title: "Vale Aprobado",
        description: "El vale ha sido marcado como aprobado.",
    })
  }
  
  const handleReject = (voucherId: string) => {
    setVouchers(vouchers.map(v => v.id === voucherId ? { ...v, status: 'rejected', processedBy: 'Ana Lopez' } : v))
     toast({
        variant: "destructive",
        title: "Vale Rechazado",
        description: "El vale ha sido marcado como rechazado.",
    })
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
    <div className="grid gap-6 md:grid-cols-3">
      <div className="md:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Crear Vale Directo</CardTitle>
            <CardDescription>
              Registra un vale para un profesional sin solicitud previa.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateVoucher} className="space-y-6">
              <div className="space-y-2">
                <Label>Profesional</Label>
                <Select name="professionalId" required>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona un profesional" />
                  </SelectTrigger>
                  <SelectContent>
                    {professionals.map(p => (
                      <SelectItem key={p.id} value={p.id}>{p.first_name} {p.last_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="amount">Monto ($)</Label>
                <Input name="amount" id="amount" type="number" placeholder="0" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reason">Motivo (Opcional)</Label>
                <Textarea name="reason" id="reason" placeholder="Ej: Almuerzo, transporte..." />
              </div>
              <Button type="submit" className="w-full">
                <PlusCircle className="mr-2 h-4 w-4" /> Crear y Aprobar Vale
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
      <div className="md:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Historial de Vales</CardTitle>
            <CardDescription>
              Todos los vales solicitados y creados.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Profesional</TableHead>
                  <TableHead>Motivo</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Monto</TableHead>
                  <TableHead className="text-center">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vouchers.map((voucher) => (
                  <TableRow key={voucher.id}>
                    <TableCell>{format(new Date(voucher.createdAt), "dd MMM, HH:mm", { locale: es })}</TableCell>
                    <TableCell className="font-medium">{voucher.professionalName}</TableCell>
                    <TableCell className="text-muted-foreground">{voucher.reason || '-'}</TableCell>
                    <TableCell>{renderStatusBadge(voucher.status)}</TableCell>
                    <TableCell className="text-right font-bold">${formatNumber(voucher.amount)}</TableCell>
                    <TableCell className="text-center">
                      {voucher.status === 'pending' ? (
                        <div className="flex gap-2 justify-center">
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600" onClick={() => handleApprove(voucher.id)}>
                            <CheckCircle />
                            <span className="sr-only">Aprobar</span>
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600" onClick={() => handleReject(voucher.id)}>
                            <XCircle />
                            <span className="sr-only">Rechazar</span>
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">Procesado</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
