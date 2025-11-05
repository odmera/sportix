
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
import { UserSessionProvider, useUserSession } from '@/contexts/user-role-context'


interface MenuItem {
  href: string;
  label: string;
  icon: React.ElementType;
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


function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const { toast } = useToast();
  
  const [user, setUser] = React.useState<any>(null)
  const [menuItems, setMenuItems] = React.useState<MenuItem[]>([])
  const [roleName, setRoleName] = React.useState<string | null>(null);
  const { setUserRole, setEstablishmentId: setGlobalEstablishmentId, setAccentColor } = useUserSession();
  const [isLoading, setIsLoading] = React.useState(true);
  const [establishmentName, setEstablishmentName] = React.useState('Lixpres');
  const [establishmentLogo, setEstablishmentLogo] = React.useState<string | null>(null);


   React.useEffect(() => {
    const fetchUserAndPermissions = async () => {
      setIsLoading(true);
      const { data: { user: authUser } } = await supabase.auth.getUser();

      if (!authUser) {
        router.push('/');
        return;
      }
      setUser(authUser);
      
      let finalEstablishmentId: string | null = null;
      let finalRole: 'admin' | 'professional' | null = null;
      let finalMenuItems: MenuItem[] = [];

      const fetchPermissionsAndDetails = async (establishmentId: string, roleId: string | null) => {
        setGlobalEstablishmentId(establishmentId);
        
        // Fetch establishment details
        const { data: establishmentData, error: establishmentError } = await supabase
            .from('establishments')
            .select('name, logo_url, accent_color')
            .eq('id', establishmentId)
            .single();

        if (establishmentData) {
            setEstablishmentName(establishmentData.name);
            setEstablishmentLogo(establishmentData.logo_url);
            if (establishmentData.accent_color) {
                setAccentColor(establishmentData.accent_color);
                document.documentElement.style.setProperty('--accent', establishmentData.accent_color);
            }
        } else {
            console.error("Error fetching establishment details:", establishmentError);
        }

        if (roleId) {
             const { data: roleInfo, error: roleError } = await supabase
                .from('roles')
                .select('name')
                .eq('id', roleId)
                .single();
            if(roleInfo) setRoleName(roleInfo.name);

            const { data: permissionData, error: permissionError } = await supabase.rpc('get_role_permissions', {
                p_role_id: roleId
            });

             if (permissionError) {
                console.error("Error fetching permissions for role:", permissionError);
                finalRole = null;
            } else {
                finalMenuItems = permissionData.map((p: any) => ({
                    href: p.path,
                    label: p.label,
                    icon: iconMap[p.icon] || LayoutDashboard,
                }));
                const isAdmin = permissionData.some(p => p.path === '/dashboard/profesionales');
                finalRole = isAdmin ? 'admin' : 'professional';
            }
        }
        setMenuItems(finalMenuItems);
        return finalMenuItems;
      }

      // Special handling for Super Admin
      if (authUser.email === 'odmera77@hotmail.com') {
         setRoleName('Super Admin');
         finalRole = 'admin';
         
         const { data: allPerms, error: allPermsError } = await supabase.from('permissions').select('*').order('order', { ascending: true });
         if (allPermsError) {
            console.error("Error fetching all permissions for admin:", allPermsError);
         } else {
            finalMenuItems = allPerms.map((p: any) => ({
                href: p.path,
                label: p.label,
                icon: iconMap[p.icon] || LayoutDashboard,
            }));
            setMenuItems(finalMenuItems);
         }
        
        // Super admin needs an establishment context. Fetch the first one as a default.
        const { data: firstEstablishment, error: establishmentError } = await supabase
            .from('establishments')
            .select('id')
            .limit(1)
            .single();
        
        if (firstEstablishment) {
            finalEstablishmentId = firstEstablishment.id;
            await fetchPermissionsAndDetails(finalEstablishmentId, null); // Role ID is null for super admin in this context
        } else {
            console.error("Super Admin has no establishment to associate with:", establishmentError);
        }

      } else {
        // Handling for regular users
        const { data: teamUserData, error: teamUserError } = await supabase
            .from('team_users')
            .select('establishment_id, role_id')
            .eq('id', authUser.id)
            .single();
        
        if (teamUserError || !teamUserData) {
          console.error("Error fetching user's role/establishment data:", teamUserError);
          toast({ variant: 'destructive', title: 'Error de Acceso', description: 'No se pudo verificar tu rol. Contacta al administrador.' });
        } else {
          finalEstablishmentId = teamUserData.establishment_id;
          finalMenuItems = await fetchPermissionsAndDetails(finalEstablishmentId, teamUserData.role_id);
        }
      }

      setUserRole(finalRole);
      setIsLoading(false);
    };
    
    fetchUserAndPermissions();
  }, [router, supabase, toast, setUserRole, setGlobalEstablishmentId, setAccentColor]);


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
    return null;
  }

  const activeMenuItem = [...menuItems].reverse().find((item) => pathname.startsWith(item.href));

  return (
    <SidebarProvider>
      <Sidebar
        variant="sidebar"
        collapsible="icon"
        className="border-r border-border/50 shadow-sm"
      >
        <SidebarHeader className="p-4">
          <div className="flex items-center gap-3">
             <Avatar className="h-14 w-14">
                <AvatarImage src={establishmentLogo || undefined} alt={establishmentName} />
                <AvatarFallback>
                    {establishmentName?.split(' ').map(n => n[0]).join('').substring(0, 2) || <Logo className="h-8 w-8" />}
                </AvatarFallback>
            </Avatar>
            <span className="text-lg font-semibold font-headline truncate">{establishmentName}</span>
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
            {activeMenuItem?.label}
          </h1>
        </header>
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  )
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <UserSessionProvider>
      <DashboardLayoutContent>{children}</DashboardLayoutContent>
    </UserSessionProvider>
  )
}
