
"use client"

import { AdminView } from "@/components/vouchers/admin-view"

export default function GestionarValesPage() {

  return (
     <>
        <div className="mb-6">
            <h1 className="text-2xl font-headline font-bold">Gestionar Vales</h1>
            <p className="text-muted-foreground">Crea, aprueba o rechaza los vales para los profesionales.</p>
        </div>
        <AdminView />
     </>
  )
}
