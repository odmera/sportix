
"use client"

import { useState, useEffect, useRef } from 'react'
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
import { createClient } from '@/lib/supabase/client'
import { useUserSession } from '@/contexts/user-role-context'
import { Skeleton } from '@/components/ui/skeleton'

interface Product {
  id: string;
  name: string;
  stock: number;
  low_stock_threshold: number;
}

export default function InventarioPage() {
  const { toast } = useToast()
  const supabase = createClient()
  const { establishmentId } = useUserSession()
  const formRef = useRef<HTMLFormElement>(null)

  const [products, setProducts] = useState<Product[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    const fetchProducts = async () => {
      if (!establishmentId) {
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('establishment_id', establishmentId)
        .order('name', { ascending: true });

      if (error) {
        toast({ variant: 'destructive', title: 'Error', description: 'No se pudieron cargar los productos.' });
      } else {
        setProducts(data as Product[]);
      }
      setIsLoading(false);
    };

    if (establishmentId) {
      fetchProducts();
    }
  }, [establishmentId, supabase, toast]);


  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!establishmentId) {
      toast({ variant: "destructive", title: "Error", description: "ID de establecimiento no encontrado." });
      return;
    }
    setIsSubmitting(true);
    const formData = new FormData(event.currentTarget);
    const name = formData.get('name') as string;
    const stock = parseInt(formData.get('stock') as string, 10);
    const low_stock_threshold = parseInt(formData.get('low_stock_threshold') as string, 10) || 5;

    const { data: newProduct, error } = await supabase
      .from('products')
      .insert({
        name,
        stock,
        low_stock_threshold,
        establishment_id: establishmentId,
      })
      .select()
      .single();

    if (error) {
      toast({ variant: "destructive", title: "Error al añadir producto", description: error.message });
    } else {
      toast({
        title: "Producto Añadido",
        description: `El producto "${name}" ha sido agregado al inventario.`,
      });
      setProducts(prev => [...prev, newProduct as Product].sort((a, b) => a.name.localeCompare(b.name)));
      formRef.current?.reset();
    }
    setIsSubmitting(false);
  }

  return (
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
                <form ref={formRef} onSubmit={onSubmit} className="space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="name">Nombre del Producto</Label>
                        <Input id="name" name="name" placeholder="Ej: Cera de Cabello" required disabled={isSubmitting} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="stock">Cantidad Inicial</Label>
                            <Input id="stock" name="stock" type="number" placeholder="0" required disabled={isSubmitting} />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="low_stock_threshold">Alerta Stock Bajo</Label>
                            <Input id="low_stock_threshold" name="low_stock_threshold" type="number" placeholder="5" disabled={isSubmitting} />
                        </div>
                    </div>
                    <Button type="submit" className="w-full" disabled={isSubmitting || isLoading}>
                      {isSubmitting ? 'Añadiendo...' : 'Añadir a Inventario'}
                    </Button>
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
                {isLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : products.length > 0 ? (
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
                                product.stock <= product.low_stock_threshold && "text-destructive",
                                product.stock > product.low_stock_threshold && product.stock <= product.low_stock_threshold + 5 && "text-yellow-600"
                            )}>
                                {product.stock}
                            </TableCell>
                            </TableRow>
                        ))}
                        </TableBody>
                    </Table>
                ) : (
                    <div className="flex flex-col items-center justify-center gap-4 text-center text-muted-foreground p-8 border-2 border-dashed rounded-lg">
                        <p>No hay productos en el inventario. Añade uno para empezar.</p>
                    </div>
                )}
            </CardContent>
            </Card>
        </div>
      </div>
  )
}
