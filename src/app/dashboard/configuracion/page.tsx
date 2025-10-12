"use client"

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import Image from 'next/image';

const colors = [
  { name: 'Teal', value: '180 100% 25.1%' },
  { name: 'Goldenrod', value: '45 80.5% 42.9%' },
  { name: 'Slate', value: '220 14.3% 34.3%' },
  { name: 'Crimson', value: '340 82% 52%' },
  { name: 'Indigo', value: '250 80% 55%' },
  { name: 'Forest', value: '120 39% 40%' },
]

export default function ConfiguracionPage() {
  const { toast } = useToast()
  const [logo, setLogo] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [accentColor, setAccentColor] = useState<string>('45 80.5% 42.9%');

  useEffect(() => {
    const savedLogo = localStorage.getItem('barberia-logo');
    const savedColor = localStorage.getItem('barberia-accent-color');
    if (savedLogo) {
      setLogo(savedLogo);
    }
    if (savedColor) {
      setAccentColor(savedColor);
      document.documentElement.style.setProperty('--accent', savedColor);
    }
  }, []);

  const handleLogoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      setLogoFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setLogo(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleColorChange = (colorValue: string) => {
    setAccentColor(colorValue);
    document.documentElement.style.setProperty('--accent', colorValue);
  }

  const handleSaveChanges = () => {
    if (logo) {
      localStorage.setItem('barberia-logo', logo);
    }
    localStorage.setItem('barberia-accent-color', accentColor);
    toast({
      title: "Configuración Guardada",
      description: "Tus cambios de personalización han sido guardados.",
    });
  };


  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Logo de la Barbería</CardTitle>
          <CardDescription>
            Sube el logo de tu negocio. Se mostrará en la página de inicio.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Logo Actual</Label>
            <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16 rounded-md">
                    <AvatarImage src={logo || '/placeholder.svg'} alt="Logo de la Barbería" />
                    <AvatarFallback className="rounded-md">BS</AvatarFallback>
                </Avatar>
                {logo && (
                    <Button variant="outline" size="sm" onClick={() => {
                        setLogo(null);
                        setLogoFile(null);
                        localStorage.removeItem('barberia-logo');
                    }}>
                        Quitar logo
                    </Button>
                )}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="logo-upload">Subir nuevo logo</Label>
            <Input id="logo-upload" type="file" accept="image/*" onChange={handleLogoChange} />
             <p className="text-xs text-muted-foreground">Recomendado: 256x256px, formato PNG o JPG.</p>
          </div>
        </CardContent>
      </Card>
       <Card>
        <CardHeader>
          <CardTitle className="font-headline">Color de Acento</CardTitle>
          <CardDescription>
            Elige un color que represente a tu marca.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
                {colors.map((color) => (
                    <button
                        key={color.name}
                        className={`flex flex-col items-center justify-center gap-2 rounded-md border-2 p-4 transition-all ${accentColor === color.value ? 'border-primary' : 'border-transparent'}`}
                        onClick={() => handleColorChange(color.value)}
                    >
                        <div className="h-10 w-10 rounded-full" style={{ backgroundColor: `hsl(${color.value})` }}></div>
                        <span className="text-sm font-medium">{color.name}</span>
                    </button>
                ))}
            </div>
        </CardContent>
      </Card>
      <div className="md:col-span-2 flex justify-end">
         <Button onClick={handleSaveChanges}>Guardar Cambios</Button>
      </div>
    </div>
  )
}
