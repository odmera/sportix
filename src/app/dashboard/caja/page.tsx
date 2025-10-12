import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Calculator } from 'lucide-react';

export default function CajaPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline">Caja Diaria y Ventas</CardTitle>
        <CardDescription>
          Controla las transacciones diarias y visualiza un resumen de las ventas.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center justify-center gap-4 text-center text-muted-foreground p-8 border-2 border-dashed rounded-lg">
          <Calculator className="h-12 w-12" />
          <p>La funcionalidad para la caja diaria y el resumen de ventas estará disponible aquí.</p>
        </div>
      </CardContent>
    </Card>
  )
}
