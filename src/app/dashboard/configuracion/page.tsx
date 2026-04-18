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
  ChevronRight,
  Code,
  Zap,
  Ticket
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
import { ComingSoonOverlay } from '@/components/coming-soon-overlay';

const colors = [
  { name: 'Teal', value: '180 100% 25.1%' },
  { name: 'Forest', value: '120 39.2% 40%' },
  { name: 'Goldenrod', value: '45 80.5% 42.9%' },
  { name: 'Slate', value: '220 14.3% 34.3%' },
  { name: 'Crimson', value: '340 82% 52%' },
  { name: 'Indigo', value: '250 80% 55%' },
]

interface Role {
  id: string;
  name: string;
  permissions?: string[];
  enabled: boolean;
  club_id: string;
}

const DEFAULT_TEMPLATES: Record<string, string> = {
  convocatoria: `Hola, estás convocado para el partido de {{liga}} vs {{rival}}.\n\n📅 Fecha: {{fecha}}\n⏰ Hora: {{hora}}\n🏟️ Cancha: {{cancha}}\n\n¡Te esperamos! ⚽`,
  convocatoria_grupo: `@todos BUENAS EQUIPO 📣\n\nFECHA DE {{liga}} ⚽️🥅\n\nPARTIDO ESTE {{fecha}}\n\n{{equipo}} VS {{rival}}\n\nCANCHA: {{cancha}} 🏟️\nHORA: {{hora}} 🕣\n\nRESPONSABILIDAD Y COMPROMISO ✅\n\nLlevar:\n- MEDIAS BLANCAS 🧦\n- CUOTA DEL PARTIDO 💵\n- CANILLERAS 🛡️`,
  pago: `Hola, te recordamos que tenemos pendiente el pago de la cuota para {{equipo}}.\n\n💰 Valor: {{monto}}\n📅 Fecha límite: {{fecha_limite}}\n\nGracias por tu compromiso con el club.`,
  resultado: `FINAL DEL PARTIDO 📣\n\n{{equipo}} {{goles_local}} - {{goles_rival}} {{rival}}\n\n🏆 Torneo: {{liga}}\n🌟 ¡Gran esfuerzo de todo el plantel hoy!`,
  rifa: `¡Hola! 🎟️ Estamos realizando una RIFA PRO-FONDOS para {{equipo}}.\n\n🏆 Premio: {{premio}}\n💰 Valor boleta: {{valor}}\n📅 Sorteo: {{fecha_sorteo}}\n\n¡Apóyanos y participa! ⚽`,
};

const TEMPLATE_TYPES = [
  { id: 'convocatoria_grupo', label: 'Convocatoria Grupal', icon: Users },
  { id: 'convocatoria', label: 'Convocatoria Individual', icon: Users },
  { id: 'pago', label: 'Recordatorio de Pago', icon: Save },
  { id: 'resultado', label: 'Reporte de Resultado', icon: Shield },
  { id: 'rifa', label: 'Promoción de Rifa', icon: Ticket },
];

const DYNAMIC_TAGS = [
  { tag: '{{rival}}', label: 'Rival' },
  { tag: '{{fecha}}', label: 'Fecha' },
  { tag: '{{hora}}', label: 'Hora' },
  { tag: '{{cancha}}', label: 'Sede' },
  { tag: '{{equipo}}', label: 'Tu Equipo' },
  { tag: '{{liga}}', label: 'Torneo' },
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

  // WhatsApp Templates State
  const [selectedTemplate, setSelectedTemplate] = useState('convocatoria_grupo');
  const [templateContent, setTemplateContent] = useState(DEFAULT_TEMPLATES.convocatoria_grupo);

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
    if (file && clubId) {
      const localUrl = URL.createObjectURL(file);
      setPreviewUrl(localUrl);
      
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
      } finally {
        setIsUploadingLogo(false);
      }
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

  const handleTemplateTypeChange = (type: string) => {
    setSelectedTemplate(type);
    setTemplateContent(DEFAULT_TEMPLATES[type] || '');
  };

  const handleSaveTemplate = () => {
    toast({ title: "Plantilla Guardada (Demo)", description: "La personalización del mensaje ha sido actualizada." });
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
    <div className="max-w-7xl mx-auto space-y-8 pb-20 animate-in fade-in duration-500">
      <div className="grid gap-8 lg:grid-cols-12">
        
        {/* COLUMNA IZQUIERDA: IDENTIDAD (4/12) */}
        <div className="lg:col-span-4 space-y-8">
          <Card className="shadow-lg overflow-hidden border-none ring-1 ring-border">
            <CardHeader className="bg-primary/5 border-b">
              <CardTitle className="font-headline text-lg flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" /> Escudo Oficial
              </CardTitle>
              <CardDescription>Imagen representativa del club.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-6 py-8">
              <div className="relative group">
                <div 
                  className={cn(
                    "h-44 w-44 rounded-full border-4 border-white shadow-2xl flex items-center justify-center bg-muted overflow-hidden relative transition-all cursor-pointer",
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
                        (e.target as HTMLImageElement).src = 'https://placehold.co/400x400?text=Logo';
                      }}
                    />
                  ) : (
                    <div className="flex flex-col items-center text-muted-foreground/40">
                      <Camera className="h-10 w-10 mb-2" />
                      <span className="text-[10px] font-black uppercase tracking-widest">Subir Escudo</span>
                    </div>
                  )}

                  {isUploadingLogo && (
                    <div className="absolute inset-0 bg-primary/20 backdrop-blur-sm flex items-center justify-center">
                      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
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
                  <Button variant="outline" size="sm" onClick={() => logoInputRef.current?.click()} disabled={isUploadingLogo} className="h-8 text-xs">
                    { (currentLogoUrl || previewUrl) ? 'Cambiar Imagen' : 'Seleccionar Archivo' }
                  </Button>
                  {(currentLogoUrl || previewUrl) && (
                    <Button variant="ghost" size="sm" className="h-8 text-xs text-destructive hover:bg-destructive/10" onClick={handleRemoveLogo} disabled={isUploadingLogo}>
                      <Trash2 className="h-4 w-4 mr-1.5" /> Quitar
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-none ring-1 ring-border">
            <CardHeader className="bg-primary/5 border-b">
              <CardTitle className="font-headline text-lg flex items-center gap-2">
                <Palette className="h-5 w-5 text-primary" /> Color de Marca
              </CardTitle>
              <CardDescription>Personaliza el tono de la interfaz.</CardDescription>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
                <div className="grid grid-cols-3 gap-3">
                    {colors.map((color) => (
                        <button
                            key={color.name}
                            className={cn(
                              "flex flex-col items-center justify-center gap-2 rounded-xl border-2 p-2.5 transition-all",
                              primaryColor === color.value ? "border-primary bg-primary/5 scale-105" : "border-transparent hover:bg-muted"
                            )}
                            onClick={() => handleColorChange(color.value)}
                        >
                            <div className="h-7 w-7 rounded-lg shadow-inner" style={{ backgroundColor: `hsl(${color.value})` }}></div>
                            <span className="text-[9px] font-bold uppercase tracking-tight">{color.name}</span>
                        </button>
                    ))}
                </div>
                <Button onClick={handleSaveBranding} disabled={isSavingBranding || isLoading} className="w-full h-10 gap-2">
                   <Save className="h-4 w-4" /> Guardar Identidad
                </Button>
            </CardContent>
          </Card>
        </div>

        {/* COLUMNA DERECHA: OPERACIONES (8/12) */}
        <div className="lg:col-span-8 space-y-8">
          {/* GESTIÓN DE ROLES */}
          <Card className="shadow-lg border-none ring-1 ring-border overflow-hidden">
            <CardHeader className="bg-primary/5 border-b">
              <CardTitle className="font-headline text-lg flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" /> Perfiles y Permisos
              </CardTitle>
              <CardDescription>Define niveles de acceso administrativo.</CardDescription>
            </CardHeader>
            <CardContent className="pt-6 space-y-8">
              <form ref={roleFormRef} onSubmit={onRoleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 rounded-xl border bg-muted/20 items-end">
                <div className="md:col-span-7 space-y-2">
                  <Label htmlFor="name" className="text-xs font-bold uppercase text-muted-foreground">Nuevo Nombre del Rol</Label>
                  <Input id="name" name="name" placeholder="Ej: Tesorero de Campo" required disabled={isSubmittingRole} className="h-10 bg-white" />
                </div>
                <div className="md:col-span-2 flex flex-col items-center justify-center gap-2 pb-1">
                   <Label htmlFor="enabled" className="text-[10px] font-black uppercase">Activo</Label>
                   <Switch id="enabled" name="enabled" defaultChecked disabled={isSubmittingRole} />
                </div>
                <div className="md:col-span-3">
                  <Button type="submit" className="w-full h-10 font-headline text-xs" disabled={isSubmittingRole || isLoading}>
                    Crear Perfil
                  </Button>
                </div>
              </form>

              <div className="space-y-4">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                   <div className="h-0.5 w-4 bg-primary" /> ROLES EXISTENTES
                </h3>
                {isLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : roles.length > 0 ? (
                  <div className="rounded-xl border overflow-hidden bg-white shadow-sm">
                    <Table>
                      <TableHeader className="bg-muted/30">
                        <TableRow>
                          <TableHead className="text-xs">Nombre del Perfil</TableHead>
                          <TableHead className="text-center text-xs">Estado</TableHead>
                          <TableHead className="text-right text-xs">Acción</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {roles.map((role) => (
                          <TableRow key={role.id}>
                            <TableCell className="font-bold text-sm text-slate-700">{role.name}</TableCell>
                             <TableCell className="text-center">
                             <Switch checked={role.enabled} onCheckedChange={(checked) => handleRoleToggle(role, checked)} className="scale-75" />
                          </TableCell>
                            <TableCell className="text-right">
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="h-7 text-[9px] font-black uppercase tracking-widest hover:bg-primary hover:text-white" 
                                onClick={() => { setSelectedRole(role); setIsPermissionsDialogOpen(true); }}
                              >
                                Config. Permisos <ChevronRight className="h-3 w-3 ml-1" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="text-center p-8 border-2 border-dashed rounded-xl bg-muted/5">
                    <p className="text-xs text-muted-foreground italic">No hay roles personalizados definidos aún.</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* PLANTILLAS DE WHATSAPP */}
          <Card className="relative shadow-lg border-none ring-1 ring-border overflow-hidden">
            <ComingSoonOverlay />
            <CardHeader className="bg-primary/5 border-b flex flex-row items-center justify-between">
              <div>
                <CardTitle className="font-headline text-lg flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-primary" /> Plantillas de WhatsApp
                </CardTitle>
                <CardDescription>Mensajes automatizados para el equipo.</CardDescription>
              </div>
              <Badge variant="outline" className="bg-white font-bold h-6 text-[10px] gap-1.5">
                <Zap className="h-3 w-3 text-amber-500 fill-amber-500" /> SMART TEMPLATES
              </Badge>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-1 space-y-2">
                  <Label className="text-xs font-bold uppercase text-muted-foreground">Situación</Label>
                  <div className="flex flex-col gap-1">
                    {TEMPLATE_TYPES.map(t => (
                      <button
                        key={t.id}
                        onClick={() => handleTemplateTypeChange(t.id)}
                        className={cn(
                          "flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs font-bold text-left transition-all",
                          selectedTemplate === t.id 
                            ? "bg-primary text-white shadow-md" 
                            : "hover:bg-muted text-muted-foreground"
                        )}
                      >
                        <t.icon className={cn("h-4 w-4", selectedTemplate === t.id ? "text-white" : "text-primary")} />
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="md:col-span-2 space-y-4">
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase text-muted-foreground flex items-center gap-2">
                      <Code className="h-3.5 w-3.5" /> Cuerpo del Mensaje
                    </Label>
                    <Textarea 
                      value={templateContent} 
                      onChange={(e) => setTemplateContent(e.target.value)}
                      className="min-h-[250px] font-mono text-xs leading-relaxed bg-muted/20 focus-visible:ring-primary border-none shadow-inner p-4"
                      placeholder="Redacta tu mensaje aquí..."
                    />
                  </div>
                  
                  <div className="space-y-3 p-4 rounded-xl border-2 border-dashed bg-primary/5">
                    <div className="flex items-center gap-2 text-[9px] font-black uppercase text-primary tracking-widest">
                      <Info className="h-3.5 w-3.5" /> Etiquetas Dinámicas (Insertar)
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {DYNAMIC_TAGS.map(t => (
                        <Button 
                          key={t.tag} 
                          variant="secondary" 
                          size="sm" 
                          className="h-6 text-[9px] font-black px-2 rounded-md bg-white border border-primary/20 hover:border-primary text-primary transition-all"
                          onClick={() => insertTag(t.tag)}
                        >
                          {t.tag}
                        </Button>
                      ))}
                    </div>
                    <p className="text-[9px] text-muted-foreground italic">
                      * El sistema reemplazará estos campos por datos reales al enviar el WhatsApp.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button onClick={handleSaveTemplate} className="gap-2 w-full md:w-auto h-10 px-6">
                  <Save className="h-4 w-4" /> Guardar Cambios en Mensajería
                </Button>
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
