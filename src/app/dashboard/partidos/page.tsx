
"use client"

import { CalendarDays, MapPin, Trophy, Plus } from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

export default function PartidosPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold font-headline">Calendario de Partidos</h2>
          <p className="text-muted-foreground">Gestiona los próximos encuentros y resultados.</p>
        </div>
        <Button className="bg-primary text-primary-foreground">
          <Plus className="mr-2 h-4 w-4" /> Programar Partido
        </Button>
      </div>

      <div className="grid gap-6">
        <Card className="border-l-4 border-l-primary">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <Badge>Próximo Encuentro</Badge>
              <Badge variant="outline">Liga Amateur</Badge>
            </div>
            <CardTitle className="text-xl mt-2">vs. Los Galácticos F.C.</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-8 text-sm">
              <div className="flex items-center text-muted-foreground">
                <CalendarDays className="mr-2 h-4 w-4" />
                Sábado, 25 de Mayo - 18:00
              </div>
              <div className="flex items-center text-muted-foreground">
                <MapPin className="mr-2 h-4 w-4" />
                Campo Municipal Nro. 3
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <Button size="sm">Ver Convocatoria</Button>
              <Button size="sm" variant="outline">Cambiar Fecha</Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Historial Reciente</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="flex items-center justify-between p-4 rounded-lg bg-secondary/30">
                <div className="flex-1">
                  <p className="font-bold">Equipo Rival {i}</p>
                  <p className="text-xs text-muted-foreground">12 Mayo, 2024 • Amistoso</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-2xl font-bold">2 - {i}</div>
                  <Badge className={i === 1 ? "bg-green-600" : "bg-gray-500"}>
                    {i === 1 ? "Victoria" : "Empate"}
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
