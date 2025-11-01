
"use client"

import { ProfessionalView } from "@/components/vouchers/professional-view"

export default function SolicitarValePage() {

  return (
     <>
        <div className="mb-6">
            <h1 className="text-2xl font-headline font-bold">Solicitar un Vale</h1>
            <p className="text-muted-foreground">Pide un adelanto o registra un gasto para que sea aprobado por un administrador.</p>
        </div>
        <ProfessionalView />
     </>
  )
}
