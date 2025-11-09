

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
import type { TeamMember } from "@/lib/types"
import { SUPER_ADMIN_EMAIL } from "@/lib/config"

interface Role {
  id: string;
  name: string;
}

interface TeamUser {
  id: string; // This is the auth user_id
  role_id: string;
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
      
      // Handle special case for Super Admin
      if (user.email === SUPER_ADMIN_EMAIL) {
          const { data: establishmentData, error: establishmentError } = await supabase
              .from('establishments')
              .select('id')
              .limit(1)
              .single();

          if (establishmentError || !establishmentData) {
              console.error("Could not find any establishment for super admin", establishmentError);
              toast({ variant: "destructive", title: "Error", description: "No se encontró ningún establecimiento para el Super Admin." });
              setIsLoading(false);
              setIsLoadingRoles(false);
              return;
          }
          currentEstablishmentId = establishmentData.id;
      } else {
           const { data: userData, error: userError } = await supabase
              .from('team_users')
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

      // --- Refactored Data Fetching ---
      const { data: membersData, error: membersError } = await supabase
        .from('team_members')
        .select('*')
        .eq('establishment_id', currentEstablishmentId)
        .order('enabled', { ascending: false });

      if (membersError) {
        console.error("Error fetching team members:", membersError);
        toast({ variant: "destructive", title: "Error", description: "No se pudieron cargar los miembros del equipo." });
        setIsLoading(false);
        return;
      }

      const { data: usersData, error: usersError } = await supabase
        .from('team_users')
        .select('id, role_id') // id is the user_id
        .eq('establishment_id', currentEstablishmentId);

      if (usersError) {
        console.error("Error fetching team users:", usersError);
        toast({ variant: "destructive", title: "Error", description: "No se pudieron cargar los roles de los usuarios." });
        // Continue with partial data
      }

      const usersMap = new Map<string, string>(); // Map<user_id, role_id>
      if (usersData) {
          for (const u of usersData) {
              usersMap.set(u.id, u.role_id);
          }
      }
      
      const combinedMembers = membersData.map(member => {
        const role_id = member.user_id ? usersMap.get(member.user_id) : undefined;
        return {
          ...member,
          role_id: role_id || null,
        }
      });
      // --- End Refactor ---

      setTeamMembers(combinedMembers as TeamMember[]);
      setIsLoading(false);
    };

    fetchInitialData();
  }, [supabase, toast]);

  const getRoleName = (roleId?: string | null) => {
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
  
  const handleEnabledChange = async (member: TeamMember, enabled: boolean) => {
    // Optimistically update the UI and re-sort
    const updatedMembers = teamMembers.map(m => m.id === member.id ? { ...m, enabled } : m);
    setTeamMembers(updatedMembers.sort((a, b) => Number(b.enabled) - Number(a.enabled)));

    const { error } = await supabase
      .from('team_members')
      .update({ enabled })
      .eq('id', member.id);

    if (error) {
      // Revert UI change on error
      const revertedMembers = teamMembers.map(m => m.id === member.id ? { ...m, enabled: !enabled } : m);
      setTeamMembers(revertedMembers.sort((a, b) => Number(b.enabled) - Number(a.enabled)));
      toast({
        variant: "destructive",
        title: "Error al actualizar",
        description: `No se pudo cambiar el estado del miembro: ${error.message}`,
      });
    }
  }


  const handleRegisterMember = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    const formData = new FormData(event.currentTarget);

    const requestBody = {
      firstName: formData.get('firstName') as string,
      lastName: formData.get('lastName') as string,
      email: formData.get('email') as string,
      phone: formData.get('phone') as string,
      function: formData.get('function') as string,
      shouldCreateUser: shouldCreateUser,
      password: formData.get('password') as string,
      roleId: formData.get('roleId') as string,
      establishmentId: establishmentId
    };

    try {
      console.info(requestBody);
      const response = await fetch('/api/create-member', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Ocurrió un error desconocido.');
      }

      toast({
        title: "¡Éxito!",
        description: `El miembro ${result.data.first_name} ha sido registrado.`,
      });

      // Add the new member to the state, sort, and update the UI
      setTeamMembers(prev => [...prev, result.data].sort((a, b) => Number(b.enabled) - Number(a.enabled)));
      formRef.current?.reset();
      setShouldCreateUser(false);

    } catch (error: any) {
      console.error("Error submitting form:", error);
      toast({
        variant: "destructive",
        title: "Error al registrar",
        description: error.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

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
                  name="shouldCreateUser"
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
            <CardTitle className="font-headline">Miembros del Equipo</CardTitle>
            <CardDescription>
              Gestiona a todos los profesionales y empleados de tu negocio.
            </CardDescription>
          </CardHeader>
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
                      <TableHead>Rol de Usuario</TableHead>
                      <TableHead>Función</TableHead>
                      <TableHead className="text-center">Estado</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {teamMembers.map((member) => (
                      <TableRow key={member.id} className={!member.enabled ? 'text-muted-foreground opacity-70' : ''}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-9 w-9">
                                <AvatarImage src={`https://picsum.photos/seed/${member.id}/40/40`} alt={member.first_name} data-ai-hint="person face" />
                                <AvatarFallback>{member.first_name.charAt(0)}{member.last_name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div>
                                <div className="font-medium">{member.first_name} {member.last_name}</div>
                                <div className="text-xs text-muted-foreground">{member.email}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{getRoleName(member.role_id)}</TableCell>
                        <TableCell>{getFunctionName(member.member_function)}</TableCell>
                        <TableCell className="text-center">
                           <Switch
                              checked={member.enabled}
                              onCheckedChange={(checked) => handleEnabledChange(member, checked)}
                              aria-label="Habilitar miembro"
                            />
                        </TableCell>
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
