
"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import {
  useCollection,
  useFirestore,
  useUser,
  useMemoFirebase,
  useAuth,
  setDocumentNonBlocking
} from "@/firebase"
import { collection, doc } from "firebase/firestore"
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth"
import { useToast } from "@/hooks/use-toast"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

const userFormSchema = z.object({
  name: z.string().min(2, { message: "El nombre debe tener al menos 2 caracteres." }),
  email: z.string().email({ message: "Por favor, introduce un email válido." }),
  password: z.string().min(6, { message: "La contraseña debe tener al menos 6 caracteres." }),
  roleId: z.string({ required_error: "Por favor, selecciona un rol." }),
})

export default function UsuariosPage() {
  const { toast } = useToast()
  const firestore = useFirestore()
  const auth = useAuth()
  const { user: mainUser } = useUser()

  const rolesCollection = useMemoFirebase(() => 
    mainUser ? collection(firestore, `barbershops/${mainUser.uid}/roles`) : null, 
    [mainUser, firestore]
  )
  const { data: roles } = useCollection(rolesCollection)

  const usersCollection = useMemoFirebase(() => 
    mainUser ? collection(firestore, `barbershops/${mainUser.uid}/users`) : null,
    [mainUser, firestore]
  )
  const { data: users, isLoading } = useCollection(usersCollection)

  const form = useForm<z.infer<typeof userFormSchema>>({
    resolver: zodResolver(userFormSchema),
    defaultValues: { name: "", email: "", password: "", roleId: "" },
  })

  async function onSubmit(values: z.infer<typeof userFormSchema>) {
    if (!mainUser || !auth || !firestore || !mainUser.email) {
      toast({
        variant: "destructive",
        title: "Error de Sesión",
        description: "No se puede completar la operación. Por favor, recarga la página.",
      });
      return;
    }
  
    // Store the current admin credentials.
    // This is insecure and only for demonstration purposes.
    const adminEmail = mainUser.email;
    const adminPassword = "password"; 
    let newUserCredential;
  
    try {
      // 1. Create the new user in Firebase Auth.
      newUserCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
      
      // 2. Save the new user's profile in Firestore.
      const userDocRef = doc(firestore, `barbershops/${mainUser.uid}/users`, newUserCredential.user.uid);
      setDocumentNonBlocking(userDocRef, {
        name: values.name,
        email: values.email,
        roleId: values.roleId,
        ownerId: mainUser.uid,
      }, { merge: true });
  
      toast({
        title: "Usuario Creado con Éxito",
        description: `${values.name} ha sido registrado. Restaurando tu sesión...`,
      });
      form.reset();
  
    } catch (error: any) {
      console.error("Error creating user:", error);
      if (error.code === 'auth/email-already-in-use') {
        toast({
          variant: "destructive",
          title: "Error: Email en uso",
          description: "El correo electrónico que intentas usar ya está registrado.",
        });
      } else {
        toast({
          variant: "destructive",
          title: "Error al crear usuario",
          description: error.message || 'No se pudo crear el usuario en Firebase Auth.',
        });
      }
    } finally {
      // 3. Re-login as the administrator if a new user was created.
      // This is necessary because createUserWithEmailAndPassword automatically signs in the new user.
      if (newUserCredential && auth.currentUser?.email !== adminEmail) {
        try {
          await signInWithEmailAndPassword(auth, adminEmail, adminPassword);
        } catch (reloginError) {
          console.error("Critical Error: Failed to re-login as admin:", reloginError);
          toast({
            variant: "destructive",
            title: "Error Crítico de Sesión",
            description: "No se pudo restaurar tu sesión de administrador. Por favor, inicia sesión de nuevo.",
          });
        }
      }
    }
  }

  const getRoleName = (roleId: string) => {
    return roles?.find(r => r.id === roleId)?.name || 'N/A';
  }

  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="md:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Registrar Nuevo Usuario</CardTitle>
            <CardDescription>
              Crea una cuenta para un nuevo empleado.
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
                      <FormLabel>Nombre Completo</FormLabel>
                      <FormControl>
                        <Input placeholder="Ej: Juan Pérez" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="juan.perez@email.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contraseña</FormLabel>
                      <FormControl>
                        <Input type="password" placeholder="••••••••" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="roleId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Rol</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecciona un rol" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {roles?.map(role => (
                            <SelectItem key={role.id} value={role.id}>
                              {role.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full">Registrar Usuario</Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
      <div className="md:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Lista de Usuarios</CardTitle>
            <CardDescription>
              Gestiona los empleados con acceso al sistema.
            </CardDescription>
          </Header>
          <CardContent>
             {isLoading && <p>Cargando usuarios...</p>}
             {users && users.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nombre</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Rol</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="flex items-center gap-2">
                            <Avatar className="h-8 w-8">
                                <AvatarImage src={`https://picsum.photos/seed/${user.id}/40/40`} alt={user.name} data-ai-hint="person face" />
                                <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                           {user.name}
                        </TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>{getRoleName(user.roleId)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="flex flex-col items-center justify-center gap-4 text-center text-muted-foreground p-8 border-2 border-dashed rounded-lg">
                    <p>No has registrado ningún usuario todavía.</p>
                </div>
             )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
