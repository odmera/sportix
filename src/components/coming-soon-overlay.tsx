import { Info } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface ComingSoonOverlayProps {
  className?: string;
  message?: string;
}

/**
 * Componente para mostrar una marca de agua de "Próximamente" sobre secciones en desarrollo.
 * Requiere que el contenedor padre tenga posicionamiento 'relative'.
 */
export function ComingSoonOverlay({ className, message = "Próximamente" }: ComingSoonOverlayProps) {
  return (
    <div
      className={cn(
        'absolute inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-[1px] rounded-lg',
        className
      )}
    >
      <Badge variant="secondary" className="text-sm py-1.5 px-4 shadow-md border-primary/20 animate-pulse">
        <Info className="mr-2 h-4 w-4" />
        {message}
      </Badge>
    </div>
  );
}
