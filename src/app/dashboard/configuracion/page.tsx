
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
import Image from 'next/image';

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
  establishment_id: string;
}

export default function ConfiguracionPage() {
  const { toast } = useToast()
  const supabase = createClient();
  const formRef = useRef<HTMLFormElement>(null);
  
  const { establishmentId, primaryColor, setPrimaryColor } = useUserSession();

  const [isSavingBranding, setIsSavingBranding] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isPermissionsDialogOpen, setIsPermissionsDialogOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmittingRole, setIsSubmittingRole] = useState(false);
  const [currentLogoUrl, setCurrentLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!establishmentId) {
        setIsLoading(false);
        return;
      };

      setIsLoading(true);
      
      // Fetch Roles
      const { data: rolesData, error: rolesError } = await supabase
        .from('roles')
        .select('*')
        .eq('establishment_id', establishmentId);

      if (!rolesError) {
        setRoles(rolesData as Role[]);
      }

      // Fetch Establishment Logo
      const { data: estData } = await supabase
        .from('establishments')
        .select('logo_url')
        .eq('id', establishmentId)
        .single();
      
      if (estData) {
        setCurrentLogoUrl(estData.logo_url);
      }

      setIsLoading(false);
    };

    fetchData();
  }, [supabase, toast, establishmentId]);


  const handleColorChange = (colorValue: string) => {
    setPrimaryColor(colorValue);
  }

  const handleSaveBranding = async () => {
    if (!establishmentId) return;
    setIsSavingBranding(true);

    const { error } = await supabase
      .from('establishments')
      .update({ primary_color: primaryColor })
      .eq('id', establishmentId);

    if (error) {
      toast({ variant: "destructive", title: "Error", description: "No se pudo guardar el color." });
    } else {
      toast({ title: "Configuración Guardada", description: "Color de marca actualizado." });
    }
    setIsSavingBranding(false);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !establishmentId) return;

    setIsUploadingLogo(true);
    try {
      // Path: logos/{establishmentId}/logo-{timestamp}.png (para evitar cache de navegador)
      const fileName = `logo-${Date.now()}.${file.name.split('.').pop()}`;
      const path = `${establishmentId}/${fileName}`;
      
      const publicUrl = await uploadFile('logos', path, file);

      const { error: dbError } = await supabase
        .from('establishments')
        .update({ logo_url: publicUrl })
        .eq('id', establishmentId);

      if (dbError) throw dbError;

      setCurrentLogoUrl(publicUrl);
      toast({ title: "Logo Actualizado", description: "El logo de tu club ha sido guardado exitosamente." });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error al subir logo", description: error.message });
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleRemoveLogo = async () => {
    if (!establishmentId) return;
    const { error } = await supabase
      .from('establishments')
      .update({ logo_url: null })
      .eq('id', establishmentId);

    if (!error) {
      setCurrentLogoUrl(null);
      toast({ title: "Logo Eliminado", description: "Se ha quitado el logo del club." });
    }
  };

  async function onRoleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!establishmentId) return;

    setIsSubmittingRole(true);
    const formData = new FormData(event.currentTarget);
    const name = formData.get('name') as string;
    const enabled = formData.get('enabled') === 'on';

    const { data, error } = await supabase
      .from('roles')
      .insert([{ name, establishment_id: establishmentId, enabled }])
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
    <>
      <div className="grid gap-6 md:grid-cols-1">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Roles y Permisos</CardTitle>
            <CardDescription>Crea roles para tu equipo y asigna permisos a cada uno.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="font-medium mb-4">Crear Nuevo Rol</h3>
                <form ref={formRef} onSubmit={onRoleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Nombre del Rol</Label>
                    <Input id="name" name="name" placeholder="Ej: Entrenador, Delegado" required disabled={isSubmittingRole} />
                  </div>
                   <div className="flex items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <Label htmlFor="enabled" className="text-base">Habilitado</Label>
                        <p className="text-sm text-muted-foreground">Indica si el rol está activo.</p>
                      </div>
                      <Switch id="enabled" name="enabled" defaultChecked disabled={isSubmittingRole} />
                  </div>
                  <Button type="submit" className="w-full" disabled={isSubmittingRole || isLoading}>
                    {isSubmittingRole ? 'Creando...' : 'Crear Rol'}
                  </Button>
                </form>
            </div>
            <div>
                <h3 className="font-medium mb-4">Roles Existentes</h3>
                {isLoading ? <Skeleton className="h-20 w-full" /> : roles.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nombre del Rol</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead className="text-right">Acciones</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {roles.map((role) => (
                        <TableRow key={role.id}>
                          <TableCell>{role.name}</TableCell>
                           <TableCell>
                           <Switch checked={role.enabled} onCheckedChange={(checked) => handleEnabledChange(role, checked)} />
                        </TableCell>
                          <TableCell className="text-right">
                            <Button variant="outline" size="sm" onClick={() => { setSelectedRole(role); setIsPermissionsDialogOpen(true); }}>Permisos</Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : <p className="text-center p-4 border rounded-lg border-dashed">No hay roles.</p>}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Personalización de Marca</CardTitle>
            <CardDescription>Elige el color principal que represente a tu club en la interfaz.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
                  {colors.map((color) => (
                      <button
                          key={color.name}
                          className={`flex flex-col items-center justify-center gap-2 rounded-md border-2 p-4 transition-all ${primaryColor === color.value ? 'border-primary' : 'border-transparent'}`}
                          onClick={() => handleColorChange(color.value)}
                      >
                          <div className="h-10 w-10 rounded-full" style={{ backgroundColor: `hsl(${color.value})` }}></div>
                          <span className="text-sm font-medium">{color.name}</span>
                      </button>
                  ))}
              </div>
               <div className="flex justify-end pt-4">
                  <Button onClick={handleSaveBranding} disabled={isSavingBranding || isLoading}>Guardar Color</Button>
               </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Logo del Club</CardTitle>
            <CardDescription>Sube el escudo oficial de tu club para la interfaz.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Logo Actual</Label>
              <div className="flex items-center gap-4">
                  <div className="h-20 w-20 rounded-md border flex items-center justify-center bg-muted overflow-hidden relative">
                    {currentLogoUrl ? (
                      <Image src={currentLogoUrl} alt="Logo Club" fill className="object-contain" />
                    ) : (
                      <span className="text-[10px] text-muted-foreground">Sin logo</span>
                    )}
                  </div>
                  {currentLogoUrl && (
                    <Button variant="outline" size="sm" onClick={handleRemoveLogo}>Quitar logo</Button>
                  )}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="logo-upload">Subir nuevo escudo</Label>
              <Input 
                id="logo-upload" 
                type="file" 
                accept="image/*" 
                onChange={handleLogoUpload}
                disabled={isUploadingLogo || isLoading} 
              />
              <p className="text-xs text-muted-foreground">Formato sugerido: PNG transparente, 512x512px.</p>
            </div>
          </CardContent>
        </Card>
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
    </>
  )
}
