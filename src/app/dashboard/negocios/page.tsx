
"use client"

import { useRef, useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { 
  ArrowRight, 
  Shield, 
  Users, 
  Plus, 
  Trash2, 
  UserCircle, 
  Instagram, 
  Facebook, 
  Globe,
  Camera,
  Palette,
  Search,
  ChevronLeft,
  Calendar,
  Settings2,
  Edit2,
  ExternalLink,
  PlusCircle,
  Check,
  Layout
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card'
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
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { ALLOWED_ADMIN_EMAILS } from '@/lib/config'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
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

const teamColorPresets = [
  { name: 'Rojo', class: 'bg-red-600' },
  { name: 'Azul', class: 'bg-blue-600' },
  { name: 'Verde', class: 'bg-green-600' },
  { name: 'Amarillo', class: 'bg-yellow-500' },
  { name: 'Morado', class: 'bg-purple-600' },
  { name: 'Naranja', class: 'bg-orange-500' },
  { name: 'Rosa', class: 'bg-pink-500' },
  { name: 'Negro', class: 'bg-slate-900' },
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
  
  const [view, setView] = useState<'list' | 'create'>('list')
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

  const [teams, setTeams] = useState<TeamEntry[]>([
    { 
      id: crypto.randomUUID(), 
      name: 'Equipo Masculino A', 
      category: 'Masculino', 
      level: 'Amateur', 
      ageCategory: 'Libre', 
      identityColor: 'bg-red-600',
      logoFile: null,
      logoPreview: null
    }
  ])

  useEffect(() => {
    const checkAccess = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user || !ALLOWED_ADMIN_EMAILS.includes(user.email || '')) {
        toast({ variant: 'destructive', title: 'Acceso Denegado', description: 'No tienes permisos de Súper Administrador.' })
        router.replace('/dashboard')
        return
      }
      setIsAuthorized(true)
      fetchClubs()
    }
    checkAccess()
  }, [supabase, toast, router])

  useEffect(() => {
    if (view === 'create') {
      const data = generateMockData();
      setMockData(data);
      setShortNameValue(data.shortName);
    }
  }, [view]);

  const fetchClubs = async () => {
    setIsLoadingClubs(true)
    try {
      const { data, error } = await supabase
        .from('clubs')
        .select('*, teams(id)')
        .order('name', { ascending: true })
      
      if (error) throw error
      setClubs(data || [])
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error al cargar clubes', description: error.message })
    } finally {
      setIsLoadingClubs(false)
    }
  }

  const handleCreateClub = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)

    const formData = new FormData(e.currentTarget)
    let clubLogoUrl = null;

    try {
      if (clubLogoFile) {
        const fileName = `logos/club-${Date.now()}.${clubLogoFile.name.split('.').pop()}`;
        clubLogoUrl = await uploadFile('clubs', fileName, clubLogoFile);
      }

      const processedTeams = await Promise.all(teams.map(async (team) => {
        let teamLogoUrl = null;
        if (team.logoFile) {
          const teamFileName = `teams/team-${team.id}-${Date.now()}.${team.logoFile.name.split('.').pop()}`;
          teamLogoUrl = await uploadFile('clubs', teamFileName, team.logoFile);
        }
        return {
          name: team.name,
          category: team.category,
          level: team.level,
          age_category: team.ageCategory,
          identity_color: team.identityColor,
          logo_url: teamLogoUrl
        };
      }));

      const clubData = {
        club: {
          name: formData.get('clubName'),
          shortName: shortNameValue,
          identityColor: clubColor,
          foundationYear: formData.get('foundation'),
          description: formData.get('description'),
          logoUrl: clubLogoUrl,
          socials: {
            instagram: formData.get('instagram'),
            facebook: formData.get('facebook')
          },
          isActive: formData.get('clubActive') === 'on'
        },
        admin: {
          fullName: formData.get('adminName'),
          idNumber: formData.get('adminDoc'),
          phone: formData.get('adminPhone'),
          email: formData.get('adminEmail'),
          password: formData.get('adminPass')
        },
        teams: processedTeams
      }

      const response = await fetch('/api/create-establishment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(clubData),
      });

      const result = await response.json();

      if (!response.ok) throw new Error(result.error || 'No se pudo crear el club.');

      toast({ title: "Registro Exitoso", description: `El club "${clubData.club.name}" ha sido creado correctamente.` })
      setView('list')
      fetchClubs()

    } catch (error: any) {
      toast({ variant: "destructive", title: "Error en el registro", description: error.message });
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
      <div className="flex h-screen items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    )
  }

  if (view === 'create') {
    return (
      <main className="max-w-5xl mx-auto space-y-8 pb-12 animate-in slide-in-from-bottom-4 duration-500">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setView('list')} className="rounded-full">
            <ChevronLeft className="h-6 w-6" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold font-headline">Configurar Ecosistema</h1>
            <p className="text-muted-foreground text-sm">Registra la marca institucional y sus equipos.</p>
          </div>
        </div>

        <form ref={formRef} onSubmit={handleCreateClub} className="space-y-8">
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
                        <Input id="clubName" name="clubName" defaultValue={mockData?.clubName} placeholder="Ej: Real Amigos Fútbol Club" required onChange={(e) => setShortNameValue(e.target.value.split(' ').map(w => w[0]).join('').toUpperCase())} className="h-11" />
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
                        <Input id="foundation" name="foundation" defaultValue={mockData?.foundation} type="number" placeholder="2020" className="h-11" />
                      </div>
                      <div className="space-y-2">
                        <Label>Estado</Label>
                        <div className="flex items-center justify-between h-11 px-4 border rounded-lg bg-white">
                           <span className="text-xs font-bold uppercase">Activo</span>
                           <Switch name="clubActive" defaultChecked />
                        </div>
                      </div>
                   </div>
                   <div className="space-y-2">
                      <Label htmlFor="description">Lema / Descripción</Label>
                      <Textarea id="description" name="description" defaultValue={mockData?.description} placeholder="..." className="min-h-[90px] resize-none" />
                   </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-md border-t-4 border-t-accent">
            <CardHeader className="flex flex-row items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-accent/10 flex items-center justify-center text-accent"><UserCircle className="h-6 w-6" /></div>
              <div><CardTitle className="font-headline text-xl">Responsable de Gestión</CardTitle><CardDescription>Credenciales del dueño.</CardDescription></div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2"><Label>Nombre *</Label><Input name="adminName" defaultValue={mockData?.adminName} required /></div>
              <div className="space-y-2"><Label>Identificación *</Label><Input name="adminDoc" defaultValue={mockData?.adminDoc} required /></div>
              <div className="space-y-2"><Label>Email *</Label><Input name="adminEmail" defaultValue={mockData?.adminEmail} type="email" required /></div>
              <div className="space-y-2"><Label>Contraseña *</Label><Input name="adminPass" defaultValue={mockData?.adminPass} type="password" required /></div>
              <div className="space-y-2"><Label>Teléfono</Label><Input name="adminPhone" defaultValue={mockData?.adminPhone} required /></div>
            </CardContent>
          </Card>

          <div className="flex flex-col sm:flex-row gap-4 pt-6">
            <Button type="submit" size="lg" className="flex-1 text-lg font-headline h-14" disabled={loading} style={{ backgroundColor: `hsl(${clubColor})` }}>
              {loading ? 'Procesando...' : <><Shield className="h-5 w-5 mr-2" /> Crear Ecosistema</>}
            </Button>
            <Button type="button" variant="outline" size="lg" className="h-14" onClick={() => setView('list')}>Cancelar</Button>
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
        <Button onClick={() => setView('create')} className="gap-2 font-headline h-11 px-6 shadow-lg"><PlusCircle className="h-5 w-5" /> Nuevo Club</Button>
      </div>

      <Card className="border-none shadow-sm overflow-hidden bg-white/50 backdrop-blur-sm">
        <CardHeader className="pb-4 border-b bg-muted/20">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar por club..." className="pl-10 bg-white" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/10">
              <TableRow>
                <TableHead>Club</TableHead>
                <TableHead>Administrador</TableHead>
                <TableHead className="text-center">Estado</TableHead>
                <TableHead className="text-right pr-6">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoadingClubs ? (
                Array.from({ length: 3 }).map((_, i) => <TableRow key={i}><TableCell colSpan={4}><Skeleton className="h-12 w-full" /></TableCell></TableRow>)
              ) : filteredClubs.length > 0 ? (
                filteredClubs.map((club) => (
                  <TableRow key={club.id}>
                    <TableCell className="font-bold">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10 border shadow-sm">
                          <AvatarImage src={club.logo_url} className="object-cover" />
                          <AvatarFallback className="bg-primary/10 text-primary font-bold">{club.name[0]}</AvatarFallback>
                        </Avatar>
                        <span>{club.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>{club.owner_first_name} {club.owner_last_name}</TableCell>
                    <TableCell className="text-center">
                      <Badge className={cn("text-[9px] font-black", club.is_active ? 'bg-green-600' : 'bg-slate-400')}>
                        {club.is_active ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="icon" className="h-8 w-8"><Edit2 className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow><TableCell colSpan={4} className="h-48 text-center text-muted-foreground italic">No hay clubes registrados.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
