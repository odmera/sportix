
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
import { ComingSoonOverlay } from '@/components/coming-soon-overlay'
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

// --- MOCK INVENTARIO DE UNIFORMES ---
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

  // --- HISTORIAL DE PARTIDOS STATE ---
  const [playerMatches, setPlayerMatches] = useState<(Match & { stats?: MatchPlayerStats })[]>([]);
  const [isLoadingMatches, setIsLoadingMatches] = useState(false);
  const [isStatsDialogOpen, setIsStatsDialogOpen] = useState(false);
  const [activeMatchForStats, setActiveMatchForStats] = useState<{ match: Match, stats: MatchPlayerStats } | null>(null);
  const [isSavingStats, setIsSavingStats] = useState(false);

  // --- HOJA DE VIDA STATE ---
  const [isEditingCV, setIsEditingCV] = useState(false);
  const [cvData, setCvData] = useState({
    bio: "",
    achievements: "",
    videos: [] as string[]
  });
  const [newVideoUrl, setNewVideoUrl] = useState("");
  const [isSavingCV, setIsSavingCV] = useState(false);

  const [formValues, setFormValues] = useState<Partial<Player>>({
    status: 'Activo'
  });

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
      if (playersRes.error) throw playersRes.error;
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error de carga', description: error.message });
    } finally {
      setIsLoading(false);
    }
  }, [clubId, supabase, toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const fetchPlayerMatchHistory = useCallback(async (player: Player) => {
    setIsLoadingMatches(true);
    try {
      const { data: matchesData, error: matchesError } = await supabase
        .from('matches')
        .select('*, rival:opponents(name, logo_url)')
        .eq('team_id', player.team_id)
        .eq('status', 'played')
        .order('date', { ascending: false });

      if (matchesError) throw matchesError;

      const { data: statsData, error: statsError } = await supabase
        .from('match_player_stats')
        .select('*')
        .eq('player_id', player.id);

      if (statsError) throw statsError;

      const formatted = (matchesData || []).map((m: any) => ({
        ...m,
        rival_name: m.rival?.name,
        stats: statsData?.find(s => s.match_id === m.id)
      }));

      setPlayerMatches(formatted);
    } catch (error: any) {
      console.error("Error fetching match history:", error);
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
    return !!(
      v.first_name && 
      v.last_name && 
      v.doc_type && 
      v.doc_num && 
      v.birth_date && 
      v.email && 
      v.team_id && 
      v.position && 
      v.status
    );
  }, [formValues]);

  const handleSavePlayer = async (e?: React.FormEvent<HTMLFormElement>) => {
    if (e) e.preventDefault();
    if (!clubId) return;
    
    if (!isStep1Valid) {
      toast({ 
        variant: 'destructive', 
        title: "Datos incompletos", 
        description: "Completa los campos obligatorios del Paso 1." 
      });
      setCurrentStep(1);
      return;
    }

    setIsSubmitting(true);
    
    try {
      let photo_url = editingPlayer?.photo_url || null;
      
      if (selectedFile) {
        const fileName = `${clubId}/${Date.now()}-${selectedFile.name}`;
        photo_url = await uploadFile('players', fileName, selectedFile);
      }

      const playerData = {
        ...formValues,
        nickname: formValues.nickname || null,
        shirt_number: formValues.shirt_number ? Number(formValues.shirt_number) : null,
        height: formValues.height ? Number(formValues.height) : null,
        weight: formValues.weight ? Number(formValues.weight) : null,
        club_id: clubId,
        photo_url: photo_url,
        enabled: editingPlayer ? editingPlayer.enabled : true
      };

      if (editingPlayer) {
        const { data, error } = await supabase
          .from('players')
          .update(playerData)
          .eq('id', editingPlayer.id)
          .select()
          .single();

        if (error) throw error;
        setPlayers(prev => prev.map(p => p.id === editingPlayer.id ? data as Player : p));
        toast({ title: "Jugador Actualizado" });
        
        if (viewingPlayer?.id === editingPlayer.id) {
          setViewingPlayer(data as Player);
        }
      } else {
        const { data, error } = await supabase
          .from('players')
          .insert(playerData)
          .select()
          .single();

        if (error) throw error;
        setPlayers(prev => [data as Player, ...prev]);
        toast({ title: "Jugador Registrado" });
      }

      setIsFormDialogOpen(false);
      resetFormState();
    } catch (error: any) {
      toast({ variant: 'destructive', title: "Error al guardar", description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetFormState = () => {
    setEditingPlayer(null);
    setSelectedFile(null);
    setPreviewUrl(null);
    setCurrentStep(1);
    setFormValues({ status: 'Activo' });
  };

  const togglePlayerStatus = async (player: Player) => {
    const newEnabled = !player.enabled;
    const { error } = await supabase
      .from('players')
      .update({ enabled: newEnabled })
      .eq('id', player.id);

    if (error) {
      toast({ variant: 'destructive', title: "Error" });
    } else {
      setPlayers(players.map(p => p.id === player.id ? { ...p, enabled: newEnabled } : p));
      toast({ title: "Estado Actualizado" });
    }
  };

  const openEditForm = (player: Player) => {
    setEditingPlayer(player);
    setFormValues({
      first_name: player.first_name,
      last_name: player.last_name,
      nickname: player.nickname,
      doc_type: player.doc_type,
      doc_num: player.doc_num,
      birth_date: player.birth_date,
      email: player.email,
      phone: player.phone,
      team_id: player.team_id,
      position: player.position,
      status: player.status,
      shirt_number: player.shirt_number,
      preferred_foot: player.preferred_foot,
      position_secondary: player.position_secondary,
      height: player.height,
      weight: player.weight,
      blood_type: player.blood_type,
      health_provider: player.health_provider,
      medical_notes: player.medical_notes,
      emergency_contact_name: player.emergency_contact_name,
      emergency_contact_phone: player.emergency_contact_phone
    });
    setPreviewUrl(player.photo_url || null);
    setIsFormDialogOpen(true);
    setCurrentStep(1);
  };

  const nextStep = () => {
    if (currentStep === 1 && !isStep1Valid) {
      toast({ variant: 'destructive', title: "Campos faltantes" });
      return;
    }
    setCurrentStep(prev => Math.min(prev + 1, 4));
  }
  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));

  const addVideo = () => {
    if (newVideoUrl) {
      setCvData(prev => ({ ...prev, videos: [...prev.videos, newVideoUrl] }));
      setNewVideoUrl("");
    }
  };

  const removeVideo = (index: number) => {
    setCvData(prev => ({ ...prev, videos: prev.videos.filter((_, i) => i !== index) }));
  };

  const handleSaveCV = async () => {
    if (!viewingPlayer) return;
    setIsSavingCV(true);
    try {
      const { data, error } = await supabase
        .from('players')
        .update({
          cv_bio: cvData.bio,
          cv_achievements: cvData.achievements,
          cv_videos: cvData.videos
        })
        .eq('id', viewingPlayer.id)
        .select()
        .single();

      if (error) throw error;

      setViewingPlayer(data as Player);
      setPlayers(prev => prev.map(p => p.id === viewingPlayer.id ? data as Player : p));
      toast({ title: "Hoja de Vida Actualizada" });
      setIsEditingCV(false);
    } catch (error: any) {
      toast({ variant: 'destructive', title: "Error al guardar CV", description: error.message });
    } finally {
      setIsSavingCV(false);
    }
  };

  const openStatsEdit = (match: Match, stats?: MatchPlayerStats) => {
    const initialStats = stats || {
      match_id: match.id,
      player_id: viewingPlayer!.id,
      attendance_status: 'present',
      goals: 0,
      assists: 0,
      yellow_card: false,
      red_card: false,
      saves: 0,
      goals_conceded: 0
    };
    setActiveMatchForStats({ match, stats: initialStats });
    setIsStatsDialogOpen(true);
  };

  const statValidation = useMemo(() => {
    if (!activeMatchForStats) return { isValid: true, message: null };
    const { match, stats } = activeMatchForStats;
    const teamGoals = match.goals_for || 0;

    if (stats.goals > teamGoals) {
      return { 
        isValid: false, 
        message: `El jugador no puede tener más goles (${stats.goals}) que el equipo (${teamGoals}).` 
      };
    }

    if (stats.assists > teamGoals) {
      return { 
        isValid: false, 
        message: `El jugador no puede tener más asistencias (${stats.assists}) que goles del equipo (${teamGoals}).` 
      };
    }

    return { isValid: true, message: null };
  }, [activeMatchForStats]);

  const handleSaveMatchStats = async () => {
    if (!activeMatchForStats || isSavingStats || !statValidation.isValid) return;
    setIsSavingStats(true);
    try {
      const { data, error } = await supabase
        .from('match_player_stats')
        .upsert(activeMatchForStats.stats, { onConflict: 'match_id, player_id' })
        .select()
        .single();

      if (error) throw error;

      setPlayerMatches(prev => prev.map(m => m.id === activeMatchForStats.match.id ? { ...m, stats: data as MatchPlayerStats } : m));
      toast({ title: "Estadísticas Guardadas" });
      setIsStatsDialogOpen(false);
    } catch (error: any) {
      toast({ variant: 'destructive', title: "Error al guardar", description: error.message });
    } finally {
      setIsSavingStats(false);
    }
  };

  const updateActiveStat = (field: keyof MatchPlayerStats, value: any) => {
    if (!activeMatchForStats) return;
    setActiveMatchForStats({
      ...activeMatchForStats,
      stats: { ...activeMatchForStats.stats, [field]: value }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Dialog open={isFormDialogOpen} onOpenChange={(open) => {
          setIsFormDialogOpen(open);
          if (!open) resetFormState();
        }}>
          <DialogTrigger asChild>
            <Button className="font-headline bg-primary text-primary-foreground shadow-lg">
              <Plus className="mr-2 h-4 w-4" /> Nuevo Jugador
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[95vh] overflow-y-auto p-0 rounded-3xl">
            <DialogHeader className="p-6 pb-0">
              <div className="flex items-center justify-between mb-4">
                <DialogTitle className="text-2xl font-headline">
                  {editingPlayer ? `Editar: ${editingPlayer.first_name}` : 'Registro de Jugador'}
                </DialogTitle>
                <DialogDescription className="sr-only">Formulario para registrar o editar datos del jugador</DialogDescription>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4].map((s) => (
                    <div key={s} className={cn("h-2 w-8 rounded-full transition-all", currentStep === s ? "bg-primary w-12" : (currentStep > s ? "bg-primary/40" : "bg-muted"))} />
                  ))}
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
                        <div 
                          className="h-32 w-32 rounded-full border-2 border-dashed border-primary/20 flex flex-col items-center justify-center cursor-pointer hover:border-primary transition-colors overflow-hidden bg-muted/30 shadow-inner"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          {previewUrl ? (
                            <img src={previewUrl} alt="Preview" className="h-full w-full object-cover" />
                          ) : (
                            <>
                              <Camera className="h-8 w-8 text-primary/40 mb-1" />
                              <span className="text-[10px] text-muted-foreground text-center px-2">Subir Foto</span>
                            </>
                          )}
                        </div>
                        <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
                      </div>

                      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
                        <div className="space-y-2">
                          <Label className="flex gap-1">Nombres <span className="text-destructive">*</span></Label>
                          <Input name="first_name" value={formValues.first_name || ''} onChange={handleInputChange} required placeholder="Juan" />
                        </div>
                        <div className="space-y-2">
                          <Label className="flex gap-1">Apellidos <span className="text-destructive">*</span></Label>
                          <Input name="last_name" value={formValues.last_name || ''} onChange={handleInputChange} required placeholder="Rodríguez" />
                        </div>
                        <div className="space-y-2">
                          <Label>Apodo / Seudónimo</Label>
                          <Input name="nickname" value={formValues.nickname || ''} onChange={handleInputChange} placeholder="Ej: El Toro" />
                        </div>
                        <div className="space-y-2">
                          <Label>Dorsal (#) <span className="text-[10px] text-muted-foreground ml-1">(Opcional)</span></Label>
                          <Input type="number" name="shirt_number" value={formValues.shirt_number || ''} onChange={handleInputChange} placeholder="10" />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-2">
                            <Label className="flex gap-1">Doc. <span className="text-destructive">*</span></Label>
                            <Select name="doc_type" value={formValues.doc_type} onValueChange={(v) => handleSelectChange('doc_type', v)} required>
                              <SelectTrigger><SelectValue placeholder="Tipo" /></SelectTrigger>
                              <SelectContent>{docTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label className="flex gap-1">Número <span className="text-destructive">*</span></Label>
                            <Input name="doc_num" value={formValues.doc_num || ''} onChange={handleInputChange} required placeholder="1234..." />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label className="flex gap-1">Fecha Nacimiento <span className="text-destructive">*</span></Label>
                          <Input name="birth_date" type="date" value={formValues.birth_date || ''} onChange={handleInputChange} required />
                        </div>
                        <div className="space-y-2">
                          <Label className="flex gap-1">Correo Electrónico <span className="text-destructive">*</span></Label>
                          <Input name="email" type="email" value={formValues.email || ''} onChange={handleInputChange} required placeholder="juan@ejemplo.com" />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-dashed">
                      <div className="space-y-2">
                        <Label className="flex gap-1">Equipo / Categoría <span className="text-destructive">*</span></Label>
                        <Select name="team_id" value={formValues.team_id} onValueChange={(v) => handleSelectChange('team_id', v)} required>
                          <SelectTrigger><SelectValue placeholder="Elegir equipo" /></SelectTrigger>
                          <SelectContent>{teams.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label className="flex gap-1">Posición Natural <span className="text-destructive">*</span></Label>
                        <Select name="position" value={formValues.position} onValueChange={(v) => handleSelectChange('position', v)} required>
                          <SelectTrigger><SelectValue placeholder="Elegir posición" /></SelectTrigger>
                          <SelectContent>{positions.map(p => <SelectItem key={p} value={p}>{getPositionLabel(p)}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Teléfono del Jugador</Label>
                        <Input name="phone" value={formValues.phone || ''} onChange={handleInputChange} placeholder="300 123 4567" />
                      </div>
                      <div className="space-y-2">
                        <Label className="flex gap-1">Condición Actual <span className="text-destructive">*</span></Label>
                        <Select name="status" value={formValues.status || 'Activo'} onValueChange={(v) => handleSelectChange('status', v)} required>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>{playerStatuses.map(status => <SelectItem key={status} value={status}>{status}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                )}

                {currentStep === 2 && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-right-2 duration-300">
                    <h3 className="text-sm font-bold flex items-center gap-2 text-primary uppercase tracking-widest"><Dumbbell className="h-4 w-4" /> Perfil Físico y Salud</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="space-y-2">
                        <Label>Estatura (cm)</Label>
                        <Input type="number" name="height" value={formValues.height || ''} onChange={handleInputChange} placeholder="175" />
                      </div>
                      <div className="space-y-2">
                        <Label>Peso (kg)</Label>
                        <Input type="number" name="weight" value={formValues.weight || ''} onChange={handleInputChange} placeholder="70" />
                      </div>
                      <div className="space-y-2">
                        <Label>RH / Sangre</Label>
                        <Select name="blood_type" value={formValues.blood_type || undefined} onValueChange={(v) => handleSelectChange('blood_type', v)}>
                          <SelectTrigger><SelectValue placeholder="Tipo" /></SelectTrigger>
                          <SelectContent>{['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(rh => (<SelectItem key={rh} value={rh}>{rh}</SelectItem>))}</SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>EPS / Seguro</Label>
                        <Input name="health_provider" value={formValues.health_provider || ''} onChange={handleInputChange} placeholder="Ej: Sura" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Observaciones Médicas / Alergias</Label>
                      <Textarea name="medical_notes" value={formValues.medical_notes || ''} onChange={handleInputChange} placeholder="Ej: Alérgico a la Penicilina..." rows={4} />
                    </div>
                  </div>
                )}

                {currentStep === 3 && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-right-2 duration-300">
                    <h3 className="text-sm font-bold flex items-center gap-2 text-primary uppercase tracking-widest"><Trophy className="h-4 w-4" /> Detalles Deportivos</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label>Pie Hábil</Label>
                          <Select name="preferred_foot" value={formValues.preferred_foot || undefined} onValueChange={(v) => handleSelectChange('preferred_foot', v)}>
                            <SelectTrigger><SelectValue placeholder="Elegir" /></SelectTrigger>
                            <SelectContent>{feet.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label>Posición Secundaria</Label>
                          <Select name="position_secondary" value={formValues.position_secondary || 'none'} onValueChange={(v) => handleSelectChange('position_secondary', v)}>
                            <SelectTrigger><SelectValue placeholder="Opcional" /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">Ninguna</SelectItem>
                              {positions.map(p => <SelectItem key={`sec-${p}`} value={p}>{getPositionLabel(p)}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="space-y-4 p-4 rounded-xl border bg-muted/20">
                        <h4 className="text-xs font-black uppercase text-primary tracking-widest flex items-center gap-2"><Shirt className="h-3.5 w-3.5" /> Uniforme</h4>
                        <div className="grid grid-cols-2 gap-4">
                           <div className="space-y-2">
                              <Label className="text-[10px] font-bold">Talla Camiseta</Label>
                              <Select name="shirt_size" onValueChange={(v) => handleSelectChange('shirt_size', v)}>
                                <SelectTrigger className="h-9"><SelectValue placeholder="Talla" /></SelectTrigger>
                                <SelectContent>{shirtSizes.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                              </Select>
                           </div>
                           <div className="space-y-2">
                              <Label className="text-[10px] font-bold">Talla Pantaloneta</Label>
                              <Select name="short_size" onValueChange={(v) => handleSelectChange('short_size', v)}>
                                <SelectTrigger className="h-9"><SelectValue placeholder="Talla" /></SelectTrigger>
                                <SelectContent>{shirtSizes.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                              </Select>
                           </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {currentStep === 4 && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-right-2 duration-300">
                    <h3 className="text-sm font-bold flex items-center gap-2 text-primary uppercase tracking-widest"><HeartPulse className="h-4 w-4" /> Contacto y Emergencia</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Nombre Contacto Emergencia</Label>
                        <Input name="emergency_contact_name" value={formValues.emergency_contact_name || ''} onChange={handleInputChange} placeholder="Ej: María (Madre)" />
                      </div>
                      <div className="space-y-2">
                        <Label>Teléfono Emergencia</Label>
                        <Input name="emergency_contact_phone" value={formValues.emergency_contact_phone || ''} onChange={handleInputChange} placeholder="300 987 6543" />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <DialogFooter className="p-6 border-t bg-muted/20 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex gap-2 w-full sm:w-auto">
                  <Button type="button" variant="ghost" onClick={() => setIsFormDialogOpen(false)}>Cancelar</Button>
                  {currentStep > 1 && (<Button type="button" variant="outline" onClick={prevStep} className="gap-2"><ArrowLeft className="h-4 w-4" /> Anterior</Button>)}
                </div>
                <div className="flex gap-2 w-full sm:w-auto justify-end">
                  <Button type="button" onClick={() => handleSavePlayer()} disabled={!isStep1Valid || isSubmitting} variant={isStep1Valid ? "default" : "outline"} className={cn("gap-2 min-w-[140px]", isStep1Valid && "bg-green-600 hover:bg-green-700 text-white border-green-600 shadow-md")}>
                    {isSubmitting ? 'Guardando...' : (<>{currentStep === 4 ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}{currentStep === 4 ? 'Finalizar' : 'Guardar Ahora'}</>)}
                  </Button>
                  {currentStep < 4 && (<Button type="button" onClick={nextStep} className="gap-2 min-w-[120px] bg-primary">Siguiente <ArrowRight className="h-4 w-4" /></Button>)}
                </div>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader className="pb-3 border-b mb-4">
          <div className="flex flex-col md:flex-row gap-4 items-center">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Buscar jugador o documento..." className="pl-8 bg-white" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
            <div className="w-full md:w-64">
              <Select value={selectedTeam} onValueChange={setSelectedTeam}>
                <SelectTrigger className="bg-white"><Filter className="mr-2 h-4 w-4 text-muted-foreground" /><SelectValue placeholder="Todos los equipos" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los equipos</SelectItem>
                  {teams.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="mb-4">
              <TabsTrigger value="enabled">Plantilla Activa</TabsTrigger>
              <TabsTrigger value="uniforms">Inventario Uniformes</TabsTrigger>
              <TabsTrigger value="disabled">Inactivos</TabsTrigger>
            </TabsList>
            
            <TabsContent value="enabled" className="mt-0">
              <div className="rounded-md border bg-white overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead>Jugador</TableHead>
                      <TableHead className="text-center">#</TableHead>
                      <TableHead>Edad</TableHead>
                      <TableHead>Equipo</TableHead>
                      <TableHead>Posición</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="text-center">Habilitado</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (<TableRow><TableCell colSpan={8} className="text-center py-10"><Skeleton className="h-20 w-full" /></TableCell></TableRow>) : filteredPlayers.length === 0 ? (<TableRow><TableCell colSpan={8} className="text-center py-10 text-muted-foreground">No hay jugadores que coincidan.</TableCell></TableRow>) : (
                      filteredPlayers.map(player => (
                        <TableRow key={player.id} className="hover:bg-muted/30">
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar className="h-10 w-10 border shadow-sm"><AvatarImage src={player.photo_url} alt={player.first_name} className="object-cover" /><AvatarFallback className="bg-primary/10 text-primary font-bold">{player.first_name[0]}{player.last_name[0]}</AvatarFallback></Avatar>
                              <div className="flex flex-col">
                                <span className="font-bold text-sm">{player.first_name} {player.last_name}{player.nickname && <span className="ml-1 text-primary italic text-[10px]">[{player.nickname}]</span>}</span>
                                <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">{getPositionLabel(player.position)}</span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-center font-black text-slate-400">{player.shirt_number ? <Badge variant="outline" className="font-black text-xs h-6 min-w-[24px] justify-center">{player.shirt_number}</Badge> : '--'}</TableCell>
                          <TableCell className="font-black text-primary">{calculateAge(player.birth_date)}</TableCell>
                          <TableCell><Badge variant="secondary" className="font-normal text-[10px]">{teams.find(t => t.id === player.team_id)?.name || 'Sin equipo'}</Badge></TableCell>
                          <TableCell className="text-xs uppercase">{getPositionLabel(player.position)}</TableCell>
                          <TableCell><Badge className={cn("text-[10px] font-bold uppercase", player.status === 'Activo' ? 'bg-green-600' : 'bg-amber-500')}>{player.status}</Badge></TableCell>
                          <TableCell className="text-center"><Switch checked={player.enabled} onCheckedChange={() => togglePlayerStatus(player)} /></TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditForm(player)}><Edit2 className="h-3.5 w-3.5" /></Button>
                              <Button variant="ghost" size="sm" onClick={() => { setViewingPlayer(player); setIsProfileOpen(true); }}>Ver Ficha <ChevronRight className="h-3 w-3" /></Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="uniforms" className="mt-0">
               <div className="space-y-6">
                  <div className="flex items-center justify-between">
                     <div>
                        <h3 className="text-lg font-headline flex items-center gap-2"><Shirt className="h-5 w-5 text-primary" /> Malla de Dorsales</h3>
                        <p className="text-xs text-muted-foreground">Gestión de disponibilidad y estado de prendas del club.</p>
                     </div>
                     <Button variant="outline" size="sm" className="gap-2"><Plus className="h-3 w-3" /> Registrar Prenda</Button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 md:grid-cols-8 lg:grid-cols-10 gap-3">
                     {MOCK_UNIFORMS.map((uni) => (
                        <Card key={uni.number} className={cn(
                          "relative group cursor-pointer hover:shadow-md transition-all overflow-hidden",
                          uni.status === 'Disponible' ? "bg-white" : (uni.status === 'Lavandería' ? "bg-blue-50 border-blue-100" : "bg-muted/30 opacity-70")
                        )}>
                           <CardContent className="p-3 flex flex-col items-center justify-center">
                              <span className={cn(
                                "text-2xl font-black italic",
                                uni.status === 'Disponible' ? "text-slate-900" : "text-slate-400"
                              )}>{uni.number}</span>
                              <Badge variant="outline" className="text-[7px] h-4 px-1 mt-1 font-bold">{uni.size}</Badge>
                              
                              <div className="absolute top-1 right-1">
                                 {uni.status === 'Lavandería' && <div className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" />}
                                 {uni.status === 'Asignado' && <div className="h-1.5 w-1.5 rounded-full bg-green-500" />}
                              </div>

                              <div className="opacity-0 group-hover:opacity-100 absolute inset-0 bg-primary/95 flex flex-col items-center justify-center transition-opacity">
                                 <p className="text-[8px] font-black text-white uppercase">{uni.status}</p>
                                 {uni.assignedTo && <p className="text-[7px] text-white/70 truncate w-full text-center px-1">{uni.assignedTo}</p>}
                                 <Button variant="ghost" size="icon" className="h-5 w-5 text-white mt-1"><Edit2 className="h-2.5 w-2.5" /></Button>
                              </div>
                           </CardContent>
                        </Card>
                     ))}
                  </div>

                  <div className="p-4 bg-muted/20 border rounded-xl flex flex-wrap gap-6 items-center justify-center text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                     <div className="flex items-center gap-2"><div className="h-3 w-3 rounded bg-white border" /> Disponible</div>
                     <div className="flex items-center gap-2"><div className="h-3 w-3 rounded bg-muted/30 border opacity-70" /> Asignado</div>
                     <div className="flex items-center gap-2"><div className="h-3 w-3 rounded bg-blue-500" /> Lavandería</div>
                     <div className="flex items-center gap-2"><XCircle className="h-3 w-3 text-destructive" /> Extraviado</div>
                  </div>
               </div>
            </TabsContent>

            <TabsContent value="disabled" className="mt-0">
               <div className="rounded-md border bg-white text-center py-10 text-muted-foreground">Área de jugadores inactivos.</div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Dialog open={isProfileOpen} onOpenChange={setIsProfileOpen}>
        <DialogContent className="max-w-3xl p-0 overflow-y-auto max-h-[90vh] rounded-[2rem] border-none shadow-2xl">
          <DialogHeader className="sr-only">
            <DialogTitle>Perfil de {viewingPlayer?.first_name}</DialogTitle>
            <DialogDescription>Detalles técnicos y profesionales del jugador</DialogDescription>
          </DialogHeader>
          
          {viewingPlayer && (
            <div className="flex flex-col">
              <div className="h-44 bg-primary relative flex items-end p-8 shrink-0">
                <div className="flex items-center gap-6 z-10 w-full">
                  <div className="border-4 border-white rounded-full overflow-hidden shadow-2xl bg-white h-28 w-24 shrink-0">
                    <Avatar className="h-full w-full rounded-none">
                      <AvatarImage src={viewingPlayer.photo_url} className="object-cover" />
                      <AvatarFallback className="bg-muted text-primary text-2xl font-bold rounded-none">{viewingPlayer.first_name[0]}{viewingPlayer.last_name[0]}</AvatarFallback>
                    </Avatar>
                  </div>
                  <div className="flex-1 text-white">
                    <div className="flex items-center gap-3">
                      <h2 className="text-3xl font-black font-headline tracking-tighter uppercase italic leading-none">{viewingPlayer.first_name} {viewingPlayer.last_name}</h2>
                      <Badge className="bg-white/20 text-white border-white/30 backdrop-blur-md text-sm font-black py-0.5 px-2">#{viewingPlayer.shirt_number || '--'}</Badge>
                    </div>
                    {viewingPlayer.nickname && <p className="text-primary-foreground/80 font-bold italic text-lg leading-tight mt-1 opacity-90">"{viewingPlayer.nickname}"</p>}
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant="outline" className="text-white border-white/20 bg-white/5 font-black h-5 text-[9px]">{getPositionLabel(viewingPlayer.position)}</Badge>
                      <span className="text-[10px] font-bold opacity-60">|</span>
                      <span className="text-[10px] font-bold uppercase tracking-widest">{teams.find(t => t.id === viewingPlayer.team_id)?.name}</span>
                    </div>
                  </div>
                </div>
                <div className="absolute top-4 right-4">
                  <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full bg-white/10 text-white hover:bg-white/20 border-none" onClick={() => setIsProfileOpen(false)}><X className="h-5 w-5" /></Button>
                </div>
                <div className="absolute bottom-6 right-8 flex gap-2">
                  <Button variant="secondary" size="sm" className="h-8 gap-2 bg-white text-primary hover:bg-slate-100 font-bold rounded-full px-4 shadow-lg" onClick={() => openEditForm(viewingPlayer)}><Edit2 className="h-3.5 w-3.5" /> Editar</Button>
                </div>
              </div>

              <div className="pt-6 px-8 pb-8">
                <Tabs defaultValue="general" className="w-full">
                  <TabsList className="w-full justify-start border-b rounded-none bg-transparent h-auto p-0 mb-6 overflow-x-auto scrollbar-hide">
                    <TabsTrigger value="general" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent pb-2 px-4 whitespace-nowrap font-bold text-xs uppercase tracking-widest">Información</TabsTrigger>
                    <TabsTrigger value="cv" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent pb-2 px-4 whitespace-nowrap font-bold text-xs uppercase tracking-widest">Hoja de Vida</TabsTrigger>
                    <TabsTrigger value="health" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent pb-2 px-4 whitespace-nowrap font-bold text-xs uppercase tracking-widest">Salud</TabsTrigger>
                    <TabsTrigger value="stats" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent pb-2 px-4 whitespace-nowrap font-bold text-xs uppercase tracking-widest">Resumen</TabsTrigger>
                    <TabsTrigger value="history" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent pb-2 px-4 whitespace-nowrap font-bold text-xs uppercase tracking-widest">Partidos</TabsTrigger>
                  </TabsList>

                  <TabsContent value="general" className="space-y-8 animate-in fade-in duration-300">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-4">
                        <h3 className="text-[10px] font-black uppercase text-primary tracking-[0.2em] flex items-center gap-2 border-b pb-2"><FileText className="h-3.5 w-3.5" /> DATOS PERSONALES</h3>
                        <div className="space-y-3 text-sm">
                          <div className="flex justify-between items-center p-2 rounded-lg hover:bg-muted/30 transition-colors"><span className="text-muted-foreground font-medium">Documento</span><span className="font-bold text-slate-700">{viewingPlayer.doc_type}: {viewingPlayer.doc_num}</span></div>
                          <div className="flex justify-between items-center p-2 rounded-lg hover:bg-muted/30 transition-colors"><span className="text-muted-foreground font-medium">F. Nacimiento</span><span className="font-bold text-slate-700">{viewingPlayer.birth_date ? format(new Date(viewingPlayer.birth_date), 'dd/MM/yyyy') : 'N/A'}</span></div>
                          <div className="flex justify-between items-center p-2 rounded-lg bg-primary/5 border border-primary/10"><span className="text-primary font-black uppercase text-[10px] tracking-widest">EDAD ACTUAL</span><span className="font-black text-primary text-lg">{calculateAge(viewingPlayer.birth_date)} años</span></div>
                        </div>
                      </div>
                      <div className="space-y-4">
                        <h3 className="text-[10px] font-black uppercase text-primary tracking-[0.2em] flex items-center gap-2 border-b pb-2"><Activity className="h-3.5 w-3.5" /> PERFIL FÍSICO</h3>
                        <div className="space-y-3 text-sm">
                          <div className="flex justify-between items-center p-2 rounded-lg hover:bg-muted/30 transition-colors"><span className="text-muted-foreground font-medium">Estatura</span><span className="font-bold text-slate-700">{viewingPlayer.height ? `${viewingPlayer.height} cm` : 'N/A'}</span></div>
                          <div className="flex justify-between items-center p-2 rounded-lg hover:bg-muted/30 transition-colors"><span className="text-muted-foreground font-medium">Peso</span><span className="font-bold text-slate-700">{viewingPlayer.weight ? `${viewingPlayer.weight} kg` : 'N/A'}</span></div>
                          <div className="flex justify-between items-center p-2 rounded-lg bg-muted/20"><span className="text-muted-foreground font-bold flex items-center gap-1"><Footprints className="h-3.5 w-3.5 text-primary" /> PIE HÁBIL</span><Badge className="font-black text-[10px] uppercase bg-slate-900 text-white border-none">{viewingPlayer.preferred_foot || 'N/A'}</Badge></div>
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="cv" className="space-y-6 min-h-[400px]">
                    <div className="flex items-center justify-between border-b pb-2">
                      <h3 className="text-[10px] font-black uppercase text-primary tracking-[0.2em] flex items-center gap-2"><Users className="h-3.5 w-3.5" /> TRAYECTORIA Y PROMOCIÓN</h3>
                      {!isEditingCV && (<Button variant="outline" size="sm" className="h-8 gap-2 rounded-full border-primary/20 text-primary font-bold hover:bg-primary/5" onClick={() => setIsEditingCV(true)}><Edit2 className="h-3.5 w-3.5" /> EDITAR CV</Button>)}
                    </div>
                    {isEditingCV ? (
                      <div className="space-y-6 animate-in fade-in duration-300 pb-10">
                        <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest px-1">Recorrido Deportivo</Label><Textarea value={cvData.bio} onChange={(e) => setCvData({...cvData, bio: e.target.value})} placeholder="Clubes anteriores, formación..." className="min-h-[100px] text-sm rounded-xl" /></div>
                        <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest px-1">Logros y Campeonatos</Label><Textarea value={cvData.achievements} onChange={(e) => setCvData({...cvData, achievements: e.target.value})} placeholder="Títulos o distinciones..." className="min-h-[100px] text-sm rounded-xl" /></div>
                        <div className="space-y-4"><Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest px-1">Videos de Highlights (YouTube)</Label><div className="flex gap-2"><Input placeholder="Link del video..." value={newVideoUrl} onChange={(e) => setNewVideoUrl(e.target.value)} className="h-11 rounded-xl" /><Button size="icon" onClick={addVideo} type="button" className="h-11 w-11 rounded-xl shrink-0"><PlusCircle className="h-5 w-5" /></Button></div><div className="grid grid-cols-1 gap-2">{cvData.videos.map((url, idx) => (<div key={idx} className="flex items-center justify-between p-3 bg-muted/30 rounded-xl text-xs group"><span className="truncate flex-1 font-bold">{url}</span><Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:bg-destructive/10 rounded-full" onClick={() => removeVideo(idx)}><Trash2 className="h-3.5 w-3.5" /></Button></div>))}</div></div>
                        <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t border-dashed sticky bottom-0 bg-white/95 backdrop-blur-sm p-4 rounded-xl shadow-lg"><Button onClick={handleSaveCV} disabled={isSavingCV} className="flex-1 h-12 gap-2 font-headline bg-green-600 hover:bg-green-700 text-white rounded-2xl">{isSavingCV ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{isSavingCV ? 'Guardando...' : 'GUARDAR HOJA DE VIDA'}</Button><Button variant="ghost" onClick={() => setIsEditingCV(false)} disabled={isSavingCV} className="h-12 px-6 font-bold text-slate-400">Cancelar</Button></div>
                      </div>
                    ) : (
                      <div className="space-y-8 animate-in fade-in duration-300 pb-10">
                        <div className="space-y-3"><p className="text-[10px] font-black uppercase text-primary/40 tracking-widest">HISTORIA DEPORTIVA</p><div className="p-5 rounded-2xl bg-muted/20 border-l-[6px] border-primary"><p className="text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">{viewingPlayer.cv_bio || "Sin trayectoria registrada."}</p></div></div>
                        <div className="space-y-3"><p className="text-[10px] font-black uppercase text-primary/40 tracking-widest">VITRINA DE LOGROS</p><div className="p-5 rounded-2xl bg-amber-50 border border-amber-100 flex items-start gap-4"><div className="h-10 w-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0"><Trophy className="h-5 w-5 text-amber-500" /></div><p className="text-sm font-medium text-slate-700 whitespace-pre-wrap">{viewingPlayer.cv_achievements || "Sin logros registrados."}</p></div></div>
                        <div className="space-y-3"><p className="text-[10px] font-black uppercase text-primary/40 tracking-widest">MULTIMEDIA</p><div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{viewingPlayer.cv_videos && viewingPlayer.cv_videos.length > 0 ? viewingPlayer.cv_videos.map((url, idx) => (<a key={idx} href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-4 bg-white border border-slate-100 rounded-2xl hover:bg-primary/5 transition-all group"><div className="h-9 w-9 rounded-full bg-red-50 text-red-500 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform"><Video className="h-4 w-4" /></div><span className="text-xs font-black text-slate-600 truncate flex-1 uppercase">Highlights #{idx + 1}</span><ExternalLink className="h-3 w-3 text-primary" /></a>)) : (<div className="p-10 border-2 border-dashed rounded-3xl text-center opacity-30"><Video className="h-8 w-8 mx-auto mb-2" /><p className="text-[10px] font-black uppercase">Sin videos</p></div>)}</div></div>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="health" className="space-y-8 animate-in fade-in duration-300">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-4">
                        <h3 className="text-[10px] font-black uppercase text-primary tracking-[0.2em] flex items-center gap-2 border-b pb-2"><Phone className="h-3.5 w-3.5" /> CONTACTO DE EMERGENCIA</h3>
                        <div className="p-5 rounded-2xl bg-muted/20 space-y-4 text-sm"><div className="flex justify-between"><span className="text-muted-foreground uppercase text-[10px] font-bold">Nombre</span><span className="font-black text-slate-700 uppercase">{viewingPlayer.emergency_contact_name || 'N/R'}</span></div><div className="flex justify-between"><span className="text-muted-foreground uppercase text-[10px] font-bold">Teléfono</span><span className="font-black text-primary text-base tabular-nums">{viewingPlayer.emergency_contact_phone || 'N/R'}</span></div></div>
                      </div>
                      <div className="space-y-4">
                        <h3 className="text-[10px] font-black uppercase text-primary tracking-[0.2em] flex items-center gap-2 border-b pb-2"><Stethoscope className="h-3.5 w-3.5" /> SALUD</h3>
                        <div className="space-y-3 text-sm">
                          <div className="flex justify-between items-center p-3 rounded-xl hover:bg-muted/30 transition-colors"><span className="text-muted-foreground font-medium">Sangre</span><Badge className="font-black text-xs h-7 px-3 bg-red-600 text-white border-none">{viewingPlayer.blood_type || 'N/A'}</Badge></div>
                          <div className="flex justify-between items-center p-3 rounded-xl hover:bg-muted/30 transition-colors"><span className="text-muted-foreground font-medium">EPS</span><span className="font-bold text-slate-700 uppercase">{viewingPlayer.health_provider || 'N/R'}</span></div>
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="stats" className="relative min-h-[400px] animate-in fade-in duration-300">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4">
                        <div className="flex flex-col items-center justify-center p-6 rounded-3xl bg-primary/5 border border-primary/10 shadow-sm"><Zap className="h-6 w-6 text-amber-500 mb-3" /><span className="text-4xl font-black tabular-nums">12</span><span className="text-[9px] uppercase font-black text-muted-foreground tracking-widest mt-1">Partidos</span></div>
                        <div className="flex flex-col items-center justify-center p-6 rounded-3xl bg-primary/5 border border-primary/10 shadow-sm"><Target className="h-6 w-6 text-primary mb-3" /><span className="text-4xl font-black tabular-nums">5</span><span className="text-[9px] uppercase font-black text-muted-foreground tracking-widest mt-1">Goles</span></div>
                    </div>
                    <ComingSoonOverlay message="Analítica de Rendimiento" />
                  </TabsContent>

                  <TabsContent value="history" className="space-y-4 animate-in fade-in duration-300 pb-10">
                    <div className="flex items-center justify-between border-b pb-2">
                      <h3 className="text-[10px] font-black uppercase text-primary tracking-[0.2em] flex items-center gap-2"><History className="h-3.5 w-3.5" /> HISTORIAL DE ENCUENTROS</h3>
                      {isLoadingMatches && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
                    </div>
                    <div className="space-y-3">
                      {playerMatches.length > 0 ? playerMatches.map((pm) => (
                        <div key={pm.id} onClick={() => openStatsEdit(pm, pm.stats)} className="flex items-center justify-between p-4 bg-white border border-slate-100 rounded-2xl shadow-sm hover:shadow-md transition-all cursor-pointer group">
                          <div className="flex items-center gap-4">
                            <div className="flex flex-col items-center justify-center h-10 w-10 rounded-xl bg-slate-50 border border-slate-100 shrink-0">
                               <span className="text-[9px] font-black uppercase text-muted-foreground leading-none">{pm.date ? format(new Date(pm.date), 'MMM', { locale: es }) : 'N/A'}</span>
                               <span className="text-lg font-black text-primary leading-none mt-1">{pm.date ? format(new Date(pm.date), 'dd') : '--'}</span>
                            </div>
                            <div className="flex flex-col">
                              <span className="font-black text-xs text-slate-800 uppercase tracking-tighter">vs. {pm.rival_name}</span>
                              <div className="flex items-center gap-2 mt-1">
                                 {pm.stats ? (
                                   <>
                                     {pm.stats.goals > 0 && <Badge variant="secondary" className="h-4 text-[8px] font-black bg-primary/5 text-primary border-none px-1.5">{pm.stats.goals} GOLES</Badge>}
                                     {pm.stats.assists > 0 && <Badge variant="secondary" className="h-4 text-[8px] font-black bg-amber-50 text-amber-600 border-none px-1.5">{pm.stats.assists} ASIST.</Badge>}
                                     {(pm.stats.yellow_card || pm.stats.red_card) && (
                                       <div className="flex gap-0.5">
                                          {pm.stats.yellow_card && <div className="h-3 w-2 bg-amber-400 rounded-sm" />}
                                          {pm.stats.red_card && <div className="h-3 w-2 bg-red-600 rounded-sm" />}
                                       </div>
                                     )}
                                   </>
                                 ) : (
                                   <span className="text-[9px] text-muted-foreground italic">Sin estadísticas registradas</span>
                                 )}
                              </div>
                            </div>
                          </div>
                          <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-primary transition-colors" />
                        </div>
                      )) : !isLoadingMatches && (<div className="text-center py-10 opacity-30"><History className="h-10 w-10 mx-auto mb-2" /><p className="text-xs font-black uppercase">Sin historial</p></div>)}
                    </div>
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
              <DialogTitle className="text-xl font-headline flex items-center gap-2">
                 <Trophy className="h-5 w-5 text-primary" /> Desempeño Individual
              </DialogTitle>
              <DialogDescription className="text-xs font-bold uppercase">
                 {activeMatchForStats?.match.rival_name} • {activeMatchForStats?.match.date ? format(new Date(activeMatchForStats.match.date), 'dd/MM/yyyy') : '--'}
              </DialogDescription>
           </DialogHeader>

           {activeMatchForStats && (
             <div className="p-6 space-y-6">
                <div className="grid grid-cols-2 gap-6">
                   <div className="space-y-2">
                      <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500 flex items-center gap-2"><Target className="h-3 w-3 text-primary" /> GOLES ⚽</Label>
                      <div className="flex items-center justify-between bg-slate-100 rounded-xl p-1.5 border">
                         <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg hover:bg-white" onClick={() => updateActiveStat('goals', Math.max(0, activeMatchForStats.stats.goals - 1))}><Minus className="h-4 w-4" /></Button>
                         <span className="text-lg font-black tabular-nums">{activeMatchForStats.stats.goals}</span>
                         <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg hover:bg-white" onClick={() => updateActiveStat('goals', activeMatchForStats.stats.goals + 1)}><Plus className="h-4 w-4" /></Button>
                      </div>
                   </div>
                   <div className="space-y-2">
                      <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500 flex items-center gap-2"><Zap className="h-3 w-3 text-amber-500" /> ASISTENCIAS 🎯</Label>
                      <div className="flex items-center justify-between bg-slate-100 rounded-xl p-1.5 border">
                         <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg hover:bg-white" onClick={() => updateActiveStat('assists', Math.max(0, activeMatchForStats.stats.assists - 1))}><Minus className="h-4 w-4" /></Button>
                         <span className="text-lg font-black tabular-nums">{activeMatchForStats.stats.assists}</span>
                         <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg hover:bg-white" onClick={() => updateActiveStat('assists', activeMatchForStats.stats.assists + 1)}><Plus className="h-4 w-4" /></Button>
                      </div>
                   </div>
                </div>

                {!statValidation.isValid && (
                  <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] font-bold text-amber-700 animate-in fade-in slide-in-from-top-1">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <p>{statValidation.message}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                   <Button variant="outline" className={cn("h-12 rounded-xl gap-2 font-bold", activeMatchForStats.stats.yellow_card && "bg-amber-400 text-white border-amber-500")} onClick={() => updateActiveStat('yellow_card', !activeMatchForStats.stats.yellow_card)}><ShieldAlert className="h-4 w-4" /> Amarilla</Button>
                   <Button variant="outline" className={cn("h-12 rounded-xl gap-2 font-bold", activeMatchForStats.stats.red_card && "bg-red-600 text-white border-red-700")} onClick={() => updateActiveStat('red_card', !activeMatchForStats.stats.red_card)}><ShieldAlert className="h-4 w-4" /> Roja</Button>
                </div>

                {viewingPlayer?.position === 'Portero' && (
                  <div className="grid grid-cols-2 gap-6 pt-2 border-t border-dashed">
                     <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500 flex items-center gap-2"><Hand className="h-3 w-3 text-green-600" /> ATAJADAS 🧤</Label>
                        <div className="flex items-center justify-between bg-slate-100 rounded-xl p-1.5 border"><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => updateActiveStat('saves', Math.max(0, (activeMatchForStats.stats.saves || 0) - 1))}><Minus className="h-4 w-4" /></Button><span className="text-sm font-black tabular-nums">{activeMatchForStats.stats.saves || 0}</span><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => updateActiveStat('saves', (activeMatchForStats.stats.saves || 0) + 1)}><Plus className="h-4 w-4" /></Button></div>
                     </div>
                     <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500 flex items-center gap-2"><XCircle className="h-3 w-3 text-red-500" /> RECIBIDOS 🥅</Label>
                        <div className="flex items-center justify-between bg-slate-100 rounded-xl p-1.5 border"><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => updateActiveStat('goals_conceded', Math.max(0, (activeMatchForStats.stats.goals_conceded || 0) - 1))}><Minus className="h-4 w-4" /></Button><span className="text-sm font-black tabular-nums">{activeMatchForStats.stats.goals_conceded || 0}</span><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => updateActiveStat('goals_conceded', (activeMatchForStats.stats.goals_conceded || 0) + 1)}><Plus className="h-4 w-4" /></Button></div>
                     </div>
                  </div>
                )}
             </div>
           )}

           <DialogFooter className="p-6 bg-muted/20 border-t gap-3 sm:gap-0">
              <Button variant="ghost" onClick={() => setIsStatsDialogOpen(false)} disabled={isSavingStats} className="font-bold text-slate-400">Cancelar</Button>
              <Button onClick={handleSaveMatchStats} disabled={isSavingStats || !statValidation.isValid} className="h-12 px-8 font-headline gap-2 bg-primary shadow-xl">
                 {isSavingStats ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
                 {isSavingStats ? 'Guardando...' : 'GUARDAR DESEMPEÑO'}
              </Button>
           </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
