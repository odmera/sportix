"use client"

import { useState, useEffect, useCallback } from 'react'
import { Plus, Trophy, Search, Edit2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/hooks/use-toast'
import { createClient } from '@/lib/supabase/client'
import { useUserSession } from '@/contexts/user-role-context'
import { Skeleton } from '@/components/ui/skeleton'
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

  const fetchData = useCallback(async () => {
    if (!clubId) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('leagues')
        .select('*')
        .eq('club_id', clubId)
        .order('name', { ascending: true });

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

  const handleAddLeague = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!clubId) return;
    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const newLeague = {
      name: formData.get('name') as string,
      club_id: clubId,
      enabled: true
    };

    try {
      const { data, error } = await supabase
        .from('leagues')
        .insert(newLeague)
        .select()
        .single();

      if (error) throw error;

      setLeagues([...leagues, data]);
      setIsDialogOpen(false);
      toast({ title: "Liga Registrada", description: `"${newLeague.name}" ha sido añadida.` });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error al guardar', description: error.message });
    } finally {
      setIsSubmitting(false);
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

  const filteredLeagues = leagues.filter(l => 
    l.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" /> Nueva Liga
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Registrar Nueva Liga o Torneo</DialogTitle>
              <DialogDescription>Define el nombre de la competencia oficial.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddLeague} className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nombre de la Liga</Label>
                <Input id="name" name="name" placeholder="Ej: Copa Trinches" required />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Guardando..." : "Guardar Liga"}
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
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border bg-white">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre del Torneo</TableHead>
                  <TableHead className="text-center">Habilitado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={3} className="py-8"><Skeleton className="h-12 w-full" /></TableCell>
                  </TableRow>
                ) : filteredLeagues.length > 0 ? (
                  filteredLeagues.map((league) => (
                    <TableRow key={league.id}>
                      <TableCell className="font-medium flex items-center gap-2">
                        <Trophy className="h-4 w-4 text-primary" />
                        {league.name}
                      </TableCell>
                      <TableCell className="text-center">
                        <Switch 
                          checked={league.enabled} 
                          onCheckedChange={() => toggleEnabled(league.id, league.enabled)} 
                        />
                      </TableCell>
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
                    <TableCell colSpan={3} className="h-24 text-center text-muted-foreground">
                      No se encontraron ligas.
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
