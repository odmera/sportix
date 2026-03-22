
"use client"

import { useState } from 'react'
import { Plus, Trophy, Search, Edit2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import type { League } from '@/lib/types'

const initialLeagues: League[] = [
  { id: 'l1', name: 'Copa Trinches' },
  { id: 'l2', name: 'LFA - Liga Fútbol Amateur' },
  { id: 'l3', name: 'Liga Premier' },
  { id: 'l4', name: 'Amistoso' },
];

export default function LigasPage() {
  const { toast } = useToast()
  const [leagues, setLeagues] = useState<League[]>(initialLeagues)
  const [searchTerm, setSearchTerm] = useState('')
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  const handleAddLeague = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newLeague: League = {
      id: Math.random().toString(36).substr(2, 9),
      name: formData.get('name') as string,
    };
    setLeagues([...leagues, newLeague]);
    setIsDialogOpen(false);
    toast({ title: "Liga Registrada", description: `"${newLeague.name}" ha sido añadida.` });
  };

  const filteredLeagues = leagues.filter(l => 
    l.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold font-headline">Gestión de Ligas</h2>
          <p className="text-muted-foreground">Administra los torneos y competencias en los que participa el club.</p>
        </div>
        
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
                <Button type="submit">Guardar Liga</Button>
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
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre del Torneo</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLeagues.length > 0 ? (
                  filteredLeagues.map((league) => (
                    <TableRow key={league.id}>
                      <TableCell className="font-medium flex items-center gap-2">
                        <Trophy className="h-4 w-4 text-primary" />
                        {league.name}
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
                    <TableCell colSpan={2} className="h-24 text-center text-muted-foreground">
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
