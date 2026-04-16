
"use client"

import { useState, useMemo } from 'react'
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  ArrowLeft, 
  MessageCircle, 
  RotateCcw, 
  AlertCircle,
  Calendar,
  MapPin,
  Users,
  StickyNote,
  Share2,
  ChevronRight
} from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import Link from 'next/link'
import { ConvocationMessageDialog } from '@/components/convocation-message-dialog'

// --- MOCK DATA ---
const MOCK_MATCH = {
  id: 'm1',
  rivalName: 'Milanso F.C.',
  date: 'Domingo 12 de Abril',
  time: '09:10 AM',
  fieldName: 'Súper Bowl #1',
  leagueName: 'LFA-A',
  teamName: 'Real Amigos F.C.'
};

type ConfirmationStatus = 'confirmed' | 'declined' | 'pending';

interface PlayerConfirmation {
  id: string;
  name: string;
  position: string;
  status: ConfirmationStatus;
  note: string;
}

const INITIAL_PLAYERS: PlayerConfirmation[] = [
  { id: 'p1', name: 'Óscar Mera', position: 'Portero', status: 'pending', note: '' },
  { id: 'p2', name: 'Barbas García', position: 'Delantero', status: 'confirmed', note: 'Llego sobre la hora' },
  { id: 'p3', name: 'Andrés Silva', position: 'Defensa', status: 'pending', note: '' },
  { id: 'p4', name: 'Juanito Pérez', position: 'Mediocentro', status: 'confirmed', note: '' },
  { id: 'p5', name: 'Mateo Casas', position: 'Lateral', status: 'declined', note: 'Viaje de trabajo' },
  { id: 'p6', name: 'Carlos Ruiz', position: 'Extremo', status: 'pending', note: '' },
  { id: 'p7', name: 'Santi López', position: 'Volante', status: 'confirmed', note: '' },
  { id: 'p8', name: 'Pipe Rodríguez', position: 'Defensa', status: 'pending', note: '' },
  { id: 'p9', name: 'Lucho Díaz', position: 'Portero', status: 'pending', note: '' },
  { id: 'p10', name: 'Nico Sánchez', position: 'Delantero', status: 'pending', note: '' },
  { id: 'p11', name: 'Sebas Villa', position: 'Mediocentro', status: 'pending', note: '' },
  { id: 'p12', name: 'Dani Marín', position: 'Lateral', status: 'pending', note: '' },
  { id: 'p13', name: 'Kevin Rivas', position: 'Defensa', status: 'pending', note: '' },
  { id: 'p14', name: 'Matias Gallo', position: 'Extremo', status: 'pending', note: '' },
];

export default function ConfirmacionesPage() {
  const { toast } = useToast();
  const [players, setPlayers] = useState<PlayerConfirmation[]>(INITIAL_PLAYERS);
  const [previewMsg, setPreviewMsg] = useState<string | null>(null);

  const stats = useMemo(() => {
    const total = players.length;
    const confirmed = players.filter(p => p.status === 'confirmed').length;
    const declined = players.filter(p => p.status === 'declined').length;
    const pending = players.filter(p => p.status === 'pending').length;
    return { total, confirmed, declined, pending };
  }, [players]);

  const sortedPlayers = useMemo(() => {
    return [...players].sort((a, b) => {
      const order = { 'confirmed': 1, 'pending': 2, 'declined': 3 };
      return order[a.status] - order[b.status];
    });
  }, [players]);

  const updateStatus = (id: string, status: ConfirmationStatus) => {
    // INFO: Aquí se haría el UPDATE en la tabla 'match_confirmations' de Supabase
    setPlayers(prev => prev.map(p => p.id === id ? { ...p, status } : p));
  };

  const updateNote = (id: string, note: string) => {
    setPlayers(prev => prev.map(p => p.id === id ? { ...p, note } : p));
  };

  const resetConfirmations = () => {
    setPlayers(prev => prev.map(p => ({ ...p, status: 'pending', note: '' })));
    toast({ title: "Reset exitoso", description: "Todas las respuestas han vuelto a pendiente." });
  };

  const generateBulkMsg = () => {
    const text = `⚠️ *CONFIRMACIÓN DE ASISTENCIA* ⚠️\n\nPartido vs *${MOCK_MATCH.rivalName}*\n📅 ${MOCK_MATCH.date}\n🕣 ${MOCK_MATCH.time}\n🏟️ ${MOCK_MATCH.fieldName}\n\nPor favor confirmar asistencia en el link:\n🔗 https://sportix.app/rsvp/${MOCK_MATCH.id}\n\nResponde:\n✅ SI ASISTO\n❌ NO ASISTO\n\n¡Quedan *${stats.pending}* jugadores por confirmar! ⏳`;
    setPreviewMsg(text);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild className="rounded-full h-8 w-8">
          <Link href="/dashboard/partidos"><ArrowLeft className="h-4 w-4" /></Link>
        </Button>
        <h1 className="text-xl font-bold font-headline">Regresar a Partidos</h1>
      </div>

      {/* 1. HEADER DEL PARTIDO */}
      <Card className="border-l-4 border-l-primary shadow-sm overflow-hidden">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 font-bold uppercase text-[10px]">
                  {MOCK_MATCH.leagueName}
                </Badge>
                <div className="h-1 w-1 rounded-full bg-muted-foreground/30" />
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Control RSVP</span>
              </div>
              <h2 className="text-3xl font-black font-headline tracking-tighter">
                {MOCK_MATCH.teamName} <span className="text-primary opacity-40">vs</span> {MOCK_MATCH.rivalName}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm font-medium text-muted-foreground">
                <div className="flex items-center gap-2"><Calendar className="h-4 w-4 text-primary" /> {MOCK_MATCH.date}</div>
                <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" /> {MOCK_MATCH.fieldName}</div>
              </div>
            </div>
            
            <div className="flex flex-col gap-2 min-w-[200px]">
               <div className="flex justify-between text-[10px] font-black uppercase mb-1">
                  <span>Progreso de confirmación</span>
                  <span>{Math.round((stats.confirmed / stats.total) * 100)}%</span>
               </div>
               <Progress value={(stats.confirmed / stats.total) * 100} className="h-2" />
               <div className="grid grid-cols-3 gap-2 mt-2">
                  <div className="text-center p-2 bg-green-50 rounded border border-green-100">
                    <p className="text-[8px] font-black text-green-600 uppercase">Van</p>
                    <p className="text-lg font-black text-green-700 leading-none">{stats.confirmed}</p>
                  </div>
                  <div className="text-center p-2 bg-red-50 rounded border border-red-100">
                    <p className="text-[8px] font-black text-red-600 uppercase">No</p>
                    <p className="text-lg font-black text-red-700 leading-none">{stats.declined}</p>
                  </div>
                  <div className="text-center p-2 bg-slate-50 rounded border border-slate-200">
                    <p className="text-[8px] font-black text-slate-500 uppercase">Pend.</p>
                    <p className="text-lg font-black text-slate-700 leading-none">{stats.pending}</p>
                  </div>
               </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. ACCIONES RÁPIDAS */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between sticky top-0 z-10 bg-background/95 backdrop-blur-sm py-2">
        <div className="flex gap-2 w-full sm:w-auto">
          <Button variant="outline" size="sm" onClick={resetConfirmations} className="flex-1 sm:flex-none text-[10px] font-bold h-9 gap-2">
            <RotateCcw className="h-3.5 w-3.5" /> RESETEAR
          </Button>
          <Button size="sm" onClick={generateBulkMsg} className="flex-1 sm:flex-none text-[10px] font-bold h-9 gap-2 bg-green-600 hover:bg-green-700 text-white">
            <Share2 className="h-3.5 w-3.5" /> RECORDATORIO GRUPO
          </Button>
        </div>
        {stats.pending > 0 && (
          <Badge className="bg-amber-100 text-amber-700 border-amber-200 gap-1 animate-pulse">
            <AlertCircle className="h-3 w-3" /> Faltan {stats.pending} por confirmar
          </Badge>
        )}
      </div>

      {/* 3. LISTA DE JUGADORES */}
      <div className="grid grid-cols-1 gap-3">
        {sortedPlayers.map((player) => (
          <Card 
            key={player.id} 
            className={cn(
              "transition-all duration-200 border-2",
              player.status === 'confirmed' ? "border-green-200 bg-green-50/30" : 
              player.status === 'declined' ? "border-red-100 bg-red-50/20" : "border-transparent"
            )}
          >
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                <div className="flex items-center gap-3 overflow-hidden">
                  <Avatar className="h-10 w-10 border-2 border-background shadow-sm">
                    <AvatarFallback className={cn(
                      "font-black text-xs",
                      player.status === 'confirmed' ? "bg-green-100 text-green-700" :
                      player.status === 'declined' ? "bg-red-100 text-red-700" : "bg-primary/10 text-primary"
                    )}>
                      {player.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="overflow-hidden">
                    <p className="font-bold text-sm truncate leading-tight">{player.name}</p>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase mt-0.5">{player.position}</p>
                  </div>
                </div>

                <div className="flex flex-col w-full sm:w-auto gap-2">
                  <div className="flex items-center gap-1">
                    <Button 
                      size="sm" 
                      variant={player.status === 'confirmed' ? 'default' : 'outline'}
                      className={cn(
                        "flex-1 sm:flex-none h-8 text-[10px] font-bold gap-1",
                        player.status === 'confirmed' && "bg-green-600 hover:bg-green-700"
                      )}
                      onClick={() => updateStatus(player.id, 'confirmed')}
                    >
                      <CheckCircle2 className="h-3 w-3" /> ASISTE
                    </Button>
                    <Button 
                      size="sm" 
                      variant={player.status === 'declined' ? 'default' : 'outline'}
                      className={cn(
                        "flex-1 sm:flex-none h-8 text-[10px] font-bold gap-1",
                        player.status === 'declined' && "bg-red-600 hover:bg-red-700"
                      )}
                      onClick={() => updateStatus(player.id, 'declined')}
                    >
                      <XCircle className="h-3 w-3" /> NO VA
                    </Button>
                    <Button 
                      size="sm" 
                      variant={player.status === 'pending' ? 'secondary' : 'outline'}
                      className="flex-1 sm:flex-none h-8 text-[10px] font-bold gap-1"
                      onClick={() => updateStatus(player.id, 'pending')}
                    >
                      <Clock className="h-3 w-3" /> PEND.
                    </Button>
                  </div>
                  
                  <div className="relative">
                    <StickyNote className="absolute left-2 top-2.5 h-3.5 w-3.5 text-muted-foreground opacity-50" />
                    <Input 
                      placeholder="Añadir nota (ej: llego al 2T)" 
                      value={player.note}
                      onChange={(e) => updateNote(player.id, e.target.value)}
                      className="h-8 pl-8 text-[10px] bg-white/50 border-dashed"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {previewMsg && (
        <ConvocationMessageDialog 
          isOpen={!!previewMsg}
          onClose={() => setPreviewMsg(null)}
          initialMessage={previewMsg}
          title="Recordatorio de Asistencia"
        />
      )}

      <div className="p-4 bg-primary/5 border border-primary/10 rounded-xl flex items-start gap-3">
        <Users className="h-5 w-5 text-primary shrink-0 mt-0.5" />
        <div className="text-xs text-primary/80 space-y-1">
          <p className="font-bold">Consejo para el Delegado:</p>
          <p>
            Utiliza las <strong>notas</strong> para registrar quién llega tarde o quién tiene compromisos parciales. 
            Esto te ayudará a planear los cambios antes de que empiece el partido.
          </p>
        </div>
      </div>
    </div>
  );
}
