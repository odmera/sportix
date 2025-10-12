"use client"

import { useState } from 'react'
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { cn } from "@/lib/utils"

import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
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

const productFormSchema = z.object({
  name: z.string().min(3, {
    message: "El nombre del producto debe tener al menos 3 caracteres.",
  }),
  stock: z.coerce.number().int().min(0, {
    message: "El stock no puede ser negativo.",
  }),
})

type Product = z.infer<typeof productFormSchema> & { id: string }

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

  const form = useForm<z.infer<typeof productFormSchema>>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: "",
      stock: 0,
    },
  })

  function onSubmit(values: z.infer<typeof productFormSchema>) {
    const newProduct = { ...values, id: crypto.randomUUID() }
    setProducts(prev => [newProduct, ...prev])
    toast({
      title: "Producto Añadido",
      description: `El producto "${values.name}" ha sido agregado al inventario.`,
    })
    form.reset()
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
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre del Producto</FormLabel>
                      <FormControl>
                        <Input placeholder="Ej: Cera de Cabello" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="stock"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cantidad en Stock</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="0" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full">Añadir a Inventario</Button>
              </form>
            </Form>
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
  )
}
