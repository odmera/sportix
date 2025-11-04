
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
  HandCoins,
  ClipboardCheck,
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
  HandCoins,
  ClipboardCheck,
};


export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const { toast } = useToast();
  
  const [user, setUser] = React.useState<any>(null)
  const [menuItems, setMenuItems] = React.useState<MenuItem[]>([])
  const [roleName, setRoleName] = React.useState<string | null>(null);
  const [userRole, setUserRole] = React.useState<'admin' | 'professional' | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);


  React.useEffect(() => {
    const fetchUserAndPermissions = async () => {
      setIsLoading(true);
      const { data: { user: authUser } } = await supabase.auth.getUser();
      
      if (authUser) {
        setUser(authUser);

        let finalPermissions: any[] = [];
        let isSuperAdmin = authUser.email === 'odmera77@hotmail.com';
        
        if (isSuperAdmin) {
            setUserRole('admin');
            setRoleName('Super Admin');
        }

        // Special case for Super Admin
        if (isSuperAdmin) {
          const { data, error } = await supabase.from('permissions').select('*').order('order', { ascending: true });
          if (error) {
            console.error("Error fetching all permissions for admin:", error);
            toast({ variant: "destructive", title: "Error", description: "No se pudieron cargar los permisos de administrador." });
          } else {
            finalPermissions = data;
          }
        } else {
          // Logic for regular users
          const { data: memberData, error: memberError } = await supabase
            .from('team_members')
            .select(`
              member_function,
              team_users (
                roles (
                  name,
                  id
                )
              )
            `)
            .eq('user_id', authUser.id)
            .single();

          if (memberError || !memberData) {
              console.error("Error fetching user's member data:", memberError);
              toast({ variant: "destructive", title: "Error de permisos", description: "No se encontró tu perfil de miembro. Contacta al administrador." });
              setIsLoading(false);
              return;
          }

          const roleInfo = memberData.team_users[0]?.roles;
          const memberFunction = memberData.member_function;
          
          if (!roleInfo?.id) {
              toast({ variant: "destructive", title: "Error de permisos", description: "No tienes un rol asignado. Contacta al administrador." });
              setIsLoading(false);
              return;
          }
          
          setRoleName(roleInfo.name);

          // Set userRole for conditional rendering based on member_function
          if (memberFunction === 'PERSONAL_ADMINISTRATIVO') {
              setUserRole('admin');
          } else if (memberFunction === 'PROFESIONAL_SERVICIOS') {
              setUserRole('professional');
          } else {
              setUserRole(null); // Or a default role
          }

          const { data: permissionData, error: permissionError } = await supabase.rpc('get_role_permissions', {
            p_role_id: roleInfo.id
          }); 

          if (permissionError) {
            console.error("Error fetching permissions:", permissionError);
            toast({ variant: "destructive", title: "Error", description: "No se pudieron cargar los permisos para tu rol." });
          } else {
            finalPermissions = permissionData;
          }
        }

        // Build the menu from the final permissions list
        let dynamicMenuItems = finalPermissions.map((p: any) => ({
            href: p.path,
            label: p.label,
            icon: iconMap[p.icon] || LayoutDashboard,
        }));
        
        // Manual addition for now
        const valeRequestItem = {
          href: '/dashboard/solicitar-vale',
          label: 'Solicitar Vale',
          icon: HandCoins,
        };
        const valeManageItem = {
          href: '/dashboard/gestionar-vales',
          label: 'Gestionar Vales',
          icon: ClipboardCheck,
        };

        const itemsWithVale = [...dynamicMenuItems];
        const settingsIndex = itemsWithVale.findIndex(item => item.href === '/dashboard/configuracion');
        
        // Insert vale items before settings, or at the end if settings not found
        if (settingsIndex !== -1) {
          itemsWithVale.splice(settingsIndex, 0, valeRequestItem, valeManageItem);
        } else {
          itemsWithVale.push(valeRequestItem, valeManageItem);
        }
        
        setMenuItems(itemsWithVale);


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
  
  // Clone children and pass userRole as a prop
  const childrenWithProps = React.Children.map(children, child => {
    if (React.isValidElement(child)) {
      // Check if the child is the DashboardPage specifically to pass props
      // This is a bit of a hack, a more robust solution would use React Context
      // if (child.type.name === 'DashboardPage') {
        return React.cloneElement(child, { userRole } as any);
      // }
    }
    return child;
  });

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
            {menuItems.find((item) => pathname.startsWith(item.href))?.label}
          </h1>
        </header>
        <main className="flex-1 p-4 sm:p-6">{childrenWithProps}</main>
      </SidebarInset>
    </SidebarProvider>
  )
}

