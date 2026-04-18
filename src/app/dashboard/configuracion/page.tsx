
"use client"

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PermissionsDialog } from '@/components/permissions-dialog';
import { createClient } from '@/lib/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useUserSession } from '@/contexts/user-role-context';
import { uploadFile } from '@/lib/supabase/storage';
import { 
  Camera, 
  Trash2, 
  Shield, 
  Palette, 
  Users, 
  Save, 
  MessageSquare, 
  Info, 
  Copy, 
  ChevronRight,
  Code
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Textarea } from '@/components/ui/textarea';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

const colors = [
  { name: 'Teal', value: '180 100% 25.1%' },
  { name: 'Goldenrod', value: '45 80.5% 42.9%' },
  { name: 'Slate', value: '220 14.3% 34.3%' },
  { name: 'Crimson', value: '340 82% 52%' },
  { name: 'Indigo', value: '250 80% 55%' },
  { name: 'Forest', value: '120 39.2% 40%' },
]

interface Role {
  id: string;
  name: string;
  permissions?: string[];
  enabled: boolean;
  club_id: string;
}

const TEMPLATE_TYPES = [
  { id: 'convocatoria', label: 'Convocatoria a Partido', icon: Users },
  { id: 'pago', label: 'Recordatorio de Pago', icon: Save },
  { id: 'resultado', label: 'Reporte de Resultado', icon: Shield },
];

const DYNAMIC_TAGS = [
  { tag: '{{rival}}', label: 'Nombre del Rival' },
  { tag: '{{fecha}}', label: 'Fecha del Juego' },
  { tag: '{{hora}}', label: 'Hora del Juego' },
  { tag: '{{cancha}}', label: 'Sede / Cancha' },
  { tag: '{{equipo}}', label: 'Tu Equipo' },
  { tag: '{{liga}}', label: 'Nombre del Torneo' },
];

export default function ConfiguracionPage() {
  const { toast } = useToast()
  const supabase = createClient();
  const roleFormRef = useRef<HTMLFormElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  
  const { clubId, primaryColor, setPrimaryColor } = useUserSession();

  const [isLoading, setIsLoading] = useState(true);
  const [isSavingBranding, setIsSavingBranding] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isSubmittingRole, setIsSubmittingRole] = useState(false);
  
  const [roles, setRoles] = useState<Role[]>([]);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [isPermissionsDialogOpen, setIsPermissionsDialogOpen] = useState(false);
  
  const [currentLogoUrl, setCurrentLogoUrl] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // WhatsApp Templates Mock State
  const [selectedTemplate, setSelectedTemplate] = useState('convocatoria');
  const [templateContent, setTemplateContent] = useState(
    `Hola, estás convocado para el partido de {{liga}} vs {{rival}}.\n\n📅 Fecha: {{fecha}}\n⏰ Hora: {{hora}}\n🏟️ Cancha: {{cancha}}\n\n¡Te esperamos!`
  );

  useEffect(() => {
    const fetchData = async () => {
      if (!clubId) {
        setIsLoading(false);
        return;
      };

      setIsLoading(true);
      try {
        const [rolesRes, clubRes] = await Promise.all([
          supabase.from('roles').select('*').eq('club_id', clubId),
          supabase.from('clubs').select('logo_url').eq('id', clubId).single()
        ]);

        if (rolesRes.data) setRoles(rolesRes.data as Role[]);
        if (clubRes.data) setCurrentLogoUrl(clubRes.data.logo_url);
        
      } catch (error) {
        console.error("Error fetching config:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [supabase, clubId]);

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !clubId) return;

    const localPreview = URL.createObjectURL(file);
    setPreviewUrl(localPreview);

    setIsUploadingLogo(true);
    try {
      const fileName = `${clubId}/logo-${Date.now()}.${file.name.split('.').pop()}`;
      const publicUrl = await uploadFile('clubs', fileName, file);

      const { error: dbError } = await supabase
        .from('clubs')
        .update({ logo_url: publicUrl })
        .eq('id', clubId);

      if (dbError) throw dbError;

      setCurrentLogoUrl(`${publicUrl}?t=${Date.now()}`);
      toast({ title: "Escudo Actualizado", description: "El logo de tu club ha sido guardado exitosamente." });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error al subir logo", description: error.message });
      setPreviewUrl(null);
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleRemoveLogo = async () => {
    if (!clubId) return;
    try {
      const { error } = await supabase
        .from('clubs')
        .update({ logo_url: null })
        .eq('id', clubId);

      if (error) throw error;

      setCurrentLogoUrl(null);
      setPreviewUrl(null);
      toast({ title: "Logo Eliminado", description: "Se ha quitado el escudo del club." });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message });
    }
  };

  const handleColorChange = (colorValue: string) => {
    setPrimaryColor(colorValue);
  }

  const handleSaveBranding = async () => {
    if (!clubId) return;
    setIsSavingBranding(true);

    const { error } = await supabase
      .from('clubs')
      .update({ primary_color: primaryColor })
      .eq('id', clubId);

    if (error) {
      toast({ variant: "destructive", title: "Error", description: "No se pudo guardar el color de marca." });
    } else {
      toast({ title: "Configuración Guardada", description: "Color de marca actualizado correctamente." });
    }
    setIsSavingBranding(false);
  };

  const handleSaveTemplate = () => {
    toast({ title: "Plantilla Guardada (Mock)", description: "La personalización del mensaje ha sido actualizada." });
  };

  const insertTag = (tag: string) => {
    setTemplateContent(prev => prev + ' ' + tag);
  };

  async function onRoleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!clubId) return;

    setIsSubmittingRole(true);
    const formData = new FormData(event.currentTarget);
    const name = formData.get('name') as string;
    const enabled = formData.get('enabled') === 'on';

    const { data, error } = await supabase
      .from('roles')
      .insert([{ name, club_id: clubId, enabled }])
      .select()
      .single();

    if (!error) {
      toast({ title: "Rol Creado", description: `El rol "${name}" ha sido creado.` });
      setRoles(prevRoles => [...prevRoles, data as Role]);
      roleFormRef.current?.reset();
    }
    setIsSubmittingRole(false);
  }

  const handleRoleToggle = async (role: Role, enabled: boolean) => {
    setRoles(roles.map(r => r.id === role.id ? { ...r, enabled } : r));
    await supabase.from('roles').update({ enabled }).eq('id', role.id);
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-20 animate-in fade-in duration-500">
      <div className="grid gap-8 md:grid-cols-2">
        
        {/* IDENTIDAD VISUAL */}
        <div className="space-y-8">
          <Card className="shadow-lg border-t-4 border-t-primary overflow-hidden">
            <CardHeader>
              <CardTitle className="font-headline text-xl flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" /> Escudo Oficial
              </CardTitle>
              <CardDescription>Esta imagen representará a tu club en convocatorias y listas.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-6 py-8">
              <div className="relative group">
                <div 
                  className={cn(
                    "h-48 w-48 rounded-full border-4 border-white shadow-2xl flex items-center justify-center bg-muted overflow-hidden relative transition-all cursor-pointer",
                    !isUploadingLogo && "hover:opacity-90 active:scale-95"
                  )}
                  onClick={() => !isUploadingLogo && logoInputRef.current?.click()}
                >
                  {(previewUrl || currentLogoUrl) ? (
                    <img 
                      src={previewUrl || currentLogoUrl || ''} 
                      alt="Logo Club" 
                      className="h-full w-full object-cover" 
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://placehold.co/400x400?text=Error+Carga';
                      }}
                    />
                  ) : (
                    <div className="flex flex-col items-center text-muted-foreground/40">
                      <Camera className="h-12 w-12 mb-2" />
                      <span className="text-[10px] font-black uppercase tracking-[0.2em]">Subir Escudo</span>
                    </div>
                  )}

                  {isUploadingLogo && (
                    <div className="absolute inset-0 bg-primary/20 backdrop-blur-sm flex items-center justify-center">
                      <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                    </div>
                  )}
                </div>
                
                <input 
                  type="file" 
                  ref={logoInputRef} 
                  className="hidden" 
                  accept="image/*" 
                  onChange={handleLogoChange}
                  disabled={isUploadingLogo || isLoading} 
                />
              </div>
              
              <div className="flex flex-col items-center gap-3 w-full">
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => logoInputRef.current?.click()} disabled={isUploadingLogo}>
                    { (currentLogoUrl || previewUrl) ? 'Cambiar Imagen' : 'Seleccionar Archivo' }
                  </Button>
                  {(currentLogoUrl || previewUrl) && (
                    <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10" onClick={handleRemoveLogo} disabled={isUploadingLogo}>
                      <Trash2 className="h-4 w-4 mr-2" /> Quitar
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-t-4 border-t-accent">
            <CardHeader>
              <CardTitle className="font-headline text-xl flex items-center gap-2">
                <Palette className="h-5 w-5 text-accent" /> Color de Marca
              </CardTitle>
              <CardDescription>Personaliza el color principal de la plataforma para tu club.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                    {colors.map((color) => (
                        <button
                            key={color.name}
                            className={cn(
                              "flex flex-col items-center justify-center gap-2 rounded-xl border-2 p-3 transition-all",
                              primaryColor === color.value ? "border-primary bg-primary/5 scale-105 shadow-md" : "border-transparent hover:bg-muted"
                            )}
                            onClick={() => handleColorChange(color.value)}
                        >
                            <div className="h-8 w-8 rounded-lg shadow-inner" style={{ backgroundColor: `hsl(${color.value})` }}></div>
                            <span className="text-[10px] font-bold uppercase tracking-tight">{color.name}</span>
                        </button>
                    ))}
                </div>
                <div className="flex justify-end pt-2">
                    <Button onClick={handleSaveBranding} disabled={isSavingBranding || isLoading} className="w-full sm:w-auto gap-2">
                       <Save className="h-4 w-4" /> Guardar Color
                    </Button>
                </div>
            </CardContent>
          </Card>
        </div>

        {/* ROLES Y PLANTILLAS */}
        <div className="space-y-8">
          <Card className="shadow-lg border-t-4 border-t-primary">
            <CardHeader>
              <CardTitle className="font-headline text-xl flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-primary" /> Plantillas de WhatsApp
              </CardTitle>
              <CardDescription>Configura los mensajes automáticos que envías a tu equipo.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Tipo de Mensaje</Label>
                <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                  <SelectTrigger className="bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TEMPLATE_TYPES.map(t => (
                      <SelectItem key={t.id} value={t.id}>
                        <div className="flex items-center gap-2">
                          <t.icon className="h-4 w-4 text-primary" /> {t.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                   <Label className="flex items-center gap-2"><Code className="h-4 w-4" /> Cuerpo del Mensaje</Label>
                   <Badge variant="outline" className="text-[9px] font-bold">SMART TEMPLATE</Badge>
                </div>
                <Textarea 
                  value={templateContent} 
                  onChange={(e) => setTemplateContent(e.target.value)}
                  className="min-h-[160px] font-mono text-xs leading-relaxed bg-muted/20 focus-visible:ring-primary"
                  placeholder="Redacta tu mensaje aquí..."
                />
                
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-[10px] font-black uppercase text-muted-foreground tracking-widest">
                    <Info className="h-3 w-3" /> Etiquetas Disponibles (Haz clic para insertar)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {DYNAMIC_TAGS.map(t => (
                      <Button 
                        key={t.tag} 
                        variant="secondary" 
                        size="sm" 
                        className="h-7 text-[10px] font-bold px-2 rounded-lg bg-primary/5 hover:bg-primary/10 text-primary border border-primary/10"
                        onClick={() => insertTag(t.tag)}
                      >
                        {t.tag}
                      </Button>
                    ))}
                  </div>
                  <p className="text-[10px] text-muted-foreground italic">
                    * El sistema reemplazará automáticamente estas etiquetas por los datos reales del partido.
                  </p>
                </div>
              </div>

              <div className="flex justify-end border-t pt-4">
                <Button onClick={handleSaveTemplate} className="gap-2 w-full sm:w-auto">
                  <Save className="h-4 w-4" /> Guardar Plantilla
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-t-4 border-t-primary">
            <CardHeader>
              <CardTitle className="font-headline text-xl flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" /> Gestión de Roles
              </CardTitle>
              <CardDescription>Configura los niveles de acceso para tu personal administrativo y técnico.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-8">
              <div className="space-y-4">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                   <div className="h-1 w-4 bg-primary rounded-full" /> Definir Nuevo Perfil
                </h3>
                <form ref={roleFormRef} onSubmit={onRoleSubmit} className="space-y-4 p-4 rounded-xl border bg-muted/20">
                  <div className="space-y-2">
                    <Label htmlFor="name">Nombre del Rol</Label>
                    <Input id="name" name="name" placeholder="Ej: Delegado de Campo" required disabled={isSubmittingRole} />
                  </div>
                   <div className="flex items-center justify-between rounded-lg border bg-white p-3">
                      <div className="space-y-0.5">
                        <Label htmlFor="enabled" className="text-sm font-bold">Habilitado</Label>
                        <p className="text-[10px] text-muted-foreground">Permite asignar este rol inmediatamente.</p>
                      </div>
                      <Switch id="enabled" name="enabled" defaultChecked disabled={isSubmittingRole} />
                  </div>
                  <Button type="submit" className="w-full font-headline" disabled={isSubmittingRole || isLoading}>
                    {isSubmittingRole ? 'Registrando...' : 'Crear Perfil de Acceso'}
                  </Button>
                </form>
              </div>

              <div className="space-y-4">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                   <div className="h-1 w-4 bg-primary rounded-full" /> Perfiles de tu Club
                </h3>
                {isLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : roles.length > 0 ? (
                  <div className="rounded-xl border overflow-hidden bg-white">
                    <Table>
                      <TableHeader className="bg-muted/50">
                        <TableRow>
                          <TableHead>Nombre del Perfil</TableHead>
                          <TableHead className="text-center">Estado</TableHead>
                          <TableHead className="text-right">Acción</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {roles.map((role) => (
                          <TableRow key={role.id}>
                            <TableCell className="font-bold text-sm">{role.name}</TableCell>
                             <TableCell className="text-center">
                             <Switch checked={role.enabled} onCheckedChange={(checked) => handleRoleToggle(role, checked)} />
                          </TableCell>
                            <TableCell className="text-right">
                              <Button variant="outline" size="sm" className="h-8 text-[10px] font-black uppercase" onClick={() => { setSelectedRole(role); setIsPermissionsDialogOpen(true); }}>
                                Permisos
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="text-center p-8 border-2 border-dashed rounded-xl">
                    <p className="text-xs text-muted-foreground italic">Aún no has creado roles personalizados.</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <PermissionsDialog 
        role={selectedRole}
        isOpen={isPermissionsDialogOpen}
        onClose={() => setIsPermissionsDialogOpen(false)}
        onSave={(updatedRole) => {
          setRoles(roles.map(r => r.id === updatedRole.id ? updatedRole : r));
          setIsPermissionsDialogOpen(false);
        }}
      />
    </div>
  )
}
