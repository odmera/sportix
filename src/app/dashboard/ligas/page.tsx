"use client"

import { useState, useEffect, useCallback } from 'react'
import { Plus, Trophy, Search, Edit2, Trash2, Link, Globe, Calendar, Info } from 'lucide-react'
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
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { League } from '@/lib/types'

export default function LigasPage() {
  const { toast } = useToast()
  const supabase = createClient()
  const { clubId } = useUserSession()

  const [leagues, setLeagues] = useState<League[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  const [editingLeague, setEditingLeague] = useState<League | null>(null)
  const [leagueToDelete, setLeagueToDelete] = useState<League | null>(null)

  const fetchData = useCallback(async () => {
    if (!clubId) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('leagues')
        .select('*')
        .eq('club_id', clubId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setLeagues(data || []);
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error al cargar ligas', description: error.message });
    } finally {
      setIsLoading(false);
    }
  }, [clubId, supabase, toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSaveLeague = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!clubId) return;
    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const leagueData = {
      name: formData.get('name') as string,
      season_year: formData.get('seasonYear') as string,
      tournament_status: formData.get('status') as any,
      standings_link: formData.get('standingsLink') as string,
      official_link: formData.get('officialLink') as string,
      admin_link: formData.get('adminLink') as string,
      club_id: clubId,
      enabled: editingLeague ? editingLeague.enabled : true
    };

    try {
      if (editingLeague) {
        const { data, error } = await supabase
          .from('leagues')
          .update(leagueData)
          .eq('id', editingLeague.id)
          .select()
          .single();

        if (error) throw error;
        setLeagues(leagues.map(l => l.id === editingLeague.id ? data : l));
        toast({ title: "Liga Actualizada" });
      } else {
        const { data, error } = await supabase
          .from('leagues')
          .insert(leagueData)
          .select()
          .single();

        if (error) throw error;
        setLeagues([data, ...leagues]);
        toast({ title: "Liga Registrada" });
      }

      setIsDialogOpen(false);
      setEditingLeague(null);
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error al guardar', description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteLeague = async () => {
    if (!leagueToDelete) return;
    try {
      const { error } = await supabase
        .from('leagues')
        .delete()
        .eq('id', leagueToDelete.id);

      if (error) throw error;

      setLeagues(leagues.filter(l => l.id !== leagueToDelete.id));
      toast({ title: "Liga Eliminada" });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error al eliminar', description: error.message });
    } finally {
      setLeagueToDelete(null);
    }
  };

  const toggleEnabled = async (leagueId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('leagues')
        .update({ enabled: !currentStatus })
        .eq('id', leagueId);

      if (error) throw error;

      setLeagues(leagues.map(l => l.id === leagueId ? { ...l, enabled: !currentStatus } : l));
      toast({ title: "Estado Actualizado" });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    }
  };

  const openEdit = (league: League) => {
    setEditingLeague(league);
    setIsDialogOpen(true);
  };

  const filteredLeagues = leagues.filter(l => 
    l.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) setEditingLeague(null);
        }}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" /> Nueva Liga
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-headline text-xl">{editingLeague ? 'Editar Torneo' : 'Registrar Torneo'}</DialogTitle>
              <DialogDescription>Define el nombre y los accesos rápidos de la competencia.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSaveLeague} className="space-y-6 py-4">
              <div className="space-y-4">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-primary border-b pb-1">Información General</h4>
                <div className="space-y-2">
                  <Label htmlFor="name">Nombre de la Liga *</Label>
                  <Input id="name" name="name" defaultValue={editingLeague?.name} placeholder="Ej: Copa Trinches" required />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="seasonYear">Año / Temporada *</Label>
                    <Input id="seasonYear" name="seasonYear" defaultValue={editingLeague?.season_year} placeholder="Ej: 2024-II" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="status">Estado *</Label>
                    <Select name="status" defaultValue={editingLeague?.tournament_status || "En curso"}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="En curso">En curso</SelectItem>
                        <SelectItem value="Finalizado">Finalizado</SelectItem>
                        <SelectItem value="Archivada">Archivada</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-primary border-b pb-1">Enlaces Externos (Opcionales)</h4>
                <div className="space-y-2">
                  <Label htmlFor="standingsLink" className="flex items-center gap-2">
                    <Trophy className="h-3 w-3" /> Tabla de Posiciones (Público)
                  </Label>
                  <Input id="standingsLink" name="standingsLink" defaultValue={editingLeague?.standings_link} placeholder="URL para todo el equipo" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="officialLink" className="flex items-center gap-2">
                    <Globe className="h-3 w-3" /> Página Oficial de la Liga
                  </Label>
                  <Input id="officialLink" name="officialLink" defaultValue={editingLeague?.official_link} placeholder="URL principal" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="adminLink" className="flex items-center gap-2">
                    <Info className="h-3 w-3" /> Link Administrativo (Delegados)
                  </Label>
                  <Input id="adminLink" name="adminLink" defaultValue={editingLeague?.admin_link} placeholder="URL de gestión interna" />
                </div>
              </div>

              <DialogFooter className="pt-2">
                <Button type="submit" disabled={isSubmitting} className="w-full">
                  {isSubmitting ? "Guardando..." : (editingLeague ? "Actualizar" : "Guardar Liga")}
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
              placeholder="Buscar por nombre..."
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
                  <TableHead>Torneo</TableHead>
                  <TableHead>Temporada</TableHead>
                  <TableHead className="text-center">Estado</TableHead>
                  <TableHead className="text-center">Links</TableHead>
                  <TableHead className="text-center">Habilitado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-8"><Skeleton className="h-12 w-full" /></TableCell>
                  </TableRow>
                ) : filteredLeagues.length > 0 ? (
                  filteredLeagues.map((league) => (
                    <TableRow key={league.id} className="hover:bg-muted/30">
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <Trophy className="h-4 w-4 text-amber-500" />
                          {league.name}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-xs font-bold">
                          <Calendar className="h-3 w-3 text-muted-foreground" />
                          {league.season_year}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge className={cn(
                          "text-[9px] font-black uppercase py-0 h-5",
                          league.tournament_status === 'En curso' ? "bg-green-600" : "bg-slate-500"
                        )}>
                          {league.tournament_status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex justify-center gap-1">
                          {league.standings_link && (
                            <Button variant="outline" size="icon" className="h-7 w-7" asChild>
                              <a href={league.standings_link} target="_blank" rel="noopener noreferrer" title="Posiciones">
                                <Trophy className="h-3 w-3" />
                              </a>
                            </Button>
                          )}
                          {league.official_link && (
                            <Button variant="outline" size="icon" className="h-7 w-7" asChild>
                              <a href={league.official_link} target="_blank" rel="noopener noreferrer" title="Web Oficial">
                                <Globe className="h-3 w-3" />
                              </a>
                            </Button>
                          )}
                          {league.admin_link && (
                            <Button variant="outline" size="icon" className="h-7 w-7" asChild>
                              <a href={league.admin_link} target="_blank" rel="noopener noreferrer" title="Panel Administrativo">
                                <Link className="h-3 w-3" />
                              </a>
                            </Button>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Switch 
                          checked={league.enabled} 
                          onCheckedChange={() => toggleEnabled(league.id, league.enabled)} 
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(league)}><Edit2 className="h-3.5 w-3.5" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setLeagueToDelete(league)}><Trash2 className="h-3.5 w-3.5" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                      No se encontraron ligas.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={!!leagueToDelete} onOpenChange={(open) => !open && setLeagueToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Confirmar eliminación?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción eliminará el torneo "{leagueToDelete?.name}". No se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteLeague} className="bg-destructive hover:bg-destructive/90">
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
