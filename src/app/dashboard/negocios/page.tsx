
"use client"

import { useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { Textarea } from '@/components/ui/textarea'
import { createClient } from '@/lib/supabase/client'

export default function NegociosPage() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const supabase = createClient();

  const handleCreateEstablishment = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    const formData = new FormData(e.currentTarget)
    
    // We need the owner_id to create an establishment.
    // For this simplified example, we'll get the current logged-in user.
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        toast({
            variant: "destructive",
            title: "Error",
            description: "Debes estar autenticado para crear un establecimiento.",
        });
        setLoading(false);
        return;
    }

    const { error } = await supabase.from('establishments').insert({
        name: formData.get('nombre'),
        address: formData.get('direccion'),
        slogan: formData.get('slogan'),
        description: formData.get('descripcion'),
        logo_url: formData.get('imagen'),
        owner_id: user.id, // Associate the establishment with the current user
    });


    if (error) {
        toast({
            variant: "destructive",
            title: "Error al crear el establecimiento",
            description: error.message,
        });
    } else {
         toast({
            title: "Establecimiento Creado",
            description: `El establecimiento "${formData.get('nombre')}" ha sido creado exitosamente.`,
        });
        formRef.current?.reset();
    }

    setLoading(false);
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-xl">
        <Card className="shadow-2xl">
          <CardHeader className="text-center">
            <CardTitle className="font-headline text-3xl font-bold">Crear Nuevo Establecimiento</CardTitle>
            <CardDescription>Regístra un nuevo negocio en el sistema.</CardDescription>
          </CardHeader>
          <CardContent>
            <form ref={formRef} onSubmit={handleCreateEstablishment} className="space-y-6">
                <h3 className="text-lg font-medium font-headline border-b pb-2">Información del Establecimiento</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label htmlFor="nombre">Nombre del Establecimiento</Label>
                        <Input id="nombre" name="nombre" placeholder="Ej: Barbería Don Pepe" required />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="direccion">Dirección</Label>
                        <Input id="direccion" name="direccion" placeholder="Ej: Av. Siempre Viva 123" required />
                    </div>
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="slogan">Slogan (Opcional)</Label>
                    <Input id="slogan" name="slogan" placeholder="Ej: Los mejores cortes de la ciudad" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="descripcion">Descripción (Opcional)</Label>
                    <Textarea id="descripcion" name="descripcion" placeholder="Describe brevemente tu negocio..." />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="imagen">URL del Logo (Opcional)</Label>
                    <Input id="imagen" name="imagen" placeholder="https://ejemplo.com/logo.png" />
                </div>
              
              <Button type="submit" className="w-full bg-accent text-accent-foreground hover:bg-accent/90" disabled={loading}>
                {loading ? 'Creando establecimiento...' : 'Crear Establecimiento'}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
