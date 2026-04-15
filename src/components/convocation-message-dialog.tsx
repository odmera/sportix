
"use client"

import { useState, useEffect } from 'react'
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle 
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Copy, ExternalLink, MessageCircle } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

interface ConvocationMessageDialogProps {
  isOpen: boolean;
  onClose: () => void;
  initialMessage: string;
  title: string;
  phone?: string;
}

export function ConvocationMessageDialog({ 
  isOpen, 
  onClose, 
  initialMessage, 
  title,
  phone
}: ConvocationMessageDialogProps) {
  const [message, setMessage] = useState(initialMessage);
  const { toast } = useToast();

  // Reset message when dialog opens with new content
  useEffect(() => {
    if (isOpen) {
      setMessage(initialMessage);
    }
  }, [isOpen, initialMessage]);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(message);
    toast({ title: "Mensaje Copiado", description: "El texto está listo para pegar en WhatsApp." });
  };

  const openWhatsApp = () => {
    const encoded = encodeURIComponent(message);
    const url = phone ? `https://wa.me/${phone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
    window.open(url, '_blank');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle className="text-xl font-headline flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-green-600" /> {title}
          </DialogTitle>
          <DialogDescription>Revisa y edita el mensaje antes de enviarlo.</DialogDescription>
        </DialogHeader>
        <div className="p-6">
          <Textarea 
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="min-h-[250px] font-mono text-xs leading-relaxed resize-none bg-muted/30 focus-visible:ring-primary"
            placeholder="Escribe el mensaje aquí..."
          />
        </div>
        <DialogFooter className="p-6 bg-muted/30 border-t gap-2 sm:gap-0">
          <Button variant="outline" onClick={onClose} className="w-full sm:w-auto h-11">Cancelar</Button>
          <div className="flex gap-2 w-full sm:w-auto">
            <Button onClick={copyToClipboard} variant="secondary" className="flex-1 sm:flex-none h-11 gap-2">
              <Copy className="h-4 w-4" /> Copiar
            </Button>
            <Button onClick={openWhatsApp} className="flex-1 sm:flex-none h-11 gap-2 bg-green-600 hover:bg-green-700 shadow-lg text-white">
              <ExternalLink className="h-4 w-4" /> WhatsApp
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
