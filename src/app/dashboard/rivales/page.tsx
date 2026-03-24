
"use client"

import { useState, useMemo } from 'react'
import { Plus, Sword, Search, Edit2, Trash2, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import type { Opponent } from '@/lib/types'

const initialOpponents: Opponent[] = [
  { id: 'o1', name: 'Galaty F.C.' },
  { id: 'o2', name: 'Ciudad Modelo' },
  { id: 'o3', name: 'Talen F.C.' },
  { id: 'o4', name: 'Los Galácticos' },
  { id: 'o5', name: 'Dep. Cali Amateur' },
  { id: 'o6', name: 'America Libre' },
  { id: 'o7', name: 'Barrio Unido' },
  { id: 'o8', name: 'Inter de Pance' },
];

export default function RivalesPage() {
  const { toast } = useToast()
  const [opponents, setOpponents] = useState<Opponent[]>(initialOpponents)
  const [searchTerm, setSearchTerm] = useState('')
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  const handleAddOpponent = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newOpponent: Opponent = {
      id: Math.random().toString(36).substr(2, 9),
      name: formData.get('name') as string,
    };
    setOpponents([...opponents, newOpponent]);
    setIsDialogOpen(false);
    toast({ title: "Rival Registrado", description: `"${newOpponent.name}" ha sido añadido.` });
  };

  const filteredOpponents = useMemo(() => {
    return opponents.filter(o => 
      o.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [opponents, searchTerm]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold font-headline">Gestión de Rivales</h2>
          <p className="text-muted-foreground">Administra los equipos contrincantes registrados en el sistema.</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" /> Nuevo Rival
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Registrar Nuevo Rival</DialogTitle>
              <DialogDescription>Define el nombre del club contrincante.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddOpponent} className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nombre del Club Rival</Label>
                <Input id="name" name="name" placeholder="Ej: Galaty F.C." required />
              </div>
              <DialogFooter>
                <Button type="submit">Guardar Rival</Button>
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
          <div className="hidden md:flex items-center text-xs text-muted-foreground gap-2">
            <Info className="h-3 w-3" />
            Mostrando {filteredOpponents.length} de {opponents.length} rivales
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border bg-white overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Club Rival</TableHead>
                  <TableHead>ID de Registro</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOpponents.length > 0 ? (
                  filteredOpponents.map((opponent) => (
                    <TableRow key={opponent.id} className="hover:bg-muted/30">
                      <TableCell className="font-medium flex items-center gap-3 py-4">
                        <div className="h-8 w-8 rounded bg-primary/10 flex items-center justify-center text-primary">
                          <Sword className="h-4 w-4" />
                        </div>
                        {opponent.name}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">#{opponent.id}</TableCell>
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
                      No se encontraron rivales con ese nombre.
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
