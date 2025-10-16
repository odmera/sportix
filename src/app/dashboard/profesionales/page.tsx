"use client"

import { useForm, useFormState } from "react-hook-form"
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
import { profesionales as initialProfessionals } from "@/lib/placeholder-data"
import { Label } from "@/components/ui/label"


export default function ProfesionalesPage() {
  const { toast } = useToast()
  const [professionals, setProfessionals] = useState(initialProfessionals)
  const isLoading = false;
  

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const firstName = formData.get('firstName') as string;

    toast({
      title: "Función no conectada",
      description: `En un app real, ${firstName} sería añadido a la base de datos.`,
    })
    event.currentTarget.reset();
  }

  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="md:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Registrar Nuevo Profesional</CardTitle>
            <CardDescription>
              Añade un nuevo miembro a tu equipo.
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
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" placeholder="juan.perez@email.com" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Teléfono (Opcional)</Label>
                <Input id="phone" name="phone" placeholder="+1 234 567 890" />
              </div>
              <Button type="submit" className="w-full">Registrar Profesional</Button>
            </form>
          </CardContent>
        </Card>
      </div>
      <div className="md:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Lista de Profesionales</CardTitle>
            <CardDescription>
              Gestiona los miembros de tu equipo.
            </CardDescription>
          </CardHeader>
          <CardContent>
             {isLoading && <p>Cargando profesionales...</p>}
             {professionals && professionals.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nombre</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Teléfono</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {professionals.map((professional) => (
                      <TableRow key={professional.id}>
                        <TableCell className="flex items-center gap-2">
                            <Avatar className="h-8 w-8">
                                <AvatarImage src={`https://picsum.photos/seed/${professional.id}/40/40`} alt={professional.firstName} data-ai-hint="person face" />
                                <AvatarFallback>{professional.firstName.charAt(0)}{professional.lastName.charAt(0)}</AvatarFallback>
                            </Avatar>
                           {professional.firstName} {professional.lastName}
                        </TableCell>
                        <TableCell>{professional.email}</TableCell>
                        <TableCell>{professional.phone || '-'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="flex flex-col items-center justify-center gap-4 text-center text-muted-foreground p-8 border-2 border-dashed rounded-lg">
                    <p>No hay profesionales registrados todavía. Añade uno para empezar.</p>
                </div>
             )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
