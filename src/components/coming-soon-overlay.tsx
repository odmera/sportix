
import { Info } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface ComingSoonOverlayProps {
  className?: string;
}

export function ComingSoonOverlay({ className }: ComingSoonOverlayProps) {
  return (
    <div
      className={cn(
        'absolute inset-0 z-20 flex items-center justify-center bg-background/50 backdrop-blur-xs rounded-lg',
        className
      )}
    >
      <Badge variant="secondary" className="text-lg py-2 px-4 shadow-lg">
        <Info className="mr-2 h-5 w-5" />
        Próximamente
      </Badge>
    </div>
  );
}
