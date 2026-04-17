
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
  User,
  Check,
  Users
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'

// --- MOCK DATA ---
const MOCK_MATCH = {
  id: 'm1',
  rivalName: 'Milanso F.C.',
  rivalLogo: 'https://picsum.photos/seed/m1/100/100',
  date: 'Domingo 12 de Abril',
  time: '09:10 AM',
  fieldName: 'Súper Bowl #1',
  leagueName: 'LFA-A',
  teamName: 'Real Amigos F.C.',
  teamLogo: '/logovb.png'
};

const INITIAL_PLAYERS = [
  { id: 'p1', name: 'Óscar Mera', position: 'Portero', status: 'pending', photo: 'https://picsum.photos/seed/p1/40/40' },
  { id: 'p2', name: 'Barbas García', position: 'Delantero', status: 'confirmed', photo: 'https://picsum.photos/seed/p2/40/40' },
  { id: 'p3', name: 'Andrés Silva', position: 'Defensa', status: 'pending', photo: 'https://picsum.photos/seed/p3/40/40' },
  { id: 'p4', name: 'Juanito Pérez', position: 'Mediocentro', status: 'confirmed', photo: 'https://picsum.photos/seed/p4/40/40' },
  { id: 'p5', name: 'Mateo Casas', position: 'Lateral', status: 'declined', photo: 'https://picsum.photos/seed/p5/40/40' },
  { id: 'p6', name: 'Carlos Ruiz', position: 'Extremo', status: 'pending', photo: 'https://picsum.photos/seed/p6/40/40' },
  { id: 'p7', name: 'Santi López', position: 'Volante', status: 'confirmed', photo: 'https://picsum.photos/seed/p7/40/40' },
];

export default function PublicRSVPPage() {
  const { toast } = useToast();
  const [players, setPlayers] = useState(INITIAL_PLAYERS);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPlayer, setSelectedPlayer] = useState<any>(null);
  const [status, setStatus] = useState<'confirmed' | 'declined' | null>(null);
  const [note, setNote] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  const confirmedPlayers = useMemo(() => players.filter(p => p.status === 'confirmed'), [players]);

  const filteredPlayers = useMemo(() => {
    return players.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [searchTerm, players]);

  const stats = useMemo(() => {
    const confirmed = players.filter(p => p.status === 'confirmed').length;
    return { confirmed, total: players.length };
  }, [players]);

  const handleConfirm = () => {
    if (!selectedPlayer || !status) return;
    setPlayers(prev => prev.map(p => p.id === selectedPlayer.id ? { ...p, status: status } : p));
    setIsSubmitted(true);
    toast({
      title: status === 'confirmed' ? "¡CONFIRMADO! ⚽" : "RECIBIDO ❌",
      description: status === 'confirmed' ? "¡Eso es! Nos vemos en la cancha." : "Entendido. ¡Te extrañaremos en el campo!",
    });
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center p-8 space-y-6 shadow-2xl border-t-8 border-t-green-600">
          <div className="mx-auto h-24 w-24 rounded-full bg-green-100 flex items-center justify-center animate-bounce">
            <CheckCircle2 className="h-12 w-12 text-green-600" />
          </div>
          <div className="space-y-2">
            <h2 className="text-3xl font-black font-headline tracking-tighter">¡RESPUESTA ENVIADA!</h2>
            <p className="text-muted-foreground font-medium">El delegado ya tiene tu confirmación. ¡Vamos con toda!</p>
          </div>
          <div className="p-4 bg-muted/50 rounded-2xl border-2 border-dashed">
            <p className="text-xs font-bold text-muted-foreground uppercase mb-2 tracking-widest">Compartir con el equipo</p>
            <Button variant="outline" size="sm" className="w-full gap-2 text-green-600 font-bold border-green-200 hover:bg-green-50">
              <Users className="h-4 w-4" /> AVISAR QUE YA CONFIRMÉ
            </Button>
          </div>
          <Button variant="link" className="w-full text-muted-foreground" onClick={() => setIsSubmitted(false)}>
            Corregir mi respuesta
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* 1. HEADER VISUAL "VS" */}
      <div className="bg-primary text-primary-foreground pt-12 pb-16 px-6 rounded-b-[2.5rem] shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-accent/20 rounded-full -ml-24 -mb-24 blur-2xl" />
        
        <div className="max-w-xl mx-auto space-y-8 relative">
          <div className="flex items-center justify-between gap-4">
             <div className="flex flex-col items-center gap-2 flex-1">
                <div className="h-20 w-20 bg-white rounded-2xl p-1 shadow-xl ring-4 ring-white/10">
                   <Avatar className="h-full w-full rounded-xl">
                      <AvatarImage src={MOCK_MATCH.teamLogo} className="object-contain" />
                      <AvatarFallback className="bg-primary-foreground text-primary font-black text-xl">RA</AvatarFallback>
                   </Avatar>
                </div>
                <span className="text-[10px] font-black uppercase text-center tracking-tighter opacity-80">{MOCK_MATCH.teamName}</span>
             </div>

             <div className="flex flex-col items-center">
                <span className="text-4xl font-black italic opacity-20 tracking-tighter">VS</span>
             </div>

             <div className="flex flex-col items-center gap-2 flex-1">
                <div className="h-20 w-20 bg-white rounded-2xl p-1 shadow-xl ring-4 ring-white/10">
                   <Avatar className="h-full w-full rounded-xl">
                      <AvatarImage src={MOCK_MATCH.rivalLogo} className="object-contain p-2" />
                      <AvatarFallback className="bg-slate-100 text-slate-400 font-black">MF</AvatarFallback>
                   </Avatar>
                </div>
                <span className="text-[10px] font-black uppercase text-center tracking-tighter opacity-80">{MOCK_MATCH.rivalName}</span>
             </div>
          </div>

          <div className="text-center space-y-1">
             <Badge variant="outline" className="bg-white/10 text-white border-white/20 mb-2 uppercase font-black tracking-widest text-[10px]">
                {MOCK_MATCH.leagueName}
             </Badge>
             <h1 className="text-5xl font-black font-headline tracking-tighter leading-none italic">
                PRÓXIMO <br /> <span className="text-accent">PARTIDO</span>
             </h1>
          </div>
        </div>
      </div>

      <div className="max-w-xl mx-auto px-4 -mt-10 space-y-6">
        {/* 2. TICKET DE PARTIDO */}
        <Card className="shadow-2xl border-none overflow-hidden rounded-3xl">
          <CardContent className="p-0">
             <div className="bg-white p-6 grid grid-cols-2 gap-6 relative">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 h-full w-px border-l-2 border-dashed border-muted" />
                <div className="space-y-4">
                   <div className="space-y-1">
                      <Label className="text-[8px] font-black uppercase text-muted-foreground flex items-center gap-1"><Calendar className="h-2.5 w-2.5" /> Fecha</Label>
                      <p className="text-sm font-black">{MOCK_MATCH.date}</p>
                   </div>
                   <div className="space-y-1">
                      <Label className="text-[8px] font-black uppercase text-muted-foreground flex items-center gap-1"><Clock className="h-2.5 w-2.5" /> Hora</Label>
                      <p className="text-sm font-black">{MOCK_MATCH.time}</p>
                   </div>
                </div>
                <div className="space-y-4 pl-4">
                   <div className="space-y-1">
                      <Label className="text-[8px] font-black uppercase text-muted-foreground flex items-center gap-1"><MapPin className="h-2.5 w-2.5" /> Sede</Label>
                      <p className="text-sm font-black line-clamp-1">{MOCK_MATCH.fieldName}</p>
                   </div>
                   <div className="space-y-1">
                      <Label className="text-[8px] font-black uppercase text-muted-foreground flex items-center gap-1"><Trophy className="h-2.5 w-2.5" /> Rival</Label>
                      <p className="text-sm font-black">{MOCK_MATCH.rivalName}</p>
                   </div>
                </div>
             </div>
             <div className="bg-muted/30 p-4 flex items-center justify-between border-t border-dashed">
                <div className="flex items-center gap-2">
                   <User className="h-3 w-3 text-primary" />
                   <p className="text-[10px] font-black uppercase text-muted-foreground">Confirmados: {stats.confirmed}/{stats.total}</p>
                </div>
                {/* Facepile */}
                <div className="flex -space-x-2">
                   {confirmedPlayers.slice(0, 5).map((p, i) => (
                      <Avatar key={p.id} className="h-6 w-6 border-2 border-white ring-1 ring-slate-100 shadow-sm">
                         <AvatarImage src={p.photo} />
                         <AvatarFallback className="text-[8px] font-bold">{p.name[0]}</AvatarFallback>
                      </Avatar>
                   ))}
                   {confirmedPlayers.length > 5 && (
                      <div className="h-6 w-6 rounded-full bg-slate-200 border-2 border-white flex items-center justify-center text-[8px] font-black">
                         +{confirmedPlayers.length - 5}
                      </div>
                   )}
                </div>
             </div>
          </CardContent>
        </Card>

        {/* 3. LISTA O FORMULARIO */}
        {!selectedPlayer ? (
          <div className="space-y-4 animate-in fade-in duration-500">
            <div className="text-center space-y-1">
              <h2 className="text-2xl font-black font-headline tracking-tight">¿QUIÉN CONFIRMA?</h2>
              <p className="text-xs text-muted-foreground font-medium">Busca tu nombre en la lista para responder.</p>
            </div>

            <div className="relative">
              <Search className="absolute left-4 top-3.5 h-5 w-5 text-muted-foreground" />
              <Input 
                placeholder="Busca por nombre o apodo..." 
                className="pl-12 h-14 bg-white rounded-2xl border-none shadow-xl focus-visible:ring-primary"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-3">
              {filteredPlayers.map((player) => (
                <button
                  key={player.id}
                  onClick={() => setSelectedPlayer(player)}
                  className={cn(
                    "flex items-center justify-between p-4 bg-white rounded-3xl border-2 border-transparent transition-all active:scale-[0.98] shadow-lg shadow-slate-200/50 group",
                    player.status !== 'pending' && "opacity-60"
                  )}
                >
                  <div className="flex items-center gap-4 text-left">
                    <div className="relative">
                       <Avatar className="h-12 w-12 border-2 border-muted group-hover:border-primary/20 transition-colors shadow-inner">
                         <AvatarImage src={player.photo} />
                         <AvatarFallback className="bg-primary/5 text-primary font-black text-sm">
                           {player.name[0]}
                         </AvatarFallback>
                       </Avatar>
                       {player.status === 'confirmed' && (
                          <div className="absolute -top-1 -right-1 bg-green-600 text-white rounded-full p-0.5 border-2 border-white shadow-lg">
                             <Check className="h-2.5 w-2.5" />
                          </div>
                       )}
                    </div>
                    <div>
                      <p className="font-black text-sm leading-none">{player.name}</p>
                      <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest mt-1.5">{player.position}</p>
                    </div>
                  </div>
                  {player.status !== 'pending' ? (
                    <Badge className={cn(
                      "text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-tighter",
                      player.status === 'confirmed' ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                    )}>
                      {player.status === 'confirmed' ? 'LISTO ✅' : 'NO VA ❌'}
                    </Badge>
                  ) : (
                    <div className="h-8 w-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-300">
                       <ChevronRight className="h-5 w-5" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="animate-in slide-in-from-bottom-6 duration-400">
            <Card className="border-4 border-primary shadow-2xl overflow-hidden rounded-[2.5rem]">
              <div className="bg-primary p-6 text-white flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Avatar className="h-14 w-14 border-4 border-white/20 shadow-xl">
                    <AvatarImage src={selectedPlayer.photo} />
                    <AvatarFallback className="bg-white/10 text-white font-black text-lg">
                      {selectedPlayer.name[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-black text-lg leading-tight uppercase italic">{selectedPlayer.name}</p>
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60">{selectedPlayer.position}</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" className="text-white hover:bg-white/10 h-10 px-4 rounded-full text-[10px] font-black tracking-widest" onClick={() => setSelectedPlayer(null)}>
                  CAMBIAR
                </Button>
              </div>
              <CardContent className="p-8 space-y-8">
                <div className="grid grid-cols-2 gap-4">
                  <Button 
                    variant={status === 'confirmed' ? 'default' : 'outline'}
                    className={cn(
                      "h-28 flex-col gap-3 font-black text-[11px] uppercase rounded-[2rem] transition-all border-2",
                      status === 'confirmed' ? "bg-green-600 border-green-600 shadow-2xl shadow-green-200 scale-105" : "border-slate-100 bg-slate-50/50 text-slate-400"
                    )}
                    onClick={() => setStatus('confirmed')}
                  >
                    <div className={cn("h-12 w-12 rounded-full flex items-center justify-center transition-all", status === 'confirmed' ? "bg-white text-green-600" : "bg-slate-100 text-slate-300")}>
                       <CheckCircle2 className="h-7 w-7" />
                    </div>
                    SÍ ASISTO
                  </Button>
                  <Button 
                    variant={status === 'declined' ? 'default' : 'outline'}
                    className={cn(
                      "h-28 flex-col gap-3 font-black text-[11px] uppercase rounded-[2rem] transition-all border-2",
                      status === 'declined' ? "bg-red-600 border-red-600 shadow-2xl shadow-red-200 scale-105" : "border-slate-100 bg-slate-50/50 text-slate-400"
                    )}
                    onClick={() => setStatus('declined')}
                  >
                    <div className={cn("h-12 w-12 rounded-full flex items-center justify-center transition-all", status === 'declined' ? "bg-white text-red-600" : "bg-slate-100 text-slate-300")}>
                       <XCircle className="h-7 w-7" />
                    </div>
                    NO ASISTO
                  </Button>
                </div>

                <div className="space-y-3">
                  <Label className="text-[10px] font-black uppercase text-muted-foreground flex items-center gap-2 px-1">
                    <MessageSquare className="h-3 w-3 text-primary" /> Nota opcional (ej: llego tarde, lesionado...)
                  </Label>
                  <Textarea 
                    placeholder="Escribe tu mensaje aquí..."
                    className="min-h-[120px] bg-slate-50 rounded-2xl border-none resize-none focus-visible:ring-primary shadow-inner p-4"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>
              </CardContent>
              <CardFooter className="p-8 pt-0">
                <Button 
                  className="w-full h-16 font-black text-lg tracking-tight rounded-2xl shadow-xl shadow-primary/20 transition-all active:scale-95" 
                  disabled={!status}
                  onClick={handleConfirm}
                >
                  ENVIAR MI RESPUESTA 🚀
                </Button>
              </CardFooter>
            </Card>
          </div>
        )}
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-background/80 backdrop-blur-md border-t text-center z-20">
        <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">
          Potenciado por <span className="text-primary font-black italic tracking-tighter">SPORTIX</span>
        </p>
      </div>
    </div>
  );
}
