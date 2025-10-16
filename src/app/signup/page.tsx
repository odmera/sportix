"use client"

import { useRouter } from 'next/navigation'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Logo } from '@/components/icons'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/hooks/use-toast'
import Link from 'next/link'
import { Textarea } from '@/components/ui/textarea'

export default function SignupPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)

  const handleSignup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)

    const formData = new FormData(e.currentTarget)
    const email = formData.get('correo') as string
    const password = formData.get('contrasena') as string
    const barbershopName = formData.get('nombre') as string
    
    // In a real app, you would also collect and use all other fields
    // const apellidos = formData.get('apellidos') as string
    // const nombres = formData.get('nombres') as string
    // const identificacion = formData.get('identificacion') as string
    // const telefono = formData.get('telefono') as string
    // const direccion = formData.get('direccion') as string

    const supabase = createClient()
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    })

    if (authError) {
      toast({
        variant: "destructive",
        title: "Error en el registro",
        description: authError.message,
      })
      setLoading(false)
      return
    }

    if (authData.user) {
        // Here you would save the barbershop data to your 'barbershops' table
        // associated with the new user's ID (authData.user.id)
        
        toast({
            title: "Registro Exitoso",
            description: `¡Bienvenido! Se ha creado tu cuenta y la barbería "${barbershopName}".`,
        })

        // For now, we'll just simulate success and redirect to login
        // so the user can sign in with their new credentials.
        router.push('/')
    }

    setLoading(false)
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-2xl">
        <Card className="shadow-2xl">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <Logo className="h-8 w-8 text-primary" />
            </div>
            <CardTitle className="font-headline text-3xl font-bold">Crear Nueva Cuenta</CardTitle>
            <CardDescription>Regístrate para empezar a gestionar tu barbería.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSignup} className="space-y-6">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="space-y-4">
                    <h3 className="text-lg font-medium font-headline border-b pb-2">Información del Propietario</h3>
                    <div className="space-y-2">
                        <Label htmlFor="nombres">Nombres</Label>
                        <Input id="nombres" name="nombres" placeholder="Ej: Liam" required />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="apellidos">Apellidos</Label>
                        <Input id="apellidos" name="apellidos" placeholder="Ej: Mera" required />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="identificacion">Identificación</Label>
                        <Input id="identificacion" name="identificacion" placeholder="Cédula o RUC" required />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="telefono">Teléfono</Label>
                        <Input id="telefono" name="telefono" placeholder="Ej: 0991234567" required />
                    </div>
                </div>

                 <div className="space-y-4">
                    <h3 className="text-lg font-medium font-headline border-b pb-2">Credenciales de Acceso</h3>
                    <div className="space-y-2">
                        <Label htmlFor="correo">Correo Electrónico</Label>
                        <Input id="correo" name="correo" type="email" placeholder="tu@email.com" required />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="contrasena">Contraseña</Label>
                        <Input id="contrasena" name="contrasena" type="password" placeholder="••••••••" required minLength={6} />
                    </div>
                </div>
              </div>

               <div className="space-y-4 pt-4">
                <h3 className="text-lg font-medium font-headline border-b pb-2">Información de la Barbería</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label htmlFor="nombre">Nombre de la Barbería</Label>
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
              </div>


              <Button type="submit" className="w-full bg-accent text-accent-foreground hover:bg-accent/90" disabled={loading}>
                {loading ? 'Creando cuenta...' : 'Crear Cuenta'}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </form>
             <div className="mt-4 text-center text-sm">
              ¿Ya tienes una cuenta?{' '}
              <Link href="/" className="underline">
                Inicia sesión aquí
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
