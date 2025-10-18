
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
  Store,
  UserPlus,
  Icon,
} from 'lucide-react'

import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarProvider,
  SidebarTrigger,
  SidebarFooter,
  SidebarInset,
} from '@/components/ui/sidebar'
import { Logo } from '@/components/icons'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/hooks/use-toast'


interface MenuItem {
  href: string;
  label: string;
  icon: React.ElementType;
  adminOnly?: boolean;
}

const iconMap: { [key: string]: React.ElementType } = {
  LayoutDashboard,
  Calendar,
  Users,
  Scissors,
  Banknote,
  Boxes,
  UserPlus,
  Store,
  Settings,
};


export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const { toast } = useToast();
  
  const [user, setUser] = React.useState<any>(null)
  const [menuItems, setMenuItems] = React.useState<MenuItem[]>([])
  const [roleName, setRoleName] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);


  React.useEffect(() => {
    const fetchUserAndPermissions = async () => {
      setIsLoading(true);
      const { data: { user: authUser } } = await supabase.auth.getUser();
      
      if (authUser) {
        setUser(authUser);

        // Special override for Super Admin
        if (authUser.email === 'odmera77@hotmail.com') {
             setRoleName("Super Admin");
             const { data: allPermissions, error } = await supabase.from('permissions').select('*');
             if (error) {
                 console.error("Error fetching all permissions for admin:", error);
                 setMenuItems([]);
             } else {
                 const adminMenu = allPermissions.map((p: any) => ({
                     href: p.path,
                     label: p.label,
                     icon: iconMap[p.icon] || LayoutDashboard,
                 }));
                 // Ensure negocios is included if it exists
                 if (!adminMenu.some(item => item.href === '/dashboard/negocios')) {
                     adminMenu.push({
                         href: '/dashboard/negocios',
                         label: 'Negocios',
                         icon: Store,
                     });
                 }
                 setMenuItems(adminMenu);
             }
             setIsLoading(false);
             return;
        }

        // 1. Fetch user's role_id and role_name
        const { data: roleData, error: roleError } = await supabase.rpc('get_user_role', {
          p_user_id: authUser.id
        }).single();

        if (roleError || !roleData) {
          console.error("Error fetching user role:", roleError);
          toast({ variant: "destructive", title: "Error de permisos", description: "No tienes un rol asignado. Contacta al administrador." });
          setIsLoading(false);
          // Optional: log out user if they have no role
          // await supabase.auth.signOut();
          // router.push('/');
          return;
        }

        if (roleData) {
            setRoleName(roleData.role_name);

            // 2. Fetch permissions for that role_id
            const { data: permissionsData, error: permissionsError } = await supabase.rpc('get_role_permissions', {
                p_role_id: roleData.role_id
            });

            if (permissionsError) {
                console.error("Error fetching permissions:", permissionsError);
                 toast({ variant: "destructive", title: "Error", description: "No se pudieron cargar los permisos para tu rol." });
            } else {
                const dynamicMenuItems = permissionsData.map((p: any) => ({
                    href: p.path,
                    label: p.label,
                    icon: iconMap[p.icon] || LayoutDashboard,
                }));
                setMenuItems(dynamicMenuItems);
            }
        }

      } else {
        router.push('/');
      }
      setIsLoading(false);
    };

    fetchUserAndPermissions();
  }, [router, supabase, toast]);


  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/')
  }
  
  if (isLoading) {
    return (
        <div className="flex h-screen w-full items-center justify-center">
            <p>Cargando tu espacio de trabajo...</p>
        </div>
    )
  }
  
  if (!user) {
    // This can happen briefly while redirecting.
    return null;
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
                <AvatarImage src={user.photoURL || undefined} alt={user.displayName || "Admin"} data-ai-hint="person face" />
                <AvatarFallback>{user.email?.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col">
                <span className="text-sm font-medium">{user.displayName || user.email}</span>
                <span className="text-xs text-muted-foreground">{roleName || 'Usuario'}</span>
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
            {menuItems.find((item) => pathname === item.href)?.label}
          </h1>
        </header>
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  )
}
