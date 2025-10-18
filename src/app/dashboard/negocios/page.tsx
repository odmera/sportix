

"use client"

import { useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/hooks/use-toast'
import { Textarea } from '@/components/ui/textarea'

export default function NegociosPage() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const supabase = createClient()
  const formRef = useRef<HTMLFormElement>(null)

  const handleSignup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    const formData = new FormData(e.currentTarget)
    const email = formData.get('correo') as string
    const password = formData.get('contrasena') as string
    const ownerFirstName = formData.get('nombres') as string
    const ownerLastName = formData.get('apellidos') as string

    // 1. Create the user in Supabase Auth. This will trigger our new handle_new_user function.
    const { data: authData, error: authError } = await supabase.auth.signUp({ 
        email, 
        password,
        options: {
            data: {
                first_name: ownerFirstName,
                last_name: ownerLastName,
            }
        }
    })

    if (authError) {
      toast({ variant: "destructive", title: "Error en el registro de usuario", description: authError.message })
      setLoading(false)
      return
    }

    if (!authData.user) {
        toast({ variant: "destructive", title: "Error en el registro", description: "No se pudo crear el usuario." })
        setLoading(false)
        return
    }
    
    // 2. Insert the establishment data
    const { data: establishment, error: dbError } = await supabase
        .from('establishments')
        .insert({
            owner_id: authData.user.id,
            name: formData.get('nombre') as string,
            address: formData.get('direccion') as string,
            slogan: formData.get('slogan') as string,
            description: formData.get('descripcion') as string,
            logo_url: formData.get('imagen') as string,
            owner_first_name: ownerFirstName,
            owner_last_name: ownerLastName,
            owner_identification: formData.get('identificacion') as string,
            owner_phone: formData.get('telefono') as string,
        })
        .select()
        .single();
    
    if (dbError || !establishment) {
        toast({ variant: "destructive", title: "Error al guardar el establecimiento", description: dbError?.message || "No se pudo obtener el ID del establecimiento." });
        // Clean up the created auth user if establishment creation fails
        await supabase.auth.signOut(); // Sign out to be safe
        // You might want to delete the user here if possible, but that requires admin rights.
        setLoading(false)
        return;
    }

    // 3. Fetch all permissions except for '/dashboard/negocios'
    const { data: permissions, error: permissionsError } = await supabase
        .from('permissions')
        .select('id')
        .neq('path', '/dashboard/negocios');
    
    if (permissionsError) {
        toast({ variant: "destructive", title: "Error de configuración", description: "No se pudieron obtener los permisos para el rol inicial." });
        setLoading(false);
        return;
    }

    // 4. Create the 'Administrador' role
    const { data: adminRole, error: roleError } = await supabase
        .from('roles')
        .insert({
            name: 'Administrador',
            establishment_id: establishment.id,
        })
        .select()
        .single();

    if (roleError || !adminRole) {
        toast({ variant: "destructive", title: "Error de configuración", description: "No se pudo crear el rol de Administrador." });
        setLoading(false);
        return;
    }

    // 5. Link role to permissions
    const rolePermissions = permissions.map(p => ({
        role_id: adminRole.id,
        permission_id: p.id,
    }));
    
    const { error: rolePermissionsError } = await supabase
        .from('role_permissions')
        .insert(rolePermissions);

    if (rolePermissionsError) {
        toast({ variant: "destructive", title: "Error de configuración", description: "No se pudieron asignar los permisos al rol de Administrador." });
        setLoading(false);
        return;
    }
    
    // 6. Associate the new user with the establishment and role by UPDATING the record created by the trigger.
    const { error: updateUserError } = await supabase
        .from('users')
        .update({
            establishment_id: establishment.id,
            role_id: adminRole.id
        })
        .eq('id', authData.user.id);
        
    if (updateUserError) {
        toast({ variant: "destructive", title: "Error de configuración de usuario", description: `No se pudo asociar el rol al usuario: ${updateUserError.message}` });
        setLoading(false);
        return;
    }


    toast({
        title: "Registro Exitoso",
        description: `Se ha creado la cuenta y el establecimiento "${establishment.name}" con su rol de Administrador.`,
    })
    formRef.current?.reset();
    setLoading(false)
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-3xl">
        <Card className="shadow-2xl">
          <CardHeader className="text-center">
            <CardTitle className="font-headline text-3xl font-bold">Crear Nuevo Establecimiento y Propietario</CardTitle>
            <CardDescription>Regístra un nuevo negocio en el sistema con su cuenta de propietario asociada.</CardDescription>
          </CardHeader>
          <CardContent>
            <form ref={formRef} onSubmit={handleSignup} className="space-y-8">
              <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2">
                <div className="space-y-4 rounded-lg border p-4">
                    <h3 className="text-lg font-medium font-headline border-b pb-2">Información del Propietario</h3>
                    <div className="space-y-2">
                        <Label htmlFor="nombres">Nombres</Label>
                        <Input id="nombres" name="nombres" placeholder="Ej: Liam" required />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="apellidos">Apellidos</Label>
                        <Input id="apellidos" name="apellidos" placeholder="Ej: Mera" required />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="identificacion">Identificación</Label>
                        <Input id="identificacion" name="identificacion" placeholder="Cédula o RUC" required />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="telefono">Teléfono</Label>
                        <Input id="telefono" name="telefono" placeholder="Ej: 0991234567" required />
                    </div>
                </div>

                 <div className="space-y-4 rounded-lg border p-4">
                    <h3 className="text-lg font-medium font-headline border-b pb-2">Credenciales de Acceso</h3>
                    <div className="space-y-2">
                        <Label htmlFor="correo">Correo Electrónico</Label>
                        <Input id="correo" name="correo" type="email" placeholder="propietario@email.com" required />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="contrasena">Contraseña</Label>
                        <Input id="contrasena" name="contrasena" type="password" placeholder="••••••••" required minLength={6} />
                    </div>
                </div>
              </div>

               <div className="space-y-4 pt-4">
                <h3 className="text-lg font-medium font-headline border-b pb-2">Información del Establecimiento</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label htmlFor="nombre">Nombre del Establecimiento</Label>
                        <Input id="nombre" name="nombre" placeholder="Ej: Barbería Don Pepe" required />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="direccion">Dirección</Label>
                        <Input id="direccion" name="direccion" placeholder="Ej: Av. Siempre Viva 123" required />
                    </div>
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="slogan">Slogan (Opcional)</Label>
                    <Input id="slogan" name="slogan" placeholder="Ej: Los mejores cortes de la ciudad" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="descripcion">Descripción (Opcional)</Label>
                    <Textarea id="descripcion" name="descripcion" placeholder="Describe brevemente tu negocio..." />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="imagen">URL del Logo (Opcional)</Label>
                    <Input id="imagen" name="imagen" placeholder="https://ejemplo.com/logo.png" />
                </div>
              </div>

              <Button type="submit" className="w-full bg-accent text-accent-foreground hover:bg-accent/90" disabled={loading}>
                {loading ? 'Creando cuenta...' : 'Crear Cuenta y Establecimiento'}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}

    