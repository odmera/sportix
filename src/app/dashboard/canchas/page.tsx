
"use client"

import { useState } from 'react'
import { Plus, MapPin, Search, Edit2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import type { Field } from '@/lib/types'

const initialFields: Field[] = [
  { id: 'f1', name: 'La Troja', city: 'Cali', location: 'Pance' },
  { id: 'f2', name: 'Super Bowl', city: 'Cali', location: 'Av. Cañasgordas' },
  { id: 'f3', name: 'Estadio Jamundí', city: 'Jamundí', location: 'Centro' },
  { id: 'f4', name: 'El Dorado', city: 'Cali', location: 'Sur' },
];

export default function CanchasPage() {
  const { toast } = useToast()
  const [fields, setFields] = useState<Field[]>(initialFields)
  const [searchTerm, setSearchTerm] = useState('')
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  const handleAddField = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newField: Field = {
      id: Math.random().toString(36).substr(2, 9),
      name: formData.get('name') as string,
      city: formData.get('city') as string,
      location: formData.get('location') as string,
    };
    setFields([...fields, newField]);
    setIsDialogOpen(false);
    toast({ title: "Cancha Registrada", description: `"${newField.name}" ha sido añadida.` });
  };

  const filteredFields = fields.filter(f => 
    f.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    f.city.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold font-headline">Gestión de Canchas</h2>
          <p className="text-muted-foreground">Administra los escenarios deportivos donde juega el equipo.</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" /> Nueva Cancha
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Registrar Nueva Cancha</DialogTitle>
              <DialogDescription>Ingresa los detalles del escenario deportivo.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddField} className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nombre de la Cancha</Label>
                <Input id="name" name="name" placeholder="Ej: La Troja" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="city">Ciudad</Label>
                  <Input id="city" name="city" placeholder="Ej: Cali" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location">Ubicación / Barrio</Label>
                  <Input id="location" name="location" placeholder="Ej: Pance" required />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit">Guardar Cancha</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nombre o ciudad..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Ciudad</TableHead>
                  <TableHead>Ubicación</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredFields.length > 0 ? (
                  filteredFields.map((field) => (
                    <TableRow key={field.id}>
                      <TableCell className="font-medium flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-primary" />
                        {field.name}
                      </TableCell>
                      <TableCell>{field.city}</TableCell>
                      <TableCell>{field.location}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon" className="h-8 w-8"><Edit2 className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                      No se encontraron canchas.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
