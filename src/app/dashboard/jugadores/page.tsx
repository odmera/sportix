
"use client"

import { useState, useMemo, useEffect, useCallback, useRef } from 'react'
import { 
  Plus, 
  Search, 
  Users, 
  Activity, 
  FileText,
  ChevronRight,
  Filter,
  Trophy,
  Dumbbell,
  HeartPulse,
  Target,
  Zap,
  Shield,
  Camera,
  Download,
  ExternalLink,
  Edit2,
  Phone,
  Stethoscope,
  Footprints,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Check,
  Save,
  Minus,
  History,
  ShieldAlert,
  Video,
  Trash2,
  PlusCircle,
  Loader2,
  X,
  Hand,
  XCircle,
  Shirt,
  Info
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { useToast } from '@/hooks/use-toast'
import { createClient } from '@/lib/supabase/client'
import { useUserSession } from '@/contexts/user-role-context'
import { Skeleton } from '@/components/ui/skeleton'
import { uploadFile } from '@/lib/supabase/storage'
import type { Player, PlayerPosition, MatchPlayerStats, Match } from '@/lib/types'

const positions: PlayerPosition[] = [
  'Portero',
  'Defensa', 
  'Lateral', 
  'Mediocentro', 
  'Volante Mixto', 
  'Volante Creación', 
  'Extremo', 
  'Delantero'
];

const getPositionLabel = (pos: string) => {
  const labels: Record<string, string> = {
    'Mediocentro': 'Mediocentro (5)',
    'Volante Mixto': 'Volante Mixto (8)',
    'Volante Creación': 'Volante Creación (10)',
  };
  return labels[pos] || pos;
};

const getPositionWeight = (pos?: string): number => {
  if (!pos) return 99;
  if (pos === 'Portero') return 1;
  if (pos === 'Defensa') return 2;
  if (pos === 'Lateral') return 3;
  if (pos === 'Mediocentro') return 4;
  if (pos === 'Volante Mixto') return 5;
  if (pos === 'Volante Creación') return 6;
  if (pos === 'Extremo') return 7;
  if (pos === 'Delantero') return 8;
  return 99;
};

const docTypes = ['Cédula', 'Pasaporte', 'Tarjeta Identidad'];
const playerStatuses = ['Activo', 'Lesionado', 'Suspendido'];
const feet = ['Derecho', 'Zurdo', 'Ambidiestro'];
const shirtSizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

const calculateAge = (birthDate: string | null | undefined) => {
  if (!birthDate) return 'N/A';
  const birth = new Date(birthDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
};

const MOCK_UNIFORMS = Array.from({ length: 30 }, (_, i) => ({
  number: (i + 1).toString().padStart(2, '0'),
  size: shirtSizes[Math.floor(Math.random() * shirtSizes.length)],
  status: Math.random() > 0.8 ? 'Lavandería' : (Math.random() > 0.5 ? 'Asignado' : 'Disponible'),
  assignedTo: Math.random() > 0.5 ? 'Juan Pérez' : null
}));

export default function JugadoresPage() {
  const { toast } = useToast();
  const supabase = createClient();
  const { clubId } = useUserSession();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  
  const [players, setPlayers] = useState<Player[]>([])
  const [teams, setTeams] = useState<{id: string, name: string}[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedTeam, setSelectedTeam] = useState('all')
  
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false)
  const [currentStep, setCurrentStep] = useState(1)
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null)
  const [viewingPlayer, setViewingPlayer] = useState<Player | null>(null)
  
  const [activeTab, setActiveTab] = useState('enabled')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [playerMatches, setPlayerMatches] = useState<(Match & { stats?: MatchPlayerStats })[]>([]);
  const [isLoadingMatches, setIsLoadingMatches] = useState(false);
  const [isStatsDialogOpen, setIsStatsDialogOpen] = useState(false);
  const [activeMatchForStats, setActiveMatchForStats] = useState<{ match: Match, stats: MatchPlayerStats } | null>(null);
  const [isSavingStats, setIsSavingStats] = useState(false);

  const [isEditingCV, setIsEditingCV] = useState(false);
  const [cvData, setCvData] = useState({ bio: "", achievements: "", videos: [] as string[] });
  const [newVideoUrl, setNewVideoUrl] = useState("");
  const [isSavingCV, setIsSavingCV] = useState(false);

  const [formValues, setFormValues] = useState<Partial<Player>>({ status: 'Activo' });

  const fetchData = useCallback(async () => {
    if (!clubId) return;
    setIsLoading(true);
    try {
      const [teamsRes, playersRes] = await Promise.all([
        supabase.from('teams').select('id, name').eq('club_id', clubId),
        supabase.from('players').select('*').eq('club_id', clubId).order('first_name', { ascending: true })
      ]);
      if (teamsRes.data) setTeams(teamsRes.data);
      if (playersRes.data) setPlayers(playersRes.data as Player[]);
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error de carga', description: error.message });
    } finally {
      setIsLoading(false);
    }
  }, [clubId, supabase, toast]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const fetchPlayerMatchHistory = useCallback(async (player: Player) => {
    setIsLoadingMatches(true);
    try {
      const { data: matchesData } = await supabase
        .from('matches')
        .select('*, rival:opponents(name, logo_url)')
        .eq('team_id', player.team_id)
        .eq('status', 'played')
        .order('date', { ascending: false });

      const { data: statsData } = await supabase
        .from('match_player_stats')
        .select('*')
        .eq('player_id', player.id);

      const formatted = (matchesData || []).map((m: any) => ({
        ...m,
        rival_name: m.rival?.name,
        stats: statsData?.find(s => s.match_id === m.id)
      }));
      setPlayerMatches(formatted);
    } catch (error: any) {
      console.error(error);
    } finally {
      setIsLoadingMatches(false);
    }
  }, [supabase]);

  useEffect(() => {
    if (viewingPlayer) {
      setCvData({
        bio: viewingPlayer.cv_bio || "",
        achievements: viewingPlayer.cv_achievements || "",
        videos: viewingPlayer.cv_videos || []
      });
      setIsEditingCV(false);
      fetchPlayerMatchHistory(viewingPlayer);
    }
  }, [viewingPlayer, fetchPlayerMatchHistory]);

  const filteredPlayers = useMemo(() => {
    return players
      .filter(p => {
        const fullName = `${p.first_name} ${p.last_name} ${p.nickname || ''}`.toLowerCase();
        const matchesSearch = fullName.includes(searchTerm.toLowerCase()) || p.doc_num.includes(searchTerm);
        const matchesTeam = selectedTeam === 'all' || p.team_id === selectedTeam;
        const matchesStatus = activeTab === 'enabled' ? p.enabled : !p.enabled;
        return matchesSearch && matchesTeam && matchesStatus;
      })
      .sort((a, b) => getPositionWeight(a.position) - getPositionWeight(b.position));
  }, [players, searchTerm, selectedTeam, activeTab]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormValues(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormValues(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const isStep1Valid = useMemo(() => {
    const v = formValues;
    return !!(v.first_name && v.last_name && v.doc_type && v.doc_num && v.birth_date && v.email && v.team_id && v.position && v.status);
  }, [formValues]);

  const handleSavePlayer = async (e?: React.FormEvent<HTMLFormElement>) => {
    if (e) e.preventDefault();
    if (!clubId || !isStep1Valid) return;
    setIsSubmitting(true);
    try {
      let photo_url = editingPlayer?.photo_url || null;
      if (selectedFile) {
        const fileName = `${clubId}/${Date.now()}-${selectedFile.name}`;
        photo_url = await uploadFile('players', fileName, selectedFile);
      }
      const playerData = { ...formValues, nickname: formValues.nickname || null, shirt_number: formValues.shirt_number ? Number(formValues.shirt_number) : null, height: formValues.height ? Number(formValues.height) : null, weight: formValues.weight ? Number(formValues.weight) : null, club_id: clubId, photo_url, enabled: editingPlayer ? editingPlayer.enabled : true };
      if (editingPlayer) {
        const { data, error } = await supabase.from('players').update(playerData).eq('id', editingPlayer.id).select().single();
        if (error) throw error;
        setPlayers(prev => prev.map(p => p.id === editingPlayer.id ? data as Player : p));
        if (viewingPlayer?.id === editingPlayer.id) setViewingPlayer(data as Player);
      } else {
        const { data, error } = await supabase.from('players').insert(playerData).select().single();
        if (error) throw error;
        setPlayers(prev => [data as Player, ...prev]);
      }
      setIsFormDialogOpen(false);
      resetFormState();
      toast({ title: "Jugador Guardado" });
    } catch (error: any) {
      toast({ variant: 'destructive', title: "Error al guardar", description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetFormState = () => {
    setEditingPlayer(null); setSelectedFile(null); setPreviewUrl(null); setCurrentStep(1); setFormValues({ status: 'Activo' });
  };

  const openEditForm = (player: Player) => {
    setEditingPlayer(player);
    setFormValues({ ...player, team_id: player.team_id });
    setPreviewUrl(player.photo_url || null);
    setIsFormDialogOpen(true);
    setCurrentStep(1);
  };

  const statValidation = useMemo(() => {
    if (!activeMatchForStats) return { isValid: true, message: null };
    const { match, stats } = activeMatchForStats;
    const teamGoals = match.goals_for || 0;
    if (stats.goals > teamGoals) return { isValid: false, message: `El jugador no puede tener más goles (${stats.goals}) que el equipo (${teamGoals}).` };
    if (stats.assists > teamGoals) return { isValid: false, message: `El jugador no puede tener más asistencias (${stats.assists}) que goles del equipo (${teamGoals}).` };
    return { isValid: true, message: null };
  }, [activeMatchForStats]);

  const handleSaveMatchStats = async () => {
    if (!activeMatchForStats || isSavingStats || !statValidation.isValid) return;
    setIsSavingStats(true);
    try {
      const { data, error } = await supabase.from('match_player_stats').upsert(activeMatchForStats.stats, { onConflict: 'match_id, player_id' }).select().single();
      if (error) throw error;
      setPlayerMatches(prev => prev.map(m => m.id === activeMatchForStats.match.id ? { ...m, stats: data as MatchPlayerStats } : m));
      toast({ title: "Estadísticas Actualizadas" });
      setIsStatsDialogOpen(false);
    } catch (error: any) {
      toast({ variant: 'destructive', title: "Error", description: error.message });
    } finally {
      setIsSavingStats(false);
    }
  };

  const handleSaveCV = async () => {
    if (!viewingPlayer || isSavingCV) return;
    setIsSavingCV(true);
    try {
      const { data, error } = await supabase.from('players').update({ cv_bio: cvData.bio, cv_achievements: cvData.achievements, cv_videos: cvData.videos }).eq('id', viewingPlayer.id).select().single();
      if (error) throw error;
      setViewingPlayer(data as Player);
      setPlayers(prev => prev.map(p => p.id === viewingPlayer.id ? data as Player : p));
      toast({ title: "Hoja de Vida Guardada" });
      setIsEditingCV(false);
    } catch (error: any) {
      toast({ variant: 'destructive', title: "Error al guardar CV", description: error.message });
    } finally {
      setIsSavingCV(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Dialog open={isFormDialogOpen} onOpenChange={(open) => { setIsFormDialogOpen(open); if (!open) resetFormState(); }}>
          <DialogTrigger asChild>
            <Button className="font-headline bg-primary text-primary-foreground shadow-lg"><Plus className="mr-2 h-4 w-4" /> Nuevo Jugador</Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[95vh] overflow-y-auto p-0 rounded-3xl">
            <DialogHeader className="p-6 pb-0">
              <div className="flex items-center justify-between mb-4">
                <DialogTitle className="text-2xl font-headline">{editingPlayer ? `Editar: ${editingPlayer.first_name}` : 'Registro de Jugador'}</DialogTitle>
                <DialogDescription className="sr-only">Formulario para registrar o editar datos del jugador</DialogDescription>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4].map((s) => (<div key={s} className={cn("h-2 w-8 rounded-full transition-all", currentStep === s ? "bg-primary w-12" : (currentStep > s ? "bg-primary/40" : "bg-muted"))} />))}
                </div>
              </div>
            </DialogHeader>
            <form ref={formRef} onSubmit={handleSavePlayer} className="space-y-0">
              <div className="p-6 pt-2">
                {currentStep === 1 && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-right-2 duration-300">
                    <div className="flex flex-col md:flex-row gap-6 items-start">
                      <div className="space-y-2 flex flex-col items-center shrink-0">
                        <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Foto Oficial</Label>
                        <div className="h-32 w-32 rounded-full border-2 border-dashed border-primary/20 flex flex-col items-center justify-center cursor-pointer hover:border-primary transition-colors overflow-hidden bg-muted/30 shadow-inner" onClick={() => fileInputRef.current?.click()}>
                          {previewUrl ? <img src={previewUrl} alt="Preview" className="h-full w-full object-cover" /> : <><Camera className="h-8 w-8 text-primary/40 mb-1" /><span className="text-[10px] text-muted-foreground text-center px-2">Subir Foto</span></>}
                        </div>
                        <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
                      </div>
                      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
                        <div className="space-y-2"><Label>Nombres *</Label><Input name="first_name" value={formValues.first_name || ''} onChange={handleInputChange} required /></div>
                        <div className="space-y-2"><Label>Apellidos *</Label><Input name="last_name" value={formValues.last_name || ''} onChange={handleInputChange} required /></div>
                        <div className="space-y-2"><Label>Apodo</Label><Input name="nickname" value={formValues.nickname || ''} onChange={handleInputChange} /></div>
                        <div className="space-y-2"><Label>Dorsal (#)</Label><Input type="number" name="shirt_number" value={formValues.shirt_number || ''} onChange={handleInputChange} /></div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-2"><Label>Doc. *</Label><Select value={formValues.doc_type} onValueChange={(v) => handleSelectChange('doc_type', v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{docTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></div>
                          <div className="space-y-2"><Label>Número *</Label><Input name="doc_num" value={formValues.doc_num || ''} onChange={handleInputChange} required /></div>
                        </div>
                        <div className="space-y-2"><Label>Fecha Nacimiento *</Label><Input name="birth_date" type="date" value={formValues.birth_date || ''} onChange={handleInputChange} required /></div>
                        <div className="space-y-2"><Label>Correo Electrónico *</Label><Input name="email" type="email" value={formValues.email || ''} onChange={handleInputChange} required /></div>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-dashed">
                      <div className="space-y-2"><Label>Equipo *</Label><Select value={formValues.team_id} onValueChange={(v) => handleSelectChange('team_id', v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{teams.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent></Select></div>
                      <div className="space-y-2"><Label>Posición *</Label><Select value={formValues.position} onValueChange={(v) => handleSelectChange('position', v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{positions.map(p => <SelectItem key={p} value={p}>{getPositionLabel(p)}</SelectItem>)}</SelectContent></Select></div>
                      <div className="space-y-2"><Label>Teléfono</Label><Input name="phone" value={formValues.phone || ''} onChange={handleInputChange} /></div>
                      <div className="space-y-2"><Label>Condición *</Label><Select value={formValues.status || 'Activo'} onValueChange={(v) => handleSelectChange('status', v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{playerStatuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></div>
                    </div>
                  </div>
                )}
                {currentStep > 1 && <div className="p-10 text-center opacity-40">Secciones de perfil, uniformes y emergencia...</div>}
              </div>
              <DialogFooter className="p-6 border-t bg-muted/20 flex items-center justify-between">
                <Button type="button" variant="ghost" onClick={() => setIsFormDialogOpen(false)}>Cancelar</Button>
                <div className="flex gap-2">
                  {currentStep > 1 && <Button type="button" variant="outline" onClick={() => setCurrentStep(s => s - 1)}>Anterior</Button>}
                  {currentStep < 4 ? <Button type="button" onClick={() => setCurrentStep(s => s + 1)}>Siguiente</Button> : <Button type="submit" disabled={isSubmitting}>Guardar Jugador</Button>}
                </div>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="pt-6">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-4"><TabsTrigger value="enabled">Plantilla Activa</TabsTrigger><TabsTrigger value="uniforms">Uniformes</TabsTrigger><TabsTrigger value="disabled">Inactivos</TabsTrigger></TabsList>
            <TabsContent value="enabled">
              <Table>
                <TableHeader><TableRow><TableHead>Jugador</TableHead><TableHead>Equipo</TableHead><TableHead>Posición</TableHead><TableHead className="text-right">Acciones</TableHead></TableRow></TableHeader>
                <TableBody>
                  {isLoading ? <TableRow><TableCell colSpan={4} className="py-20 text-center"><Loader2 className="animate-spin mx-auto" /></TableCell></TableRow> : filteredPlayers.map(p => (
                    <TableRow key={p.id}><TableCell><div className="flex items-center gap-3"><Avatar className="h-8 w-8"><AvatarImage src={p.photo_url} /><AvatarFallback>{p.first_name[0]}</AvatarFallback></Avatar><div><p className="font-bold text-xs">{p.first_name} {p.last_name}</p><p className="text-[10px] text-muted-foreground">#{p.shirt_number || '--'}</p></div></div></TableCell><TableCell><Badge variant="secondary" className="text-[10px]">{teams.find(t => t.id === p.team_id)?.name}</Badge></TableCell><TableCell className="text-[10px] uppercase font-bold">{p.position}</TableCell><TableCell className="text-right"><Button variant="ghost" size="sm" onClick={() => { setViewingPlayer(p); setIsProfileOpen(true); }}>Ver Perfil</Button></TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>
            <TabsContent value="uniforms" className="p-8 text-center opacity-40">Módulo de inventario en construcción...</TabsContent>
            <TabsContent value="disabled" className="p-8 text-center opacity-40">No hay jugadores inactivos actualmente.</TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Dialog open={isProfileOpen} onOpenChange={setIsProfileOpen}>
        <DialogContent className="max-w-3xl p-0 overflow-y-auto max-h-[95vh] rounded-[2rem] border-none shadow-2xl">
          <DialogHeader className="sr-only"><DialogTitle>Perfil de Jugador</DialogTitle><DialogDescription>Ficha técnica completa</DialogDescription></DialogHeader>
          {viewingPlayer && (
            <div className="flex flex-col">
              <div className="h-40 bg-primary relative flex items-end p-6 shrink-0">
                <div className="flex items-center gap-6 z-10 w-full">
                  <div className="border-4 border-white rounded-full overflow-hidden shadow-2xl bg-white h-24 w-20 shrink-0">
                    <Avatar className="h-full w-full rounded-none"><AvatarImage src={viewingPlayer.photo_url} className="object-cover" /><AvatarFallback className="text-xl font-bold">{viewingPlayer.first_name[0]}</AvatarFallback></Avatar>
                  </div>
                  <div className="flex-1 text-white">
                    <h2 className="text-2xl font-black uppercase italic leading-none">{viewingPlayer.first_name} {viewingPlayer.last_name}</h2>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant="outline" className="text-white border-white/20 bg-white/5 font-black text-[9px]">#{viewingPlayer.shirt_number || '--'}</Badge>
                      <span className="text-[10px] font-bold opacity-60">|</span>
                      <span className="text-[10px] font-bold uppercase">{teams.find(t => t.id === viewingPlayer.team_id)?.name}</span>
                    </div>
                  </div>
                </div>
                <div className="absolute top-4 right-4"><Button variant="ghost" size="icon" className="h-8 w-8 rounded-full bg-white/10 text-white" onClick={() => setIsProfileOpen(false)}><X className="h-4 w-4" /></Button></div>
              </div>
              <div className="p-6">
                <Tabs defaultValue="general">
                  <TabsList className="w-full justify-start border-b rounded-none bg-transparent h-auto p-0 mb-6 overflow-x-auto">
                    <TabsTrigger value="general" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary pb-2 font-bold text-xs uppercase">Información</TabsTrigger>
                    <TabsTrigger value="cv" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary pb-2 font-bold text-xs uppercase">Hoja de Vida</TabsTrigger>
                    <TabsTrigger value="history" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary pb-2 font-bold text-xs uppercase">Partidos</TabsTrigger>
                  </TabsList>
                  <TabsContent value="general" className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in duration-300">
                    <div className="space-y-4"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1">PERSONALES</h3><div className="text-sm space-y-2"><div className="flex justify-between"><span>Documento</span><span className="font-bold">{viewingPlayer.doc_num}</span></div><div className="flex justify-between"><span>Edad</span><span className="font-bold">{calculateAge(viewingPlayer.birth_date)} años</span></div></div></div>
                    <div className="space-y-4"><h3 className="text-[10px] font-black uppercase text-primary border-b pb-1">FÍSICOS</h3><div className="text-sm space-y-2"><div className="flex justify-between"><span>Pie Hábil</span><span className="font-bold">{viewingPlayer.preferred_foot || 'N/A'}</span></div><div className="flex justify-between"><span>Estatura</span><span className="font-bold">{viewingPlayer.height} cm</span></div></div></div>
                  </TabsContent>
                  <TabsContent value="cv">
                    <div className="flex items-center justify-between border-b pb-2 mb-4">
                      <h3 className="text-[10px] font-black uppercase text-primary">TRAYECTORIA Y PROMOCIÓN</h3>
                      {!isEditingCV && <Button variant="outline" size="sm" onClick={() => setIsEditingCV(true)} className="h-7 text-[10px]">EDITAR CV</Button>}
                    </div>
                    <ScrollArea className="h-[400px]">
                    {isEditingCV ? (
                      <div className="space-y-6 pb-10">
                        <div className="space-y-2"><Label className="text-[10px] font-bold">Recorrido Deportivo</Label><Textarea value={cvData.bio} onChange={(e) => setCvData({...cvData, bio: e.target.value})} placeholder="Clubes anteriores..." /></div>
                        <div className="space-y-2"><Label className="text-[10px] font-bold">Logros</Label><Textarea value={cvData.achievements} onChange={(e) => setCvData({...cvData, achievements: e.target.value})} placeholder="Campeonatos..." /></div>
                        <div className="space-y-2"><Label className="text-[10px] font-bold">Videos (YouTube)</Label><div className="flex gap-2"><Input value={newVideoUrl} onChange={(e) => setNewVideoUrl(e.target.value)} placeholder="Link..." /><Button size="icon" onClick={() => { if(newVideoUrl) { setCvData({...cvData, videos: [...cvData.videos, newVideoUrl]}); setNewVideoUrl(""); } }}><Plus className="h-4 w-4" /></Button></div><div className="space-y-2 mt-2">{cvData.videos.map((v, i) => (<div key={i} className="flex items-center justify-between p-2 bg-muted/30 rounded-lg text-xs"><span>{v}</span><Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => setCvData({...cvData, videos: cvData.videos.filter((_, idx) => idx !== i)}) }><Trash2 className="h-3 w-3" /></Button></div>))}</div></div>
                        <div className="flex gap-2 pt-4 sticky bottom-0 bg-white/95 py-4 border-t"><Button onClick={handleSaveCV} disabled={isSavingCV} className="flex-1 bg-green-600 hover:bg-green-700">{isSavingCV ? <Loader2 className="animate-spin" /> : "Guardar CV"}</Button><Button variant="ghost" onClick={() => setIsEditingCV(false)}>Cancelar</Button></div>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        <div className="p-4 bg-muted/20 rounded-xl"><p className="text-[10px] font-black opacity-40 mb-2">BIOGRAFÍA</p><p className="text-sm whitespace-pre-wrap">{viewingPlayer.cv_bio || "Sin trayectoria registrada."}</p></div>
                        <div className="p-4 bg-amber-50 rounded-xl"><p className="text-[10px] font-black text-amber-600 mb-2">VITRINA</p><p className="text-sm">{viewingPlayer.cv_achievements || "Sin logros registrados."}</p></div>
                        <div className="space-y-2"><p className="text-[10px] font-black opacity-40">MULTIMEDIA</p>{viewingPlayer.cv_videos?.map((v, i) => (<a key={i} href={v} target="_blank" className="flex items-center gap-2 p-3 bg-white border rounded-xl text-xs hover:bg-primary/5"><Video className="h-4 w-4 text-red-500" /> Highlights #{i+1} <ExternalLink className="h-3 w-3 ml-auto opacity-40" /></a>))}</div>
                      </div>
                    )}
                    </ScrollArea>
                  </TabsContent>
                  <TabsContent value="history" className="space-y-3 animate-in fade-in duration-300">
                    {playerMatches.length > 0 ? playerMatches.map(m => (
                      <div key={m.id} onClick={() => { setActiveMatchForStats({ match: m, stats: m.stats || { match_id: m.id, player_id: viewingPlayer.id, goals: 0, assists: 0, yellow_card: false, red_card: false } }); setIsStatsDialogOpen(true); }} className="flex items-center justify-between p-4 bg-white border rounded-2xl cursor-pointer hover:shadow-md transition-all">
                        <div className="flex flex-col"><span className="text-[10px] font-bold text-muted-foreground uppercase">{m.date ? format(new Date(m.date), "dd MMM") : 'TBD'}</span><span className="font-bold text-xs uppercase">vs. {m.rival_name}</span></div>
                        <div className="flex gap-2">{m.stats ? <><Badge variant="secondary" className="text-[8px] bg-primary/5 text-primary">{m.stats.goals} G</Badge><Badge variant="secondary" className="text-[8px] bg-amber-50 text-amber-600">{m.stats.assists} A</Badge></> : <span className="text-[9px] italic opacity-40">Sin stats</span>}<ChevronRight className="h-4 w-4 opacity-20" /></div>
                      </div>
                    )) : <div className="py-10 text-center opacity-30 text-xs font-bold uppercase">Sin historial registrado</div>}
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={isStatsDialogOpen} onOpenChange={setIsStatsDialogOpen}>
        <DialogContent className="sm:max-w-md p-0 overflow-hidden rounded-[2rem]">
           <DialogHeader className="p-6 bg-muted/20 border-b">
              <DialogTitle className="text-xl font-headline flex items-center gap-2"><Trophy className="h-5 w-5 text-primary" /> Desempeño Individual</DialogTitle>
              <DialogDescription className="text-xs font-bold uppercase">{activeMatchForStats?.match.rival_name} • {activeMatchForStats?.match.date ? format(new Date(activeMatchForStats.match.date), 'dd/MM/yyyy') : '--'}</DialogDescription>
           </DialogHeader>
           {activeMatchForStats && (
             <div className="p-6 space-y-6">
                <div className="grid grid-cols-2 gap-6">
                   <div className="space-y-2"><Label className="text-[10px] font-black uppercase flex items-center gap-2"><Target className="h-3 w-3 text-primary" /> Goles</Label><div className="flex items-center justify-between bg-slate-100 rounded-xl p-1.5 border"><Button variant="ghost" size="icon" onClick={() => updateActiveStat('goals', Math.max(0, activeMatchForStats.stats.goals - 1))}><Minus className="h-4 w-4" /></Button><span className="text-lg font-black">{activeMatchForStats.stats.goals}</span><Button variant="ghost" size="icon" onClick={() => updateActiveStat('goals', activeMatchForStats.stats.goals + 1)}><Plus className="h-4 w-4" /></Button></div></div>
                   <div className="space-y-2"><Label className="text-[10px] font-black uppercase flex items-center gap-2"><Zap className="h-3 w-3 text-amber-500" /> Asistencias</Label><div className="flex items-center justify-between bg-slate-100 rounded-xl p-1.5 border"><Button variant="ghost" size="icon" onClick={() => updateActiveStat('assists', Math.max(0, activeMatchForStats.stats.assists - 1))}><Minus className="h-4 w-4" /></Button><span className="text-lg font-black">{activeMatchForStats.stats.assists}</span><Button variant="ghost" size="icon" onClick={() => updateActiveStat('assists', activeMatchForStats.stats.assists + 1)}><Plus className="h-4 w-4" /></Button></div></div>
                </div>
                {!statValidation.isValid && <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] font-bold text-amber-700 animate-in fade-in"><AlertCircle className="h-4 w-4 shrink-0" /><p>{statValidation.message}</p></div>}
                <div className="grid grid-cols-2 gap-4"><Button variant="outline" className={cn("h-12 rounded-xl font-bold", activeMatchForStats.stats.yellow_card && "bg-amber-400 text-white")} onClick={() => updateActiveStat('yellow_card', !activeMatchForStats.stats.yellow_card)}>Amarilla</Button><Button variant="outline" className={cn("h-12 rounded-xl font-bold", activeMatchForStats.stats.red_card && "bg-red-600 text-white")} onClick={() => updateActiveStat('red_card', !activeMatchForStats.stats.red_card)}>Roja</Button></div>
             </div>
           )}
           <DialogFooter className="p-6 bg-muted/20 border-t gap-3 sm:gap-0"><Button variant="ghost" onClick={() => setIsStatsDialogOpen(false)}>Cancelar</Button><Button onClick={handleSaveMatchStats} disabled={isSavingStats || !statValidation.isValid} className="bg-primary">{isSavingStats ? <Loader2 className="h-5 w-5 animate-spin" /> : "Guardar Ficha"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );

  function updateActiveStat(field: keyof MatchPlayerStats, value: any) {
    if (!activeMatchForStats) return;
    setActiveMatchForStats({ ...activeMatchForStats, stats: { ...activeMatchForStats.stats, [field]: value } });
  }
}
