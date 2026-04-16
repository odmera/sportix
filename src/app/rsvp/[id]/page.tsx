
"use client"

import { useState, useMemo, useEffect } from 'react'
import { 
  CheckCircle2, 
  XCircle, 
  Calendar, 
  MapPin, 
  Clock, 
  Search, 
  ChevronRight,
  Shield,
  MessageSquare,
  Trophy,
  User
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
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'

// --- MOCK DATA (Simulando lo que vendría de Supabase por ID) ---
const MOCK_MATCH = {
  id: 'm1',
  rivalName: 'Milanso F.C.',
  date: 'Domingo 12 de Abril',
  time: '09:10 AM',
  fieldName: 'Súper Bowl #1',
  leagueName: 'LFA-A',
  teamName: 'Real Amigos F.C.'
};

const INITIAL_PLAYERS = [
  { id: 'p1', name: 'Óscar Mera', position: 'Portero', status: 'pending' },
  { id: 'p2', name: 'Barbas García', position: 'Delantero', status: 'confirmed' },
  { id: 'p3', name: 'Andrés Silva', position: 'Defensa', status: 'pending' },
  { id: 'p4', name: 'Juanito Pérez', position: 'Mediocentro', status: 'confirmed' },
  { id: 'p5', name: 'Mateo Casas', position: 'Lateral', status: 'declined' },
  { id: 'p6', name: 'Carlos Ruiz', position: 'Extremo', status: 'pending' },
  { id: 'p7', name: 'Santi López', position: 'Volante', status: 'confirmed' },
];

export default function PublicRSVPPage() {
  const { toast } = useToast();
  const [players, setPlayers] = useState(INITIAL_PLAYERS);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPlayer, setSelectedPlayer] = useState<any>(null);
  const [status, setStatus] = useState<'confirmed' | 'declined' | null>(null);
  const [note, setNote] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  const filteredPlayers = useMemo(() => {
    return players.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [searchTerm, players]);

  const stats = useMemo(() => {
    const confirmed = players.filter(p => p.status === 'confirmed').length;
    return { confirmed, total: players.length };
  }, [players]);

  const handleConfirm = () => {
    if (!selectedPlayer || !status) return;

    // INFO: Aquí se haría el UPDATE público en la tabla 'match_confirmations'
    setPlayers(prev => prev.map(p => 
      p.id === selectedPlayer.id ? { ...p, status: status } : p
    ));
    
    setIsSubmitted(true);
    toast({
      title: "Respuesta Enviada",
      description: status === 'confirmed' ? "¡Genial! Nos vemos en la cancha." : "Entendido, gracias por avisar.",
    });
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center p-8 space-y-6">
          <div className="mx-auto h-20 w-20 rounded-full bg-green-100 flex items-center justify-center">
            <CheckCircle2 className="h-10 w-10 text-green-600" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-black font-headline tracking-tighter">¡LISTO!</h2>
            <p className="text-muted-foreground">Tu respuesta ha sido enviada al delegado del equipo.</p>
          </div>
          <Button variant="outline" className="w-full" onClick={() => setIsSubmitted(false)}>
            Cambiar mi respuesta
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* 1. HEADER VISUAL */}
      <div className="bg-primary text-primary-foreground p-8 rounded-b-[2rem] shadow-xl">
        <div className="max-w-xl mx-auto space-y-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-white/10 rounded-xl flex items-center justify-center backdrop-blur-sm">
              <Shield className="h-6 w-6 text-white" />
            </div>
            <p className="text-xs font-black uppercase tracking-widest opacity-80">{MOCK_MATCH.teamName}</p>
          </div>
          
          <h1 className="text-4xl font-black font-headline tracking-tighter leading-none">
            PRÓXIMO <br /> 
            <span className="text-accent italic">PARTIDO</span>
          </h1>

          <div className="grid grid-cols-1 gap-4 pt-4 border-t border-white/10">
            <div className="flex items-center gap-3 text-sm font-bold">
              <Trophy className="h-5 w-5 text-accent" />
              <span>vs {MOCK_MATCH.rivalName}</span>
              <Badge variant="outline" className="ml-auto bg-white/5 text-white border-white/20">
                {MOCK_MATCH.leagueName}
              </Badge>
            </div>
            <div className="flex items-center gap-3 text-sm opacity-90">
              <Calendar className="h-4 w-4" />
              <span>{MOCK_MATCH.date}</span>
            </div>
            <div className="flex items-center gap-3 text-sm opacity-90">
              <Clock className="h-4 w-4" />
              <span>{MOCK_MATCH.time}</span>
            </div>
            <div className="flex items-center gap-3 text-sm opacity-90">
              <MapPin className="h-4 w-4" />
              <span>{MOCK_MATCH.fieldName}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-xl mx-auto px-4 -mt-6 space-y-6">
        {/* 2. BARRA DE PROGRESO */}
        <Card className="shadow-lg border-none">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-primary" />
              <p className="text-xs font-bold uppercase text-muted-foreground">Confirmados</p>
            </div>
            <div className="text-lg font-black text-primary">
              {stats.confirmed} <span className="text-muted-foreground opacity-30">/</span> {stats.total}
            </div>
          </CardContent>
        </Card>

        {/* 3. LISTA O FORMULARIO */}
        {!selectedPlayer ? (
          <div className="space-y-4 animate-in fade-in duration-500">
            <div className="text-center space-y-1">
              <h2 className="text-xl font-bold font-headline">¿Quién confirma?</h2>
              <p className="text-xs text-muted-foreground">Busca tu nombre en la lista para responder.</p>
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Busca tu nombre..." 
                className="pl-10 h-12 bg-muted/20 border-none shadow-inner"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-2">
              {filteredPlayers.map((player) => (
                <button
                  key={player.id}
                  onClick={() => setSelectedPlayer(player)}
                  className="flex items-center justify-between p-4 bg-white rounded-2xl border-2 border-transparent hover:border-primary transition-all active:scale-95 shadow-sm group"
                >
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10 border-2 border-muted group-hover:border-primary/20 transition-colors">
                      <AvatarFallback className="bg-primary/5 text-primary font-black text-xs">
                        {player.name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div className="text-left">
                      <p className="font-bold text-sm">{player.name}</p>
                      <p className="text-[10px] font-black uppercase text-muted-foreground">{player.position}</p>
                    </div>
                  </div>
                  {player.status !== 'pending' ? (
                    <Badge className={cn(
                      "text-[10px] font-black",
                      player.status === 'confirmed' ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                    )}>
                      {player.status === 'confirmed' ? 'LISTO' : 'NO VA'}
                    </Badge>
                  ) : (
                    <ChevronRight className="h-4 w-4 text-muted-foreground opacity-30" />
                  )}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="animate-in slide-in-from-bottom-4 duration-300">
            <Card className="border-2 border-primary shadow-2xl overflow-hidden">
              <div className="bg-primary p-4 text-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar className="h-8 w-8 border-2 border-white/20">
                    <AvatarFallback className="bg-white/10 text-white font-black text-[10px]">
                      {selectedPlayer.name[0]}
                    </AvatarFallback>
                  </Avatar>
                  <p className="font-bold text-sm">{selectedPlayer.name}</p>
                </div>
                <Button variant="ghost" size="sm" className="text-white hover:bg-white/10 h-7 text-[10px] font-bold" onClick={() => setSelectedPlayer(null)}>
                  CAMBIAR
                </Button>
              </div>
              <CardContent className="p-6 space-y-6">
                <div className="grid grid-cols-2 gap-3">
                  <Button 
                    variant={status === 'confirmed' ? 'default' : 'outline'}
                    className={cn(
                      "h-20 flex-col gap-2 font-black text-[10px] uppercase rounded-2xl transition-all",
                      status === 'confirmed' ? "bg-green-600 border-green-600 shadow-lg shadow-green-200" : "border-muted-foreground/20"
                    )}
                    onClick={() => setStatus('confirmed')}
                  >
                    <CheckCircle2 className="h-6 w-6" />
                    SI ASISTO
                  </Button>
                  <Button 
                    variant={status === 'declined' ? 'default' : 'outline'}
                    className={cn(
                      "h-20 flex-col gap-2 font-black text-[10px] uppercase rounded-2xl transition-all",
                      status === 'declined' ? "bg-red-600 border-red-600 shadow-lg shadow-red-200" : "border-muted-foreground/20"
                    )}
                    onClick={() => setStatus('declined')}
                  >
                    <XCircle className="h-6 w-6" />
                    NO ASISTO
                  </Button>
                </div>

                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-muted-foreground flex items-center gap-2">
                    <MessageSquare className="h-3 w-3" /> Nota opcional (ej: llego tarde)
                  </Label>
                  <Textarea 
                    placeholder="Escribe algo aquí..."
                    className="min-h-[100px] bg-muted/20 border-none resize-none"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>
              </CardContent>
              <CardFooter className="p-6 pt-0">
                <Button 
                  className="w-full h-12 font-black text-sm tracking-tighter" 
                  disabled={!status}
                  onClick={handleConfirm}
                >
                  ENVIAR MI RESPUESTA
                </Button>
              </CardFooter>
            </Card>
          </div>
        )}
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-background/80 backdrop-blur-md border-t text-center">
        <p className="text-[10px] font-black uppercase text-muted-foreground">
          Potenciado por <span className="text-primary tracking-tighter">SPORTIX</span>
        </p>
      </div>
    </div>
  );
}
