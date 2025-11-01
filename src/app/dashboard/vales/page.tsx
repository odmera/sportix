
"use client"

import { useState } from "react"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { AdminView } from "@/components/vouchers/admin-view"
import { ProfessionalView } from "@/components/vouchers/professional-view"

export default function ValesPage() {
  // This state is for demo purposes to switch between user roles.
  // In a real app, this would be derived from the logged-in user's actual role.
  const [userRole, setUserRole] = useState<'admin' | 'professional'>('admin'); 

  return (
     <>
        <div className="mb-6 flex items-center justify-between">
            <h1 className="text-2xl font-headline font-bold">Gestión de Vales</h1>
            {/* --- Role Switcher for Demo --- */}
            <div className="flex items-center space-x-2">
                <Label htmlFor="role-switcher" className="text-sm font-medium">Vista de:</Label>
                <Select value={userRole} onValueChange={(value) => setUserRole(value as any)}>
                    <SelectTrigger id="role-switcher" className="w-[180px]">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="admin">Cajero / Admin</SelectItem>
                        <SelectItem value="professional">Profesional</SelectItem>
                    </SelectContent>
                </Select>
            </div>
             {/* --- End Role Switcher --- */}
        </div>

        {/* Conditionally render the view based on the selected role */}
        {userRole === 'admin' ? <AdminView /> : <ProfessionalView />}
     </>
  )
}
