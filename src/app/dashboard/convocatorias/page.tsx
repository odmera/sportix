
"use client"

import { useState } from 'react'
import { ClipboardCheck, Users, Info, Filter } from 'lucide-react'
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
          <h2 className="text-2xl font-bold font-headline">Convocatorias</h2>
          <p className="text-muted-foreground">Selecciona los jugadores para los próximos partidos.</p>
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
          <h3 className="font-medium text-lg">Partidos Próximos</h3>
          {filteredCallups.map((callup) => {
            const team = mockTeams.find(t => t.id === callup.teamId);
            const isActive = activeCallupId === callup.id;
            
            return (
              <Card 
                key={callup.id} 
                className={cn(
                  "cursor-pointer hover:border-primary transition-colors",
                  isActive ? "border-primary bg-primary/5 shadow-md" : ""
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
                  <CardDescription className="text-xs flex items-center justify-between">
                    <span className="flex items-center"><Users className="mr-1 h-3 w-3" /> {callup.count} convocados</span>
                    <span className="font-semibold text-primary">{team?.name}</span>
                  </CardDescription>
                </CardHeader>
              </Card>
            );
          })}
        </div>

        <Card className="md:col-span-2">
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle className="font-headline flex items-center gap-2">
                  Lista: {activeCallup?.rival}
                  <Badge variant="secondary" className="font-normal">{activeTeam?.name}</Badge>
                </CardTitle>
                <CardDescription>Seleccionados para este encuentro.</CardDescription>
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
                {activeCallup?.count === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="h-32 text-center text-muted-foreground">
                      No hay jugadores convocados aún para este partido.
                    </TableCell>
                  </TableRow>
                ) : (
                  [1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">Jugador Ejemplo {i}</TableCell>
                      <TableCell>{i % 3 === 0 ? 'Defensa' : i % 2 === 0 ? 'Mediocentro' : 'Delantero'}</TableCell>
                      <TableCell className="text-center">
                        <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">Confirmado</Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            <div className="mt-6 p-4 rounded-lg bg-blue-50 border border-blue-100 flex items-start gap-3">
              <Info className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
              <p className="text-sm text-blue-800">
                <strong>Nota del Entrenador:</strong> Enviar notificación a los convocados 48 horas antes del encuentro.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function cn(...classes: any[]) {
  return classes.filter(Boolean).join(' ');
}
