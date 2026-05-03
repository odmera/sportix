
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
  PlusCircle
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

// Helper para etiquetas con números tradicionales solo para volantes
const getPositionLabel = (pos: string) => {
  const labels: Record<string, string> = {
    'Mediocentro': 'Mediocentro (5)',
    'Volante Mixto': 'Volante Mixto (8)',
    'Volante Creación': 'Volante Creación (10)',
  };
  return labels[pos] || pos;
};

// Orden táctico general solicitado: Portero -> Defensas -> Laterales -> Volantes -> Extremos -> Delanteros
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

// --- MOCK DATA PARA HISTORIAL DE PARTIDOS ---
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
    bio: "Real Quibdó, São Paulo Cali, Galatic FC",
    achievements: "Copa Claro, Liga Valle",
    videos: ["https://youtube.com/ejemplo1", "https://youtube.com/ejemplo2"]
  });
  const [newVideoUrl, setNewVideoUrl] = useState("");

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

  // Load CV Data when viewing player
  useEffect(() => {
    if (viewingPlayer) {
      const isBarbas = `${viewingPlayer.first_name} ${viewingPlayer.last_name} ${viewingPlayer.nickname || ''}`.toLowerCase().includes('barbas');
      
      if (isBarbas) {
        setCvData({
          bio: "Real Quibdó, São Paulo Cali, Galatic FC",
          achievements: "Copa Claro, Liga Valle",
          videos: ["https://youtube.com/ejemplo1", "https://youtube.com/ejemplo2"]
        });
      } else {
        setCvData({
          bio: "",
          achievements: "",
          videos: []
        });
      }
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

  const handleSaveCV = () => {
    // Aquí conectarías con tu API de Supabase en el futuro
    // supabase.from('players').update({ cv_bio: cvData.bio, ... }).eq('id', viewingPlayer.id)
    toast({ title: "Hoja de Vida Guardada", description: "La información se ha actualizado (Simulado)." });
    setIsEditingCV(false);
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
          <DialogContent className="max-w-3xl max-h-[95vh] overflow-y-auto p-0">
            <DialogHeader className="p-6 pb-0">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <DialogTitle className="text-2xl font-headline">
                    {editingPlayer ? `Editar: ${editingPlayer.first_name}` : 'Registro de Jugador'}
                  </DialogTitle>
                  <DialogDescription>
                    {isStep1Valid 
                      ? 'Puedes guardar ahora o completar el perfil para mayor detalle.' 
                      : 'Completa la información básica obligatoria para habilitar el guardado.'}
                  </DialogDescription>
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
                             <Switch checked={player.enabled} onCheckedChange={() => togglePlayerStatus(player)} />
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
        <DialogContent className="max-w-3xl p-0 overflow-hidden">
          <DialogHeader className="sr-only">
            <DialogTitle>Ficha Técnica: {viewingPlayer?.first_name}</DialogTitle>
            <DialogDescription>Perfil detallado del jugador con estadísticas y datos de salud.</DialogDescription>
          </DialogHeader>
          
          {viewingPlayer && (
            <div className="flex flex-col">
              <div className="h-32 bg-primary relative">
                <div className="absolute -bottom-12 left-8">
                  <div className="border-4 border-white rounded-full overflow-hidden shadow-xl bg-white h-24 w-24">
                    <Avatar className="h-full w-full">
                      <AvatarImage src={viewingPlayer.photo_url} className="object-cover" />
                      <AvatarFallback className="bg-muted text-primary text-2xl font-bold">
                        {viewingPlayer.first_name[0]}{viewingPlayer.last_name[0]}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                </div>
                
                <div className="absolute top-4 right-8">
                   <Badge className="bg-white/20 text-white border-white/30 backdrop-blur-md text-xl font-black py-1 px-3">
                      #{viewingPlayer.shirt_number || '--'}
                   </Badge>
                </div>

                <div className="absolute bottom-4 right-8 flex gap-2">
                  <Button 
                    variant="secondary" 
                    size="sm" 
                    className="h-8 gap-2 bg-white/90 backdrop-blur-sm"
                    onClick={() => openEditForm(viewingPlayer)}
                  >
                    <Edit2 className="h-3.5 w-3.5" /> Editar Datos
                  </Button>
                  {viewingPlayer.photo_url && (
                    <>
                      <Button 
                        variant="secondary" 
                        size="sm" 
                        className="h-8 gap-2 bg-white/90 backdrop-blur-sm"
                        onClick={() => handleDownloadPhoto(viewingPlayer.photo_url!, viewingPlayer.first_name)}
                      >
                        <Download className="h-3.5 w-3.5" /> Descargar Foto
                      </Button>
                    </>
                  )}
                </div>
              </div>

              <div className="pt-16 px-8 pb-8">
                <div className="mb-6">
                  <div className="flex items-center gap-3">
                    <h2 className="text-3xl font-bold font-headline">
                      {viewingPlayer.first_name} {viewingPlayer.last_name}
                    </h2>
                  </div>
                  {viewingPlayer.nickname && (
                    <p className="text-primary font-bold italic text-lg -mt-1">"{viewingPlayer.nickname}"</p>
                  )}
                  <p className="text-muted-foreground font-bold uppercase tracking-widest text-xs mt-1">
                    {getPositionLabel(viewingPlayer.position)} • {teams.find(t => t.id === viewingPlayer.team_id)?.name}
                  </p>
                </div>

                <Tabs defaultValue="general" className="w-full">
                  <TabsList className="w-full justify-start border-b rounded-none bg-transparent h-auto p-0 mb-6 overflow-x-auto scrollbar-hide">
                    <TabsTrigger value="general" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent pb-2 px-4 whitespace-nowrap">Información</TabsTrigger>
                    <TabsTrigger value="cv" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent pb-2 px-4 whitespace-nowrap">Hoja de Vida</TabsTrigger>
                    <TabsTrigger value="health" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent pb-2 px-4 whitespace-nowrap">Salud</TabsTrigger>
                    <TabsTrigger value="stats" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent pb-2 px-4 whitespace-nowrap">Resumen</TabsTrigger>
                    <TabsTrigger value="history" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent pb-2 px-4 whitespace-nowrap">Partidos</TabsTrigger>
                    <TabsTrigger value="discipline" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent pb-2 px-4 whitespace-nowrap">Disciplina</TabsTrigger>
                  </TabsList>

                  <TabsContent value="general" className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-4">
                        <h3 className="text-sm font-bold flex items-center gap-2 border-b pb-2">
                          <FileText className="h-4 w-4 text-primary" /> Datos Personales
                        </h3>
                        <div className="space-y-3 text-sm">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Documento</span>
                            <span className="font-medium">{viewingPlayer.doc_type}: {viewingPlayer.doc_num}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">F. Nacimiento</span>
                            <span className="font-medium">{viewingPlayer.birth_date ? format(new Date(viewingPlayer.birth_date), 'dd/MM/yyyy') : 'N/A'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Edad</span>
                            <span className="font-bold text-primary">{calculateAge(viewingPlayer.birth_date)} años</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Correo</span>
                            <span className="font-medium">{viewingPlayer.email || 'N/A'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Teléfono</span>
                            <span className="font-medium">{viewingPlayer.phone || 'N/A'}</span>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-4">
                        <h3 className="text-sm font-bold flex items-center gap-2 border-b pb-2">
                          <Activity className="h-4 w-4 text-primary" /> Perfil Físico
                        </h3>
                        <div className="space-y-3 text-sm">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Estatura / Peso</span>
                            <span className="font-medium">{viewingPlayer.height ? `${viewingPlayer.height}cm` : 'N/A'} / {viewingPlayer.weight ? `${viewingPlayer.weight}kg` : 'N/A'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground flex items-center gap-1">
                               <Footprints className="h-3 w-3" /> Pie Hábil
                            </span>
                            <span className="font-medium">{viewingPlayer.preferred_foot || 'N/A'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Posición Secundaria</span>
                            <span className="font-medium">{viewingPlayer.position_secondary ? getPositionLabel(viewingPlayer.position_secondary) : 'Ninguna'}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  {/* --- HOJA DE VIDA CONTENT --- */}
                  <TabsContent value="cv" className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold flex items-center gap-2 border-b pb-2 w-full">
                        <Users className="h-4 w-4 text-primary" /> Trayectoria y Promoción
                      </h3>
                      {!isEditingCV && (
                        <Button variant="outline" size="sm" className="h-8 gap-2 ml-4" onClick={() => setIsEditingCV(true)}>
                          <Edit2 className="h-3.5 w-3.5" /> Editar
                        </Button>
                      )}
                    </div>

                    {isEditingCV ? (
                      <div className="space-y-6 animate-in fade-in duration-300">
                        <div className="space-y-3">
                          <Label className="text-xs font-black uppercase text-muted-foreground">Recorrido Deportivo</Label>
                          <Textarea 
                            value={cvData.bio} 
                            onChange={(e) => setCvData({...cvData, bio: e.target.value})}
                            placeholder="Cuéntanos tu recorrido (Clubes anteriores, formación...)"
                            className="min-h-[100px] text-sm"
                          />
                        </div>
                        <div className="space-y-3">
                          <Label className="text-xs font-black uppercase text-muted-foreground">Logros y Campeonatos</Label>
                          <Textarea 
                            value={cvData.achievements} 
                            onChange={(e) => setCvData({...cvData, achievements: e.target.value})}
                            placeholder="Títulos, distinciones o participaciones destacadas..."
                            className="min-h-[100px] text-sm"
                          />
                        </div>
                        <div className="space-y-4">
                          <Label className="text-xs font-black uppercase text-muted-foreground">Videos de Highlights (YouTube/Otros)</Label>
                          <div className="flex gap-2">
                            <Input 
                              placeholder="Pegar link del video..." 
                              value={newVideoUrl}
                              onChange={(e) => setNewVideoUrl(e.target.value)}
                            />
                            <Button size="icon" onClick={addVideo} type="button">
                              <PlusCircle className="h-5 w-5" />
                            </Button>
                          </div>
                          <div className="grid grid-cols-1 gap-2">
                            {cvData.videos.map((url, idx) => (
                              <div key={idx} className="flex items-center justify-between p-2 bg-muted/50 rounded-lg text-xs truncate">
                                <span className="truncate flex-1">{url}</span>
                                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => removeVideo(idx)}>
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="flex gap-3 pt-4 border-t">
                          <Button onClick={handleSaveCV} className="flex-1 gap-2"><Check className="h-4 w-4" /> Guardar Hoja de Vida</Button>
                          <Button variant="ghost" onClick={() => setIsEditingCV(false)} className="flex-1">Cancelar</Button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-8 animate-in fade-in duration-300">
                        <div className="space-y-3">
                          <p className="text-[10px] font-black uppercase text-primary tracking-widest">TRAYECTORIA</p>
                          <div className="p-4 rounded-xl bg-muted/20 border-l-4 border-primary">
                            <p className="text-sm italic leading-relaxed text-slate-700">
                              {cvData.bio || "No hay trayectoria registrada."}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <p className="text-[10px] font-black uppercase text-primary tracking-widest">LOGROS</p>
                          <div className="p-4 rounded-xl bg-amber-50 border border-amber-100 flex items-start gap-3">
                            <Trophy className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                            <p className="text-sm font-medium text-slate-700">
                              {cvData.achievements || "Sin logros registrados."}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <p className="text-[10px] font-black uppercase text-primary tracking-widest">VIDEOS / HIGHLIGHTS</p>
                          <div className="grid grid-cols-1 gap-2">
                            {cvData.videos.length > 0 ? cvData.videos.map((url, idx) => (
                              <a 
                                key={idx} 
                                href={url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="flex items-center gap-3 p-3 bg-white border rounded-xl hover:bg-primary/5 transition-all group"
                              >
                                <Video className="h-4 w-4 text-primary" />
                                <span className="text-xs font-bold text-slate-600 truncate flex-1">{url}</span>
                                <ExternalLink className="h-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                              </a>
                            )) : (
                              <p className="text-xs text-muted-foreground italic">No hay videos disponibles.</p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="health" className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-4">
                        <h3 className="text-sm font-bold flex items-center gap-2 border-b pb-2">
                          <Phone className="h-4 w-4 text-primary" /> Contacto de Emergencia
                        </h3>
                        <div className="p-4 rounded-lg bg-muted/30 border space-y-3 text-sm">
                           <div className="flex justify-between">
                              <span className="text-muted-foreground">Nombre</span>
                              <span className="font-bold">{viewingPlayer.emergency_contact_name || 'No registrado'}</span>
                           </div>
                           <div className="flex justify-between">
                              <span className="text-muted-foreground">Teléfono</span>
                              <span className="font-bold text-primary">{viewingPlayer.emergency_contact_phone || 'No registrado'}</span>
                           </div>
                        </div>
                      </div>
                      <div className="space-y-4">
                        <h3 className="text-sm font-bold flex items-center gap-2 border-b pb-2">
                          <Stethoscope className="h-4 w-4 text-primary" /> Salud
                        </h3>
                        <div className="space-y-3 text-sm">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">RH</span>
                            <span className="font-medium">{viewingPlayer.blood_type || 'N/A'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">EPS</span>
                            <span className="font-medium">{viewingPlayer.health_provider || 'N/A'}</span>
                          </div>
                          <div className="mt-4 pt-2 border-t">
                             <Label className="text-[10px] uppercase text-muted-foreground font-black">Observaciones Médicas</Label>
                             <p className="mt-1 p-3 rounded bg-amber-50 border border-amber-100 text-xs italic">
                                {viewingPlayer.medical_notes || 'Sin observaciones registradas.'}
                             </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="stats" className="relative min-h-[300px]">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4">
                        {viewingPlayer.position === 'Portero' ? (
                          <>
                            <div className="flex flex-col items-center justify-center p-4 rounded-lg bg-secondary/30 border">
                                <Zap className="h-5 w-5 text-amber-500 mb-2" />
                                <span className="text-2xl font-black">12</span>
                                <span className="text-[10px] uppercase font-bold text-muted-foreground">Partidos</span>
                            </div>
                            <div className="flex flex-col items-center justify-center p-4 rounded-lg bg-secondary/30 border">
                                <Shield className="h-5 w-5 text-primary mb-2" />
                                <span className="text-2xl font-black">4</span>
                                <span className="text-[10px] uppercase font-bold text-muted-foreground">Vallas Invictas</span>
                            </div>
                            <div className="flex flex-col items-center justify-center p-4 rounded-lg bg-secondary/30 border">
                                <Activity className="h-5 w-5 text-green-600 mb-2" />
                                <span className="text-2xl font-black">35</span>
                                <span className="text-[10px] uppercase font-bold text-muted-foreground">Atajadas</span>
                            </div>
                            <div className="flex flex-col items-center justify-center p-4 rounded-lg bg-secondary/30 border">
                                <Trophy className="h-5 w-5 text-primary mb-2" />
                                <span className="text-2xl font-black">7.8</span>
                                <span className="text-[10px] uppercase font-bold text-muted-foreground">Calificación</span>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="flex flex-col items-center justify-center p-4 rounded-lg bg-secondary/30 border">
                                <Zap className="h-5 w-5 text-amber-500 mb-2" />
                                <span className="text-2xl font-black">12</span>
                                <span className="text-[10px] uppercase font-bold text-muted-foreground">Partidos</span>
                            </div>
                            <div className="flex flex-col items-center justify-center p-4 rounded-lg bg-secondary/30 border">
                                <Target className="h-5 w-5 text-primary mb-2" />
                                <span className="text-2xl font-black">5</span>
                                <span className="text-[10px] uppercase font-bold text-muted-foreground">Goles</span>
                            </div>
                            <div className="flex flex-col items-center justify-center p-4 rounded-lg bg-secondary/30 border">
                                <Activity className="h-5 w-5 text-green-600 mb-2" />
                                <span className="text-2xl font-black">3</span>
                                <span className="text-[10px] uppercase font-bold text-muted-foreground">Asistencias</span>
                            </div>
                            <div className="flex flex-col items-center justify-center p-4 rounded-lg bg-secondary/30 border">
                                <Trophy className="h-5 w-5 text-primary mb-2" />
                                <span className="text-2xl font-black">7.5</span>
                                <span className="text-[10px] uppercase font-bold text-muted-foreground">Calificación</span>
                            </div>
                          </>
                        )}
                    </div>
                    <div className="mt-6 p-4 rounded-lg bg-muted/20 border-dashed border-2">
                        <p className="text-xs text-center text-muted-foreground">
                            Este es un resumen histórico. Para ver el detalle por cada encuentro, ve a la pestaña "Partidos".
                        </p>
                    </div>
                    <ComingSoonOverlay message="Analítica Detallada" />
                  </TabsContent>

                  {/* --- SECCIÓN: ESTADÍSTICAS POR PARTIDO --- */}
                  <TabsContent value="history" className="space-y-4">
                    <h3 className="text-sm font-bold flex items-center gap-2 border-b pb-2 uppercase tracking-widest text-primary">
                      <History className="h-4 w-4" /> Estadísticas por partido
                    </h3>
                    
                    <div className="space-y-3">
                      {MOCK_MATCH_HISTORY.map((match) => (
                        <div 
                          key={match.id} 
                          className="flex items-center justify-between p-4 bg-white border rounded-xl shadow-sm hover:shadow-md transition-all cursor-pointer group"
                          onClick={() => setEditingMatchStats(match)}
                        >
                          <div className="flex flex-col">
                            <span className="text-xs font-bold text-muted-foreground">{format(new Date(match.date), 'dd MMM, yyyy', { locale: es })}</span>
                            <span className="font-bold text-sm">vs. {match.rival}</span>
                          </div>
                          
                          <div className="flex items-center gap-4">
                            <div className="flex items-center gap-3 text-sm">
                              {match.goals > 0 && <span title="Goles">⚽ {match.goals}</span>}
                              {match.assists > 0 && <span title="Asistencias">🎯 {match.assists}</span>}
                              {match.yellow_card && <div className="h-4 w-3 bg-amber-400 rounded-sm shadow-sm" title="Amarilla" />}
                              {match.red_card && <div className="h-4 w-3 bg-red-600 rounded-sm shadow-sm" title="Roja" />}
                              {!match.goals && !match.assists && !match.yellow_card && !match.red_card && <span className="text-muted-foreground/30 font-black">-</span>}
                            </div>
                            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </TabsContent>

                  <TabsContent value="discipline" className="relative min-h-[300px]">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
                      <div className="flex items-center gap-4 p-6 bg-yellow-400/10 border border-yellow-400/30 rounded-xl">
                        <div className="h-16 w-12 bg-yellow-400 rounded shadow-md border-2 border-yellow-500 flex items-center justify-center">
                            <span className="text-2xl font-black text-yellow-900">2</span>
                        </div>
                        <div>
                            <h4 className="font-bold text-lg">Tarjetas Amarillas</h4>
                            <p className="text-sm text-muted-foreground">Acumuladas en la temporada actual.</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4 p-6 bg-red-500/10 border border-red-500/30 rounded-xl">
                        <div className="h-16 w-12 bg-red-500 rounded shadow-md border-2 border-red-600 flex items-center justify-center">
                            <span className="text-2xl font-black text-white">0</span>
                        </div>
                        <div>
                            <h4 className="font-bold text-lg">Tarjetas Rojas</h4>
                            <p className="text-sm text-muted-foreground">Expulsiones directas o doble amarilla.</p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="mx-6 p-4 bg-primary/5 border rounded-lg flex items-center gap-3">
                        <div className="h-2 w-2 rounded-full bg-green-600 animate-pulse" />
                        <p className="text-xs font-bold text-primary">HABILITADO: El jugador no presenta sanciones pendientes.</p>
                    </div>
                    
                    <ComingSoonOverlay />
                  </TabsContent>
                </Tabs>

                <Button className="w-full mt-8" variant="outline" onClick={() => setIsProfileOpen(false)}>Cerrar Ficha</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* --- DIÁLOGO: EDITOR DE ESTADÍSTICAS POR PARTIDO (MATCH STATS EDITOR) --- */}
      <Dialog open={!!editingMatchStats} onOpenChange={(open) => !open && setEditingMatchStats(null)}>
        <DialogContent className="max-w-md p-0 overflow-hidden">
          <DialogHeader className="p-6 bg-muted/30 border-b">
            <DialogTitle className="text-xl font-headline flex items-center gap-2">
               <Target className="h-5 w-5 text-primary" /> Editar Estadísticas
            </DialogTitle>
            <DialogDescription className="text-xs font-bold uppercase">
               vs. {editingMatchStats?.rival} • {editingMatchStats?.date}
            </DialogDescription>
          </DialogHeader>

          <div className="p-6 space-y-8">
            <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-[10px] font-bold text-amber-800 leading-tight">
                ADVERTENCIA: Estos ajustes afectan directamente el acta oficial del partido y la tabla de goleadores.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-8">
              <div className="space-y-4">
                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                   ⚽ GOLES
                </Label>
                <div className="flex items-center gap-3">
                  <Button 
                    variant="outline" 
                    size="icon" 
                    className="h-10 w-10 rounded-xl"
                    onClick={() => setEditingMatchStats({...editingMatchStats, goals: Math.max(0, editingMatchStats.goals - 1)})}
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="text-2xl font-black w-8 text-center">{editingMatchStats?.goals}</span>
                  <Button 
                    variant="outline" 
                    size="icon" 
                    className="h-10 w-10 rounded-xl"
                    onClick={() => setEditingMatchStats({...editingMatchStats, goals: editingMatchStats.goals + 1})}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="space-y-4">
                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                   🎯 ASISTENCIAS
                </Label>
                <div className="flex items-center gap-3">
                  <Button 
                    variant="outline" 
                    size="icon" 
                    className="h-10 w-10 rounded-xl"
                    onClick={() => setEditingMatchStats({...editingMatchStats, assists: Math.max(0, editingMatchStats.assists - 1)})}
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="text-2xl font-black w-8 text-center">{editingMatchStats?.assists}</span>
                  <Button 
                    variant="outline" 
                    size="icon" 
                    className="h-10 w-10 rounded-xl"
                    onClick={() => setEditingMatchStats({...editingMatchStats, assists: editingMatchStats.assists + 1})}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-dashed">
              <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Sanciones</Label>
              <div className="grid grid-cols-1 gap-3">
                <div className="flex items-center justify-between p-3 rounded-xl border bg-muted/10">
                   <div className="flex items-center gap-3">
                      <div className="h-6 w-4 bg-amber-400 rounded shadow-sm" />
                      <span className="text-xs font-bold">Tarjeta Amarilla</span>
                   </div>
                   <Switch 
                     checked={editingMatchStats?.yellow_card} 
                     onCheckedChange={(checked) => setEditingMatchStats({...editingMatchStats, yellow_card: checked})}
                   />
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl border bg-muted/10">
                   <div className="flex items-center gap-3">
                      <div className="h-6 w-4 bg-red-600 rounded shadow-sm" />
                      <span className="text-xs font-bold">Tarjeta Roja</span>
                   </div>
                   <Switch 
                     checked={editingMatchStats?.red_card} 
                     onCheckedChange={(checked) => setEditingMatchStats({...editingMatchStats, red_card: checked})}
                   />
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="p-6 bg-muted/30 border-t">
            <Button variant="ghost" onClick={() => setEditingMatchStats(null)} className="flex-1">Cancelar</Button>
            <Button onClick={handleSaveMatchStats} className="flex-1 gap-2 font-headline bg-primary">
              <Save className="h-4 w-4" /> Guardar Cambios
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
