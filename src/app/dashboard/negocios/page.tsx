
"use client"

import { useRef, useState } from 'react'
import { 
  ArrowRight, 
  Shield, 
  Users, 
  Plus, 
  Trash2, 
  Trophy, 
  UserCircle, 
  Instagram, 
  Facebook, 
  Globe,
  Camera,
  Palette
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { Textarea } from '@/components/ui/textarea'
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
import { cn } from '@/lib/utils'

interface TeamEntry {
  id: string;
  name: string;
  category: string;
  level: string;
  ageCategory: string;
  league?: string;
  localColor: string;
  visitorColor: string;
  dt: string;
  playerCount: string;
  logo_url?: string;
  identityColor: string;
}

const colorPresets = [
  { name: 'Rojo', class: 'bg-red-500' },
  { name: 'Azul', class: 'bg-blue-500' },
  { name: 'Verde', class: 'bg-green-500' },
  { name: 'Amarillo', class: 'bg-yellow-500' },
  { name: 'Morado', class: 'bg-purple-500' },
  { name: 'Naranja', class: 'bg-orange-500' },
  { name: 'Rosa', class: 'bg-pink-500' },
  { name: 'Cian', class: 'bg-cyan-500' },
];

export default function ClubesPage() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  
  const [clubColor, setClubColor] = useState('bg-primary')
  const [teams, setTeams] = useState<TeamEntry[]>([
    { 
      id: crypto.randomUUID(), 
      name: '', 
      category: 'Masculino', 
      level: 'Amateur', 
      ageCategory: 'Libre', 
      localColor: '', 
      visitorColor: '', 
      dt: '', 
      playerCount: '',
      identityColor: 'bg-red-500'
    }
  ])

  const addTeam = () => {
    setTeams([...teams, { 
      id: crypto.randomUUID(), 
      name: '', 
      category: 'Masculino', 
      level: 'Amateur', 
      ageCategory: 'Libre', 
      localColor: '', 
      visitorColor: '', 
      dt: '', 
      playerCount: '',
      identityColor: 'bg-blue-500'
    }])
  }

  const removeTeam = (id: string) => {
    if (teams.length > 1) {
      setTeams(teams.filter(t => t.id !== id))
    }
  }

  const updateTeam = (id: string, field: keyof TeamEntry, value: string) => {
    setTeams(teams.map(t => t.id === id ? { ...t, [field]: value } : t))
  }

  const handleCreateClub = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)

    setTimeout(() => {
      toast({
        title: "Registro de Club Iniciado",
        description: "El diseño del formulario está listo. Próximamente se conectará con el backend.",
      })
      setLoading(false)
    }, 1000)
  }

  return (
    <main className="max-w-5xl mx-auto space-y-8 pb-12">
      <div className="text-center space-y-2">
        <h1 className="text-4xl font-bold font-headline">Configuración de Nuevo Club</h1>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Registra la entidad principal del club, sus equipos competitivos y asigna un administrador responsable.
        </p>
      </div>

      <form ref={formRef} onSubmit={handleCreateClub} className="space-y-8">
        
        {/* 1. DATOS DEL CLUB */}
        <Card className={cn("shadow-md border-t-4", clubColor.replace('bg-', 'border-'))}>
          <CardHeader className="flex flex-row items-center gap-4">
            <div className={cn("h-12 w-12 rounded-full flex items-center justify-center text-white", clubColor)}>
              <Shield className="h-6 w-6" />
            </div>
            <div>
              <CardTitle className="font-headline text-2xl">🧾 1. Datos del Club</CardTitle>
              <CardDescription>Información institucional y de identidad del club.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 space-y-2">
                <Label htmlFor="clubName">Nombre del club</Label>
                <Input id="clubName" name="clubName" placeholder="Ej: Real Amigos Fútbol Club" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="shortName">Nombre corto / Siglas</Label>
                <Input id="shortName" name="shortName" placeholder="Ej: RA" required />
              </div>
            </div>

            <div className="space-y-3">
              <Label className="flex items-center gap-2"><Palette className="h-4 w-4" /> Color de Identidad del Club</Label>
              <div className="flex flex-wrap gap-2">
                {colorPresets.map((color) => (
                  <button
                    key={color.name}
                    type="button"
                    onClick={() => setClubColor(color.class)}
                    className={cn(
                      "h-8 w-8 rounded-full transition-all border-2",
                      color.class,
                      clubColor === color.class ? "border-black scale-110 shadow-md" : "border-transparent hover:scale-105"
                    )}
                    title={color.name}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <Label htmlFor="city">Ciudad</Label>
                <Input id="city" name="city" placeholder="Ej: Medellín" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="department">Departamento / Estado</Label>
                <Input id="department" name="department" placeholder="Ej: Antioquia" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="country">País</Label>
                <Input id="country" name="country" placeholder="Ej: Colombia" required />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="foundation">Año de fundación</Label>
                <Input id="foundation" name="foundation" type="number" placeholder="2020" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="colors">Descripción Uniforme (Manual)</Label>
                <Input id="colors" name="colors" placeholder="Ej: Verde y Blanco" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Descripción breve del club</Label>
              <Textarea id="description" name="description" placeholder="Historia o lema del club..." />
            </div>

            <div className="space-y-4">
              <h4 className="text-sm font-semibold flex items-center gap-2">
                <Globe className="h-4 w-4" /> Redes Sociales (Opcional)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="relative">
                  <Instagram className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input name="instagram" className="pl-10" placeholder="Usuario de Instagram" />
                </div>
                <div className="relative">
                  <Facebook className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input name="facebook" className="pl-10" placeholder="Página de Facebook" />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg border">
              <div className="space-y-0.5">
                <Label>Estado del club</Label>
                <p className="text-xs text-muted-foreground">Indica si el club está operando actualmente.</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Inactivo</span>
                <Switch name="clubActive" defaultChecked />
                <span className="text-sm font-medium">Activo</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 2. ADMINISTRADOR */}
        <Card className="shadow-md border-t-4 border-t-accent">
          <CardHeader className="flex flex-row items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-accent/10 flex items-center justify-center text-accent">
              <UserCircle className="h-6 w-6" />
            </div>
            <div>
              <CardTitle className="font-headline text-2xl">👤 2. Contacto / Administrador</CardTitle>
              <CardDescription>Persona responsable de gestionar el club en el sistema.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="adminName">Nombre completo</Label>
                <Input id="adminName" name="adminName" placeholder="Ej: Juan Pérez" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="adminDoc">Documento de identidad</Label>
                <Input id="adminDoc" name="adminDoc" placeholder="Cédula o pasaporte" required />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="adminPhone">Teléfono</Label>
                <Input id="adminPhone" name="adminPhone" placeholder="Ej: +57 300 123 4567" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="adminRole">Cargo / Rol</Label>
                <Select defaultValue="Administrador">
                  <SelectTrigger id="adminRole">
                    <SelectValue placeholder="Selecciona un rol" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Presidente">Presidente</SelectItem>
                    <SelectItem value="Administrador">Administrador</SelectItem>
                    <SelectItem value="Delegado">Delegado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="adminEmail">Correo electrónico</Label>
                <Input id="adminEmail" name="adminEmail" type="email" placeholder="admin@club.com" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="adminPass">Contraseña de acceso</Label>
                <Input id="adminPass" name="adminPass" type="password" placeholder="••••••••" required minLength={6} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 3. EQUIPOS */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-2xl font-bold font-headline">⚽ 3. Equipos del Club</h3>
                <p className="text-sm text-muted-foreground">Un club puede tener varias divisiones o categorías.</p>
              </div>
            </div>
            <Button type="button" onClick={addTeam} variant="outline" className="gap-2">
              <Plus className="h-4 w-4" /> Agregar Equipo
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {teams.map((team, index) => (
              <Card key={team.id} className={cn("relative shadow-sm transition-all border-l-8", team.identityColor.replace('bg-', 'border-'))}>
                <div className="absolute top-4 right-4 flex items-center gap-2">
                  <Badge variant="secondary">Equipo #{index + 1}</Badge>
                  {teams.length > 1 && (
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="icon" 
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => removeTeam(team.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                <CardHeader>
                  <CardTitle className="text-lg">Información de la División</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-2">
                      <Label>Nombre del equipo</Label>
                      <Input 
                        placeholder="Ej: Real Amigos Juvenil A" 
                        value={team.name} 
                        onChange={(e) => updateTeam(team.id, 'name', e.target.value)}
                        required 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Categoría</Label>
                      <Select value={team.category} onValueChange={(v) => updateTeam(team.id, 'category', v)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Masculino">Masculino</SelectItem>
                          <SelectItem value="Femenino">Femenino</SelectItem>
                          <SelectItem value="Mixto">Mixto</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Nivel</Label>
                      <Select value={team.level} onValueChange={(v) => updateTeam(team.id, 'level', v)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Amateur">Amateur</SelectItem>
                          <SelectItem value="Semiprofesional">Semiprofesional</SelectItem>
                          <SelectItem value="Profesional">Profesional</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label className="flex items-center gap-2"><Palette className="h-4 w-4" /> Color Distintivo del Equipo</Label>
                    <div className="flex flex-wrap gap-2">
                      {colorPresets.map((color) => (
                        <button
                          key={color.name}
                          type="button"
                          onClick={() => updateTeam(team.id, 'identityColor', color.class)}
                          className={cn(
                            "h-7 w-7 rounded-full transition-all border-2",
                            color.class,
                            team.identityColor === color.class ? "border-black scale-110 shadow-sm" : "border-transparent hover:scale-105"
                          )}
                          title={color.name}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-2">
                      <Label>Rango de Edad</Label>
                      <Select value={team.ageCategory} onValueChange={(v) => updateTeam(team.id, 'ageCategory', v)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Libre">Libre / Abierta</SelectItem>
                          <SelectItem value="Sub-20">Sub-20</SelectItem>
                          <SelectItem value="Sub-17">Sub-17</SelectItem>
                          <SelectItem value="+30">+30 Senior</SelectItem>
                          <SelectItem value="+40">+40 Máster</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Director Técnico (DT)</Label>
                      <Input 
                        placeholder="Nombre del DT" 
                        value={team.dt} 
                        onChange={(e) => updateTeam(team.id, 'dt', e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Cant. Jugadores (aprox)</Label>
                      <Input 
                        type="number" 
                        placeholder="22" 
                        value={team.playerCount} 
                        onChange={(e) => updateTeam(team.id, 'playerCount', e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Uniforme Local (Color)</Label>
                      <Input 
                        placeholder="Ej: Rojo con rayas negras" 
                        value={team.localColor} 
                        onChange={(e) => updateTeam(team.id, 'localColor', e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Uniforme Visitante (Color)</Label>
                      <Input 
                        placeholder="Ej: Blanco total" 
                        value={team.visitorColor} 
                        onChange={(e) => updateTeam(team.id, 'visitorColor', e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Liga / Torneo Actual</Label>
                      <Input 
                        placeholder="Nombre de la liga" 
                        value={team.league} 
                        onChange={(e) => updateTeam(team.id, 'league', e.target.value)}
                      />
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="bg-muted/20 border-t py-3 flex justify-between items-center">
                   <div className="flex items-center gap-2">
                      <Button type="button" variant="outline" size="sm" className="h-8 gap-2">
                        <Camera className="h-3 w-3" /> Logo del Equipo
                      </Button>
                      <span className="text-[10px] text-muted-foreground">Opcional: Si es diferente al del club</span>
                   </div>
                </CardFooter>
              </Card>
            ))}
          </div>
        </div>

        <Separator />

        <div className="flex flex-col sm:flex-row gap-4 pt-4">
          <Button type="submit" size="lg" className={cn("flex-1 text-lg font-headline gap-2 text-white", clubColor)} disabled={loading}>
            {loading ? 'Procesando...' : (
              <>
                <Shield className="h-5 w-5" /> Registrar Club y Equipos
                <ArrowRight className="h-5 w-5" />
              </>
            )}
          </Button>
          <Button type="button" variant="outline" size="lg" className="sm:w-48" onClick={() => formRef.current?.reset()}>
            Limpiar Todo
          </Button>
        </div>
      </form>
    </main>
  )
}
