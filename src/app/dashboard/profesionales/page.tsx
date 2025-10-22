
"use client"

import { useState, useEffect } from "react"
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
import { teamMembers as initialTeamMembers } from "@/lib/placeholder-data"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { createClient } from "@/lib/supabase/client"
import { Skeleton } from "@/components/ui/skeleton"

interface Role {
  id: string;
  name: string;
}
export default function EquipoPage() {
  const [teamMembers, setTeamMembers] = useState(initialTeamMembers)
  const [shouldCreateUser, setShouldCreateUser] = useState(false)
  const { toast } = useToast()
  const supabase = createClient();

  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingRoles, setIsLoadingRoles] = useState(true);

  useEffect(() => {
    const fetchEnabledRoles = async () => {
      setIsLoadingRoles(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        // First, get the establishment_id for the current user
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('establishment_id')
          .eq('id', user.id)
          .single();
        
        if (userError || !userData) {
           console.error("Could not find user's establishment", userError);
           toast({ variant: "destructive", title: "Error", description: "No se pudo identificar tu establecimiento." });
           setIsLoadingRoles(false);
           return;
        }

        // Then, fetch only enabled roles for that establishment
        const { data: rolesData, error: rolesError } = await supabase
          .from('roles')
          .select('id, name')
          .eq('establishment_id', userData.establishment_id)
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
    // For now, we keep the team members loading as false as it uses placeholder data
    setIsLoading(false); 
  }, [supabase, toast]);

  const getRoleName = (roleId?: string) => {
    if (!roleId) return '-'
    // We try to find it in the loaded roles first
    const role = roles.find(r => r.id === roleId);
    if (role) return role.name;
    // Fallback to a generic name if not found (e.g., for initial placeholder data)
    return `Rol (${roleId})`
  }
  
  const getFunctionName = (functionName?: string) => {
    if (!functionName) return '-';
    switch (functionName) {
      case 'PROFESIONAL_SERVICIOS':
        return 'Profesional de Servicios';
      case 'PERSONAL_ADMINISTRATIVO':
        return 'Personal Administrativo';
      default:
        return functionName;
    }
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
                    <SelectItem value="PROFESIONAL_SERVICIOS">
                      <div>
                        <div className="font-semibold">Profesional de Servicios</div>
                        <div className="text-xs text-muted-foreground">
                          (Barbero, Estilista, etc.) Atiende citas.
                        </div>
                      </div>
                    </SelectItem>
                    <SelectItem value="PERSONAL_ADMINISTRATIVO">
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
                      {isLoadingRoles ? <Skeleton className="h-10 w-full" /> : (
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
                      )}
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
