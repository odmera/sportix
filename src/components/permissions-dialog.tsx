
"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"

const menuItems = [
  { href: '/dashboard', label: 'Resumen' },
  { href: '/dashboard/agenda', label: 'Agenda' },
  { href: '/dashboard/profesionales', label: 'Profesionales' },
  { href: '/dashboard/servicios', label: 'Servicios' },
  { href: '/dashboard/caja', label: 'Caja' },
  { href: '/dashboard/inventario', label: 'Inventario' },
  { href: '/dashboard/usuarios', label: 'Usuarios' },
  { href: '/dashboard/configuracion', label: 'Configuración' },
]

interface Role {
  id: string;
  name: string;
  permissions?: string[];
}

interface PermissionsDialogProps {
  role: Role | null
  isOpen: boolean
  onClose: () => void
  onSave: (role: Role) => void;
}

export function PermissionsDialog({ role, isOpen, onClose, onSave }: PermissionsDialogProps) {
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([])
  const { toast } = useToast()

  useEffect(() => {
    if (role?.permissions) {
      setSelectedPermissions(role.permissions)
    } else {
      setSelectedPermissions([])
    }
  }, [role])

  const handlePermissionChange = (permission: string, checked: boolean | 'indeterminate') => {
    if (checked) {
      setSelectedPermissions((prev) => [...prev, permission])
    } else {
      setSelectedPermissions((prev) => prev.filter((p) => p !== permission))
    }
  }

  const handleSaveChanges = () => {
    if (!role) return

    const updatedRole = { ...role, permissions: selectedPermissions };
    
    // In a real app, you would save this to your backend.
    // Here we just call the onSave prop to update the parent state.
    onSave(updatedRole);
    
    toast({
      title: "Permisos Guardados",
      description: `Los permisos para el rol "${role.name}" han sido actualizados.`,
    })
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Editar Permisos para "{role?.name}"</DialogTitle>
          <DialogDescription>
            Selecciona las páginas del menú que los usuarios con este rol podrán ver.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          {menuItems.map((item) => (
            <div key={item.href} className="flex items-center space-x-2">
              <Checkbox
                id={item.href}
                checked={selectedPermissions.includes(item.href)}
                onCheckedChange={(checked) => handlePermissionChange(item.href, checked)}
                // The main dashboard is always visible
                disabled={item.href === '/dashboard'}
              />
              <Label
                htmlFor={item.href}
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                {item.label}
              </Label>
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={handleSaveChanges}>Guardar Cambios</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
