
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
import { createClient } from "@/lib/supabase/client"
import { Skeleton } from "./ui/skeleton"

interface Permission {
  id: string;
  path: string;
  label: string;
}

interface Role {
  id: string;
  name: string;
  permissions?: string[]; // This will be the path, e.g., '/dashboard/agenda'
}

interface PermissionsDialogProps {
  role: Role | null
  isOpen: boolean
  onClose: () => void
  onSave: (role: Role) => void;
}

export function PermissionsDialog({ role, isOpen, onClose, onSave }: PermissionsDialogProps) {
  const [availablePermissions, setAvailablePermissions] = useState<Permission[]>([]);
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast()
  const supabase = createClient();

  // Fetch all available permissions from the database
  useEffect(() => {
    const fetchPermissions = async () => {
      setIsLoading(true);
      const { data, error } = await supabase.from('permissions').select('*');
      if (error) {
        console.error("Error fetching permissions:", error);
        toast({ variant: "destructive", title: "Error", description: "No se pudieron cargar los permisos disponibles." });
      } else {
        setAvailablePermissions(data as Permission[]);
      }
      setIsLoading(false);
    };

    if (isOpen) {
      fetchPermissions();
    }
  }, [isOpen, supabase, toast]);

  // Set selected permissions when the role or available permissions change
  useEffect(() => {
    const fetchRolePermissions = async () => {
        if (role) {
            // Here we assume role.permissions is not populated initially and we need to fetch it.
            // A better approach would be to get the permissions when we get the role.
            // For now, let's just use what we have if it exists.
             const { data, error } = await supabase
                .from('role_permissions')
                .select('permissions(path)')
                .eq('role_id', role.id)

            if (error) {
                console.error("Error fetching role permissions", error);
                setSelectedPermissions([]);
            } else {
                const permissionPaths = data.map((p: any) => p.permissions.path);
                setSelectedPermissions(permissionPaths);
            }
        }
    };
    fetchRolePermissions();
}, [role, supabase]);


  const handlePermissionChange = (permissionPath: string, checked: boolean | 'indeterminate') => {
    if (checked) {
      setSelectedPermissions((prev) => [...prev, permissionPath])
    } else {
      setSelectedPermissions((prev) => prev.filter((p) => p !== permissionPath))
    }
  }

  const handleSaveChanges = async () => {
    if (!role) return;

    setIsLoading(true);

    // 1. Get the IDs of the selected permissions
    const selectedPermissionIds = availablePermissions
        .filter(p => selectedPermissions.includes(p.path))
        .map(p => p.id);

    // 2. Delete existing permissions for this role
    const { error: deleteError } = await supabase
        .from('role_permissions')
        .delete()
        .eq('role_id', role.id);

    if (deleteError) {
        toast({ variant: "destructive", title: "Error", description: `No se pudieron borrar los permisos anteriores: ${deleteError.message}` });
        setIsLoading(false);
        return;
    }

    // 3. Insert new permissions
    if (selectedPermissionIds.length > 0) {
        const newRolePermissions = selectedPermissionIds.map(permissionId => ({
            role_id: role.id,
            permission_id: permissionId,
        }));

        const { error: insertError } = await supabase
            .from('role_permissions')
            .insert(newRolePermissions);

        if (insertError) {
            toast({ variant: "destructive", title: "Error", description: `No se pudieron guardar los nuevos permisos: ${insertError.message}` });
            setIsLoading(false);
            return;
        }
    }
    
    const updatedRole = { ...role, permissions: selectedPermissions };
    onSave(updatedRole);
    
    toast({
      title: "Permisos Guardados",
      description: `Los permisos para el rol "${role.name}" han sido actualizados.`,
    })
    setIsLoading(false);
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
          {isLoading ? (
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Skeleton className="h-4 w-4" />
                <Skeleton className="h-4 w-24" />
              </div>
               <div className="flex items-center space-x-2">
                <Skeleton className="h-4 w-4" />
                <Skeleton className="h-4 w-32" />
              </div>
               <div className="flex items-center space-x-2">
                <Skeleton className="h-4 w-4" />
                <Skeleton className="h-4 w-28" />
              </div>
            </div>
          ) : (
            availablePermissions.map((item) => (
              <div key={item.id} className="flex items-center space-x-2">
                <Checkbox
                  id={item.id}
                  checked={selectedPermissions.includes(item.path)}
                  onCheckedChange={(checked) => handlePermissionChange(item.path, checked)}
                  // The main dashboard is always visible and non-configurable
                  disabled={item.path === '/dashboard'}
                />
                <Label
                  htmlFor={item.id}
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  {item.label}
                </Label>
              </div>
            ))
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={handleSaveChanges} disabled={isLoading}>
            {isLoading ? "Guardando..." : "Guardar Cambios"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
