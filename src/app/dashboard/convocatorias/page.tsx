
"use client"

import { useState } from 'react'
import { Users, Info, Filter, ClipboardCheck, AlertTriangle } from 'lucide-react'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from '@/lib/utils'

const mockTeams = [
  { id: 't1', name: 'Real Amigos A', color: 'bg-red-500' },
  { id: 't2', name: 'Real Amigos B', color: 'bg-blue-500' },
  { id: 't3', name: 'Real Amigas', color: 'bg-pink-500' },
];

const mockCallups = [
  { id: 'c1', teamId: 't1', rival: 'Los Galácticos', date: '25 May', count: 14, status: 'sent' },
  { id: 'c2', teamId: 't1', rival: 'Dep. Norte', date: '01 Jun', count: 0, status: 'pending' },
  { id: 'c3', teamId: 't2', rival: 'Barrio Unido', date: '26 May', count: 11, status: 'sent' },
];

export default function ConvocatoriasPage() {
  const [selectedTeam, setSelectedTeam] = useState('all');
  const [activeCallupId, setActiveCallupId] = useState(mockCallups[0].id);

  const filteredCallups = mockCallups.filter(c => selectedTeam === 'all' || c.teamId === selectedTeam);
  const activeCallup = mockCallups.find(c => c.id === activeCallupId);
  const activeTeam = mockTeams.find(t => t.id === activeCallup?.teamId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold font-headline">Gestión de Convocatorias</h2>
          <p className="text-muted-foreground">Selecciona solo jugadores habilitados para los próximos partidos.</p>
        </div>
        <div className="w-[200px]">
          <Select value={selectedTeam} onValueChange={setSelectedTeam}>
            <SelectTrigger className="bg-white">
              <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
              <SelectValue placeholder="Filtrar por equipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los equipos</SelectItem>
              {mockTeams.map(t => (
                <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-1 space-y-4">
          <h3 className="font-medium text-lg flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-primary" /> Próximos Partidos
          </h3>
          {filteredCallups.map((callup) => {
            const team = mockTeams.find(t => t.id === callup.teamId);
            const isActive = activeCallupId === callup.id;
            
            return (
              <Card 
                key={callup.id} 
                className={cn(
                  "cursor-pointer hover:border-primary transition-all",
                  isActive ? "border-primary bg-primary/5 shadow-md scale-[1.02]" : ""
                )}
                onClick={() => setActiveCallupId(callup.id)}
              >
                <div className={cn("h-1 w-full rounded-t-lg", team?.color)} />
                <CardHeader className="p-4">
                  <div className="flex justify-between items-start">
                    <Badge variant="outline">{callup.date}</Badge>
                    {callup.status === 'sent' ? <Badge className="bg-green-600">Enviada</Badge> : <Badge variant="secondary">Pendiente</Badge>}
                  </div>
                  <CardTitle className="text-base mt-2">vs. {callup.rival}</CardTitle>
                  <CardDescription className="text-xs flex items-center justify-between mt-1">
                    <span className="flex items-center"><Users className="mr-1 h-3 w-3" /> {callup.count} convocados</span>
                    <span className={cn("font-bold", team?.color.replace('bg-', 'text-'))}>{team?.name}</span>
                  </CardDescription>
                </CardHeader>
              </Card>
            );
          })}
        </div>

        <div className="md:col-span-2 space-y-4">
          <Card>
            <CardHeader className="border-b">
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="font-headline flex items-center gap-2">
                    Lista Oficial: {activeCallup?.rival}
                    <Badge variant="secondary" className="font-normal">{activeTeam?.name}</Badge>
                  </CardTitle>
                  <CardDescription>Solo se muestran jugadores habilitados por el sistema.</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline">Descargar PDF</Button>
                  <Button size="sm">Editar Convocatoria</Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Jugador</TableHead>
                      <TableHead>Posición</TableHead>
                      <TableHead className="text-center">Estado Físico</TableHead>
                      <TableHead className="text-center">Confirmación</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {activeCallup?.count === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="h-32 text-center text-muted-foreground">
                          <div className="flex flex-col items-center gap-2">
                            <Info className="h-8 w-8 opacity-20" />
                            <p>No hay jugadores convocados aún para este partido.</p>
                            <Button variant="link" size="sm">Seleccionar jugadores ahora</Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      [1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                        <TableRow key={i}>
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2">
                              <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-[10px]">
                                J{i}
                              </div>
                              Jugador Seleccionado {i}
                            </div>
                          </TableCell>
                          <TableCell>{i % 3 === 0 ? 'Defensa' : i % 2 === 0 ? 'Mediocentro' : 'Delantero'}</TableCell>
                          <TableCell className="text-center">
                            <Badge variant="outline" className="font-normal text-green-600 border-green-200 bg-green-50">Activo</Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 font-normal">Confirmado</Badge>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                <div className="p-4 rounded-lg bg-blue-50 border border-blue-100 flex items-start gap-3">
                  <Info className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-blue-900">Nota del Entrenador:</p>
                    <p className="text-xs text-blue-800">
                      Enviar notificación vía WhatsApp a los convocados 48 horas antes del encuentro.
                    </p>
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-amber-50 border border-amber-100 flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-amber-900">Seguridad del Sistema:</p>
                    <p className="text-xs text-amber-800">
                      Los jugadores deshabilitados en el módulo de "Plantilla" han sido excluidos de la selección.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
