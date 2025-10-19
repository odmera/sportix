
"use client"

import { useState } from "react"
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
import { teamMembers as initialTeamMembers, roles } from "@/lib/placeholder-data"

export default function EquipoPage() {
  const [teamMembers, setTeamMembers] = useState(initialTeamMembers)
  const isLoading = false;

  const getRoleName = (roleId?: string) => {
    if (!roleId) return '-';
    return roles.find(r => r.id === roleId)?.name || 'N/A';
  }
  
  const getFunctionName = (functionKey?: string) => {
    if (!functionKey) return '-';
    return functionKey === 'service_provider' ? 'Profesional de Servicios' : 'Personal Administrativo';
  }

  return (
    <div className="w-full">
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
  )
}
