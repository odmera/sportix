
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
import type { ClubMember } from "@/lib/types"
import { SUPER_ADMIN_EMAIL } from "@/lib/config"

interface Role {
  id: string;
  name: string;
}

export default function EquipoPage() {
  const [clubMembers, setClubMembers] = useState<ClubMember[]>([])
  const [shouldCreateUser, setShouldCreateUser] = useState(false)
  const { toast } = useToast()
  const supabase = createClient();
  const formRef = useRef<HTMLFormElement>(null);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingRoles, setIsLoadingRoles] = useState(true);
  const [clubId, setClubId] = useState<string | null>(null);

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
      
      let currentClubId: string | null = null;
      
      if (user.email === SUPER_ADMIN_EMAIL) {
          const { data: clubData, error: clubError } = await supabase
              .from('clubs')
              .select('id')
              .limit(1)
              .single();

          if (clubError || !clubData) {
              toast({ variant: "destructive", title: "Error", description: "No se encontró ningún club para el Super Admin." });
              setIsLoading(false);
              setIsLoadingRoles(false);
              return;
          }
          currentClubId = clubData.id;
      } else {
           const { data: userData, error: userError } = await supabase
              .from('team_users')
              .select('club_id')
              .eq('id', user.id)
              .single();
          
          if (userError || !userData) {
              toast({ variant: "destructive", title: "Error", description: "No se pudo identificar tu club." });
              setIsLoading(false);
              setIsLoadingRoles(false);
              return;
          }
          currentClubId = userData.club_id;
      }

      setClubId(currentClubId);

      const { data: rolesData, error: rolesError } = await supabase
        .from('roles')
        .select('id, name')
        .eq('club_id', currentClubId)
        .eq('enabled', true);

      if (!rolesError) {
        setRoles(rolesData as Role[]);
      }
      setIsLoadingRoles(false);

      const { data: membersData, error: membersError } = await supabase
        .from('club_members')
        .select('*')
        .eq('club_id', currentClubId)
        .order('enabled', { ascending: false });

      if (membersError) {
        toast({ variant: "destructive", title: "Error", description: "No se pudieron cargar los miembros del club." });
      } else {
        setClubMembers(membersData as ClubMember[]);
      }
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
        return 'Personal Deportivo / Técnico';
      case 'PERSONAL_ADMINISTRATIVO':
        return 'Personal Administrativo';
      default:
        return functionValue;
    }
  }
  
  const handleEnabledChange = async (member: ClubMember, enabled: boolean) => {
    const updatedMembers = clubMembers.map(m => m.id === member.id ? { ...m, enabled } : m);
    setClubMembers(updatedMembers.sort((a, b) => Number(b.enabled) - Number(a.enabled)));

    const { error } = await supabase
      .from('club_members')
      .update({ enabled })
      .eq('id', member.id);

    if (error) {
      setClubMembers(clubMembers);
      toast({
        variant: "destructive",
        title: "Error al actualizar",
        description: error.message,
      });
    }
  }

  const handleRegisterMember = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    const formData = new FormData(event.currentTarget);

    const requestBody = {
      firstName: formData.get('firstName'),
      lastName: formData.get('lastName'),
      email: formData.get('email'),
      phone: formData.get('phone'),
      function: formData.get('function'),
      shouldCreateUser: shouldCreateUser,
      password: formData.get('password'),
      roleId: formData.get('roleId'),
      clubId: clubId
    };

    try {
      const response = await fetch('/api/create-member', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      const result = await response.json();

      if (!response.ok) throw new Error(result.error);

      toast({ title: "¡Éxito!", description: `El miembro del staff ${result.data.first_name} ha sido registrado.` });
      setClubMembers(prev => [...prev, result.data].sort((a, b) => Number(b.enabled) - Number(a.enabled)));
      formRef.current?.reset();
      setShouldCreateUser(false);

    } catch (error: any) {
      toast({ variant: "destructive", title: "Error al registrar", description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="md:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline text-xl">Registrar Staff</CardTitle>
            <CardDescription>Añade un nuevo colaborador, DT o administrativo al club.</CardDescription>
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
                <Input id="phone" name="phone" type="tel" placeholder="300..." disabled={isSubmitting} />
              </div>
              <div className="space-y-2">
                <Label>Función en el Club</Label>
                <Select name="function" required disabled={isSubmitting}>
                  <SelectTrigger><SelectValue placeholder="Selecciona una función" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PROFESIONAL_SERVICIOS">Personal Deportivo / Técnico</SelectItem>
                    <SelectItem value="PERSONAL_ADMINISTRATIVO">Personal Administrativo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div className="space-y-0.5">
                  <Label>Crear acceso de usuario</Label>
                  <p className="text-xs text-muted-foreground">Permite al staff iniciar sesión.</p>
                </div>
                <Switch checked={shouldCreateUser} onCheckedChange={setShouldCreateUser} disabled={isSubmitting} />
              </div>

              {shouldCreateUser && (
                <div className="space-y-4 rounded-md border bg-muted/50 p-4 animate-in fade-in-50">
                   <div className="space-y-2">
                      <Label htmlFor="password">Contraseña Temporal</Label>
                      <Input id="password" name="password" type="password" required disabled={isSubmitting} />
                   </div>
                   <div className="space-y-2">
                      <Label>Rol de Usuario (Permisos)</Label>
                      {isLoadingRoles ? <Skeleton className="h-10 w-full" /> : (
                        <Select name="roleId" required disabled={isSubmitting}>
                          <SelectTrigger><SelectValue placeholder="Selecciona un rol" /></SelectTrigger>
                          <SelectContent>
                            {roles.map(role => <SelectItem key={role.id} value={role.id}>{role.name}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      )}
                   </div>
                </div>
              )}

              <Button type="submit" className="w-full font-headline" disabled={isSubmitting || isLoading || !clubId}>
                {isSubmitting ? "Registrando..." : "Registrar Miembro del Staff"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
      <div className="md:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline text-xl">Staff del Club</CardTitle>
            <CardDescription>Gestiona a los encargados de dirigir y administrar la entidad.</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
               <div className="space-y-2"><Skeleton className="h-12 w-full" /><Skeleton className="h-12 w-full" /></div>
            ) : clubMembers.length > 0 ? (
                <div className="rounded-md border overflow-hidden">
                  <Table>
                    <TableHeader className="bg-muted/50">
                      <TableRow>
                        <TableHead>Nombre</TableHead>
                        <TableHead>Función</TableHead>
                        <TableHead className="text-center">Activo</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {clubMembers.map((member) => (
                        <TableRow key={member.id} className={!member.enabled ? 'text-muted-foreground opacity-70' : ''}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar className="h-9 w-9 border shadow-sm">
                                  <AvatarFallback className="bg-primary/5 text-primary font-bold">{member.first_name[0]}{member.last_name[0]}</AvatarFallback>
                              </Avatar>
                              <div>
                                  <div className="font-bold text-sm">{member.first_name} {member.last_name}</div>
                                  <div className="text-[10px] text-muted-foreground uppercase tracking-tight">{member.email}</div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-xs font-medium">{getFunctionName(member.member_function)}</TableCell>
                          <TableCell className="text-center">
                             <Switch checked={member.enabled} onCheckedChange={(checked) => handleEnabledChange(member, checked)} />
                          </TableCell>
                      </TableRow>
                    ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="text-center p-12 border-2 border-dashed rounded-lg text-muted-foreground bg-muted/20">
                  <Briefcase className="h-12 w-12 mx-auto opacity-20 mb-4" />
                  <p className="font-bold">No hay miembros del staff registrados.</p>
                  <p className="text-sm">Comienza añadiendo a tu Director Técnico o Delegado.</p>
                </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
