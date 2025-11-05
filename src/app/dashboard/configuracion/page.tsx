

"use client"

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PermissionsDialog } from '@/components/permissions-dialog';
import { createClient } from '@/lib/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { ComingSoonOverlay } from '@/components/coming-soon-overlay';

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

  const [logo, setLogo] = useState<string | null>(null);
  const [accentColor, setAccentColor] = useState<string>('45 80.5% 42.9%');
  const [isSavingBranding, setIsSavingBranding] = useState(false);
  const [isPermissionsDialogOpen, setIsPermissionsDialogOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoadingRoles, setIsLoadingRoles] = useState(true);
  const [isSubmittingRole, setIsSubmittingRole] = useState(false);
  const [establishmentId, setEstablishmentId] = useState<string | null>(null);
  

  useEffect(() => {
    const fetchEstablishmentAndRoles = async () => {
      setIsLoadingRoles(true);
      const { data: { user } } = await supabase.auth.getUser();
      let currentEstablishmentId: string | null = null;
      if (user) {
         if (user.email === 'odmera77@hotmail.com') {
            const { data: firstEstablishment, error: establishmentError } = await supabase
              .from('establishments')
              .select('id, accent_color')
              .limit(1)
              .single();
            if (firstEstablishment) {
              currentEstablishmentId = firstEstablishment.id;
              if (firstEstablishment.accent_color) {
                  setAccentColor(firstEstablishment.accent_color);
                  document.documentElement.style.setProperty('--accent', firstEstablishment.accent_color);
              }
            }
         } else {
            const { data: userData, error: userError } = await supabase
              .from('team_users')
              .select('establishment_id')
              .eq('id', user.id)
              .single();
            if (userData?.establishment_id) {
              currentEstablishmentId = userData.establishment_id;
              const { data: establishmentData } = await supabase
                .from('establishments')
                .select('accent_color')
                .eq('id', currentEstablishmentId)
                .single();
              if (establishmentData?.accent_color) {
                 setAccentColor(establishmentData.accent_color);
                 document.documentElement.style.setProperty('--accent', establishmentData.accent_color);
              }
            }
         }

        if (currentEstablishmentId) {
          setEstablishmentId(currentEstablishmentId);
          // Fetch roles for the establishment
          const { data: rolesData, error: rolesError } = await supabase
            .from('roles')
            .select('*')
            .eq('establishment_id', currentEstablishmentId);

          if (rolesError) {
            console.error('Error fetching roles:', rolesError);
            toast({ variant: "destructive", title: "Error", description: "No se pudieron cargar los roles." });
          } else {
            setRoles(rolesData as Role[]);
          }
        } else {
             toast({ variant: "destructive", title: "Error", description: "No se pudo encontrar tu establecimiento." });
        }
      }
      setIsLoadingRoles(false);
    };

    fetchEstablishmentAndRoles();
  }, [supabase, toast]);


  const handleLogoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      const reader = new FileReader();
      reader.onload = (e) => {
        setLogo(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleColorChange = (colorValue: string) => {
    setAccentColor(colorValue);
    document.documentElement.style.setProperty('--accent', colorValue);
  }

  const handleSaveBranding = async () => {
    if (!establishmentId) {
      toast({ variant: "destructive", title: "Error", description: "ID de establecimiento no encontrado." });
      return;
    }
    setIsSavingBranding(true);

    const { error } = await supabase
      .from('establishments')
      .update({ accent_color: accentColor })
      .eq('id', establishmentId);

    if (error) {
      toast({
        variant: "destructive",
        title: "Error al guardar",
        description: "No se pudo guardar el color de acento."
      });
    } else {
      toast({
        title: "Configuración Guardada",
        description: "El color de tu marca ha sido guardado.",
      });
    }
    setIsSavingBranding(false);
  };

  async function onRoleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!establishmentId) {
      toast({ variant: "destructive", title: "Error", description: "No se ha seleccionado un establecimiento." });
      return;
    }

    setIsSubmittingRole(true);
    const formData = new FormData(event.currentTarget);
    const name = formData.get('name') as string;
    const enabled = formData.get('enabled') === 'on';

    const { data, error } = await supabase
      .from('roles')
      .insert([{ name, establishment_id: establishmentId, enabled }])
      .select()
      .single();

    if (error) {
      toast({
        variant: "destructive",
        title: "Error al crear rol",
        description: error.message,
      });
    } else {
      toast({
        title: "Rol Creado",
        description: `El rol "${name}" ha sido creado.`,
      });
      setRoles(prevRoles => [...prevRoles, data as Role]);
      formRef.current?.reset();
    }
    setIsSubmittingRole(false);
  }

  const openPermissionsDialog = (role: Role) => {
    setSelectedRole(role);
    setIsPermissionsDialogOpen(true);
  }

  const handleEnabledChange = async (role: Role, enabled: boolean) => {
    // Optimistically update the UI
    setRoles(roles.map(r => r.id === role.id ? { ...r, enabled } : r));

    const { error } = await supabase
      .from('roles')
      .update({ enabled })
      .eq('id', role.id);

    if (error) {
      // Revert UI change on error
      setRoles(roles.map(r => r.id === role.id ? { ...r, enabled: !enabled } : r));
      toast({
        variant: "destructive",
        title: "Error al actualizar",
        description: `No se pudo cambiar el estado del rol: ${error.message}`,
      });
    }
  }


  return (
    <>
      <div className="grid gap-6 md:grid-cols-1">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Personalización de Marca</CardTitle>
            <CardDescription>
              Elige un color que represente a tu marca para la interfaz.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
                  {colors.map((color) => (
                      <button
                          key={color.name}
                          className={`flex flex-col items-center justify-center gap-2 rounded-md border-2 p-4 transition-all ${accentColor === color.value ? 'border-primary' : 'border-transparent'}`}
                          onClick={() => handleColorChange(color.value)}
                      >
                          <div className="h-10 w-10 rounded-full" style={{ backgroundColor: `hsl(${color.value})` }}></div>
                          <span className="text-sm font-medium">{color.name}</span>
                      </button>
                  ))}
              </div>
               <div className="flex justify-end pt-4">
                  <Button onClick={handleSaveBranding} disabled={isSavingBranding}>
                    {isSavingBranding ? "Guardando..." : "Guardar Personalización"}
                  </Button>
               </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Roles y Permisos</CardTitle>
            <CardDescription>
              Crea roles para tu equipo y asigna permisos a cada uno.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="font-medium mb-4">Crear Nuevo Rol</h3>
                <form ref={formRef} onSubmit={onRoleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Nombre del Rol</Label>
                    <Input 
                      id="name"
                      name="name"
                      placeholder="Ej: Cajero, Gerente"
                      required
                      disabled={isSubmittingRole}
                    />
                  </div>
                   <div className="flex items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <Label htmlFor="enabled" className="text-base">Habilitado</Label>
                        <p className="text-sm text-muted-foreground">
                          Indica si el rol está activo.
                        </p>
                      </div>
                      <Switch id="enabled" name="enabled" defaultChecked disabled={isSubmittingRole} />
                  </div>
                  <Button type="submit" className="w-full" disabled={isSubmittingRole || !establishmentId}>
                    {isSubmittingRole ? 'Creando...' : 'Crear Rol'}
                  </Button>
                </form>
            </div>
            <div>
                <h3 className="font-medium mb-4">Roles Existentes</h3>
                {isLoadingRoles ? (
                  <div className="space-y-2">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ) : roles && roles.length > 0 ? (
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
                        <TableRow key={role.id} className={!role.enabled ? 'text-muted-foreground' : ''}>
                          <TableCell>{role.name}</TableCell>
                           <TableCell>
                           <Switch
                              checked={role.enabled}
                              onCheckedChange={(checked) => handleEnabledChange(role, checked)}
                              aria-label="Habilitar rol"
                            />
                        </TableCell>
                          <TableCell className="text-right">
                            <Button variant="outline" size="sm" onClick={() => openPermissionsDialog(role)}>Editar Permisos</Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-sm text-muted-foreground text-center p-4 border-2 border-dashed rounded-lg">No hay roles creados.</p>
                )}
            </div>
          </CardContent>
        </Card>
        
        <Card className="relative">
          <ComingSoonOverlay />
          <div className="blur-sm opacity-40">
            <CardHeader>
              <CardTitle className="font-headline">Logo del Negocio</CardTitle>
              <CardDescription>
                Sube el logo de tu negocio. Se mostrará en la página de inicio.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Logo Actual</Label>
                <div className="flex items-center gap-4">
                    <Avatar className="h-16 w-16 rounded-md">
                        <AvatarImage src={logo || undefined} alt="Logo del Negocio" />
                        <AvatarFallback className="rounded-md">BS</AvatarFallback>
                    </Avatar>
                    {logo && (
                        <Button variant="outline" size="sm" onClick={() => setLogo(null)}>
                            Quitar logo
                        </Button>
                    )}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="logo-upload">Subir nuevo logo</Label>
                <Input id="logo-upload" type="file" accept="image/*" onChange={handleLogoChange} />
                <p className="text-xs text-muted-foreground">Recomendado: 256x256px, formato PNG o JPG.</p>
              </div>
            </CardContent>
          </div>
        </Card>
      </div>
      <PermissionsDialog 
        role={selectedRole}
        isOpen={isPermissionsDialogOpen}
        onClose={() => setIsPermissionsDialogOpen(false)}
        onSave={(updatedRole) => {
          // This part is for local state update simulation
          setRoles(roles.map(r => r.id === updatedRole.id ? updatedRole : r));
          setIsPermissionsDialogOpen(false);
        }}
      />
    </>
  )
}
