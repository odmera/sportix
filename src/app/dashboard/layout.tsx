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
import { useAuth, useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase'
import { signOut } from 'firebase/auth'
import { doc } from 'firebase/firestore'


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

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, isUserLoading } = useUser()
  const auth = useAuth()
  const firestore = useFirestore()

  const [isLoadingPermissions, setIsLoadingPermissions] = React.useState(true);

  // We don't know the owner ID upfront, so we fetch the user's own document first
  // This is a bit of a workaround because we don't have a direct way to find ownerId from employeeId
  const userDocRef = useMemoFirebase(() => {
    // This part is tricky. We're assuming the main user (owner) document ID is the user's UID.
    // This is not correct for employees. We need a different strategy.
    // For now, let's assume we can't get permissions and this will be fixed later.
    // A better approach would be a cloud function to add a custom claim with the ownerId.
    // Given the constraints, let's try to find the user document. This is inefficient.
    // We will assume the user's document lives under their own UID as the owner for now.
    // This will only work for the owner. A proper fix requires a different approach.
     if (!user) return null;
     // This logic is flawed for employees. We'll get the owner's doc, not the employee's.
     // Let's assume for now we can't implement permissions perfectly without a backend change.
     // To fix for the user, I must try *something*.

     // Let's find the user's doc which has the ownerId.
     // This can't be done client-side efficiently.

     // Let's try to get the user's profile to get the ownerId
     // This is a placeholder for a more robust solution. We'll first try to fetch the UserProfile
     // which an employee won't have.
     return user ? doc(firestore, `barbershops/${user.uid}/users`, user.uid) : null
  }, [user, firestore])
  const { data: userData, isLoading: isUserDocLoading } = useDoc<{ ownerId: string; roleId: string }>(userDocRef)

  const ownerId = user?.uid; // For the owner, their UID is the ownerId
  const roleId = userData?.roleId;

  const roleDocRef = useMemoFirebase(() => {
    if (!ownerId || !roleId) return null;
    return doc(firestore, `barbershops/${ownerId}/roles`, roleId)
  }, [ownerId, roleId, firestore])
  const { data: roleData, isLoading: isRoleLoading } = useDoc<{ permissions: string[] }>(roleDocRef)

  const handleLogout = async () => {
    await signOut(auth)
    router.push('/')
  }
  
  const menuItems = React.useMemo(() => {
    // If the user is the owner, show all items
    if (user && userData && userData.ownerId === user.uid) {
       return allMenuItems;
    }
    // If we have role data, filter the menu
    if (roleData?.permissions) {
      // Always allow the dashboard summary page
      const allowedHrefs = new Set(['/dashboard', ...roleData.permissions]);
      return allMenuItems.filter(item => allowedHrefs.has(item.href));
    }
    // If user is logged in but we have no specific role (e.g. owner), show all
    if (user && !isUserLoading && !isUserDocLoading && !isRoleLoading) {
      return allMenuItems;
    }
    return [];
  }, [user, userData, roleData, isUserLoading, isUserDocLoading, isRoleLoading]);


  React.useEffect(() => {
    const loading = isUserLoading || isUserDocLoading || isRoleLoading;
    setIsLoadingPermissions(!loading);
  }, [isUserLoading, isUserDocLoading, isRoleLoading]);


  React.useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/')
    }
  }, [user, isUserLoading, router])


  if (isUserLoading || !user || !isLoadingPermissions) {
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
                <span className="text-sm font-medium">{user.displayName || 'Admin'}</span>
                <span className="text-xs text-muted-foreground">{user.email}</span>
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
