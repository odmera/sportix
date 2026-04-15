
"use client"

import { useState, useMemo } from 'react'
import { 
  Users, 
  Search, 
  MessageCircle, 
  Share2, 
  CheckCircle2, 
  XCircle, 
  Copy, 
  ExternalLink,
  Calendar,
  MapPin,
  Trophy,
  Info,
  Check,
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
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'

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

const MOCK_PLAYERS = [
  { id: 'p1', name: 'Óscar Mera', position: 'Portero', phone: '3001234567', number: 1 },
  { id: 'p2', name: 'Barbas García', position: 'Delantero', phone: '3007654321', number: 10 },
  { id: 'p3', name: 'Andrés Silva', position: 'Defensa', phone: '3101112233', number: 4 },
  { id: 'p4', name: 'Juanito Pérez', position: 'Mediocentro', phone: '3154445566', number: 8 },
  { id: 'p5', name: 'Mateo Casas', position: 'Lateral', phone: '3207778899', number: 2 },
  { id: 'p6', name: 'Carlos Ruiz', position: 'Extremo', phone: '3012223344', number: 7 },
  { id: 'p7', name: 'Santi López', position: 'Volante', phone: '3115556677', number: 6 },
  { id: 'p8', name: 'Pipe Rodríguez', position: 'Defensa', phone: '3128889900', number: 5 },
  { id: 'p9', name: 'Lucho Díaz', position: 'Portero', phone: '3131112222', number: 12 },
  { id: 'p10', name: 'Nico Sánchez', position: 'Delantero', phone: '3143334444', number: 9 },
  { id: 'p11', name: 'Sebas Villa', position: 'Mediocentro', phone: '3165556666', number: 14 },
  { id: 'p12', name: 'Dani Marín', position: 'Lateral', phone: '3177778888', number: 3 },
  { id: 'p13', name: 'Kevin Rivas', position: 'Defensa', phone: '3189990000', number: 13 },
  { id: 'p14', name: 'Matias Gallo', position: 'Extremo', phone: '3191112233', number: 11 },
  { id: 'p15', name: 'Jorge Tovar', position: 'Volante', phone: '3214445566', number: 15 },
  { id: 'p16', name: 'Hugo Boss', position: 'Defensa', phone: '3227778899', number: 22 },
];

export default function ConvocatoriasPage() {
  const { toast } = useToast();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [previewMessage, setPreviewPreview] = useState<{title: string, body: string} | null>(null);

  const filteredPlayers = useMemo(() => {
    const sorted = [...MOCK_PLAYERS].sort((a, b) => {
      const order = { 'Portero': 1, 'Defensa': 2, 'Lateral': 3, 'Mediocentro': 4, 'Volante': 5, 'Extremo': 6, 'Delantero': 7 };
      return (order[a.position as keyof typeof order] || 99) - (order[b.position as keyof typeof order] || 99);
    });
    return sorted.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [searchTerm]);

  const togglePlayer = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const selectAll = () => setSelectedIds(MOCK_PLAYERS.map(p => p.id));
  const clearAll = () => setSelectedIds([]);

  const generateIndividualMsg = (player: any) => {
    const body = `Hola *${player.name}*, estás convocado para el partido vs *${MOCK_MATCH.rivalName}* el día *${MOCK_MATCH.date}* a las *${MOCK_MATCH.time}* en *${MOCK_MATCH.fieldName}*. Por favor confirma tu asistencia. ⚽`;
    setPreviewPreview({ title: `Convocatoria Individual: ${player.name}`, body });
  };

  const generateGroupMsg = () => {
    const body = `BUENAS TARDES 📣

PRÓXIMA FECHA DE ${MOCK_MATCH.leagueName} ⚽️🥅

PARTIDO ESTE *${MOCK_MATCH.date.toUpperCase()}*

*${MOCK_MATCH.teamName.toUpperCase()}* VS *${MOCK_MATCH.rivalName.toUpperCase()}*

CANCHA: *${MOCK_MATCH.fieldName.toUpperCase()}* 🏟️
HORA: *${MOCK_MATCH.time}* 🕣

RESPONSABILIDAD Y COMPROMISO ✅

Llevar:
- Medias blancas 🧦
- Cuota del partido 💵
- Canilleras 🛡️

Apuntarse en la lista o confirmar en la plataforma.`;
    setPreviewPreview({ title: "Convocatoria Grupal", body });
  };

  const copyToClipboard = () => {
    if (!previewMessage) return;
    navigator.clipboard.writeText(previewMessage.body);
    toast({ title: "Mensaje Copiado", description: "El texto está listo para pegar en WhatsApp." });
  };

  const openWhatsApp = (phone?: string) => {
    if (!previewMessage) return;
    const encoded = encodeURIComponent(previewMessage.body);
    const url = phone ? `https://wa.me/${phone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
    window.open(url, '_blank');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      {/* 1. HEADER DEL PARTIDO */}
      <Card className="border-t-4 border-t-primary shadow-lg overflow-hidden">
        <div className="bg-primary/5 p-4 border-b flex items-center justify-between">
          <Badge variant="outline" className="bg-white font-bold">{MOCK_MATCH.leagueName}</Badge>
          <Badge className="bg-primary text-white text-[10px] font-black uppercase">Próximo Encuentro</Badge>
        </div>
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-4">
              <h2 className="text-3xl font-black font-headline tracking-tighter">
                {MOCK_MATCH.teamName} <span className="text-primary opacity-40">vs</span> {MOCK_MATCH.rivalName}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-primary" /> {MOCK_MATCH.date}
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-primary" /> {MOCK_MATCH.fieldName}
                </div>
                <div className="flex items-center gap-2">
                  <ChevronRight className="h-4 w-4 text-primary" /> Hora: {MOCK_MATCH.time}
                </div>
              </div>
            </div>
            <div className="flex flex-col items-center justify-center p-4 bg-muted/30 rounded-2xl border-2 border-dashed border-primary/20 min-w-[140px]">
              <p className="text-[10px] font-black uppercase text-muted-foreground mb-1">Convocados</p>
              <div className="text-4xl font-black text-primary">
                {selectedIds.length} <span className="text-xl text-muted-foreground font-normal">/ 16</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. BUSCADOR Y ACCIONES RÁPIDAS */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between sticky top-0 z-10 bg-background/95 backdrop-blur-sm py-2">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Buscar jugador..." 
            className="pl-8 bg-white shadow-sm" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <Button variant="outline" size="sm" onClick={selectAll} className="flex-1 sm:flex-none text-[10px] font-bold h-8">TODOS</Button>
          <Button variant="outline" size="sm" onClick={clearAll} className="flex-1 sm:flex-none text-[10px] font-bold h-8">LIMPIAR</Button>
          <Button size="sm" onClick={generateGroupMsg} disabled={selectedIds.length === 0} className="flex-1 sm:flex-none text-[10px] font-bold h-8 gap-2 bg-green-600 hover:bg-green-700">
            <Share2 className="h-3.5 w-3.5" /> GRUPO
          </Button>
        </div>
      </div>

      {/* 3. LISTA DE JUGADORES */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filteredPlayers.map((player) => {
          const isSelected = selectedIds.includes(player.id);
          return (
            <Card 
              key={player.id} 
              className={cn(
                "cursor-pointer transition-all duration-200 border-2",
                isSelected ? "border-primary bg-primary/5 shadow-md scale-[1.01]" : "border-transparent hover:border-muted"
              )}
              onClick={() => togglePlayer(player.id)}
            >
              <CardContent className="p-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className="relative">
                    <Avatar className="h-10 w-10 border-2 border-background shadow-sm">
                      <AvatarFallback className="bg-primary/10 text-primary font-black text-xs">
                        {player.name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    {isSelected && (
                      <div className="absolute -top-1 -right-1 bg-green-600 text-white rounded-full p-0.5 shadow-lg">
                        <Check className="h-2.5 w-2.5" />
                      </div>
                    )}
                  </div>
                  <div className="overflow-hidden">
                    <p className="font-bold text-sm truncate leading-tight">{player.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="secondary" className="text-[8px] h-4 font-black uppercase px-1">{player.position}</Badge>
                      <span className="text-[10px] font-bold text-muted-foreground tracking-tighter">#{player.number}</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-1">
                  {isSelected && (
                    <Button 
                      size="icon" 
                      variant="ghost" 
                      className="h-8 w-8 text-green-600 hover:bg-green-50"
                      onClick={(e) => {
                        e.stopPropagation();
                        generateIndividualMsg(player);
                      }}
                    >
                      <MessageCircle className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* 4. PREVIEW DIALOG */}
      <Dialog open={!!previewMessage} onOpenChange={(open) => !open && setPreviewPreview(null)}>
        <DialogContent className="max-w-md p-0 overflow-hidden">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle className="text-xl font-headline flex items-center gap-2">
              <MessageCircle className="h-5 w-5 text-green-600" /> {previewMessage?.title}
            </DialogTitle>
            <DialogDescription>Previsualización del mensaje antes de enviar.</DialogDescription>
          </DialogHeader>
          <div className="p-6">
            <div className="bg-muted p-4 rounded-xl text-sm font-mono whitespace-pre-wrap border leading-relaxed shadow-inner">
              {previewMessage?.body}
            </div>
          </div>
          <DialogFooter className="p-6 bg-muted/30 border-t gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setPreviewPreview(null)} className="w-full sm:w-auto h-11">Cancelar</Button>
            <Button onClick={copyToClipboard} variant="secondary" className="w-full sm:w-auto h-11 gap-2">
              <Copy className="h-4 w-4" /> Copiar
            </Button>
            <Button onClick={() => openWhatsApp()} className="w-full sm:w-auto h-11 gap-2 bg-green-600 hover:bg-green-700 shadow-lg">
              <ExternalLink className="h-4 w-4" /> Enviar WhatsApp
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* FOOTER INFO */}
      <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl flex items-start gap-3">
        <Info className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-800 space-y-1">
          <p className="font-bold">Nota Logística:</p>
          <p>La convocatoria se realiza antes del partido. Una vez finalizado el encuentro, recuerda marcar la **Asistencia Real** en el módulo de Partidos para las estadísticas históricas.</p>
        </div>
      </div>

      {/* INTEGRATION COMMENTS FOR BACKEND */}
      {/* 
        Scalability Plan:
        1. On Save: INSERT INTO match_convocations (match_id, player_id, club_id)
        2. Filter: Only show players with enabled = true AND team_id matching the match.
        3. Real-time: Use onSnapshot to see who has confirmed (future feature).
      */}
    </div>
  );
}
