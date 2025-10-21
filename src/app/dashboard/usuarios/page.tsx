
"use client"

import { useState, useEffect } from 'react'
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { users as initialUsers } from '@/lib/placeholder-data'
import { createClient } from '@/lib/supabase/client'
import { Skeleton } from '@/components/ui/skeleton'

interface Role {
  id: string;
  name: string;
}

export default function UsuariosPage() {
  const { toast } = useToast()
  const [users, setUsers] = useState(initialUsers)
  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoadingRoles, setIsLoadingRoles] = useState(true);
  const supabase = createClient();
  const isLoading = false; // For user list, still placeholder

  useEffect(() => {
    const fetchEnabledRoles = async () => {
      setIsLoadingRoles(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        // This is a simplification. In a real multi-tenant app, you'd get the establishment_id
        // associated with the logged-in user. For now, we assume a super-admin context
        // or a single establishment context for fetching roles.
        const { data: rolesData, error: rolesError } = await supabase
          .from('roles')
          .select('id, name')
          .eq('enabled', true);

        if (rolesError) {
          console.error("Error fetching roles:", rolesError);
          toast({ variant: "destructive", title: "Error", description: "No se pudieron cargar los roles." });
        } else {
          setRoles(rolesData as Role[]);
        }
      }
      setIsLoadingRoles(false);
    };

    fetchEnabledRoles();
  }, [supabase, toast]);


  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = formData.get('name') as string;

    toast({
      title: "Función no conectada",
      description: `En una app real, ${name} sería añadido a la base de datos.`,
    })
    event.currentTarget.reset();
  }
  
  const getRoleName = (roleId: string) => {
    return roles.find(r => r.id === roleId)?.name || 'N/A';
  }

  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="md:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Añadir Nuevo Usuario</CardTitle>
            <CardDescription>
              Crea una cuenta para un nuevo empleado (cajero, gerente, etc.).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name">Nombre Completo</Label>
                <Input id="name" name="name" placeholder="Ej: Ana Pérez" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" placeholder="ana.perez@email.com" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Contraseña Temporal</Label>
                <Input id="password" name="password" type="password" placeholder="••••••••" required />
              </div>
              <div className="space-y-2">
                <Label>Rol</Label>
                {isLoadingRoles ? <Skeleton className="h-10 w-full" /> : (
                  <Select name="roleId" required>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona un rol" />
                    </SelectTrigger>
                    <SelectContent>
                      {roles?.map(role => (
                        <SelectItem key={role.id} value={role.id}>
                          {role.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
              <Button type="submit" className="w-full">Crear Usuario</Button>
            </form>
          </CardContent>
        </Card>
      </div>
      <div className="md:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Lista de Usuarios</CardTitle>
            <CardDescription>
              Gestiona los usuarios con acceso al sistema.
            </CardDescription>
          </CardHeader>
          <CardContent>
             {isLoading && <p>Cargando usuarios...</p>}
             {users && users.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nombre</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Rol</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell>{user.name}</TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>{getRoleName(user.roleId)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="flex flex-col items-center justify-center gap-4 text-center text-muted-foreground p-8 border-2 border-dashed rounded-lg">
                    <p>No hay usuarios registrados.</p>
                </div>
             )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
