import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Package } from 'lucide-react';

export default function ServiciosPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline">Gestión de Servicios</CardTitle>
        <CardDescription>
          Aquí podrás añadir, editar y eliminar los servicios que ofrece tu barbería.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center justify-center gap-4 text-center text-muted-foreground p-8 border-2 border-dashed rounded-lg">
          <Package className="h-12 w-12" />
          <p>La funcionalidad para la gestión de servicios estará disponible aquí.</p>
        </div>
      </CardContent>
    </Card>
  )
}
