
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
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, reauthenticateWithCredential, EmailAuthProvider } from "firebase/auth"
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
  adminPassword: z.string().min(6, { message: "Tu contraseña debe tener al menos 6 caracteres." }),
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
    defaultValues: { name: "", email: "", password: "", adminPassword: "", roleId: "" },
  })

  async function onSubmit(values: z.infer<typeof userFormSchema>) {
    if (!mainUser || !auth || !firestore || !mainUser.email) {
      toast({
        variant: 'destructive',
        title: 'Error de Sesión',
        description: 'No se puede completar la operación. Por favor, recarga la página.',
      });
      return;
    }

    const adminEmail = mainUser.email;
    const adminPassword = values.adminPassword; // Use the dedicated admin password field

    try {
      // 1. Create the new user. This will sign in the new user automatically.
      const newUserCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
      const newUserId = newUserCredential.user.uid;

      // 2. Re-authenticate as the admin user to regain permissions.
      // This is a more secure way to handle re-authentication.
      const credential = EmailAuthProvider.credential(adminEmail, adminPassword);
      await reauthenticateWithCredential(mainUser, credential);

      // 3. Now, with admin privileges restored, write the new user's document to Firestore.
      const userDocRef = doc(firestore, `barbershops/${mainUser.uid}/users`, newUserId);
      setDocumentNonBlocking(userDocRef, {
        name: values.name,
        email: values.email,
        roleId: values.roleId,
        ownerId: mainUser.uid,
      }, { merge: true });

      toast({
        title: 'Usuario Creado con Éxito',
        description: `${values.name} ha sido registrado.`,
      });
      form.reset();

    } catch (error: any) {
      console.error('Error creating user:', error);
      let description = 'No se pudo crear el usuario.';
      if (error.code === 'auth/email-already-in-use') {
        description = 'El correo electrónico que intentas usar ya está registrado.';
      } else if (error.code === 'auth/weak-password') {
        description = 'La contraseña del nuevo usuario es demasiado débil.';
      } else if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        description = 'Tu contraseña de administrador es incorrecta. No se pudo crear el usuario.';
      } else if (error.code === 'auth/requires-recent-login') {
        description = 'Tu sesión ha expirado. Por favor, inicia sesión de nuevo.';
      } else if (error.code === 'permission-denied') {
        description = 'No tienes permisos para realizar esta acción.';
      }

      toast({
        variant: 'destructive',
        title: 'Error al Crear Usuario',
        description: description,
      });

      // It's good practice to try and sign the admin back in if anything fails
      // after the new user was created, to avoid leaving the admin logged out.
      try {
        if (auth.currentUser?.email !== adminEmail) {
            await signInWithEmailAndPassword(auth, adminEmail, adminPassword);
        }
      } catch (reloginError) {
        console.error("Failed to re-login admin after error:", reloginError);
        toast({
            variant: 'destructive',
            title: 'Error de Sesión',
            description: 'Se produjo un error al restaurar tu sesión. Por favor, recarga la página.',
        });
      }
    }
  }


  const getRoleName = (roleId: string) => {
    return roles?.find(r => r.id === roleId)?.name || 'N/A'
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
                      <FormLabel>Nombre Completo del Empleado</FormLabel>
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
                      <FormLabel>Email del Empleado</FormLabel>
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
                      <FormLabel>Contraseña para el Empleado</FormLabel>
                      <FormControl>
                        <Input type="password" placeholder="••••••••" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="adminPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tu Contraseña de Administrador</FormLabel>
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
          </CardHeader>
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
