
"use client"

import { useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { addDocumentNonBlocking, useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PermissionsDialog } from '@/components/permissions-dialog';

const colors = [
  { name: 'Teal', value: '180 100% 25.1%' },
  { name: 'Goldenrod', value: '45 80.5% 42.9%' },
  { name: 'Slate', value: '220 14.3% 34.3%' },
  { name: 'Crimson', value: '340 82% 52%' },
  { name: 'Indigo', value: '250 80% 55%' },
  { name: 'Forest', value: '120 39% 40%' },
]

const roleFormSchema = z.object({
  name: z.string().min(3, {
    message: "El nombre del rol debe tener al menos 3 caracteres.",
  }),
})

interface Role {
  id: string;
  name: string;
  permissions?: string[];
}

export default function ConfiguracionPage() {
  const { toast } = useToast()
  const firestore = useFirestore()
  const { user } = useUser()

  const [logo, setLogo] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [accentColor, setAccentColor] = useState<string>('45 80.5% 42.9%');
  const [isPermissionsDialogOpen, setIsPermissionsDialogOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);

  const rolesCollection = useMemoFirebase(() =>
    user ? collection(firestore, `barbershops/${user.uid}/roles`) : null
  , [user, firestore]);
  const { data: roles, isLoading: isLoadingRoles } = useCollection(rolesCollection);

  const roleForm = useForm<z.infer<typeof roleFormSchema>>({
    resolver: zodResolver(roleFormSchema),
    defaultValues: {
      name: "",
    },
  })

  // TODO: Connect to Firestore
  // useEffect(() => {
  //   const savedLogo = localStorage.getItem('barberia-logo');
  //   const savedColor = localStorage.getItem('barberia-accent-color');
  //   if (savedLogo) {
  //     setLogo(savedLogo);
  //   }
  //   if (savedColor) {
  //     setAccentColor(savedColor);
  //     document.documentElement.style.setProperty('--accent', savedColor);
  //   }
  // }, []);

  const handleLogoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      setLogoFile(file);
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

  const handleSaveChanges = () => {
    // if (logo) {
    //   localStorage.setItem('barberia-logo', logo);
    // }
    // localStorage.setItem('barberia-accent-color', accentColor);
    toast({
      title: "Configuración Guardada",
      description: "Tus cambios de personalización han sido guardados.",
    });
  };

  function onRoleSubmit(values: z.infer<typeof roleFormSchema>) {
    if (!rolesCollection) return;

    addDocumentNonBlocking(rolesCollection, { name: values.name, permissions: [] });
    
    toast({
      title: "Rol Creado",
      description: `El rol "${values.name}" ha sido creado.`,
    })
    roleForm.reset();
  }

  const openPermissionsDialog = (role: Role) => {
    setSelectedRole(role);
    setIsPermissionsDialogOpen(true);
  }


  return (
    <>
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Logo de la Barbería</CardTitle>
            <CardDescription>
              Sube el logo de tu negocio. Se mostrará en la página de inicio.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Logo Actual</Label>
              <div className="flex items-center gap-4">
                  <Avatar className="h-16 w-16 rounded-md">
                      <AvatarImage src={logo || '/placeholder.svg'} alt="Logo de la Barbería" />
                      <AvatarFallback className="rounded-md">BS</AvatarFallback>
                  </Avatar>
                  {logo && (
                      <Button variant="outline" size="sm" onClick={() => {
                          setLogo(null);
                          setLogoFile(null);
                          // localStorage.removeItem('barberia-logo');
                      }}>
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
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Color de Acento</CardTitle>
            <CardDescription>
              Elige un color que represente a tu marca.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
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
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="font-headline">Roles y Permisos</CardTitle>
            <CardDescription>
              Crea roles para tu equipo y asigna permisos a cada uno.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="font-medium mb-4">Crear Nuevo Rol</h3>
                <form onSubmit={roleForm.handleSubmit(onRoleSubmit)} className="space-y-4">
                  <Input 
                    {...roleForm.register("name")}
                    placeholder="Ej: Cajero, Gerente"
                  />
                  {roleForm.formState.errors.name && <p className="text-sm text-destructive">{roleForm.formState.errors.name.message}</p>}
                  <Button type="submit" className="w-full">Crear Rol</Button>
                </form>
            </div>
            <div>
                <h3 className="font-medium mb-4">Roles Existentes</h3>
                {isLoadingRoles ? (
                  <p>Cargando roles...</p>
                ) : roles && roles.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nombre del Rol</TableHead>
                        <TableHead className="text-right">Acciones</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(roles as Role[]).map((role) => (
                        <TableRow key={role.id}>
                          <TableCell>{role.name}</TableCell>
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

        <div className="md:col-span-2 flex justify-end">
          <Button onClick={handleSaveChanges}>Guardar Cambios</Button>
        </div>
      </div>
      <PermissionsDialog 
        role={selectedRole}
        isOpen={isPermissionsDialogOpen}
        onClose={() => setIsPermissionsDialogOpen(false)}
      />
    </>
  )
}
