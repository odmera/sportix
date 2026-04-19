
"use client"

import { useRef, useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { 
  Shield, 
  Plus, 
  Trash2, 
  UserCircle, 
  Camera, 
  Palette, 
  Search, 
  ChevronLeft,
  Settings2,
  Edit2,
  PlusCircle,
  Check,
  Layout,
  Lock,
  AlertCircle,
  Users,
  Save,
  Power,
  PowerOff,
  Mail
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { ALLOWED_ADMIN_EMAILS } from '@/lib/config'
import { uploadFile } from '@/lib/supabase/storage'

interface TeamEntry {
  id: string;
  name: string;
  category: string;
  level: string;
  ageCategory: string;
  identityColor: string;
  logoFile: File | null;
  logoPreview: string | null;
  logoUrl?: string;
}

const colorPresets = [
  { name: 'Teal', value: '180 100% 25.1%' },
  { name: 'Forest', value: '120 39.2% 40%' },
  { name: 'Goldenrod', value: '45 80.5% 42.9%' },
  { name: 'Slate', value: '220 14.3% 34.3%' },
  { name: 'Crimson', value: '340 82% 52%' },
  { name: 'Indigo', value: '250 80% 55%' },
  { name: 'Sky', value: '200 80% 45%' },
  { name: 'Violet', value: '270 70% 50%' },
  { name: 'Orange', value: '25 90% 50%' },
  { name: 'Emerald', value: '150 80% 40%' },
  { name: 'Rose', value: '350 80% 60%' },
  { name: 'Deep Sea', value: '210 100% 20%' },
];

const generateMockData = () => {
  const suffixes = ['FC', 'Club', 'Sport', 'United', 'Real', 'Atlético'];
  const cities = ['Cali', 'Medellín', 'Bogotá', 'Palmira', 'Jamundí'];
  const names = ['Oscar Mera', 'Juan Pérez', 'Carlos Ruiz', 'Andrés Silva', 'Mateo Casas'];
  
  const randomSuffix = suffixes[Math.floor(Math.random() * suffixes.length)];
  const randomCity = cities[Math.floor(Math.random() * cities.length)];
  const randomName = names[Math.floor(Math.random() * names.length)];
  const randomNum = Math.floor(100 + Math.random() * 900);
  
  const clubName = `${randomSuffix} ${randomCity} ${randomNum}`;
  const shortName = clubName.split(' ').map(w => w[0]).join('').toUpperCase();
  
  return {
    clubName,
    shortName,
    foundation: (2010 + Math.floor(Math.random() * 15)).toString(),
    description: `El mejor club de ${randomCity}. Formando campeones desde siempre.`,
    adminName: randomName,
    adminDoc: `1144${Math.floor(100000 + Math.random() * 900000)}`,
    adminPhone: `3${Math.floor(100000000 + Math.random() * 900000000)}`,
    adminEmail: `test-${randomNum}@sportix.app`,
    adminPass: 'password123',
    instagram: `@${shortName.toLowerCase()}_oficial`,
    facebook: `${shortName.toLowerCase()}club`
  };
};

export default function ClubesPage() {
  const router = useRouter()
  const { toast } = useToast()
  const supabase = createClient()
  
  const [view, setView] = useState<'list' | 'create' | 'edit'>('list')
  const [loading, setLoading] = useState(false)
  const [clubs, setClubs] = useState<any[]>([])
  const [isLoadingClubs, setIsLoadingClubs] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null)
  
  const formRef = useRef<HTMLFormElement>(null)
  const clubLogoInputRef = useRef<HTMLInputElement>(null)
  
  const [clubColor, setClubColor] = useState('180 100% 25.1%')
  const [clubLogoFile, setClubLogoFile] = useState<File | null>(null)
  const [clubLogoPreview, setClubLogoPreview] = useState<string | null>(null)
  const [shortNameValue, setShortNameValue] = useState('')
  const [mockData, setMockData] = useState<any>(null);
  const [editingClub, setEditingClub] = useState<any>(null);

  const [teams, setTeams] = useState<TeamEntry[]>([])

  useEffect(() => {
    const checkAccess = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user || !ALLOWED_ADMIN_EMAILS.includes(user.email || '')) {
        setIsAuthorized(false)
        setIsLoadingClubs(false)
        return
      }
      setIsAuthorized(true)
      fetchClubs()
    }
    checkAccess()
  }, [supabase]);

  useEffect(() => {
    if (view === 'create') {
      const data = generateMockData();
      setMockData(data);
      setShortNameValue(data.shortName);
      setTeams([{ 
        id: crypto.randomUUID(), 
        name: 'Equipo Masculino A', 
        category: 'Masculino', 
        level: 'Amateur', 
        ageCategory: 'Libre', 
        identityColor: 'bg-red-600',
        logoFile: null,
        logoPreview: null
      }]);
    }
  }, [view]);

  const fetchClubs = async () => {
    setIsLoadingClubs(true)
    try {
      const { data, error } = await supabase
        .from('clubs')
        .select('*, teams(count)')
        .order('is_active', { ascending: false })
        .order('name', { ascending: true })
      
      if (error) throw error
      setClubs(data || [])
    } catch (error: any) {
      console.error('Error al cargar clubes:', error.message)
    } finally {
      setIsLoadingClubs(false)
    }
  }

  const handleToggleActive = async (club: any) => {
    const newStatus = !club.is_active;
    try {
      const { error } = await supabase
        .from('clubs')
        .update({ is_active: newStatus })
        .eq('id', club.id);
      
      if (error) throw error;
      
      setClubs(prev => prev.map(c => c.id === club.id ? { ...c, is_active: newStatus } : c)
        .sort((a, b) => Number(b.is_active) - Number(a.is_active)));
      
      toast({ 
        title: newStatus ? "Club Activado" : "Club Desactivado", 
        description: `El club ${club.name} ha sido ${newStatus ? 'habilitado' : 'inhabilitado'}.` 
      });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message });
    }
  };

  const handleEditClick = async (club: any) => {
    setLoading(true);
    try {
      const [{ data: teamData }, { data: memberData }] = await Promise.all([
        supabase.from('teams').select('*').eq('club_id', club.id),
        supabase.from('club_members').select('email').eq('user_id', club.user_id).single()
      ]);

      setEditingClub({
        ...club,
        owner_email: memberData?.email || 'N/A'
      });
      setClubColor(club.primary_color || '180 100% 25.1%');
      setShortNameValue(club.short_name || '');
      setClubLogoPreview(club.logo_url || null);
      
      if (teamData) {
        setTeams(teamData.map(t => ({
          id: t.id,
          name: t.name,
          category: t.category || '',
          level: t.level || '',
          ageCategory: t.age_category || '',
          identityColor: t.identity_color || '',
          logoFile: null,
          logoPreview: t.logo_url || null,
          logoUrl: t.logo_url
        })));
      }

      setView('edit');
    } catch (error: any) {
      console.error("Error al cargar club:", error);
      toast({ variant: "destructive", title: "Error", description: "No se pudieron cargar los datos completos del club." });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveClub = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!isAuthorized) return;
    setLoading(true)

    const formData = new FormData(e.currentTarget)
    let clubLogoUrl = editingClub?.logo_url || null;

    try {
      // 1. Subir logo del club si cambió
      if (clubLogoFile) {
        const fileName = `logos/club-${Date.now()}.${clubLogoFile.name.split('.').pop()}`;
        clubLogoUrl = await uploadFile('clubs', fileName, clubLogoFile);
      }

      // 2. Procesar equipos y sus logos
      const processedTeams = await Promise.all(teams.map(async (team) => {
        let teamLogoUrl = team.logoUrl || null;
        if (team.logoFile) {
          const teamFileName = `teams/team-${team.id}-${Date.now()}.${team.logoFile.name.split('.').pop()}`;
          teamLogoUrl = await uploadFile('clubs', teamFileName, team.logoFile);
        }
        return {
          id: team.id,
          name: team.name,
          category: team.category,
          level: team.level,
          age_category: team.ageCategory,
          identity_color: team.identityColor,
          logo_url: teamLogoUrl
        };
      }));

      const clubPayload = {
        name: formData.get('clubName') as string,
        short_name: shortNameValue,
        primary_color: clubColor,
        foundation_year: formData.get('foundation') ? parseInt(formData.get('foundation') as string) : null,
        description: formData.get('description') as string,
        logo_url: clubLogoUrl,
        instagram_url: formData.get('instagram') as string,
        facebook_url: formData.get('facebook') as string,
        is_active: formData.get('clubActive') === 'on',
        owner_first_name: (formData.get('adminName') as string).split(' ')[0],
        owner_last_name: (formData.get('adminName') as string).split(' ').slice(1).join(' '),
        owner_identification: formData.get('adminDoc') as string,
        owner_phone: formData.get('adminPhone') as string,
      };

      if (view === 'edit' && editingClub) {
        // Actualizar Club
        const { error: clubError } = await supabase
          .from('clubs')
          .update(clubPayload)
          .eq('id', editingClub.id);
        
        if (clubError) throw clubError;

        // Actualizar Equipos
        for (const t of processedTeams) {
          const { error: tError } = await supabase
            .from('teams')
            .upsert({ ...t, club_id: editingClub.id }, { onConflict: 'id' });
          if (tError) throw tError;
        }

        toast({ title: "Club Actualizado", description: "Los cambios se guardaron correctamente." });
      } else {
        // Registro Nuevo
        const fullData = {
          club: {
            ...clubPayload,
            name: clubPayload.name,
            isActive: clubPayload.is_active,
            identityColor: clubPayload.primary_color,
            shortName: clubPayload.short_name,
            logoUrl: clubPayload.logo_url,
            foundationYear: clubPayload.foundation_year,
            socials: { instagram: clubPayload.instagram_url, facebook: clubPayload.facebook_url }
          },
          admin: {
            fullName: formData.get('adminName'),
            idNumber: formData.get('adminDoc'),
            phone: formData.get('adminPhone'),
            email: formData.get('adminEmail'),
            password: formData.get('adminPass')
          },
          teams: processedTeams
        };

        const response = await fetch('/api/create-establishment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(fullData),
        });

        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'No se pudo crear el club.');

        toast({ title: "Registro Exitoso", description: `El club "${fullData.club.name}" ha sido creado.` });
      }

      setView('list');
      setEditingClub(null);
      fetchClubs();

    } catch (error: any) {
      toast({ variant: "destructive", title: "Error en la operación", description: error.message });
    } finally {
      setLoading(false)
    }
  }

  const filteredClubs = useMemo(() => {
    return clubs.filter(c => 
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      `${c.owner_first_name} ${c.owner_last_name}`.toLowerCase().includes(searchTerm.toLowerCase())
    )
  }, [clubs, searchTerm])

  if (isAuthorized === null) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    )
  }

  if ((view === 'create' || view === 'edit') && isAuthorized) {
    const isEdit = view === 'edit';
    return (
      <main className="max-w-5xl mx-auto space-y-8 pb-12 animate-in slide-in-from-bottom-4 duration-500">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => { setView('list'); setEditingClub(null); }} className="rounded-full">
            <ChevronLeft className="h-6 w-6" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold font-headline">{isEdit ? 'Editar Ecosistema' : 'Configurar Ecosistema'}</h1>
            <p className="text-muted-foreground text-sm">Gestiona la identidad y administración de {isEdit ? editingClub.name : 'un nuevo club'}.</p>
          </div>
        </div>

        <form ref={formRef} onSubmit={handleSaveClub} className="space-y-8">
          <Card className="shadow-md border-t-4 overflow-hidden" style={{ borderColor: `hsl(${clubColor})` }}>
            <CardHeader className="bg-muted/10 border-b">
              <div className="flex items-center gap-3">
                 <Layout className="h-5 w-5 text-primary" />
                 <div>
                    <CardTitle className="font-headline text-xl">Identidad Visual</CardTitle>
                    <CardDescription>Branding institucional y color de la plataforma.</CardDescription>
                 </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                <div className="md:col-span-5 space-y-6">
                   <div className="flex flex-col items-center p-6 rounded-2xl bg-muted/20 border-2 border-dashed border-muted-foreground/20">
                      <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-4">Escudo Institucional</Label>
                      <div 
                        className="h-32 w-32 rounded-full border-4 border-white shadow-2xl flex items-center justify-center text-white cursor-pointer overflow-hidden transition-all hover:scale-105 active:scale-95 group relative"
                        style={{ backgroundColor: `hsl(${clubColor})` }}
                        onClick={() => clubLogoInputRef.current?.click()}
                      >
                        {clubLogoPreview ? <img src={clubLogoPreview} alt="Preview" className="h-full w-full object-cover" /> : <Shield className="h-14 w-14" />}
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <Camera className="h-6 w-6 text-white" />
                        </div>
                      </div>
                      <input type="file" ref={clubLogoInputRef} className="hidden" accept="image/*" onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) { setClubLogoFile(file); setClubLogoPreview(URL.createObjectURL(file)); }
                      }}/>
                   </div>
                   <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="clubName">Nombre Completo *</Label>
                        <Input id="clubName" name="clubName" defaultValue={isEdit ? editingClub.name : mockData?.clubName} placeholder="Ej: Real Amigos Fútbol Club" required onChange={(e) => !isEdit && setShortNameValue(e.target.value.split(' ').map(w => w[0]).join('').toUpperCase())} className="h-11" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="shortName">Siglas / Nombre Corto *</Label>
                        <Input id="shortName" name="shortName" required value={shortNameValue} onChange={(e) => setShortNameValue(e.target.value.toUpperCase())} className="h-11 font-bold tracking-widest" />
                      </div>
                   </div>
                </div>
                <div className="md:col-span-7 space-y-6">
                   <div className="space-y-4 p-5 rounded-2xl bg-primary/5 border border-primary/10">
                      <Label className="flex items-center gap-2 font-black uppercase tracking-widest text-[10px] text-primary">
                         <Palette className="h-3.5 w-3.5" /> Color de Marca (Interfaz)
                      </Label>
                      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                        {colorPresets.map((color) => (
                          <button
                            key={color.name}
                            type="button"
                            onClick={() => setClubColor(color.value)}
                            className={cn(
                              "h-10 w-full rounded-lg transition-all border-2 flex items-center justify-center",
                              clubColor === color.value ? "border-primary scale-110 shadow-lg" : "border-white hover:border-primary/20"
                            )}
                            style={{ backgroundColor: `hsl(${color.value})` }}
                            title={color.name}
                          >
                            {clubColor === color.value && <Check className="h-4 w-4 text-white" />}
                          </button>
                        ))}
                      </div>
                   </div>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="foundation">Fundación</Label>
                        <Input id="foundation" name="foundation" defaultValue={isEdit ? editingClub.foundation_year : mockData?.foundation} type="number" placeholder="2020" className="h-11" />
                      </div>
                      <div className="space-y-2">
                        <Label>Estado</Label>
                        <div className="flex items-center justify-between h-11 px-4 border rounded-lg bg-white">
                           <span className="text-xs font-bold uppercase">Activo</span>
                           <Switch name="clubActive" defaultChecked={isEdit ? editingClub.is_active : true} />
                        </div>
                      </div>
                   </div>
                   <div className="space-y-2">
                      <Label htmlFor="description">Lema / Descripción</Label>
                      <Textarea id="description" name="description" defaultValue={isEdit ? editingClub.description : mockData?.description} placeholder="..." className="min-h-[90px] resize-none" />
                   </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-md border-t-4 border-t-accent">
            <CardHeader className="flex flex-row items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-accent/10 flex items-center justify-center text-accent"><UserCircle className="h-6 w-6" /></div>
              <div><CardTitle className="font-headline text-xl">Responsable de Gestión</CardTitle><CardDescription>Datos del administrador principal.</CardDescription></div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>Nombre Completo *</Label>
                <Input name="adminName" defaultValue={isEdit ? `${editingClub.owner_first_name} ${editingClub.owner_last_name}` : mockData?.adminName} required />
              </div>
              <div className="space-y-2">
                <Label>Identificación *</Label>
                <Input name="adminDoc" defaultValue={isEdit ? editingClub.owner_identification : mockData?.adminDoc} required />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Mail className="h-3 w-3" /> Email de Acceso {isEdit && "(Solo lectura)"}
                </Label>
                <Input 
                  name="adminEmail" 
                  defaultValue={isEdit ? editingClub.owner_email : mockData?.adminEmail} 
                  type="email" 
                  required={!isEdit} 
                  readOnly={isEdit}
                  className={cn(isEdit && "bg-muted cursor-not-allowed opacity-70")}
                />
              </div>
              {!isEdit && (
                <div className="space-y-2">
                  <Label>Contraseña Temporal *</Label>
                  <Input name="adminPass" defaultValue={mockData?.adminPass} type="password" required />
                </div>
              )}
              <div className="space-y-2">
                <Label>Teléfono Celular</Label>
                <Input name="adminPhone" defaultValue={isEdit ? editingClub.owner_phone : mockData?.adminPhone} required />
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-col sm:flex-row gap-4 pt-6">
            <Button type="submit" size="lg" className="flex-1 text-lg font-headline h-14" disabled={loading} style={{ backgroundColor: `hsl(${clubColor})` }}>
              {loading ? 'Procesando...' : <><Save className="h-5 w-5 mr-2" /> {isEdit ? 'Guardar Cambios' : 'Crear Ecosistema'}</>}
            </Button>
            <Button type="button" variant="outline" size="lg" className="h-14" onClick={() => { setView('list'); setEditingClub(null); }}>Cancelar</Button>
          </div>
        </form>
      </main>
    )
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-headline flex items-center gap-3"><Settings2 className="h-8 w-8 text-primary" /> Ecosistema de Clubes</h1>
          <p className="text-muted-foreground text-sm">Administración global de la plataforma.</p>
        </div>
        <Button 
          onClick={() => isAuthorized && setView('create')} 
          disabled={!isAuthorized}
          className="gap-2 font-headline h-11 px-6 shadow-lg"
        >
          {isAuthorized ? <PlusCircle className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
          Nuevo Club
        </Button>
      </div>

      {!isAuthorized && (
        <Alert variant="destructive" className="bg-destructive/5 border-destructive/20 text-destructive shadow-sm">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle className="font-bold">Acceso Restringido</AlertTitle>
          <AlertDescription>
            Solo los Súper Administradores de Sportix pueden registrar nuevos clubes o ver el listado global de socios.
          </AlertDescription>
        </Alert>
      )}

      <Card className="border-none shadow-sm overflow-hidden bg-white/50 backdrop-blur-sm">
        <CardHeader className="pb-4 border-b bg-muted/20">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Buscar por club o administrador..." 
              className="pl-10 bg-white" 
              value={searchTerm} 
              onChange={(e) => setSearchTerm(e.target.value)} 
              disabled={!isAuthorized}
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isAuthorized ? (
            <Table>
              <TableHeader className="bg-muted/10">
                <TableRow>
                  <TableHead className="pl-6">Club</TableHead>
                  <TableHead>Administrador</TableHead>
                  <TableHead className="text-center">Equipos</TableHead>
                  <TableHead className="text-center">Activo</TableHead>
                  <TableHead className="text-right pr-6">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingClubs ? (
                  Array.from({ length: 3 }).map((_, i) => <TableRow key={i}><TableCell colSpan={5} className="py-8"><Skeleton className="h-12 w-full" /></TableCell></TableRow>)
                ) : filteredClubs.length > 0 ? (
                  filteredClubs.map((club) => (
                    <TableRow key={club.id} className={cn(
                      "transition-colors",
                      club.is_active ? "hover:bg-muted/30" : "opacity-60 bg-muted/10 grayscale-[0.3]"
                    )}>
                      <TableCell className="font-bold pl-6">
                        <div className="flex items-center gap-3 py-1">
                          <Avatar className="h-10 w-10 border shadow-sm ring-2 ring-white">
                            <AvatarImage src={club.logo_url} className="object-cover" />
                            <AvatarFallback className="bg-primary/10 text-primary font-bold">{club.name[0]}</AvatarFallback>
                          </Avatar>
                          <div className="flex flex-col">
                            <span>{club.name}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] text-muted-foreground font-normal uppercase tracking-tight">{club.short_name || 'CLUB'}</span>
                              {!club.is_active && <Badge variant="outline" className="h-4 text-[7px] font-black py-0 px-1 border-slate-300">INACTIVO</Badge>}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                           <span className="text-sm font-medium">{club.owner_first_name} {club.owner_last_name}</span>
                           <span className="text-[10px] text-muted-foreground">{club.owner_phone || 'Sin teléfono'}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                         <Badge variant="secondary" className="gap-1.5 font-bold h-7 px-3">
                            <Users className="h-3 w-3" /> {club.teams?.[0]?.count || 0}
                         </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Switch 
                          checked={club.is_active} 
                          onCheckedChange={() => handleToggleActive(club)}
                          className={cn(club.is_active ? "data-[state=checked]:bg-green-600" : "")}
                        />
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex justify-end gap-1">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-9 w-9 hover:bg-primary/10 hover:text-primary"
                            onClick={() => handleEditClick(club)}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-9 w-9 text-muted-foreground hover:bg-slate-100"
                            title={club.is_active ? "Desactivar" : "Activar"}
                            onClick={() => handleToggleActive(club)}
                          >
                            {club.is_active ? <PowerOff className="h-4 w-4" /> : <Power className="h-4 w-4" />}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow><TableCell colSpan={5} className="h-48 text-center text-muted-foreground italic">No hay clubes registrados que coincidan con la búsqueda.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
               <div className="h-16 w-16 rounded-full bg-muted/50 flex items-center justify-center mb-4">
                  <Shield className="h-8 w-8 opacity-20" />
               </div>
               <p className="text-sm font-medium">Contenido oculto por razones de seguridad.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
