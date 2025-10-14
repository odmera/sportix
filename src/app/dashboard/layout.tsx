
"use client"

import * as React from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Boxes,
  Banknote,
  Calendar,
  LayoutDashboard,
  LogOut,
  Scissors,
  Settings,
  Users,
  Building,
} from 'lucide-react'

import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarProvider,
  SidebarTrigger,
  SidebarFooter,
} from '@/components/ui/sidebar'
import { Logo } from '@/components/icons'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useAuth, useUser, useFirestore, errorEmitter, FirestorePermissionError } from '@/firebase'
import { signOut } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'


const allMenuItems = [
  { href: '/dashboard', label: 'Resumen', icon: LayoutDashboard },
  { href: '/dashboard/agenda', label: 'Agenda', icon: Calendar },
  { href: '/dashboard/barberos', label: 'Barberos', icon: Users },
  { href: '/dashboard/servicios', label: 'Servicios', icon: Scissors },
  { href: '/dashboard/caja', label: 'Caja', icon: Banknote },
  { href: '/dashboard/inventario', label: 'Inventario', icon: Boxes },
  { href: '/dashboard/usuarios', label: 'Usuarios', icon: Building },
  { href: '/dashboard/configuracion', label: 'Configuración', icon: Settings },
]

interface UserData {
  ownerId: string;
  roleId: string;
}

interface RoleData {
    permissions: string[];
    name: string;
}


export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, isUserLoading } = useUser()
  const auth = useAuth()
  const firestore = useFirestore()

  const [userData, setUserData] = React.useState<UserData | null>(null);
  const [roleData, setRoleData] = React.useState<RoleData | null>(null);
  const [isDataLoading, setIsDataLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchUserDataAndRole = async () => {
        if (!user || !firestore) return;
        setIsDataLoading(true);
    
        try {
            // Step 1: Check if the user is an employee by looking in the global /users collection.
            const userLookupDocRef = doc(firestore, 'users', user.uid);
            const userLookupSnap = await getDoc(userLookupDocRef);
    
            if (userLookupSnap.exists()) {
                // User is an employee.
                const lookupData = userLookupSnap.data();
                const ownerId = lookupData.ownerId;
    
                // Now get the employee's specific data from the barbershop's subcollection.
                const employeeDocRef = doc(firestore, `barbershops/${ownerId}/users`, user.uid);
                const employeeDocSnap = await getDoc(employeeDocRef);
    
                if (employeeDocSnap.exists()) {
                    const roleId = employeeDocSnap.data().roleId;
                    setUserData({ ownerId, roleId });
    
                    // Finally, get the role's permissions.
                    const roleDocRef = doc(firestore, `barbershops/${ownerId}/roles`, roleId);
                    const roleDocSnap = await getDoc(roleDocRef);
    
                    if (roleDocSnap.exists()) {
                        setRoleData(roleDocSnap.data() as RoleData);
                    } else {
                        console.error(`Role document ${roleId} not found for owner ${ownerId}`);
                        setRoleData({ permissions: [], name: 'Rol no encontrado' });
                    }
                } else {
                    throw new Error(`Employee record not found in barbershop ${ownerId} for user ${user.uid}`);
                }
            } else {
                // Step 2: If user is not in the global lookup, they must be an owner.
                setUserData({ ownerId: user.uid, roleId: 'owner' });
                // Owners have all permissions by default.
                setRoleData({ permissions: allMenuItems.map(item => item.href), name: 'Propietario' });
            }
        } catch (e: any) {
            // This catch block will now only handle actual permission errors,
            // not expected "not found" cases.
            console.error("An unexpected error occurred while fetching user data:", e);
            const permError = new FirestorePermissionError({
                path: e.path || 'unknown path during role fetch',
                operation: 'get',
            });
            errorEmitter.emit('permission-error', permError);
            setRoleData({ permissions: [], name: 'Error de Permisos' });
        } finally {
            setIsDataLoading(false);
        }
    };
    
    fetchUserDataAndRole();
}, [user, firestore]);


  const handleLogout = async () => {
    if (!auth) return;
    await signOut(auth)
    router.push('/')
  }
  
  const menuItems = React.useMemo(() => {
    if (!roleData) return [];
    // Always include the dashboard for any logged-in user
    const allowedHrefs = new Set(['/dashboard', ...roleData.permissions]);
    return allMenuItems.filter(item => allowedHrefs.has(item.href));
  }, [roleData]);


  React.useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/')
    }
  }, [user, isUserLoading, router])


  if (isUserLoading || isDataLoading || !user) {
    return (
        <div className="flex h-screen w-full items-center justify-center">
            <p>Cargando...</p>
        </div>
    )
  }

  return (
    <SidebarProvider>
      <Sidebar
        variant="sidebar"
        collapsible="icon"
        className="border-r border-border/50 shadow-sm"
      >
        <SidebarHeader className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Logo className="h-6 w-6" />
            </div>
            <span className="text-lg font-semibold font-headline">Barbería Suite</span>
          </div>
        </SidebarHeader>

        <SidebarContent className="p-2">
          <SidebarMenu>
            {menuItems.map((item) => (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === item.href}
                  tooltip={item.label}
                >
                  <Link href={item.href}>
                    <item.icon />
                    <span>{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter className="p-4">
          <div className="flex items-center gap-3">
            <Avatar>
                <AvatarImage src={user.photoURL || `https://picsum.photos/seed/${user.uid}/40/40`} alt={user.displayName || "Admin"} data-ai-hint="person face" />
                <AvatarFallback>{user.email?.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col">
                <span className="text-sm font-medium">{user.displayName || user.email}</span>
                <span className="text-xs text-muted-foreground">{roleData?.name || 'Usuario'}</span>
            </div>
             <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" className="ml-auto" onClick={handleLogout}>
                      <LogOut className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Cerrar Sesión</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-background/80 px-4 backdrop-blur-sm sm:h-16 sm:px-6">
          <SidebarTrigger className="md:hidden" />
          <h1 className="text-xl font-semibold font-headline">
            {allMenuItems.find((item) => pathname === item.href)?.label}
          </h1>
        </header>
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  )
}
    