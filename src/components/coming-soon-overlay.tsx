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
 * Ajustado con alta transparencia para permitir visualizar los componentes subyacentes.
 */
export function ComingSoonOverlay({ className, message = "Próximamente" }: ComingSoonOverlayProps) {
  return (
    <div
      className={cn(
        'absolute inset-0 z-50 flex items-center justify-center bg-background/20 backdrop-blur-[0.5px] rounded-lg',
        className
      )}
    >
      <Badge variant="secondary" className="text-sm py-1.5 px-4 shadow-xl border-primary/40 animate-pulse bg-white/90 text-primary font-black">
        <Info className="mr-2 h-4 w-4" />
        {message}
      </Badge>
    </div>
  );
}
