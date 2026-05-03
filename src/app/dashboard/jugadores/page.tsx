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
  X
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
import type { Player, PlayerPosition, MatchPlayerStats } from '@/lib/types'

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

const NICKNAMES_POOL = ["Barbas", "Muri", "Zorro", "Pequeñas cosas", "Chiqui", "Chispy", "Ninja", "Labrada"];

const MOCK_MATCH_HISTORY = [
  { id: 'm1', rival: 'Milanso FC', date: '2024-05-15', goals: 2, assists: 1, yellow_card: false, red_card: false },
  { id: 'm2', rival: 'Deportivo Cali', date: '2024-05-22', goals: 1, assists: 0, yellow_card: true, red_card: false },
  { id: 'm3', rival: 'América', date: '2024-05-29', goals: 0, assists: 0, yellow_card: false, red_card: false },
];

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
  const [dynamicNicknamePlaceholder, setDynamicNicknamePlaceholder] = useState("Ej: El Toro");

  const [editingMatchStats, setEditingMatchStats] = useState<any | null>(null);

  const [formValues, setFormValues] = useState<Partial<Player>>({
    status: 'Activo'
  });

  // --- HOJA DE VIDA STATE ---
  const [isEditingCV, setIsEditingCV] = useState(false);
  const [cvData, setCvData] = useState({
    bio: "",
    achievements: "",
    videos: [] as string[]
  });
  const [newVideoUrl, setNewVideoUrl] = useState("");
  const [isSavingCV, setIsSavingCV] = useState(false);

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

  useEffect(() => {
    if (isFormDialogOpen) {
      const randomIndex = Math.floor(Math.random() * NICKNAMES_POOL.length);
      setDynamicNicknamePlaceholder(`Ej: ${NICKNAMES_POOL[randomIndex]}`);
    }
  }, [isFormDialogOpen]);

  // Sync local CV data with current viewing player
  useEffect(() => {
    if (viewingPlayer) {
      setCvData({
        bio: viewingPlayer.cv_bio || "",
        achievements: viewingPlayer.cv_achievements || "",
        videos: viewingPlayer.cv_videos || []
      });
      setIsEditingCV(false);
    }
  }, [viewingPlayer]);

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
        description: "Completa los campos obligatorios marcados con '*' en el Paso 1." 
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
        toast({ title: "Jugador Actualizado", description: `${playerData.first_name} ha sido guardado.` });
        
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
        toast({ title: "Jugador Registrado", description: `${playerData.first_name} ha sido añadido.` });
      }

      setIsFormDialogOpen(false);
      resetFormState();
    } catch (error: any) {
      toast({ 
        variant: 'destructive', 
        title: "Error al guardar", 
        description: error.message 
      });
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
      toast({ variant: 'destructive', title: "Error", description: "No se pudo actualizar el estado." });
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
      toast({ 
        variant: 'destructive', 
        title: "Campos faltantes", 
        description: "Completa los campos obligatorios del Paso 1 para continuar." 
      });
      return;
    }
    setCurrentStep(prev => Math.min(prev + 1, 4));
  }
  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));

  const handleDownloadPhoto = async (url: string, name: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `foto-${name.toLowerCase()}-${Date.now()}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error al descargar' });
    }
  };

  const handleSaveMatchStats = () => {
    toast({
      title: "Estadísticas Actualizadas",
      description: "Los datos del partido han sido ajustados correctamente."
    });
    setEditingMatchStats(null);
  };

  // --- HOJA DE VIDA HELPERS ---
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
      toast({ title: "Hoja de Vida Actualizada", description: "La información profesional ha sido guardada." });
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
        <Dialog open={isFormDialogOpen} onOpenChange={(open) => {
          setIsFormDialogOpen(open);
          if (!open) resetFormState();
        }}>
          <DialogTrigger asChild>
            <Button className="font-headline bg-primary text-primary-foreground shadow-lg hover:shadow-xl transition-all">
              <Plus className="mr-2 h-4 w-4" /> Nuevo Jugador
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[95vh] overflow-y-auto p-0 rounded-3xl">
            <DialogHeader className="p-6 pb-0">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <DialogTitle className="text-2xl font-headline">
                    {editingPlayer ? `Editar: ${editingPlayer.first_name}` : 'Registro de Jugador'}
                  </DialogTitle>
                  <DialogDescription className="sr-only">Formulario de registro y edición de jugadores</DialogDescription>
                </div>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4].map((s) => (
                    <div 
                      key={s} 
                      className={cn(
                        "h-2 w-8 rounded-full transition-all",
                        currentStep === s ? "bg-primary w-12" : (currentStep > s ? "bg-primary/40" : "bg-muted")
                      )} 
                    />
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
                          <Input 
                            name="nickname" 
                            value={formValues.nickname || ''} 
                            onChange={handleInputChange} 
                            placeholder={dynamicNicknamePlaceholder} 
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-2">
                            <Label className="flex gap-1">Doc. <span className="text-destructive">*</span></Label>
                            <Select name="doc_type" value={formValues.doc_type} onValueChange={(v) => handleSelectChange('doc_type', v)} required>
                              <SelectTrigger><SelectValue placeholder="Tipo" /></SelectTrigger>
                              <SelectContent>
                                {docTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                              </SelectContent>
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
                          <SelectContent>
                            {teams.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label className="flex gap-1">Posición Natural <span className="text-destructive">*</span></Label>
                        <Select name="position" value={formValues.position} onValueChange={(v) => handleSelectChange('position', v)} required>
                          <SelectTrigger><SelectValue placeholder="Elegir posición" /></SelectTrigger>
                          <SelectContent>
                            {positions.map(p => <SelectItem key={p} value={p}>{getPositionLabel(p)}</SelectItem>)}
                          </SelectContent>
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
                          <SelectContent>
                            {playerStatuses.map(status => <SelectItem key={status} value={status}>{status}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                )}

                {currentStep === 2 && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-right-2 duration-300">
                    <h3 className="text-sm font-bold flex items-center gap-2 text-primary uppercase tracking-widest">
                      <Dumbbell className="h-4 w-4" /> Perfil Físico y Salud
                    </h3>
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
                          <SelectContent>
                            {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(rh => (
                              <SelectItem key={rh} value={rh}>{rh}</SelectItem>
                            ))}
                          </SelectContent>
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
                    <h3 className="text-sm font-bold flex items-center gap-2 text-primary uppercase tracking-widest">
                      <Trophy className="h-4 w-4" /> Detalles Deportivos Adicionales
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label>Dorsal (#)</Label>
                          <Input type="number" name="shirt_number" value={formValues.shirt_number || ''} onChange={handleInputChange} placeholder="10" />
                        </div>
                        <div className="space-y-2">
                          <Label>Pie Hábil</Label>
                          <Select name="preferred_foot" value={formValues.preferred_foot || undefined} onValueChange={(v) => handleSelectChange('preferred_foot', v)}>
                            <SelectTrigger><SelectValue placeholder="Elegir" /></SelectTrigger>
                            <SelectContent>
                              {feet.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="space-y-4">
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
                    </div>
                  </div>
                )}

                {currentStep === 4 && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-right-2 duration-300">
                    <h3 className="text-sm font-bold flex items-center gap-2 text-primary uppercase tracking-widest">
                      <HeartPulse className="h-4 w-4" /> Contacto y Emergencia
                    </h3>
                    <div className="space-y-4">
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
                    <div className="p-4 bg-primary/5 rounded-lg border border-primary/10 flex items-start gap-3">
                      <AlertCircle className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                      <p className="text-xs text-primary/80">
                        Al guardar, el jugador quedará registrado como <strong>Habilitado</strong> para convocatorias automáticamente.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <DialogFooter className="p-6 border-t bg-muted/20 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex gap-2 w-full sm:w-auto">
                  <Button type="button" variant="ghost" onClick={() => setIsFormDialogOpen(false)}>Cancelar</Button>
                  {currentStep > 1 && (
                    <Button type="button" variant="outline" onClick={prevStep} className="gap-2">
                      <ArrowLeft className="h-4 w-4" /> Anterior
                    </Button>
                  )}
                </div>
                
                <div className="flex gap-2 w-full sm:w-auto justify-end">
                  <Button 
                    type="button" 
                    onClick={() => handleSavePlayer()} 
                    disabled={!isStep1Valid || isSubmitting}
                    variant={isStep1Valid ? "default" : "outline"}
                    className={cn(
                      "gap-2 min-w-[140px] transition-all",
                      isStep1Valid && "bg-green-600 hover:bg-green-700 text-white border-green-600 shadow-md"
                    )}
                  >
                    {isSubmitting ? 'Guardando...' : (
                      <>
                        {currentStep === 4 ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
                        {currentStep === 4 ? 'Finalizar' : 'Guardar Ahora'}
                      </>
                    )}
                  </Button>

                  {currentStep < 4 && (
                    <Button 
                      type="button" 
                      onClick={nextStep} 
                      className="gap-2 min-w-[120px] bg-primary"
                    >
                      Siguiente <ArrowRight className="h-4 w-4" />
                    </Button>
                  )}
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
              <Input
                placeholder="Buscar por nombre, apodo o documento..."
                className="pl-8 bg-white"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="w-full md:w-64">
              <Select value={selectedTeam} onValueChange={setSelectedTeam}>
                <SelectTrigger className="bg-white">
                  <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
                  <SelectValue placeholder="Todos los equipos" />
                </SelectTrigger>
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
              <TabsTrigger value="disabled">Jugadores Inactivos</TabsTrigger>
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
                    {isLoading ? (
                      <TableRow><TableCell colSpan={8} className="text-center py-10"><Skeleton className="h-20 w-full" /></TableCell></TableRow>
                    ) : filteredPlayers.length === 0 ? (
                      <TableRow><TableCell colSpan={8} className="text-center py-10 text-muted-foreground">No hay jugadores que coincidan.</TableCell></TableRow>
                    ) : (
                      filteredPlayers.map(player => (
                        <TableRow key={player.id} className="hover:bg-muted/30">
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar className="h-10 w-10 border shadow-sm">
                                <AvatarImage src={player.photo_url} alt={player.first_name} className="object-cover" />
                                <AvatarFallback className="bg-primary/10 text-primary font-bold">
                                  {player.first_name[0]}{player.last_name[0]}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex flex-col">
                                <span className="font-bold text-sm">
                                  {player.first_name} {player.last_name}
                                  {player.nickname && <span className="ml-1 text-primary italic text-[10px]">[{player.nickname}]</span>}
                                </span>
                                <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">{getPositionLabel(player.position)}</span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-center font-black text-slate-400">
                             {player.shirt_number ? <Badge variant="outline" className="font-black text-xs h-6 min-w-[24px] justify-center">{player.shirt_number}</Badge> : '--'}
                          </TableCell>
                          <TableCell className="font-black text-primary">{calculateAge(player.birth_date)}</TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="font-normal text-[10px]">
                              {teams.find(t => t.id === player.team_id)?.name || 'Sin equipo'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs uppercase">{getPositionLabel(player.position)}</TableCell>
                          <TableCell>
                            <Badge className={cn(
                              "text-[10px] font-bold uppercase",
                              player.status === 'Activo' ? 'bg-green-600' : 'bg-amber-500'
                            )}>
                              {player.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <Switch checked={player.enabled} onCheckedChange={(checked) => togglePlayerStatus(player)} />
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditForm(player)}>
                                <Edit2 className="h-3.5 w-3.5" />
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => { setViewingPlayer(player); setIsProfileOpen(true); }}>
                                Ver Ficha <ChevronRight className="h-3 w-3" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
            <TabsContent value="disabled" className="mt-0">
               <div className="rounded-md border bg-white">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead>Jugador</TableHead>
                      <TableHead>Equipo</TableHead>
                      <TableHead className="text-right">Habilitar</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPlayers.length === 0 ? (
                      <TableRow><TableCell colSpan={3} className="text-center py-10 text-muted-foreground">No hay jugadores inactivos.</TableCell></TableRow>
                    ) : (
                      filteredPlayers.map(player => (
                        <TableRow key={player.id}>
                          <TableCell className="font-bold">{player.first_name} {player.last_name}</TableCell>
                          <TableCell>{teams.find(t => t.id === player.team_id)?.name || 'Sin equipo'}</TableCell>
                          <TableCell className="text-right">
                             <Switch checked={player.enabled} onCheckedChange={(checked) => togglePlayerStatus(player)} />
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
               </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* --- DIÁLOGO DE FICHA TÉCNICA DEL JUGADOR --- */}
      <Dialog open={isProfileOpen} onOpenChange={setIsProfileOpen}>
        <DialogContent className="max-w-3xl p-0 overflow-hidden rounded-[2rem] border-none shadow-2xl">
          <DialogTitle className="sr-only">Ficha Técnica de {viewingPlayer?.first_name}</DialogTitle>
          <DialogDescription className="sr-only">Detalles profesionales y deportivos del jugador</DialogDescription>
          
          {viewingPlayer && (
            <div className="flex flex-col">
              <div className="h-44 bg-primary relative flex items-end p-8">
                <div className="flex items-center gap-6 z-10 w-full">
                  <div className="border-4 border-white rounded-full overflow-hidden shadow-2xl bg-white h-28 w-24 shrink-0">
                    <Avatar className="h-full w-full rounded-none">
                      <AvatarImage src={viewingPlayer.photo_url} className="object-cover" />
                      <AvatarFallback className="bg-muted text-primary text-2xl font-bold rounded-none">
                        {viewingPlayer.first_name[0]}{viewingPlayer.last_name[0]}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                  <div className="flex-1 text-white">
                    <div className="flex items-center gap-3">
                      <h2 className="text-3xl font-black font-headline tracking-tighter uppercase italic leading-none">
                        {viewingPlayer.first_name} {viewingPlayer.last_name}
                      </h2>
                      <Badge className="bg-white/20 text-white border-white/30 backdrop-blur-md text-sm font-black py-0.5 px-2">
                        #{viewingPlayer.shirt_number || '--'}
                      </Badge>
                    </div>
                    {viewingPlayer.nickname && (
                      <p className="text-primary-foreground/80 font-bold italic text-lg leading-tight mt-1 opacity-90">"{viewingPlayer.nickname}"</p>
                    )}
                    <p className="text-primary-foreground/60 font-bold uppercase tracking-widest text-[10px] mt-2 flex items-center gap-2">
                      <Badge variant="outline" className="text-white border-white/20 bg-white/5 font-black h-5 text-[9px]">{getPositionLabel(viewingPlayer.position)}</Badge>
                      <span className="opacity-40">|</span>
                      {teams.find(t => t.id === viewingPlayer.team_id)?.name}
                    </p>
                  </div>
                </div>

                <div className="absolute top-4 right-4 flex gap-2">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-9 w-9 rounded-full bg-white/10 text-white hover:bg-white/20 border-none"
                    onClick={() => setIsProfileOpen(false)}
                  >
                    <X className="h-5 w-5" />
                  </Button>
                </div>

                <div className="absolute bottom-6 right-8 flex gap-2">
                  <Button 
                    variant="secondary" 
                    size="sm" 
                    className="h-8 gap-2 bg-white text-primary hover:bg-slate-100 font-bold rounded-full px-4 shadow-lg"
                    onClick={() => openEditForm(viewingPlayer)}
                  >
                    <Edit2 className="h-3.5 w-3.5" /> Editar
                  </Button>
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
                    <TabsTrigger value="discipline" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent pb-2 px-4 whitespace-nowrap font-bold text-xs uppercase tracking-widest">Disciplina</TabsTrigger>
                  </TabsList>

                  <TabsContent value="general" className="space-y-8 animate-in fade-in duration-300">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-4">
                        <h3 className="text-[10px] font-black uppercase text-primary tracking-[0.2em] flex items-center gap-2 border-b pb-2">
                          <FileText className="h-3.5 w-3.5" /> DATOS PERSONALES
                        </h3>
                        <div className="space-y-3 text-sm">
                          <div className="flex justify-between items-center p-2 rounded-lg hover:bg-muted/30 transition-colors">
                            <span className="text-muted-foreground font-medium">Documento</span>
                            <span className="font-bold text-slate-700">{viewingPlayer.doc_type}: {viewingPlayer.doc_num}</span>
                          </div>
                          <div className="flex justify-between items-center p-2 rounded-lg hover:bg-muted/30 transition-colors">
                            <span className="text-muted-foreground font-medium">F. Nacimiento</span>
                            <span className="font-bold text-slate-700">{viewingPlayer.birth_date ? format(new Date(viewingPlayer.birth_date), 'dd/MM/yyyy') : 'N/A'}</span>
                          </div>
                          <div className="flex justify-between items-center p-2 rounded-lg bg-primary/5 border border-primary/10">
                            <span className="text-primary font-black uppercase text-[10px] tracking-widest">EDAD ACTUAL</span>
                            <span className="font-black text-primary text-lg">{calculateAge(viewingPlayer.birth_date)} años</span>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-4">
                        <h3 className="text-[10px] font-black uppercase text-primary tracking-[0.2em] flex items-center gap-2 border-b pb-2">
                          <Activity className="h-3.5 w-3.5" /> PERFIL FÍSICO
                        </h3>
                        <div className="space-y-3 text-sm">
                          <div className="flex justify-between items-center p-2 rounded-lg hover:bg-muted/30 transition-colors">
                            <span className="text-muted-foreground font-medium">Estatura</span>
                            <span className="font-bold text-slate-700">{viewingPlayer.height ? `${viewingPlayer.height} cm` : 'N/A'}</span>
                          </div>
                          <div className="flex justify-between items-center p-2 rounded-lg hover:bg-muted/30 transition-colors">
                            <span className="text-muted-foreground font-medium">Peso</span>
                            <span className="font-bold text-slate-700">{viewingPlayer.weight ? `${viewingPlayer.weight} kg` : 'N/A'}</span>
                          </div>
                          <div className="flex justify-between items-center p-2 rounded-lg bg-muted/20">
                            <span className="text-muted-foreground font-bold flex items-center gap-1">
                               <Footprints className="h-3.5 w-3.5 text-primary" /> PIE HÁBIL
                            </span>
                            <Badge className="font-black text-[10px] uppercase bg-slate-900 text-white border-none">{viewingPlayer.preferred_foot || 'N/A'}</Badge>
                          </div>
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="cv" className="space-y-6 min-h-[400px]">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[10px] font-black uppercase text-primary tracking-[0.2em] flex items-center gap-2 border-b pb-2 w-full">
                        <Users className="h-3.5 w-3.5" /> TRAYECTORIA Y PROMOCIÓN
                      </h3>
                      {!isEditingCV && (
                        <Button variant="outline" size="sm" className="h-8 gap-2 ml-4 rounded-full border-primary/20 text-primary font-bold hover:bg-primary/5" onClick={() => setIsEditingCV(true)}>
                          <Edit2 className="h-3.5 w-3.5" /> EDITAR CV
                        </Button>
                      )}
                    </div>

                    {isEditingCV ? (
                      <div className="space-y-6 animate-in fade-in duration-300 pb-10">
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest px-1">Recorrido Deportivo</Label>
                          <Textarea 
                            value={cvData.bio} 
                            onChange={(e) => setCvData({...cvData, bio: e.target.value})}
                            placeholder="Ej: Clubes anteriores, formación en ligas..."
                            className="min-h-[100px] text-sm bg-muted/10 border-none focus-visible:ring-primary rounded-xl"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest px-1">Logros y Campeonatos</Label>
                          <Textarea 
                            value={cvData.achievements} 
                            onChange={(e) => setCvData({...cvData, achievements: e.target.value})}
                            placeholder="Títulos, distinciones o participaciones destacadas..."
                            className="min-h-[100px] text-sm bg-muted/10 border-none focus-visible:ring-primary rounded-xl"
                          />
                        </div>
                        <div className="space-y-4">
                          <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest px-1">Videos de Highlights (YouTube)</Label>
                          <div className="flex gap-2">
                            <Input 
                              placeholder="Pegar link del video..." 
                              value={newVideoUrl}
                              onChange={(e) => setNewVideoUrl(e.target.value)}
                              className="h-11 rounded-xl bg-muted/10 border-none"
                            />
                            <Button size="icon" onClick={addVideo} type="button" className="h-11 w-11 rounded-xl shrink-0">
                              <PlusCircle className="h-5 w-5" />
                            </Button>
                          </div>
                          <div className="grid grid-cols-1 gap-2">
                            {cvData.videos.map((url, idx) => (
                              <div key={idx} className="flex items-center justify-between p-3 bg-muted/30 rounded-xl text-xs group">
                                <span className="truncate flex-1 font-bold text-slate-600">{url}</span>
                                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:bg-destructive/10 rounded-full" onClick={() => removeVideo(idx)}>
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                        
                        <div className="flex gap-3 pt-6 border-t border-dashed sticky bottom-0 bg-white pb-4 mt-auto">
                          <Button onClick={handleSaveCV} disabled={isSavingCV} className="flex-1 h-12 gap-2 font-headline bg-green-600 hover:bg-green-700 text-white rounded-2xl shadow-xl shadow-green-100">
                            {isSavingCV ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                            {isSavingCV ? 'Guardando...' : 'GUARDAR HOJA DE VIDA'}
                          </Button>
                          <Button variant="ghost" onClick={() => setIsEditingCV(false)} disabled={isSavingCV} className="h-12 px-6 font-bold text-slate-400">Cancelar</Button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-8 animate-in fade-in duration-300 pb-10">
                        <div className="space-y-3">
                          <p className="text-[10px] font-black uppercase text-primary/40 tracking-widest">HISTORIA DEPORTIVA</p>
                          <div className="p-5 rounded-2xl bg-muted/20 border-l-[6px] border-primary shadow-sm">
                            <p className="text-sm italic leading-relaxed text-slate-700 whitespace-pre-wrap">
                              {viewingPlayer.cv_bio || "No hay trayectoria registrada. Agrega los clubes donde has jugado."}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <p className="text-[10px] font-black uppercase text-primary/40 tracking-widest">VITRINA DE LOGROS</p>
                          <div className="p-5 rounded-2xl bg-amber-50 border border-amber-100 flex items-start gap-4 shadow-sm">
                            <div className="h-10 w-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0 shadow-inner">
                               <Trophy className="h-5 w-5 text-amber-500" />
                            </div>
                            <p className="text-sm font-medium text-slate-700 whitespace-pre-wrap leading-relaxed">
                              {viewingPlayer.cv_achievements || "Sin distinciones registradas aún."}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <p className="text-[10px] font-black uppercase text-primary/40 tracking-widest">MULTIMEDIA / VIDEOS</p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {viewingPlayer.cv_videos && viewingPlayer.cv_videos.length > 0 ? viewingPlayer.cv_videos.map((url, idx) => (
                              <a 
                                key={idx} 
                                href={url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="flex items-center gap-3 p-4 bg-white border border-slate-100 rounded-2xl hover:bg-primary/5 hover:border-primary/20 transition-all group shadow-sm"
                              >
                                <div className="h-9 w-9 rounded-full bg-red-50 text-red-500 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                                   <Video className="h-4 w-4" />
                                </div>
                                <span className="text-xs font-black text-slate-600 truncate flex-1 uppercase tracking-tighter">Highlights #{idx + 1}</span>
                                <ExternalLink className="h-3 w-3 text-primary opacity-0 group-hover:opacity-100 transition-all translate-x-[-4px] group-hover:translate-x-0" />
                              </a>
                            )) : (
                              <div className="col-span-full p-10 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center text-muted-foreground/30">
                                 <Video className="h-10 w-10 mb-2" />
                                 <p className="text-[10px] font-black uppercase tracking-widest">Sin videos disponibles</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="health" className="space-y-8 animate-in fade-in duration-300">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-4">
                        <h3 className="text-[10px] font-black uppercase text-primary tracking-[0.2em] flex items-center gap-2 border-b pb-2">
                          <Phone className="h-3.5 w-3.5" /> CONTACTO DE EMERGENCIA
                        </h3>
                        <div className="p-5 rounded-2xl bg-muted/20 border border-muted-foreground/10 space-y-4 text-sm shadow-inner">
                           <div className="flex justify-between items-center">
                              <span className="text-muted-foreground font-medium uppercase text-[10px]">Nombre</span>
                              <span className="font-black text-slate-700 uppercase tracking-tighter">{viewingPlayer.emergency_contact_name || 'No registrado'}</span>
                           </div>
                           <div className="flex justify-between items-center">
                              <span className="text-muted-foreground font-medium uppercase text-[10px]">Teléfono</span>
                              <span className="font-black text-primary text-base tabular-nums">{viewingPlayer.emergency_contact_phone || 'No registrado'}</span>
                           </div>
                        </div>
                      </div>
                      <div className="space-y-4">
                        <h3 className="text-[10px] font-black uppercase text-primary tracking-[0.2em] flex items-center gap-2 border-b pb-2">
                          <Stethoscope className="h-3.5 w-3.5" /> SALUD
                        </h3>
                        <div className="space-y-3 text-sm">
                          <div className="flex justify-between items-center p-3 rounded-xl hover:bg-muted/30 transition-colors border border-transparent hover:border-slate-100">
                            <span className="text-muted-foreground font-medium">Grupo Sanguíneo</span>
                            <Badge className="font-black text-xs h-7 px-3 bg-red-600 text-white border-none shadow-md shadow-red-100">{viewingPlayer.blood_type || 'N/A'}</Badge>
                          </div>
                          <div className="flex justify-between items-center p-3 rounded-xl hover:bg-muted/30 transition-colors border border-transparent hover:border-slate-100">
                            <span className="text-muted-foreground font-medium">EPS / Seguro</span>
                            <span className="font-bold text-slate-700 uppercase">{viewingPlayer.health_provider || 'Sin registro'}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="stats" className="relative min-h-[400px] animate-in fade-in duration-300">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4">
                        <div className="flex flex-col items-center justify-center p-6 rounded-3xl bg-primary/5 border border-primary/10 shadow-sm">
                            <Zap className="h-6 w-6 text-amber-500 mb-3" />
                            <span className="text-4xl font-black tabular-nums">12</span>
                            <span className="text-[9px] uppercase font-black text-muted-foreground tracking-widest mt-1">Partidos</span>
                        </div>
                        <div className="flex flex-col items-center justify-center p-6 rounded-3xl bg-primary/5 border border-primary/10 shadow-sm">
                            <Target className="h-6 w-6 text-primary mb-3" />
                            <span className="text-4xl font-black tabular-nums">5</span>
                            <span className="text-[9px] uppercase font-black text-muted-foreground tracking-widest mt-1">Goles</span>
                        </div>
                    </div>
                    <ComingSoonOverlay message="Analítica de Rendimiento" />
                  </TabsContent>

                  <TabsContent value="history" className="space-y-4 animate-in fade-in duration-300 pb-10">
                    <h3 className="text-[10px] font-black uppercase text-primary tracking-[0.2em] flex items-center gap-2 border-b pb-2">
                      <History className="h-3.5 w-3.5" /> ÚLTIMOS ENCUENTROS
                    </h3>
                    <div className="space-y-3">
                      {MOCK_MATCH_HISTORY.map((match) => (
                        <div 
                          key={match.id} 
                          className="flex items-center justify-between p-4 bg-white border border-slate-100 rounded-2xl shadow-sm hover:shadow-md hover:border-primary/20 transition-all cursor-pointer group"
                        >
                          <div className="flex items-center gap-4">
                            <div className="flex flex-col items-center justify-center h-10 w-10 rounded-xl bg-slate-50 border border-slate-100 shrink-0">
                               <span className="text-[9px] font-black uppercase text-muted-foreground leading-none">{format(new Date(match.date), 'MMM', { locale: es })}</span>
                               <span className="text-lg font-black text-primary leading-none mt-1">{format(new Date(match.date), 'dd')}</span>
                            </div>
                            <div className="flex flex-col">
                              <span className="font-black text-xs text-slate-800 uppercase tracking-tighter">vs. {match.rival}</span>
                              <div className="flex items-center gap-2 mt-1">
                                 {match.goals > 0 && <Badge variant="secondary" className="h-4 text-[8px] font-black bg-primary/5 text-primary border-none px-1.5">{match.goals} GOLES</Badge>}
                                 {match.assists > 0 && <Badge variant="secondary" className="h-4 text-[8px] font-black bg-amber-50 text-amber-600 border-none px-1.5">{match.assists} ASIST.</Badge>}
                              </div>
                            </div>
                          </div>
                          <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-primary transition-colors" />
                        </div>
                      ))}
                    </div>
                  </TabsContent>

                  <TabsContent value="discipline" className="relative min-h-[400px] animate-in fade-in duration-300">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
                      <div className="flex items-center gap-5 p-6 bg-yellow-400/5 border border-yellow-400/20 rounded-[2rem] shadow-sm">
                        <div className="h-20 w-14 bg-yellow-400 rounded-lg shadow-xl border-2 border-yellow-500 flex items-center justify-center transform -rotate-6">
                            <span className="text-3xl font-black text-yellow-900">2</span>
                        </div>
                        <div className="space-y-1">
                            <h4 className="font-black text-lg uppercase italic tracking-tighter">Amarillas</h4>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase opacity-60">Histórico de temporada</p>
                        </div>
                      </div>
                    </div>
                    <ComingSoonOverlay />
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* --- DIÁLOGO: EDITOR DE ESTADÍSTICAS POR PARTIDO --- */}
      <Dialog open={!!editingMatchStats} onOpenChange={(open) => !open && setEditingMatchStats(null)}>
        <DialogContent className="max-w-md p-0 overflow-hidden rounded-3xl">
          <DialogHeader className="p-6 bg-muted/30 border-b">
            <DialogTitle className="text-xl font-headline flex items-center gap-2">
               <Target className="h-5 w-5 text-primary" /> Editar Estadísticas
            </DialogTitle>
            <DialogDescription className="sr-only">Formulario para ajustar métricas de partido</DialogDescription>
          </DialogHeader>

          <div className="p-6 space-y-8">
            <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-[10px] font-bold text-amber-800 leading-tight uppercase tracking-tight">
                ADVERTENCIA: Estos ajustes afectan directamente el acta oficial del partido y el histórico del club.
              </p>
            </div>
          </div>

          <DialogFooter className="p-6 bg-muted/30 border-t">
            <Button variant="ghost" onClick={() => setEditingMatchStats(null)} className="flex-1 font-bold text-slate-400">CANCELAR</Button>
            <Button onClick={handleSaveMatchStats} className="flex-1 gap-2 font-headline bg-primary rounded-xl shadow-lg">
              <Save className="h-4 w-4" /> GUARDAR CAMBIOS
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
