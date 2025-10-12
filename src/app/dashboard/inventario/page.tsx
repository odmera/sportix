import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Archive } from 'lucide-react';

export default function InventarioPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline">Control de Inventario</CardTitle>
        <CardDescription>
          Lleva un registro de los niveles de existencias de tus productos e insumos.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center justify-center gap-4 text-center text-muted-foreground p-8 border-2 border-dashed rounded-lg">
          <Archive className="h-12 w-12" />
          <p>La funcionalidad para el control de inventario estará disponible aquí.</p>
        </div>
      </CardContent>
    </Card>
  )
}
