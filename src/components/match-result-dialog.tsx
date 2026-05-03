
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
  AlertCircle,
  Save,
  Search,
  Hand,
  Loader2,
  XCircle
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { createClient } from "@/lib/supabase/client"
import type { Match, Player, MatchPlayerStats } from "@/lib/types"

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
  onSave: (matchId: string, result: { goals_for: number, goals_against: number, is_walkover: boolean }, stats: MatchPlayerStats[]) => Promise<void>;
}

export function MatchResultDialog({ isOpen, onClose, match, onSave }: MatchResultDialogProps) {
  const supabase = createClient();
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const [goalsFor, setGoalsFor] = useState<number>(0);
  const [goalsAgainst, setGoalsAgainst] = useState<number>(0);
  const [isWalkover, setIsWalkover] = useState<boolean>(false);
  
  const [teamPlayers, setTeamPlayers] = useState<Player[]>([]);
  const [playerStats, setPlayerStats] = useState<Record<string, MatchPlayerStats>>({});
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    const fetchMatchData = async () => {
      if (!isOpen || !match) return;
      setIsLoading(true);
      
      try {
        const { data: playersData } = await supabase
          .from('players')
          .select('*')
          .eq('team_id', match.team_id)
          .eq('enabled', true);

        if (playersData) {
          setTeamPlayers(playersData as Player[]);
        }

        const { data: statsData } = await supabase
          .from('match_player_stats')
          .select('*')
          .eq('match_id', match.id);

        setGoalsFor(match.goals_for || 0);
        setGoalsAgainst(match.goals_against || 0);
        setIsWalkover(match.is_walkover || false);

        const initialStats: Record<string, MatchPlayerStats> = {};
        
        playersData?.forEach((p: any) => {
          const existing = statsData?.find(s => s.player_id === p.id);
          initialStats[p.id] = existing ? {
            ...existing
          } : {
            match_id: match.id,
            player_id: p.id,
            attendance_status: 'present',
            goals: 0,
            assists: 0,
            yellow_card: false,
            red_card: false,
            saves: 0,
            goals_conceded: 0
          };
        });

        setPlayerStats(initialStats);
      } catch (error) {
        console.error("Error cargando datos del partido:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchMatchData();
  }, [isOpen, match, supabase]);

  const handleWalkoverChange = (checked: boolean) => {
    setIsWalkover(checked);
    if (checked) {
      setGoalsFor(3);
      setGoalsAgainst(0);
    }
  };

  const totals = useMemo(() => {
    const values = Object.values(playerStats);
    return {
      goals: values.reduce((acc, curr) => acc + (curr.goals || 0), 0),
      assists: values.reduce((acc, curr) => acc + (curr.assists || 0), 0)
    };
  }, [playerStats]);

  const validation = useMemo(() => {
    if (isWalkover) return { isValid: true, message: null };
    
    if (totals.goals !== goalsFor) {
      const diff = Math.abs(goalsFor - totals.goals);
      return { 
        isValid: false, 
        message: totals.goals < goalsFor 
          ? `Faltan registrar ${diff} gol${diff > 1 ? 'es' : ''} individual${diff > 1 ? 'es' : ''}.` 
          : `Has registrado ${diff} gol${diff > 1 ? 'es' : ''} de más.` 
      };
    }

    if (totals.assists > goalsFor) {
      return { 
        isValid: false, 
        message: `No puede haber más asistencias (${totals.assists}) que goles (${goalsFor}).` 
      };
    }

    return { isValid: true, message: null };
  }, [totals, goalsFor, isWalkover]);

  const filteredPlayers = useMemo(() => {
    return teamPlayers
      .filter(p => 
        `${p.first_name} ${p.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) || 
        p.nickname?.toLowerCase().includes(searchTerm.toLowerCase())
      )
      .sort((a, b) => getPositionWeightResults(a.position) - getPositionWeightResults(b.position));
  }, [searchTerm, teamPlayers]);

  const updateStat = (playerId: string, field: keyof MatchPlayerStats, value: any) => {
    setPlayerStats(prev => ({
      ...prev,
      [playerId]: { ...prev[playerId], [field]: value }
    }));
  };

  const handleSave = async () => {
    if (!match || !validation.isValid) return;
    setIsSaving(true);
    try {
      const statsToSave = Object.values(playerStats).map(s => ({
        ...s,
        match_id: match.id
      }));
      
      await onSave(match.id, { goals_for: goalsFor, goals_against: goalsAgainst, is_walkover: isWalkover }, statsToSave);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  if (!match) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden flex flex-col h-[95vh] sm:h-[85vh] rounded-t-3xl sm:rounded-3xl">
        <DialogHeader className="p-6 border-b bg-card shrink-0">
          <div className="flex flex-col gap-4">
            <div className="flex justify-between items-start">
              <div>
                <DialogTitle className="text-2xl font-headline flex items-center gap-2">
                  <Trophy className="h-6 w-6 text-primary" /> 
                  Ficha Técnica
                </DialogTitle>
                <DialogDescription className="text-xs font-bold uppercase tracking-wider mt-1">
                  {match.team_name} vs. {match.rival_name}
                </DialogDescription>
              </div>
              <div className="flex items-center gap-2 bg-muted/50 p-2 rounded-lg border">
                <Label htmlFor="wo-mode" className="text-[10px] font-black uppercase text-muted-foreground">W.O.</Label>
                <Switch 
                  id="wo-mode" 
                  checked={isWalkover} 
                  onCheckedChange={handleWalkoverChange} 
                />
              </div>
            </div>

            <div className="flex items-center justify-center gap-8 bg-primary/5 p-4 rounded-xl border border-primary/10">
              <div className="flex flex-col items-center gap-2">
                <Label className="text-[10px] font-black uppercase text-primary">Goles Local</Label>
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
              <div className="text-2xl font-black text-primary/30 italic mt-6">VS</div>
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

            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Buscar por nombre o apodo..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 h-10 text-sm rounded-xl"
                />
              </div>

              {!validation.isValid && (
                <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] font-bold text-amber-700 animate-in fade-in slide-in-from-top-1">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <p>{validation.message}</p>
                </div>
              )}
            </div>
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 bg-slate-50/50">
          <div className="p-4 space-y-3 pb-20">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-20 gap-3">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Cargando plantilla...</p>
              </div>
            ) : filteredPlayers.length > 0 ? (
              filteredPlayers.map((player) => {
                const stats = playerStats[player.id!] || {};
                const isGoalie = player.position === 'Portero';

                return (
                  <div key={player.id} className="bg-card border rounded-2xl p-4 shadow-sm hover:shadow-md transition-all">
                    <div className="flex flex-col gap-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10 border shadow-sm ring-2 ring-white">
                            <AvatarImage src={player.photo_url} className="object-cover" />
                            <AvatarFallback className="text-xs font-bold bg-primary/10 text-primary uppercase">
                              {player.first_name[0]}{player.last_name[0]}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-bold text-sm leading-tight text-slate-900">
                              {player.first_name} {player.last_name}
                              {player.nickname && <span className="ml-1 text-primary italic font-normal text-[11px]">[{player.nickname}]</span>}
                            </p>
                            <p className="text-[10px] font-black uppercase text-muted-foreground tracking-tighter mt-0.5">{player.position}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Button 
                            size="icon" 
                            variant="ghost" 
                            className={cn("h-9 w-9 rounded-xl transition-all", stats.yellow_card ? "bg-amber-400 text-white shadow-lg shadow-amber-100" : "text-slate-300 hover:bg-amber-50 hover:text-amber-500")}
                            onClick={() => updateStat(player.id!, 'yellow_card', !stats.yellow_card)}
                          >
                            <ShieldAlert className="h-5 w-5" />
                          </Button>
                          <Button 
                            size="icon" 
                            variant="ghost" 
                            className={cn("h-9 w-9 rounded-xl transition-all", stats.red_card ? "bg-red-600 text-white shadow-lg shadow-red-100" : "text-slate-300 hover:bg-red-50 hover:text-red-500")}
                            onClick={() => updateStat(player.id!, 'red_card', !stats.red_card)}
                          >
                            <ShieldAlert className="h-5 w-5" />
                          </Button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-dashed">
                        <div className="space-y-2">
                          <Label className="text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5 text-slate-500">
                            <Target className="h-3 w-3 text-primary" /> Goles ⚽
                          </Label>
                          <div className="flex items-center justify-between bg-slate-100 rounded-lg p-1">
                            <Button variant="ghost" size="icon" className="h-7 w-7 rounded-md hover:bg-white" disabled={isWalkover} onClick={() => updateStat(player.id!, 'goals', Math.max(0, (stats.goals || 0) - 1))}><Minus className="h-3 w-3"/></Button>
                            <span className="text-sm font-black w-6 text-center">{stats.goals || 0}</span>
                            <Button variant="ghost" size="icon" className="h-7 w-7 rounded-md hover:bg-white" disabled={isWalkover} onClick={() => updateStat(player.id!, 'goals', (stats.goals || 0) + 1)}><Plus className="h-3 w-3"/></Button>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5 text-slate-500">
                            <Zap className="h-3 w-3 text-amber-500" /> Asist. 🎯
                          </Label>
                          <div className="flex items-center justify-between bg-slate-100 rounded-lg p-1">
                            <Button variant="ghost" size="icon" className="h-7 w-7 rounded-md hover:bg-white" disabled={isWalkover} onClick={() => updateStat(player.id!, 'assists', Math.max(0, (stats.assists || 0) - 1))}><Minus className="h-3 w-3"/></Button>
                            <span className="text-sm font-black w-6 text-center">{stats.assists || 0}</span>
                            <Button variant="ghost" size="icon" className="h-7 w-7 rounded-md hover:bg-white" disabled={isWalkover} onClick={() => updateStat(player.id!, 'assists', (stats.assists || 0) + 1)}><Plus className="h-3 w-3"/></Button>
                          </div>
                        </div>

                        {isGoalie && (
                          <>
                            <div className="space-y-2">
                              <Label className="text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5 text-slate-500">
                                <Hand className="h-3 w-3 text-green-600" /> Atajadas 🧤
                              </Label>
                              <div className="flex items-center justify-between bg-slate-100 rounded-lg p-1">
                                <Button variant="ghost" size="icon" className="h-7 w-7 rounded-md hover:bg-white" disabled={isWalkover} onClick={() => updateStat(player.id!, 'saves', Math.max(0, (stats.saves || 0) - 1))}><Minus className="h-3 w-3"/></Button>
                                <span className="text-sm font-black w-6 text-center">{stats.saves || 0}</span>
                                <Button variant="ghost" size="icon" className="h-7 w-7 rounded-md hover:bg-white" disabled={isWalkover} onClick={() => updateStat(player.id!, 'saves', (stats.saves || 0) + 1)}><Plus className="h-3 w-3"/></Button>
                              </div>
                            </div>
                            <div className="space-y-2">
                              <Label className="text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5 text-slate-500">
                                <XCircle className="h-3 w-3 text-red-500" /> Recib. 🥅
                              </Label>
                              <div className="flex items-center justify-between bg-slate-100 rounded-lg p-1">
                                <Button variant="ghost" size="icon" className="h-7 w-7 rounded-md hover:bg-white" disabled={isWalkover} onClick={() => updateStat(player.id!, 'goals_conceded', Math.max(0, (stats.goals_conceded || 0) - 1))}><Minus className="h-3 w-3"/></Button>
                                <span className="text-sm font-black w-6 text-center">{stats.goals_conceded || 0}</span>
                                <Button variant="ghost" size="icon" className="h-7 w-7 rounded-md hover:bg-white" disabled={isWalkover} onClick={() => updateStat(player.id!, 'goals_conceded', (stats.goals_conceded || 0) + 1)}><Plus className="h-3 w-3"/></Button>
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
              <div className="text-center py-20 bg-white rounded-2xl border-2 border-dashed border-slate-200">
                <Search className="h-10 w-10 text-slate-200 mx-auto mb-3" />
                <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Sin jugadores encontrados</p>
              </div>
            )}
          </div>
        </ScrollArea>

        <DialogFooter className="p-4 border-t bg-card shrink-0 gap-3 sm:gap-0">
          <Button variant="ghost" onClick={onClose} disabled={isSaving} className="w-full sm:w-auto h-12 text-muted-foreground font-bold">Cancelar</Button>
          <Button onClick={handleSave} disabled={isSaving || isLoading || !validation.isValid} className="w-full sm:w-auto h-12 gap-2 bg-primary font-headline shadow-lg text-lg">
            {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
            {isSaving ? "Guardando..." : "Guardar Ficha"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
