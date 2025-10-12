import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Paintbrush } from 'lucide-react';

export default function ConfiguracionPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline">Personalización y Marca</CardTitle>
        <CardDescription>
          Personaliza la apariencia de la plataforma con el logo y los colores de tu marca.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center justify-center gap-4 text-center text-muted-foreground p-8 border-2 border-dashed rounded-lg">
          <Paintbrush className="h-12 w-12" />
          <p>La funcionalidad para la personalización de marca estará disponible aquí.</p>
        </div>
      </CardContent>
    </Card>
  )
}
