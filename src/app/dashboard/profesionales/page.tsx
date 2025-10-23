
"use client"

import { useState, useEffect, useRef } from "react"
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

interface TeamMember {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  member_function: string;
  role_id?: string;
  user_id?: string;
}

export default function EquipoPage() {
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [shouldCreateUser, setShouldCreateUser] = useState(false)
  const { toast } = useToast()
  const supabase = createClient();
  const formRef = useRef<HTMLFormElement>(null);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingRoles, setIsLoadingRoles] = useState(true);
  const [establishmentId, setEstablishmentId] = useState<string | null>(null);

  useEffect(() => {
    const fetchInitialData = async () => {
      setIsLoading(true);
      setIsLoadingRoles(true);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({ variant: "destructive", title: "Error", description: "No se pudo identificar al usuario." });
        setIsLoading(false);
        setIsLoadingRoles(false);
        return;
      }
      
      let currentEstablishmentId: string | null = null;
      
      if (user.email === 'odmera77@hotmail.com') {
        // Super Admin case: Get the first establishment available to assign members to.
        // A better approach for multi-establishment would be a selector.
        const { data: establishmentData, error: establishmentError } = await supabase
          .from('establishments')
          .select('id')
          .limit(1)
          .single();
        
        if (establishmentError || !establishmentData) {
          console.error("Super Admin: Could not find any establishment", establishmentError);
          toast({ variant: "destructive", title: "Error", description: "No se encontró ningún establecimiento para asignar el miembro." });
          setIsLoading(false);
          setIsLoadingRoles(false);
          return;
        }
        currentEstablishmentId = establishmentData.id;
      } else {
         // Regular user case
        const { data: userData, error: userError } = await supabase
            .from('users')
            .select('establishment_id')
            .eq('id', user.id)
            .single();
        
        if (userError || !userData) {
            console.error("Could not find user's establishment", userError);
            toast({ variant: "destructive", title: "Error", description: "No se pudo identificar tu establecimiento." });
            setIsLoading(false);
            setIsLoadingRoles(false);
            return;
        }
        currentEstablishmentId = userData.establishment_id;
      }
      
      setEstablishmentId(currentEstablishmentId);

      // Fetch enabled roles for the determined establishment
      const { data: rolesData, error: rolesError } = await supabase
        .from('roles')
        .select('id, name')
        .eq('establishment_id', currentEstablishmentId)
        .eq('enabled', true);

      if (rolesError) {
        console.error("Error fetching roles:", rolesError);
        toast({ variant: "destructive", title: "Error", description: "No se pudieron cargar los roles." });
      } else {
        setRoles(rolesData as Role[]);
      }
      setIsLoadingRoles(false);

      // Fetch team members for the determined establishment
      const { data: membersData, error: membersError } = await supabase
        .from('team_members')
        .select('*')
        .eq('establishment_id', currentEstablishmentId);

      if (membersError) {
        console.error("Error fetching team members:", membersError);
        toast({ variant: "destructive", title: "Error", description: "No se pudieron cargar los miembros del equipo." });
      } else {
        setTeamMembers(membersData as TeamMember[]);
      }
      setIsLoading(false);
    };

    fetchInitialData();
  }, [supabase, toast]);

  const getRoleName = (roleId?: string) => {
    if (!roleId) return '-'
    const role = roles.find(r => r.id === roleId);
    return role ? role.name : 'N/A';
  }
  
  const getFunctionName = (functionValue?: string) => {
    if (!functionValue) return '-';
    switch (functionValue) {
      case 'PROFESIONAL_SERVICIOS':
        return 'Profesional de Servicios';
      case 'PERSONAL_ADMINISTRATIVO':
        return 'Personal Administrativo';
      default:
        return functionValue;
    }
  }

  const handleRegisterMember = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!establishmentId) {
      toast({ variant: "destructive", title: "Error", description: "No se pudo identificar el establecimiento." });
      return;
    }
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const data = Object.fromEntries(formData.entries());
    
    const requestBody = {
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      phone: data.phone,
      function: data.function, // The API expects a field named 'function'
      password: data.password,
      roleId: data.roleId,
      shouldCreateUser,
      establishmentId,
    };

    try {
      const response = await fetch('/api/create-member', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Ocurrió un error desconocido.');
      }
      
      // Add the new member to the local state to update the UI
      setTeamMembers(prev => [...prev, result.data]);

      toast({
        title: "Miembro Registrado",
        description: `El miembro ${result.data.first_name} ha sido registrado exitosamente.`,
      })
      
      formRef.current?.reset();
      setShouldCreateUser(false);

    } catch (error: any) {
       toast({
        variant: "destructive",
        title: "Error al registrar miembro",
        description: error.message,
      });
    } finally {
      setIsSubmitting(false);
    }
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
            <form ref={formRef} onSubmit={handleRegisterMember} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">Nombres</Label>
                <Input id="firstName" name="firstName" placeholder="Ej: Carlos" required disabled={isSubmitting} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Apellidos</Label>
                <Input id="lastName" name="lastName" placeholder="Ej: Ruiz" required disabled={isSubmitting} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" placeholder="carlos.ruiz@email.com" required disabled={isSubmitting} />
              </div>
               <div className="space-y-2">
                <Label htmlFor="phone">Teléfono (Opcional)</Label>
                <Input id="phone" name="phone" type="tel" placeholder="0991234567" disabled={isSubmitting} />
              </div>
              <div className="space-y-2">
                <Label>Función del Miembro</Label>
                <Select name="function" required disabled={isSubmitting}>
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
                  disabled={isSubmitting}
                />
              </div>

              {shouldCreateUser && (
                <div className="space-y-4 rounded-md border bg-muted/50 p-4 animate-in fade-in-50">
                   <div className="space-y-2">
                      <Label htmlFor="password">Contraseña Temporal</Label>
                      <Input id="password" name="password" type="password" required={shouldCreateUser} disabled={isSubmitting} />
                   </div>
                   <div className="space-y-2">
                      <Label>Rol de Usuario</Label>
                      {isLoadingRoles ? <Skeleton className="h-10 w-full" /> : (
                        <Select name="roleId" required={shouldCreateUser} disabled={isSubmitting}>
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

              <Button type="submit" className="w-full" disabled={isSubmitting || isLoading || !establishmentId}>
                {isSubmitting ? "Registrando..." : "Registrar Miembro"}
              </Button>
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
            {isLoading ? (
               <div className="space-y-2">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
              </div>
            ) : teamMembers && teamMembers.length > 0 ? (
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
                                <AvatarImage src={`https://picsum.photos/seed/${member.id}/40/40`} alt={member.first_name} data-ai-hint="person face" />
                                <AvatarFallback>{member.first_name.charAt(0)}{member.last_name.charAt(0)}</AvatarFallback>
                            </Avatar>
                          {member.first_name} {member.last_name}
                        </TableCell>
                        <TableCell>{getFunctionName(member.member_function)}</TableCell>
                        <TableCell>{member.email}</TableCell>
                        <TableCell>{getRoleName(member.role_id)}</TableCell>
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
