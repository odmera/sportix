
"use client"

import { useRouter } from 'next/navigation'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import Image from 'next/image'
import { useState, useRef } from 'react'
import { useToast } from '@/hooks/use-toast'
import Link from 'next/link'
import { Textarea } from '@/components/ui/textarea'

export default function SignupPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)

  const handleSignup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)

    const formData = new FormData(e.currentTarget)
    const data = Object.fromEntries(formData.entries())
    
    try {
      const response = await fetch('/api/create-establishment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Algo salió mal.');
      }
      
      toast({
          title: "Registro Exitoso",
          description: `¡Bienvenido! Se ha creado tu cuenta y el establecimiento "${data.nombre}". Ahora puedes iniciar sesión.`,
      })

      formRef.current?.reset();
      // Redirect to login page after a short delay to allow user to read the toast
      setTimeout(() => {
        router.push('/');
      }, 2000);

    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error en el registro",
        description: error.message,
      });
    } finally {
        setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-2xl">
        <Card className="shadow-2xl">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4">
               <Image
                    src="/logo.png"
                    alt="Lixpres Logo"
                    width={100}
                    height={100}
                    priority
                />
            </div>
            <CardTitle className="font-headline text-3xl font-bold">Crear Nueva Cuenta en Lixpres</CardTitle>
            <CardDescription>Regístrate para empezar a gestionar tu negocio.</CardDescription>
          </CardHeader>
          <CardContent>
            <form ref={formRef} onSubmit={handleSignup} className="space-y-6">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="space-y-4">
                    <h3 className="text-lg font-medium font-headline border-b pb-2">Información del Propietario</h3>
                    <div className="space-y-2">
                        <Label htmlFor="nombres">Nombres</Label>
                        <Input id="nombres" name="nombres" placeholder="Ej: Liam" required className="bg-white" />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="apellidos">Apellidos</Label>
                        <Input id="apellidos" name="apellidos" placeholder="Ej: Mera" required className="bg-white" />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="identificacion">Identificación</Label>
                        <Input id="identificacion" name="identificacion" placeholder="Cédula o RUC" required className="bg-white" />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="telefono">Teléfono</Label>
                        <Input id="telefono" name="telefono" placeholder="Ej: 0991234567" required className="bg-white" />
                    </div>
                </div>

                 <div className="space-y-4">
                    <h3 className="text-lg font-medium font-headline border-b pb-2">Credenciales de Acceso</h3>
                    <div className="space-y-2">
                        <Label htmlFor="correo">Correo Electrónico</Label>
                        <Input id="correo" name="correo" type="email" placeholder="tu@email.com" required className="bg-white" />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="contrasena">Contraseña</Label>
                        <Input id="contrasena" name="contrasena" type="password" placeholder="••••••••" required minLength={6} className="bg-white" />
                    </div>
                </div>
              </div>

               <div className="space-y-4 pt-4">
                <h3 className="text-lg font-medium font-headline border-b pb-2">Información del Negocio</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label htmlFor="nombre">Nombre del Negocio</Label>
                        <Input id="nombre" name="nombre" placeholder="Ej: Barbería Don Pepe" required className="bg-white" />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="direccion">Dirección</Label>
                        <Input id="direccion" name="direccion" placeholder="Ej: Av. Siempre Viva 123" required className="bg-white" />
                    </div>
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="slogan">Slogan (Opcional)</Label>
                    <Input id="slogan" name="slogan" placeholder="Ej: Los mejores cortes de la ciudad" className="bg-white" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="descripcion">Descripción (Opcional)</Label>
                    <Textarea id="descripcion" name="descripcion" placeholder="Describe brevemente tu negocio..." className="bg-white" />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="imagen">URL del Logo (Opcional)</Label>
                    <Input id="imagen" name="imagen" placeholder="https://ejemplo.com/logo.png" className="bg-white" />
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
