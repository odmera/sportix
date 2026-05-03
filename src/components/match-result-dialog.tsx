
"use client"

import { useState, useMemo, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Switch } from "@/components/ui/switch"
import { 
  Trophy, 
  Minus, 
  Plus, 
  Target, 
  Zap, 
  ShieldAlert, 
  ShieldCheck, 
  AlertCircle,
  Save,
  Search,
  Hand
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { ComingSoonOverlay } from "@/components/coming-soon-overlay"
import type { Match, Player, MatchPlayerStats } from "@/lib/types"

// --- MOCK PLAYERS ---
const MOCK_PLAYERS: Partial<Player>[] = [
  { id: 'p1', first_name: 'Óscar', last_name: 'Mera', position: 'Portero', nickname: 'Oskitar' },
  { id: 'p2', first_name: 'Barbas', last_name: 'García', position: 'Delantero', nickname: 'El Capi' },
  { id: 'p3', first_name: 'Andrés', last_name: 'Silva', position: 'Defensa', nickname: 'Muro' },
  { id: 'p4', first_name: 'Juanito', last_name: 'Pérez', position: 'Mediocentro' },
  { id: 'p5', first_name: 'Mateo', last_name: 'Casas', position: 'Lateral' },
  { id: 'p6', first_name: 'Carlos', last_name: 'Ruiz', position: 'Extremo' },
  { id: 'p7', first_name: 'Santi', last_name: 'López', position: 'Volante Mixto' },
  { id: 'p8', first_name: 'Pipe', last_name: 'Rodríguez', position: 'Defensa' },
  { id: 'p9', first_name: 'Lucho', last_name: 'Díaz', position: 'Portero' },
  { id: 'p10', first_name: 'Nico', last_name: 'Sánchez', position: 'Delantero' },
  { id: 'p11', first_name: 'Sebas', last_name: 'Villa', position: 'Mediocentro' },
  { id: 'p12', first_name: 'Dani', last_name: 'Marín', position: 'Lateral' },
];

// Helper para el orden táctico de RESULTADOS: Delanteros -> Extremos -> Volantes -> Laterales -> Defensas -> Porteros
const getPositionWeightResults = (pos?: string): number => {
  if (!pos) return 99;
  if (pos === 'Delantero') return 1;
  if (pos === 'Extremo') return 2;
  if (pos === 'Volante Creación') return 3;
  if (pos === 'Volante Mixto') return 4;
  if (pos === 'Mediocentro') return 5;
  if (pos === 'Lateral') return 6;
  if (pos === 'Defensa') return 7;
  if (pos === 'Portero') return 8;
  return 99;
};

interface MatchResultDialogProps {
  isOpen: boolean;
  onClose: () => void;
  match: Match | null;
  onSave: (matchId: string, result: { goals_for: number, goals_against: number, is_walkover: boolean }, stats: MatchPlayerStats[]) => void;
}

export function MatchResultDialog({ isOpen, onClose, match, onSave }: MatchResultDialogProps) {
  const [goalsFor, setGoalsFor] = useState<number>(0);
  const [goalsAgainst, setGoalsAgainst] = useState<number>(0);
  const [isWalkover, setIsWalkover] = useState<boolean>(false);
  const [playerStats, setPlayerStats] = useState<Record<string, MatchPlayerStats>>({});
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    if (isOpen) {
      setGoalsFor(match?.goals_for || 0);
      setGoalsAgainst(match?.goals_against || 0);
      setIsWalkover(match?.is_walkover || false);
      setSearchTerm("");
      
      const initialStats: Record<string, MatchPlayerStats> = {};
      MOCK_PLAYERS.forEach(p => {
        if (p.id) {
          initialStats[p.id] = {
            match_id: match?.id || '',
            player_id: p.id,
            goals: 0,
            assists: 0,
            yellow_card: false,
            red_card: false,
            saves: 0,
            goals_conceded: 0
          };
        }
      });
      setPlayerStats(initialStats);
    }
  }, [isOpen, match]);

  const handleWalkoverChange = (checked: boolean) => {
    setIsWalkover(checked);
    if (checked) {
      setGoalsFor(3);
      setGoalsAgainst(0);
    }
  };

  const totalPlayerGoals = useMemo(() => {
    return Object.values(playerStats).reduce((acc, curr) => acc + curr.goals, 0);
  }, [playerStats]);

  const filteredPlayers = useMemo(() => {
    return MOCK_PLAYERS
      .filter(p => 
        `${p.first_name} ${p.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) || 
        p.nickname?.toLowerCase().includes(searchTerm.toLowerCase())
      )
      .sort((a, b) => getPositionWeightResults(a.position) - getPositionWeightResults(b.position));
  }, [searchTerm]);

  const hasMismatch = totalPlayerGoals !== goalsFor && !isWalkover;

  const updateStat = (playerId: string, field: keyof MatchPlayerStats, value: number | boolean) => {
    setPlayerStats(prev => ({
      ...prev,
      [playerId]: { ...prev[playerId], [field]: value }
    }));
  };

  const handleSave = () => {
    if (!match) return;
    onSave(match.id, { goals_for: goalsFor, goals_against: goalsAgainst, is_walkover: isWalkover }, Object.values(playerStats));
    onClose();
  };

  if (!match) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden flex flex-col h-[95vh] sm:h-[85vh]">
        <DialogHeader className="p-6 border-b bg-card shrink-0">
          <div className="flex flex-col gap-4">
            <div className="flex justify-between items-start">
              <div>
                <DialogTitle className="text-2xl font-headline flex items-center gap-2">
                  <Trophy className="h-6 w-6 text-primary" /> 
                  {match.status === 'played' ? 'Editar Ficha del Partido' : 'Registrar Resultado'}
                </DialogTitle>
                <DialogDescription className="text-xs font-bold uppercase tracking-wider mt-1">
                  vs. {match.rival_name || match.rival_id} • {match.league_name || match.league_id}
                </DialogDescription>
              </div>
              <div className="flex items-center gap-2 bg-muted/50 p-2 rounded-lg border">
                <Label htmlFor="wo-mode" className="text-[10px] font-black uppercase text-muted-foreground">Ganado por W.O.</Label>
                <Switch 
                  id="wo-mode" 
                  checked={isWalkover} 
                  onCheckedChange={handleWalkoverChange} 
                />
              </div>
            </div>

            <div className="flex items-center justify-center gap-8 bg-muted/30 p-4 rounded-xl border">
              <div className="flex flex-col items-center gap-2">
                <Label className="text-[10px] font-black uppercase text-muted-foreground">Goles Equipo</Label>
                <Input 
                  type="number" 
                  value={goalsFor} 
                  onChange={(e) => setGoalsFor(Number(e.target.value))}
                  disabled={isWalkover}
                  className={cn(
                    "w-20 h-14 text-3xl font-black text-center border-2",
                    isWalkover ? "bg-muted text-muted-foreground" : "border-primary/20"
                  )}
                />
              </div>
              <div className="text-2xl font-black text-muted-foreground opacity-30 mt-6">-</div>
              <div className="flex flex-col items-center gap-2">
                <Label className="text-[10px] font-black uppercase text-muted-foreground">Goles Rival</Label>
                <Input 
                  type="number" 
                  value={goalsAgainst} 
                  onChange={(e) => setGoalsAgainst(Number(e.target.value))}
                  disabled={isWalkover}
                  className={cn(
                    "w-20 h-14 text-3xl font-black text-center border-2",
                    isWalkover ? "bg-muted text-muted-foreground" : ""
                  )}
                />
              </div>
            </div>

            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Buscar por nombre o apodo..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 h-10 text-sm"
              />
            </div>

            {hasMismatch && goalsFor > 0 && (
              <div className="flex items-center gap-2 p-2 bg-amber-50 border border-amber-100 rounded text-[10px] font-bold text-amber-700 animate-in fade-in">
                <AlertCircle className="h-3 w-3" />
                Los goles individuales ({totalPlayerGoals}) no coinciden con el total ({goalsFor}).
              </div>
            )}
            {isWalkover && (
              <div className="flex items-center gap-2 p-2 bg-green-50 border border-green-100 rounded text-[10px] font-bold text-green-700 animate-in fade-in">
                <Hand className="h-3 w-3" />
                MODO WALK-OVER: Marcador establecido en 3-0 por defecto.
              </div>
            )}
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 bg-muted/5 relative">
          <div className="p-4 space-y-3 pb-16">
            <h4 className="text-[10px] font-black uppercase text-muted-foreground tracking-widest px-2">Estadísticas por Jugador</h4>
            {filteredPlayers.length > 0 ? (
              filteredPlayers.map((player) => {
                const stats = playerStats[player.id!] || {};
                const isGoalie = player.position === 'Portero';

                return (
                  <div key={player.id} className="bg-card border rounded-lg p-3 shadow-sm hover:shadow-md transition-all">
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8 border shadow-sm">
                            <AvatarFallback className="text-[10px] font-bold bg-primary/10 text-primary">
                              {player.first_name?.[0]}{player.last_name?.[0]}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-bold text-sm leading-tight">
                              {player.first_name} {player.last_name}
                              {player.nickname && <span className="ml-1 text-[10px] text-primary italic font-normal">"{player.nickname}"</span>}
                            </p>
                            <p className="text-[9px] uppercase font-bold text-muted-foreground">{player.position}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button 
                            size="icon" 
                            variant="ghost" 
                            className={cn("h-8 w-8 rounded-full transition-colors", stats.yellow_card ? "bg-amber-400 text-white hover:bg-amber-500" : "text-muted-foreground hover:bg-amber-100")}
                            onClick={() => updateStat(player.id!, 'yellow_card', !stats.yellow_card)}
                          >
                            <ShieldAlert className="h-4 w-4" />
                          </Button>
                          <Button 
                            size="icon" 
                            variant="ghost" 
                            className={cn("h-8 w-8 rounded-full transition-colors", stats.red_card ? "bg-red-600 text-white hover:bg-red-700" : "text-muted-foreground hover:bg-red-100")}
                            onClick={() => updateStat(player.id!, 'red_card', !stats.red_card)}
                          >
                            <ShieldAlert className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-dashed">
                        <div className="space-y-1.5">
                          <Label className="text-[9px] font-black uppercase tracking-tighter flex items-center gap-1">
                            <Target className="h-2.5 w-2.5 text-primary" /> Goles
                          </Label>
                          <div className="flex items-center gap-2">
                            <Button variant="outline" size="icon" className="h-7 w-7 rounded-md" disabled={isWalkover} onClick={() => updateStat(player.id!, 'goals', Math.max(0, stats.goals - 1))}><Minus className="h-3 w-3"/></Button>
                            <span className="text-sm font-black w-4 text-center">{stats.goals}</span>
                            <Button variant="outline" size="icon" className="h-7 w-7 rounded-md" disabled={isWalkover} onClick={() => updateStat(player.id!, 'goals', stats.goals + 1)}><Plus className="h-3 w-3"/></Button>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-[9px] font-black uppercase tracking-tighter flex items-center gap-1">
                            <Zap className="h-2.5 w-2.5 text-amber-500" /> Pases Gol
                          </Label>
                          <div className="flex items-center gap-2">
                            <Button variant="outline" size="icon" className="h-7 w-7 rounded-md" disabled={isWalkover} onClick={() => updateStat(player.id!, 'assists', Math.max(0, stats.assists - 1))}><Minus className="h-3 w-3"/></Button>
                            <span className="text-sm font-black w-4 text-center">{stats.assists}</span>
                            <Button variant="outline" size="icon" className="h-7 w-7 rounded-md" disabled={isWalkover} onClick={() => updateStat(player.id!, 'assists', stats.assists + 1)}><Plus className="h-3 w-3"/></Button>
                          </div>
                        </div>

                        {isGoalie && (
                          <>
                            <div className="space-y-1.5">
                              <Label className="text-[9px] font-black uppercase tracking-tighter flex items-center gap-1">
                                <ShieldCheck className="h-2.5 w-2.5 text-green-600" /> Atajadas
                              </Label>
                              <div className="flex items-center gap-2">
                                <Button variant="outline" size="icon" className="h-7 w-7 rounded-md" disabled={isWalkover} onClick={() => updateStat(player.id!, 'saves', Math.max(0, (stats.saves || 0) - 1))}><Minus className="h-3 w-3"/></Button>
                                <span className="text-sm font-black w-4 text-center">{stats.saves}</span>
                                <Button variant="outline" size="icon" className="h-7 w-7 rounded-md" disabled={isWalkover} onClick={() => updateStat(player.id!, 'saves', (stats.saves || 0) + 1)}><Plus className="h-3 w-3"/></Button>
                              </div>
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-[9px] font-black uppercase tracking-tighter flex items-center gap-1 text-destructive">
                                Goles Recib.
                              </Label>
                              <div className="flex items-center gap-2">
                                <Button variant="outline" size="icon" className="h-7 w-7 rounded-md" disabled={isWalkover} onClick={() => updateStat(player.id!, 'goals_conceded', Math.max(0, (stats.goals_conceded || 0) - 1))}><Minus className="h-3 w-3"/></Button>
                                <span className="text-sm font-black w-4 text-center">{stats.goals_conceded}</span>
                                <Button variant="outline" size="icon" className="h-7 w-7 rounded-md" disabled={isWalkover} onClick={() => updateStat(player.id!, 'goals_conceded', (stats.goals_conceded || 0) + 1)}><Plus className="h-3 w-3"/></Button>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-12 text-muted-foreground text-sm">
                No se encontraron jugadores para "{searchTerm}".
              </div>
            )}
            
            <div className="relative min-h-[100px] mt-4 rounded-xl border border-dashed border-muted-foreground/30 flex items-center justify-center overflow-hidden bg-muted/5">
               <p className="text-[10px] font-black uppercase text-muted-foreground/40 tracking-[0.2em]">Métricas avanzadas de rendimiento</p>
               <ComingSoonOverlay message="Analítica Detallada" />
            </div>
          </div>
        </ScrollArea>

        <DialogFooter className="p-4 border-t bg-card shrink-0 gap-3 sm:gap-0">
          <Button variant="ghost" onClick={onClose} className="w-full sm:w-auto h-11 text-muted-foreground">Cancelar</Button>
          <Button onClick={handleSave} className="w-full sm:w-auto h-11 gap-2 bg-primary font-headline shadow-lg">
            <Save className="h-4 w-4" /> Guardar Cambios
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
