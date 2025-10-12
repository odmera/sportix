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
import { useAuth, useUser, useFirestore, useDoc, useCollection, useMemoFirebase } from '@/firebase'
import { signOut } from 'firebase/auth'
import { doc, collection, query, where, getDocs } from 'firebase/firestore'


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

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, isUserLoading } = useUser()
  const auth = useAuth()
  const firestore = useFirestore()

  const [userData, setUserData] = React.useState<UserData | null>(null);
  const [isUserDataLoading, setIsUserDataLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchUserData = async () => {
      if (!user || !firestore) return;

      setIsUserDataLoading(true);
      // First, check if the user is an owner by looking for their document in the root.
      const ownerDocRef = doc(firestore, 'barbershops', user.uid);
      const ownerDocSnap = await getDocs(query(collection(firestore, `barbershops/${user.uid}/users`), where("email", "==", user.email)));

      if (!ownerDocSnap.empty) {
        // This user is the owner, or at least has a user document under their own barbershop
        const userDoc = ownerDocSnap.docs[0];
        setUserData({ ownerId: user.uid, roleId: userDoc.data().roleId });
      } else {
        // If not found, they might be an employee. We need to query all barbershops.
        const barbershopsCollection = collection(firestore, 'barbershops');
        const barbershopsSnapshot = await getDocs(barbershopsCollection);
        
        let found = false;
        for (const barbershopDoc of barbershopsSnapshot.docs) {
          const ownerId = barbershopDoc.id;
          const usersCollectionRef = collection(firestore, `barbershops/${ownerId}/users`);
          const userQuery = query(usersCollectionRef, where("email", "==", user.email));
          const userSnapshot = await getDocs(userQuery);

          if (!userSnapshot.empty) {
            const employeeData = userSnapshot.docs[0].data();
            setUserData({ ownerId, roleId: employeeData.roleId });
            found = true;
            break;
          }
        }
        if (!found) {
            // Special case for the original owner who might not have a /users document for themselves
            const directOwnerRef = doc(firestore, 'barbershops', user.uid);
            // This is a simplification. Assuming owner has all roles.
            // A better structure would be to always have a user doc for the owner too.
            setUserData({ ownerId: user.uid, roleId: 'owner' }); // pseudo-role
        }
      }
      setIsUserDataLoading(false);
    };

    fetchUserData();
  }, [user, firestore]);

  const ownerId = userData?.ownerId;
  const roleId = userData?.roleId;

  const roleDocRef = useMemoFirebase(() => {
    if (!ownerId || !roleId || roleId === 'owner') return null;
    return doc(firestore, `barbershops/${ownerId}/roles`, roleId)
  }, [ownerId, roleId, firestore])
  const { data: roleData, isLoading: isRoleLoading } = useDoc<{ permissions: string[] }>(roleDocRef)

  const handleLogout = async () => {
    await signOut(auth)
    router.push('/')
  }
  
  const menuItems = React.useMemo(() => {
    // Owner sees everything
    if (roleId === 'owner') {
       return allMenuItems;
    }
    // If we have role data, filter the menu
    if (roleData?.permissions) {
      // Always allow the dashboard summary page
      const allowedHrefs = new Set(['/dashboard', ...roleData.permissions]);
      return allMenuItems.filter(item => allowedHrefs.has(item.href));
    }
    // Fallback while loading permissions, show nothing or just dashboard
    return [allMenuItems[0]];
  }, [roleId, roleData]);


  React.useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/')
    }
  }, [user, isUserLoading, router])


  if (isUserLoading || isUserDataLoading || (roleId !== 'owner' && isRoleLoading)) {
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
                <span className="text-xs text-muted-foreground">{roleData?.name || (roleId === 'owner' ? 'Propietario' : 'Usuario')}</span>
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
            {allMenuItems.find((item) => pathname.startsWith(item.href))?.label}
          </h1>
        </header>
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  )
}
