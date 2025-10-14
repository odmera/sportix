
"use client"

import { useState } from "react"
import { useToast } from "@/hooks/use-toast"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { roles as initialRoles, users as initialUsers } from "@/lib/placeholder-data"

export default function UsuariosPage() {
  const { toast } = useToast()
  
  const [roles] = useState(initialRoles);
  const [users, setUsers] = useState(initialUsers);
  const isLoading = false;

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = formData.get('name') as string;
    
    toast({
      title: 'Usuario Creado (Demo)',
      description: `${name} ha sido registrado.`,
    });
    event.currentTarget.reset();
  }

  const getRoleName = (roleId: string) => {
    return roles?.find(r => r.id === roleId)?.name || 'N/A'
  }

  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="md:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Registrar Nuevo Usuario</CardTitle>
            <CardDescription>
              Crea una cuenta para un nuevo empleado.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name">Nombre Completo del Empleado</Label>
                <Input id="name" name="name" placeholder="Ej: Juan Pérez" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email del Empleado</Label>
                <Input id="email" name="email" type="email" placeholder="juan.perez@email.com" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Contraseña para el Empleado</Label>
                <Input id="password" name="password" type="password" placeholder="••••••••" required />
              </div>
              <div className="space-y-2">
                <Label>Rol</Label>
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
              </div>
              <Button type="submit" className="w-full">Registrar Usuario</Button>
            </form>
          </CardContent>
        </Card>
      </div>
      <div className="md:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Lista de Usuarios</CardTitle>
            <CardDescription>
              Gestiona los empleados con acceso al sistema.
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
                        <TableCell className="flex items-center gap-2">
                            <Avatar className="h-8 w-8">
                                <AvatarImage src={`https://picsum.photos/seed/${user.id}/40/40`} alt={user.name} data-ai-hint="person face" />
                                <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                           {user.name}
                        </TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>{getRoleName(user.roleId)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="flex flex-col items-center justify-center gap-4 text-center text-muted-foreground p-8 border-2 border-dashed rounded-lg">
                    <p>No has registrado ningún usuario todavía.</p>
                </div>
             )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
