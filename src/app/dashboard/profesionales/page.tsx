
"use client"

import { useState } from "react"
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { teamMembers as initialTeamMembers, roles } from "@/lib/placeholder-data"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"


export default function EquipoPage() {
  const { toast } = useToast()
  const [teamMembers, setTeamMembers] = useState(initialTeamMembers)
  const [createsUserAccess, setCreatesUserAccess] = useState(false)
  const isLoading = false;
  

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const firstName = formData.get('firstName') as string;
    const createsUser = formData.get('createUser') === 'on';

    let description = `El miembro del equipo "${firstName}" ha sido añadido.`;
    if (createsUser) {
        description += " Se le ha creado un acceso de usuario."
    }

    toast({
      title: "Función no conectada",
      description: description,
    })
    event.currentTarget.reset();
    setCreatesUserAccess(false);
  }
  
  const getRoleName = (roleId?: string) => {
    if (!roleId) return '-';
    return roles.find(r => r.id === roleId)?.name || 'N/A';
  }
  
  const getFunctionName = (functionKey?: string) => {
    if (!functionKey) return '-';
    return functionKey === 'service_provider' ? 'Profesional de Servicios' : 'Personal Administrativo';
  }

  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="md:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Registrar Miembro del Equipo</CardTitle>
            <CardDescription>
              Añade un nuevo miembro a tu negocio.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="firstName">Nombre</Label>
                <Input id="firstName" name="firstName" placeholder="Ej: Juan" required />
              </div>
               <div className="space-y-2">
                <Label htmlFor="lastName">Apellido</Label>
                <Input id="lastName" name="lastName" placeholder="Ej: Pérez" required />
              </div>
              <div className="space-y-2">
                <Label>Función del Miembro</Label>
                <Select name="function" required>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona una función" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="service_provider">
                      <div>
                        <div>Profesional de Servicios</div>
                        <div className="text-xs text-muted-foreground">Ej: Barbero, Estilista, Masajista. Atiende citas.</div>
                      </div>
                    </SelectItem>
                    <SelectItem value="support_staff">
                       <div>
                        <div>Personal Administrativo</div>
                        <div className="text-xs text-muted-foreground">Ej: Cajero, Gerente, Recepcionista. No atiende citas.</div>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" placeholder="juan.perez@email.com" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Teléfono (Opcional)</Label>
                <Input id="phone" name="phone" placeholder="+1 234 567 890" />
              </div>

              <div className="flex items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <Label htmlFor="createUserAccess" className="text-base">Crear Acceso de Usuario</Label>
                    <p className="text-sm text-muted-foreground">
                      Habilita para darle acceso al sistema con contraseña y rol.
                    </p>
                  </div>
                  <Switch 
                    id="createUserAccess"
                    name="createUser"
                    checked={createsUserAccess}
                    onCheckedChange={setCreatesUserAccess}
                  />
              </div>

              {createsUserAccess && (
                <div className="space-y-6 border-t pt-6 animate-in fade-in-50">
                    <div className="space-y-2">
                        <Label htmlFor="password">Contraseña Temporal</Label>
                        <Input id="password" name="password" type="password" placeholder="••••••••" required={createsUserAccess} />
                    </div>
                    <div className="space-y-2">
                        <Label>Rol</Label>
                        <Select name="roleId" required={createsUserAccess}>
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
                </div>
              )}

              <Button type="submit" className="w-full">Registrar Miembro</Button>
            </form>
          </CardContent>
        </Card>
      </div>
      <div className="md:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Lista de Miembros del Equipo</CardTitle>
            <CardDescription>
              Gestiona a todos los miembros de tu equipo.
            </CardDescription>
          </Header>
          <CardContent>
             {isLoading && <p>Cargando miembros...</p>}
             {teamMembers && teamMembers.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nombre</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Función</TableHead>
                      <TableHead>Rol de Usuario</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {teamMembers.map((member) => (
                      <TableRow key={member.id}>
                        <TableCell className="flex items-center gap-2">
                            <Avatar className="h-8 w-8">
                                <AvatarImage src={`https://picsum.photos/seed/${member.id}/40/40`} alt={member.firstName} data-ai-hint="person face" />
                                <AvatarFallback>{member.firstName.charAt(0)}{member.lastName.charAt(0)}</AvatarFallback>
                            </Avatar>
                           {member.firstName} {member.lastName}
                        </TableCell>
                        <TableCell>{member.email}</TableCell>
                        <TableCell>{getFunctionName(member.function)}</TableCell>
                        <TableCell>{getRoleName(member.roleId)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="flex flex-col items-center justify-center gap-4 text-center text-muted-foreground p-8 border-2 border-dashed rounded-lg">
                    <p>No hay miembros registrados todavía. Añade uno para empezar.</p>
                </div>
             )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
