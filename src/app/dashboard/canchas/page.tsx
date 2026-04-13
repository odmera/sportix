"use client"

import { useState, useEffect, useCallback } from 'react'
import { Plus, MapPin, Search, Edit2, Trash2, Map, Globe } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle 
} from '@/components/ui/alert-dialog'
import { useToast } from '@/hooks/use-toast'
import { createClient } from '@/lib/supabase/client'
import { useUserSession } from '@/contexts/user-role-context'
import { Skeleton } from '@/components/ui/skeleton'
import type { Field } from '@/lib/types'

export default function CanchasPage() {
  const { toast } = useToast()
  const supabase = createClient()
  const { clubId } = useUserSession()

  const [fields, setFields] = useState<Field[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  const [editingField, setEditingField] = useState<Field | null>(null)
  const [fieldToDelete, setFieldToDelete] = useState<Field | null>(null)

  const fetchData = useCallback(async () => {
    if (!clubId) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('fields')
        .select('*')
        .eq('club_id', clubId)
        .order('name', { ascending: true });

      if (error) throw error;
      setFields(data || []);
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error al cargar canchas', description: error.message });
    } finally {
      setIsLoading(false);
    }
  }, [clubId, supabase, toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSaveField = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!clubId) return;
    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const fieldData = {
      name: formData.get('name') as string,
      city: formData.get('city') as string,
      location: formData.get('location') as string,
      field_type: formData.get('fieldType') as string,
      google_maps_link: formData.get('mapsLink') as string,
      club_id: clubId,
      enabled: editingField ? editingField.enabled : true
    };

    try {
      if (editingField) {
        const { data, error } = await supabase
          .from('fields')
          .update(fieldData)
          .eq('id', editingField.id)
          .select()
          .single();

        if (error) throw error;
        setFields(fields.map(f => f.id === editingField.id ? data : f));
        toast({ title: "Cancha Actualizada" });
      } else {
        const { data, error } = await supabase
          .from('fields')
          .insert(fieldData)
          .select()
          .single();

        if (error) throw error;
        setFields([...fields, data]);
        toast({ title: "Cancha Registrada" });
      }

      setIsDialogOpen(false);
      setEditingField(null);
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error al guardar', description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteField = async () => {
    if (!fieldToDelete) return;
    try {
      const { error } = await supabase
        .from('fields')
        .delete()
        .eq('id', fieldToDelete.id);

      if (error) throw error;

      setFields(fields.filter(f => f.id !== fieldToDelete.id));
      toast({ title: "Cancha Eliminada" });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error al eliminar', description: error.message });
    } finally {
      setFieldToDelete(null);
    }
  };

  const toggleEnabled = async (fieldId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('fields')
        .update({ enabled: !currentStatus })
        .eq('id', fieldId);

      if (error) throw error;

      setFields(fields.map(f => f.id === fieldId ? { ...f, enabled: !currentStatus } : f));
      toast({ title: "Estado Actualizado" });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    }
  };

  const openEdit = (field: Field) => {
    setEditingField(field);
    setIsDialogOpen(true);
  };

  const filteredFields = fields.filter(f => 
    f.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    f.city.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) setEditingField(null);
        }}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" /> Nueva Cancha
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editingField ? 'Editar Cancha' : 'Registrar Nueva Cancha'}</DialogTitle>
              <DialogDescription>Ingresa los detalles del escenario deportivo.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSaveField} className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nombre de la Cancha *</Label>
                <Input id="name" name="name" defaultValue={editingField?.name} placeholder="Ej: La Troja" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="city">Ciudad *</Label>
                  <Input id="city" name="city" defaultValue={editingField?.city} placeholder="Ej: Cali" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location">Ubicación / Barrio</Label>
                  <Input id="location" name="location" defaultValue={editingField?.location} placeholder="Ej: Pance" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="fieldType">Tipo de Escenario</Label>
                <Select name="fieldType" defaultValue={editingField?.field_type || "Sintética"}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Sintética">Sintética</SelectItem>
                    <SelectItem value="Grama Natural">Grama Natural</SelectItem>
                    <SelectItem value="Cemento / Placa">Cemento / Placa</SelectItem>
                    <SelectItem value="Tablado">Tablado (Coliseo)</SelectItem>
                    <SelectItem value="Arena">Arena</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="mapsLink" className="flex items-center gap-2">
                  <Globe className="h-3 w-3" /> Link de Google Maps
                </Label>
                <Input id="mapsLink" name="mapsLink" defaultValue={editingField?.google_maps_link} placeholder="https://maps.app.goo.gl/..." />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={isSubmitting} className="w-full">
                  {isSubmitting ? "Guardando..." : (editingField ? "Actualizar" : "Guardar Cancha")}
                </Button>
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
              className="pl-8 bg-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border bg-white overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Ciudad / Tipo</TableHead>
                  <TableHead className="text-center">Ubicación</TableHead>
                  <TableHead className="text-center">Habilitado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8"><Skeleton className="h-12 w-full" /></TableCell>
                  </TableRow>
                ) : filteredFields.length > 0 ? (
                  filteredFields.map((field) => (
                    <TableRow key={field.id} className="hover:bg-muted/30">
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-primary" />
                          {field.name}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="text-sm">{field.city}</span>
                          <span className="text-[10px] text-muted-foreground uppercase font-bold">{field.field_type}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        {field.google_maps_link ? (
                          <Button variant="ghost" size="sm" asChild className="h-8 gap-1 text-xs text-primary">
                            <a href={field.google_maps_link} target="_blank" rel="noopener noreferrer">
                              <Map className="h-3.5 w-3.5" /> Ver Mapa
                            </a>
                          </Button>
                        ) : (
                          <span className="text-[10px] text-muted-foreground italic">Sin link</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <Switch 
                          checked={field.enabled} 
                          onCheckedChange={() => toggleEnabled(field.id, field.enabled)} 
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(field)}><Edit2 className="h-3.5 w-3.5" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setFieldToDelete(field)}><Trash2 className="h-3.5 w-3.5" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                      No se encontraron canchas.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={!!fieldToDelete} onOpenChange={(open) => !open && setFieldToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Confirmar eliminación?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción eliminará la cancha "{fieldToDelete?.name}". No se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteField} className="bg-destructive hover:bg-destructive/90">
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
