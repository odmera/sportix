"use client"

import { useState, useEffect, useCallback, useRef } from 'react'
import { Plus, Sword, Search, Edit2, Trash2, Info, Camera, Shield } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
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
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import { createClient } from '@/lib/supabase/client'
import { useUserSession } from '@/contexts/user-role-context'
import { Skeleton } from '@/components/ui/skeleton'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { uploadFile } from '@/lib/supabase/storage'
import { cn } from '@/lib/utils'
import type { Opponent } from '@/lib/types'

export default function RivalesPage() {
  const { toast } = useToast()
  const supabase = createClient()
  const { clubId } = useUserSession()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [opponents, setOpponents] = useState<Opponent[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  const [editingOpponent, setEditingOpponent] = useState<Opponent | null>(null)
  const [opponentToDelete, setOpponentToDelete] = useState<Opponent | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    if (!clubId) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('opponents')
        .select('*')
        .eq('club_id', clubId)
        .order('name', { ascending: true });

      if (error) throw error;
      setOpponents(data || []);
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error al cargar rivales', description: error.message });
    } finally {
      setIsLoading(false);
    }
  }, [clubId, supabase, toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSaveOpponent = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!clubId) return;
    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);
    let logo_url = editingOpponent?.logo_url || null;

    try {
      if (selectedFile) {
        const fileName = `${clubId}/opponent-${Date.now()}-${selectedFile.name}`;
        logo_url = await uploadFile('opponents', fileName, selectedFile);
      }

      const opponentData = {
        name: formData.get('name') as string,
        logo_url: logo_url,
        club_id: clubId,
        enabled: editingOpponent ? editingOpponent.enabled : true
      };

      if (editingOpponent) {
        const { data, error } = await supabase
          .from('opponents')
          .update(opponentData)
          .eq('id', editingOpponent.id)
          .select()
          .single();

        if (error) throw error;
        setOpponents(opponents.map(o => o.id === editingOpponent.id ? data : o));
        toast({ title: "Rival Actualizado" });
      } else {
        const { data, error } = await supabase
          .from('opponents')
          .insert(opponentData)
          .select()
          .single();

        if (error) throw error;
        setOpponents([...opponents, data]);
        toast({ title: "Rival Registrado" });
      }

      setIsDialogOpen(false);
      resetForm();
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error al guardar', description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteOpponent = async () => {
    if (!opponentToDelete) return;
    try {
      const { error } = await supabase
        .from('opponents')
        .delete()
        .eq('id', opponentToDelete.id);

      if (error) throw error;

      setOpponents(opponents.filter(o => o.id !== opponentToDelete.id));
      toast({ title: "Rival Eliminado" });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error al eliminar', description: error.message });
    } finally {
      setOpponentToDelete(null);
    }
  };

  const resetForm = () => {
    setEditingOpponent(null);
    setSelectedFile(null);
    setPreviewUrl(null);
  };

  const toggleEnabled = async (opponentId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('opponents')
        .update({ enabled: !currentStatus })
        .eq('id', opponentId);

      if (error) throw error;

      setOpponents(opponents.map(o => o.id === opponentId ? { ...o, enabled: !currentStatus } : o));
      toast({ title: "Estado Actualizado" });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    }
  };

  const openEdit = (opponent: Opponent) => {
    setEditingOpponent(opponent);
    setPreviewUrl(opponent.logo_url || null);
    setIsDialogOpen(true);
  };

  const filteredOpponents = opponents.filter(o => 
    o.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" /> Nuevo Rival
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>{editingOpponent ? 'Editar Rival' : 'Registrar Nuevo Rival'}</DialogTitle>
              <DialogDescription>Define el nombre y el escudo del club contrincante.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSaveOpponent} className="space-y-6 py-4">
              <div className="flex flex-col items-center gap-4">
                <Label>Escudo del Rival</Label>
                <div 
                  className="h-24 w-24 rounded-full border-2 border-dashed border-muted-foreground/25 flex flex-col items-center justify-center cursor-pointer hover:border-primary transition-colors overflow-hidden bg-muted/50"
                  onClick={() => fileInputRef.current?.click()}
                >
                  {previewUrl ? (
                    <img src={previewUrl} alt="Preview" className="h-full w-full object-contain p-2" />
                  ) : (
                    <>
                      <Camera className="h-6 w-6 text-muted-foreground mb-1" />
                      <span className="text-[10px] text-muted-foreground text-center px-2 font-bold uppercase">Subir Logo</span>
                    </>
                  )}
                </div>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept="image/*" 
                  onChange={handleFileChange}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Nombre del Club Rival *</Label>
                <Input id="name" name="name" defaultValue={editingOpponent?.name} placeholder="Ej: Galaty F.C." required />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={isSubmitting} className="w-full">
                  {isSubmitting ? "Guardando..." : (editingOpponent ? "Actualizar" : "Guardar Rival")}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nombre..."
              className="pl-8 bg-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="hidden md:flex items-center text-[10px] uppercase font-bold text-muted-foreground gap-2">
            <Info className="h-3 w-3" />
            Mostrando {filteredOpponents.length} rivales
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border bg-white overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Club Rival</TableHead>
                  <TableHead className="text-center">Estado</TableHead>
                  <TableHead className="text-center">Habilitado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={4} className="py-8"><Skeleton className="h-12 w-full" /></TableCell>
                  </TableRow>
                ) : filteredOpponents.length > 0 ? (
                  filteredOpponents.map((opponent) => (
                    <TableRow key={opponent.id} className="hover:bg-muted/30">
                      <TableCell className="font-medium py-4">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10 border bg-white shadow-sm">
                            <AvatarImage src={opponent.logo_url} className="object-contain p-1" />
                            <AvatarFallback className="bg-primary/10 text-primary">
                              <Shield className="h-5 w-5" />
                            </AvatarFallback>
                          </Avatar>
                          <span className="font-bold text-sm">{opponent.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={cn(
                          "text-[9px] font-black uppercase",
                          opponent.enabled ? "text-green-600 border-green-200" : "text-slate-400"
                        )}>
                          {opponent.enabled ? "Activo" : "Inactivo"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Switch 
                          checked={opponent.enabled} 
                          onCheckedChange={() => toggleEnabled(opponent.id, opponent.enabled)} 
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(opponent)}>
                            <Edit2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setOpponentToDelete(opponent)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                      No se encontraron rivales.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={!!opponentToDelete} onOpenChange={(open) => !open && setOpponentToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Confirmar eliminación?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción eliminará permanentemente al rival "{opponentToDelete?.name}" de la base de datos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteOpponent} className="bg-destructive hover:bg-destructive/90">
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
