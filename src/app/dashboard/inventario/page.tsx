
"use client"

import { useState } from 'react'
import { cn } from "@/lib/utils"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ComingSoonOverlay } from '@/components/coming-soon-overlay'

interface Product {
  id: string;
  name: string;
  stock: number;
}

const initialProducts: Product[] = [
    { id: '1', name: 'Cera para peinar', stock: 5 },
    { id: '2', name: 'Aceite para barba', stock: 3 },
    { id: '3', name: 'Tónico capilar', stock: 8 },
    { id: '4', name: 'Shampoo Anti-caída', stock: 12 },
    { id: '5', name: 'Gel Fijador Fuerte', stock: 20 },
]

export default function InventarioPage() {
  const { toast } = useToast()
  const [products, setProducts] = useState<Product[]>(initialProducts)

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = formData.get('name') as string;
    
    toast({
      title: "Producto Añadido (Demo)",
      description: `El producto "${name}" ha sido agregado al inventario.`,
    })
    event.currentTarget.reset();
  }

  return (
    <div className="relative">
        <div className="blur-sm opacity-40">
            <div className="grid gap-6 md:grid-cols-3">
            <div className="md:col-span-1">
                <Card>
                <CardHeader>
                    <CardTitle className="font-headline">Añadir Producto</CardTitle>
                    <CardDescription>
                    Agrega un nuevo producto o insumo a tu inventario.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={onSubmit} className="space-y-6">
                        <div className="space-y-2">
                        <Label htmlFor="name">Nombre del Producto</Label>
                        <Input id="name" name="name" placeholder="Ej: Cera de Cabello" required />
                        </div>
                        <div className="space-y-2">
                        <Label htmlFor="stock">Cantidad en Stock</Label>
                        <Input id="stock" name="stock" type="number" placeholder="0" required />
                        </div>
                        <Button type="submit" className="w-full">Añadir a Inventario</Button>
                    </form>
                </CardContent>
                </Card>
            </div>
            <div className="md:col-span-2">
                <Card>
                <CardHeader>
                    <CardTitle className="font-headline">Stock de Productos</CardTitle>
                    <CardDescription>
                    Gestiona los productos e insumos de tu barbería.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                        <TableRow>
                            <TableHead>Producto</TableHead>
                            <TableHead className="text-right">En Stock</TableHead>
                        </TableRow>
                        </TableHeader>
                        <TableBody>
                        {products.map((product) => (
                            <TableRow key={product.id}>
                            <TableCell className="font-medium">{product.name}</TableCell>
                            <TableCell className={cn(
                                "text-right font-bold",
                                product.stock <= 5 && "text-destructive",
                                product.stock > 5 && product.stock <= 10 && "text-yellow-600"
                            )}>
                                {product.stock}
                            </TableCell>
                            </TableRow>
                        ))}
                        </TableBody>
                    </Table>
                </CardContent>
                </Card>
            </div>
            </div>
        </div>
      <ComingSoonOverlay />
    </div>
  )
}
