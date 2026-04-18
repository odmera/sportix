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
import { Camera, Trash2, Shield, Palette, Users } from 'lucide-react';

const colors = [
  { name: 'Teal', value: '180 100% 25.1%' },
  { name: 'Goldenrod', value: '45 80.5% 42.9%' },
  { name: 'Slate', value: '220 14.3% 34.3%' },
  { name: 'Crimson', value: '340 82% 52%' },
  { name: 'Indigo', value: '250 80% 55%' },
  { name: 'Forest', value: '120 39% 40%' },
]

interface Role {
  id: string;
  name: string;
  permissions?: string[];
  enabled: boolean;
  club_id: string;
}

export default function ConfiguracionPage() {
  const { toast } = useToast()
  const supabase = createClient();
  const formRef = useRef<HTMLFormElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  
  const { clubId, primaryColor, setPrimaryColor } = useUserSession();

  const [isSavingBranding, setIsSavingBranding] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isPermissionsDialogOpen, setIsPermissionsDialogOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmittingRole, setIsSubmittingRole] = useState(false);
  const [currentLogoUrl, setCurrentLogoUrl] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!clubId) {
        setIsLoading(false);
        return;
      };

      setIsLoading(true);
      
      try {
        const { data: rolesData, error: rolesError } = await supabase
          .from('roles')
          .select('*')
          .eq('club_id', clubId);

        if (!rolesError) {
          setRoles(rolesData as Role[]);
        }

        const { data: clubData } = await supabase
          .from('clubs')
          .select('logo_url')
          .eq('id', clubId)
          .single();
        
        if (clubData) {
          setCurrentLogoUrl(clubData.logo_url);
        }
      } catch (error) {
        console.error("Error fetching config:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [supabase, clubId]);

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

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !clubId) return;

    // Previsualización inmediata (Mismo mecanismo que jugadores)
    setPreviewUrl(URL.createObjectURL(file));

    setIsUploadingLogo(true);
    try {
      const fileName = `${clubId}/logo-${Date.now()}.${file.name.split('.').pop()}`;
      
      // Se utiliza el bucket 'clubs'
      const publicUrl = await uploadFile('clubs', fileName, file);

      const { error: dbError } = await supabase
        .from('clubs')
        .update({ logo_url: publicUrl })
        .eq('id', clubId);

      if (dbError) throw dbError;

      setCurrentLogoUrl(publicUrl);
      setPreviewUrl(null); // Limpiamos la preview local una vez subido con éxito
      toast({ title: "Escudo Actualizado", description: "El logo oficial de tu club ha sido guardado." });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error al subir logo", description: error.message });
      setPreviewUrl(null); // Limpiamos la preview si falla
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleRemoveLogo = async () => {
    if (!clubId) return;
    const { error } = await supabase
      .from('clubs')
      .update({ logo_url: null })
      .eq('id', clubId);

    if (!error) {
      setCurrentLogoUrl(null);
      setPreviewUrl(null);
      toast({ title: "Logo Eliminado", description: "Se ha quitado el escudo del club." });
    }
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
      formRef.current?.reset();
    }
    setIsSubmittingRole(false);
  }

  const handleEnabledChange = async (role: Role, enabled: boolean) => {
    setRoles(roles.map(r => r.id === role.id ? { ...r, enabled } : r));
    await supabase.from('roles').update({ enabled }).eq('id', role.id);
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-20">
      <div className="grid gap-8 md:grid-cols-2">
        {/* SECCIÓN IDENTIDAD VISUAL */}
        <div className="space-y-8">
          <Card className="shadow-lg border-t-4 border-t-primary">
            <CardHeader>
              <CardTitle className="font-headline text-xl flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" /> Escudo del Club
              </CardTitle>
              <CardDescription>Sube la insignia oficial que representará a tu club en toda la plataforma.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-6 py-6">
              <div className="relative group">
                <div 
                  className="h-40 w-40 rounded-full border-4 border-white shadow-2xl flex items-center justify-center bg-muted overflow-hidden relative transition-all group-hover:opacity-90 cursor-pointer"
                  onClick={() => logoInputRef.current?.click()}
                >
                  {(previewUrl || currentLogoUrl) ? (
                    <img 
                      src={previewUrl || currentLogoUrl || ''} 
                      alt="Logo Club" 
                      className="h-full w-full object-cover" 
                    />
                  ) : (
                    <div className="flex flex-col items-center text-muted-foreground">
                      <Camera className="h-10 w-10 mb-2 opacity-20" />
                      <span className="text-[10px] font-black uppercase tracking-widest">Sin Escudo</span>
                    </div>
                  )}
                  {isUploadingLogo && (
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                      <div className="h-8 w-8 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    </div>
                  )}
                </div>
                <input 
                  type="file" 
                  ref={logoInputRef} 
                  className="hidden" 
                  accept="image/*" 
                  onChange={handleLogoUpload}
                  disabled={isUploadingLogo || isLoading} 
                />
              </div>
              
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => logoInputRef.current?.click()} disabled={isUploadingLogo}>
                   {(currentLogoUrl || previewUrl) ? 'Cambiar Logo' : 'Subir Logo'}
                </Button>
                {(currentLogoUrl || previewUrl) && (
                  <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10" onClick={handleRemoveLogo}>
                    <Trash2 className="h-4 w-4 mr-2" /> Eliminar
                  </Button>
                )}
              </div>
              <p className="text-[10px] text-muted-foreground text-center max-w-[200px]">Se recomienda usar archivos PNG con fondo transparente y tamaño mínimo de 512x512px.</p>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-t-4 border-t-accent">
            <CardHeader>
              <CardTitle className="font-headline text-xl flex items-center gap-2">
                <Palette className="h-5 w-5 text-accent" /> Color de Identidad
              </CardTitle>
              <CardDescription>Elige el tono que teñirá la interfaz para que coincida con tus colores institucionales.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                    {colors.map((color) => (
                        <button
                            key={color.name}
                            className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 p-3 transition-all ${primaryColor === color.value ? 'border-primary bg-primary/5 scale-105 shadow-md' : 'border-transparent hover:bg-muted'}`}
                            onClick={() => handleColorChange(color.value)}
                        >
                            <div className="h-8 w-8 rounded-lg shadow-inner" style={{ backgroundColor: `hsl(${color.value})` }}></div>
                            <span className="text-[10px] font-bold uppercase tracking-tight">{color.name}</span>
                        </button>
                    ))}
                </div>
                <div className="flex justify-end pt-2">
                    <Button onClick={handleSaveBranding} disabled={isSavingBranding || isLoading} className="w-full sm:w-auto">Guardar Identidad</Button>
                </div>
            </CardContent>
          </Card>
        </div>

        {/* SECCIÓN ROLES Y PERMISOS */}
        <div className="space-y-8">
          <Card className="shadow-lg border-t-4 border-t-primary">
            <CardHeader>
              <CardTitle className="font-headline text-xl flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" /> Roles de Usuarios
              </CardTitle>
              <CardDescription>Configura los perfiles de acceso para tu equipo de trabajo.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-8">
              <div className="space-y-4">
                <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                   <div className="h-1 w-4 bg-primary rounded-full" /> Crear Nuevo Perfil
                </h3>
                <form ref={formRef} onSubmit={onRoleSubmit} className="space-y-4 p-4 rounded-xl border bg-muted/20">
                  <div className="space-y-2">
                    <Label htmlFor="name">Nombre del Rol</Label>
                    <Input id="name" name="name" placeholder="Ej: Entrenador, Delegado" required disabled={isSubmittingRole} />
                  </div>
                   <div className="flex items-center justify-between rounded-lg border bg-white p-3">
                      <div className="space-y-0.5">
                        <Label htmlFor="enabled" className="text-sm font-bold">Rol Habilitado</Label>
                        <p className="text-[10px] text-muted-foreground">Permite asignar este rol a nuevos usuarios.</p>
                      </div>
                      <Switch id="enabled" name="enabled" defaultChecked disabled={isSubmittingRole} />
                  </div>
                  <Button type="submit" className="w-full font-headline" disabled={isSubmittingRole || isLoading}>
                    {isSubmittingRole ? 'Creando...' : 'Crear Rol de Acceso'}
                  </Button>
                </form>
              </div>

              <div className="space-y-4">
                <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                   <div className="h-1 w-4 bg-primary rounded-full" /> Perfiles Existentes
                </h3>
                {isLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : roles.length > 0 ? (
                  <div className="rounded-xl border overflow-hidden">
                    <Table>
                      <TableHeader className="bg-muted/50">
                        <TableRow>
                          <TableHead>Nombre</TableHead>
                          <TableHead className="text-center">Estado</TableHead>
                          <TableHead className="text-right">Ajustes</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {roles.map((role) => (
                          <TableRow key={role.id}>
                            <TableCell className="font-bold text-sm">{role.name}</TableCell>
                             <TableCell className="text-center">
                             <Switch checked={role.enabled} onCheckedChange={(checked) => handleEnabledChange(role, checked)} />
                          </TableCell>
                            <TableCell className="text-right">
                              <Button variant="outline" size="sm" className="h-8 text-[10px] font-black uppercase tracking-tighter" onClick={() => { setSelectedRole(role); setIsPermissionsDialogOpen(true); }}>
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
                    <p className="text-xs text-muted-foreground italic">No has definido roles de acceso todavía.</p>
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
