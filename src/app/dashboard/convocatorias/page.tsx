
"use client"

import { ClipboardCheck, Users, Info } from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

export default function ConvocatoriasPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold font-headline">Convocatorias</h2>
          <p className="text-muted-foreground">Selecciona los jugadores para los próximos partidos.</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-1 space-y-4">
          <h3 className="font-medium text-lg">Partidos Pendientes</h3>
          {[1, 2].map((i) => (
            <Card key={i} className={`cursor-pointer hover:border-primary transition-colors ${i === 1 ? 'border-primary bg-primary/5' : ''}`}>
              <CardHeader className="p-4">
                <div className="flex justify-between items-start">
                  <Badge variant="outline">25 May</Badge>
                  {i === 1 ? <Badge className="bg-green-600">Enviada</Badge> : <Badge variant="secondary">Pendiente</Badge>}
                </div>
                <CardTitle className="text-base mt-2">vs. Los Galácticos</CardTitle>
                <CardDescription className="text-xs flex items-center">
                  <Users className="mr-1 h-3 w-3" /> 14 convocados
                </CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>

        <Card className="md:col-span-2">
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle className="font-headline">Convocatoria: Los Galácticos</CardTitle>
                <CardDescription>Jugadores seleccionados para este encuentro.</CardDescription>
              </div>
              <Button size="sm">Editar Lista</Button>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Jugador</TableHead>
                  <TableHead>Posición</TableHead>
                  <TableHead className="text-center">Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[1, 2, 3, 4, 5].map((i) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium">Jugador Seleccionado {i}</TableCell>
                    <TableCell>Defensa</TableCell>
                    <TableCell className="text-center">
                      <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">Confirmado</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="mt-6 p-4 rounded-lg bg-blue-50 border border-blue-100 flex items-start gap-3">
              <Info className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
              <p className="text-sm text-blue-800">
                <strong>Nota del Entrenador:</strong> Traer equipación alternativa (color blanco) por si hay conflicto de colores con el rival.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
