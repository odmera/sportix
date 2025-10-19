
"use client"

import { useState } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"

export default function EquipoPage() {
  const [teamMembers, setTeamMembers] = useState(initialTeamMembers)
  const [shouldCreateUser, setShouldCreateUser] = useState(false)
  const { toast } = useToast()
  const isLoading = false

  const getRoleName = (roleId?: string) => {
    if (!roleId) return '-'
    return roles.find(r => r.id === roleId)?.name || 'N/A'
  }
  
  const getFunctionName = (functionName?: string) => {
    if (!functionName) return '-';
    return functionName;
  }

  const handleRegisterMember = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    toast({
      title: "Función no conectada",
      description: "En una app real, este miembro se guardaría en la base de datos.",
    })
    event.currentTarget.reset()
    setShouldCreateUser(false)
  }

  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="md:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Registrar Miembro</CardTitle>
            <CardDescription>
              Añade un profesional o empleado a tu equipo.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleRegisterMember} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">Nombres</Label>
                <Input id="firstName" name="firstName" placeholder="Ej: Carlos" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Apellidos</Label>
                <Input id="lastName" name="lastName" placeholder="Ej: Ruiz" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" placeholder="carlos.ruiz@email.com" required />
              </div>
               <div className="space-y-2">
                <Label htmlFor="phone">Teléfono (Opcional)</Label>
                <Input id="phone" name="phone" type="tel" placeholder="0991234567" />
              </div>
              <div className="space-y-2">
                <Label>Función del Miembro</Label>
                <Select name="function" required>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona una función" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Profesional de Servicios">
                      <div>
                        <div className="font-semibold">Profesional de Servicios</div>
                        <div className="text-xs text-muted-foreground">
                          (Barbero, Estilista, etc.) Atiende citas.
                        </div>
                      </div>
                    </SelectItem>
                    <SelectItem value="Personal Administrativo">
                       <div>
                        <div className="font-semibold">Personal Administrativo</div>
                        <div className="text-xs text-muted-foreground">
                          (Cajero, Recepcionista, etc.) Gestiona el negocio.
                        </div>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div className="space-y-0.5">
                  <Label htmlFor="create-user-switch">Crear acceso de usuario</Label>
                  <p className="text-xs text-muted-foreground">
                    Permite a este miembro iniciar sesión en el sistema.
                  </p>
                </div>
                <Switch
                  id="create-user-switch"
                  checked={shouldCreateUser}
                  onCheckedChange={setShouldCreateUser}
                />
              </div>

              {shouldCreateUser && (
                <div className="space-y-4 rounded-md border bg-muted/50 p-4 animate-in fade-in-50">
                   <div className="space-y-2">
                      <Label htmlFor="password">Contraseña Temporal</Label>
                      <Input id="password" name="password" type="password" required={shouldCreateUser} />
                   </div>
                   <div className="space-y-2">
                      <Label>Rol de Usuario</Label>
                      <Select name="roleId" required={shouldCreateUser}>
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
          </CardHeader>
          <CardContent>
            {isLoading && <p>Cargando miembros...</p>}
            {teamMembers && teamMembers.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nombre</TableHead>
                      <TableHead>Función</TableHead>
                      <TableHead>Email</TableHead>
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
                        <TableCell>{getFunctionName(member.function)}</TableCell>
                        <TableCell>{member.email}</TableCell>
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
