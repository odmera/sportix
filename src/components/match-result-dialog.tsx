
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
        const { data: playersData } = await supabase.from('players').select('*').eq('team_id', match.team_id).eq('enabled', true);
        if (playersData) setTeamPlayers(playersData as Player[]);

        const { data: statsData } = await supabase.from('match_player_stats').select('*').eq('match_id', match.id);
        
        setGoalsFor(match.goals_for || 0);
        setGoalsAgainst(match.goals_against || 0);
        setIsWalkover(match.is_walkover || false);

        const initialStats: Record<string, MatchPlayerStats> = {};
        playersData?.forEach((p: any) => {
          const existing = statsData?.find(s => s.player_id === p.id);
          initialStats[p.id] = existing ? { ...existing } : { match_id: match.id, player_id: p.id, attendance_status: 'present', goals: 0, assists: 0, yellow_card: false, red_card: false, saves: 0, goals_conceded: 0 };
        });
        setPlayerStats(initialStats);
      } catch (error) {
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchMatchData();
  }, [isOpen, match, supabase]);

  const totals = useMemo(() => {
    const values = Object.values(playerStats);
    return { goals: values.reduce((acc, curr) => acc + (curr.goals || 0), 0), assists: values.reduce((acc, curr) => acc + (curr.assists || 0), 0) };
  }, [playerStats]);

  const validation = useMemo(() => {
    if (isWalkover) return { isValid: true, message: null };
    if (totals.goals !== goalsFor) {
      const diff = Math.abs(goalsFor - totals.goals);
      return { isValid: false, message: totals.goals < goalsFor ? `Faltan registrar ${diff} gol(es) individuales.` : `Has registrado ${diff} gol(es) de más.` };
    }
    if (totals.assists > goalsFor) return { isValid: false, message: `No puede haber más asistencias (${totals.assists}) que goles (${goalsFor}).` };
    return { isValid: true, message: null };
  }, [totals, goalsFor, isWalkover]);

  const filteredPlayers = useMemo(() => {
    return teamPlayers.filter(p => `${p.first_name} ${p.last_name}`.toLowerCase().includes(searchTerm.toLowerCase())).sort((a, b) => getPositionWeightResults(a.position) - getPositionWeightResults(b.position));
  }, [searchTerm, teamPlayers]);

  const handleSave = async () => {
    if (!match || !validation.isValid) return;
    setIsSaving(true);
    try {
      const statsToSave = Object.values(playerStats).map(s => ({ ...s, match_id: match.id }));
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
                <DialogTitle className="text-2xl font-headline flex items-center gap-2"><Trophy className="h-6 w-6 text-primary" /> Ficha Técnica</DialogTitle>
                <DialogDescription className="text-xs font-bold uppercase tracking-wider mt-1">{match.team_name} vs. {match.rival_name}</DialogDescription>
              </div>
              <div className="flex items-center gap-2 bg-muted/50 p-2 rounded-lg border">
                <Label className="text-[10px] font-black uppercase text-muted-foreground">W.O.</Label>
                <Switch checked={isWalkover} onCheckedChange={(c) => { setIsWalkover(c); if(c){ setGoalsFor(3); setGoalsAgainst(0); } }} />
              </div>
            </div>
            <div className="flex items-center justify-center gap-8 bg-primary/5 p-4 rounded-xl border border-primary/10">
              <div className="flex flex-col items-center gap-2">
                <Label className="text-[10px] font-black uppercase text-primary">Local</Label>
                <Input type="number" value={goalsFor} onChange={(e) => setGoalsFor(Number(e.target.value))} disabled={isWalkover} className="w-20 h-14 text-3xl font-black text-center" />
              </div>
              <div className="text-2xl font-black text-primary/30 italic mt-6">VS</div>
              <div className="flex flex-col items-center gap-2">
                <Label className="text-[10px] font-black uppercase">Rival</Label>
                <Input type="number" value={goalsAgainst} onChange={(e) => setGoalsAgainst(Number(e.target.value))} disabled={isWalkover} className="w-20 h-14 text-3xl font-black text-center" />
              </div>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Buscar por nombre..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10 h-10 text-sm rounded-xl" />
            </div>
            {!validation.isValid && <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] font-bold text-amber-700 animate-in fade-in"><AlertCircle className="h-4 w-4 shrink-0" /><p>{validation.message}</p></div>}
          </div>
        </DialogHeader>
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-3 pb-20">
            {isLoading ? <div className="py-20 text-center"><Loader2 className="animate-spin mx-auto" /></div> : filteredPlayers.map((player) => {
              const stats = playerStats[player.id!] || {};
              const isGoalie = player.position === 'Portero';
              return (
                <div key={player.id} className="bg-card border rounded-2xl p-4 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8"><AvatarImage src={player.photo_url} /><AvatarFallback>{player.first_name[0]}</AvatarFallback></Avatar>
                      <div><p className="font-bold text-xs">{player.first_name} {player.last_name}</p><p className="text-[9px] uppercase opacity-50">{player.position}</p></div>
                    </div>
                    <div className="flex gap-1.5"><Button variant="ghost" size="icon" className={cn("h-8 w-8 rounded-lg", stats.yellow_card && "bg-amber-400 text-white")} onClick={() => updateStat(player.id!, 'yellow_card', !stats.yellow_card)}><ShieldAlert className="h-4 w-4"/></Button><Button variant="ghost" size="icon" className={cn("h-8 w-8 rounded-lg", stats.red_card && "bg-red-600 text-white")} onClick={() => updateStat(player.id!, 'red_card', !stats.red_card)}><ShieldAlert className="h-4 w-4"/></Button></div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-dashed">
                    <StatControl label="⚽ Goles" value={stats.goals || 0} onChange={(v) => updateStat(player.id!, 'goals', v)} disabled={isWalkover} />
                    <StatControl label="🎯 Asist." value={stats.assists || 0} onChange={(v) => updateStat(player.id!, 'assists', v)} disabled={isWalkover} />
                    {isGoalie && <><StatControl label="🧤 Atajadas" value={stats.saves || 0} onChange={(v) => updateStat(player.id!, 'saves', v)} disabled={isWalkover} /><StatControl label="🥅 Recib." value={stats.goals_conceded || 0} onChange={(v) => updateStat(player.id!, 'goals_conceded', v)} disabled={isWalkover} /></>}
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>
        <DialogFooter className="p-4 border-t bg-card shrink-0 gap-3"><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button onClick={handleSave} disabled={isSaving || !validation.isValid} className="flex-1">{isSaving ? <Loader2 className="animate-spin" /> : "Guardar Ficha"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );

  function updateStat(playerId: string, field: keyof MatchPlayerStats, value: any) { setPlayerStats(prev => ({ ...prev, [playerId]: { ...prev[playerId], [field]: value } })); }
}

function StatControl({ label, value, onChange, disabled }: { label: string, value: number, onChange: (v: number) => void, disabled?: boolean }) {
  return (
    <div className="space-y-1">
      <Label className="text-[8px] font-black uppercase opacity-50">{label}</Label>
      <div className="flex items-center justify-between bg-slate-100 rounded-lg p-1">
        <Button variant="ghost" size="icon" className="h-6 w-6" disabled={disabled} onClick={() => onChange(Math.max(0, value - 1))}><Minus className="h-3 w-3"/></Button>
        <span className="text-xs font-black">{value}</span>
        <Button variant="ghost" size="icon" className="h-6 w-6" disabled={disabled} onClick={() => onChange(value + 1)}><Plus className="h-3 w-3"/></Button>
      </div>
    </div>
  );
}
