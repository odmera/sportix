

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
import { UserRoleProvider, useUserRole } from '@/contexts/user-role-context'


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
  const { setUserRole } = useUserRole();
  const [isLoading, setIsLoading] = React.useState(true);
  const [establishmentName, setEstablishmentName] = React.useState('Barbería Suite');
  const [establishmentLogo, setEstablishmentLogo] = React.useState<string | null>(null);


  React.useEffect(() => {
    const fetchUserAndPermissions = async () => {
      setIsLoading(true);
      const { data: { user: authUser } } = await supabase.auth.getUser();
      
      if (!authUser) {
        router.push('/');
        setIsLoading(false);
        return;
      }
      
      setUser(authUser);

      let finalPermissions: any[] = [];
      let finalRole: 'admin' | 'professional' | null = null;
      let finalRoleName: string = 'Usuario';
      
      const isSuperAdmin = authUser.email === 'odmera77@hotmail.com';

      if (isSuperAdmin) {
        finalRole = 'admin';
        finalRoleName = 'Super Admin';
        const { data, error } = await supabase.from('permissions').select('*').order('order', { ascending: true });
        if (error) {
          console.error("Error fetching all permissions for admin:", error);
        } else {
          finalPermissions = data;
        }
      } else {
        const { data: teamUserData, error: teamUserError } = await supabase
          .from('team_users')
          .select('role_id, establishment_id')
          .eq('id', authUser.id)
          .single();

        if (teamUserError || !teamUserData) {
          console.error("Error fetching user's role/establishment data:", teamUserError);
          finalRole = null; 
        } else {
            const { role_id, establishment_id } = teamUserData;
            
            const { data: establishmentData, error: establishmentError } = await supabase
                .from('establishments')
                .select('name, logo_url')
                .eq('id', establishment_id)
                .single();

            if (establishmentData) {
                setEstablishmentName(establishmentData.name);
                setEstablishmentLogo(establishmentData.logo_url);
            }

            if (role_id) {
                const { data: roleInfo, error: roleError } = await supabase
                    .from('roles')
                    .select('name')
                    .eq('id', role_id)
                    .single();
                if(roleInfo) finalRoleName = roleInfo.name;

                const { data: permissionData, error: permissionError } = await supabase.rpc('get_role_permissions', {
                    p_role_id: role_id
                });

                if (permissionError) {
                    console.error("Error fetching permissions for role:", permissionError);
                } else {
                    finalPermissions = permissionData;
                    const isAdmin = finalPermissions.some(p => p.path === '/dashboard/profesionales');
                    finalRole = isAdmin ? 'admin' : 'professional';
                }
            } else {
                finalRole = null;
            }
        }
      }
      
      setUserRole(finalRole);
      setRoleName(finalRoleName);

      let dynamicMenuItems = finalPermissions.map((p: any) => ({
          href: p.path,
          label: p.label,
          icon: iconMap[p.icon] || LayoutDashboard,
      }));
      
      setMenuItems(dynamicMenuItems);

      setIsLoading(false);
    };

    fetchUserAndPermissions();
  }, [router, supabase, setUserRole]);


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

  return (
    <SidebarProvider>
      <Sidebar
        variant="sidebar"
        collapsible="icon"
        className="border-r border-border/50 shadow-sm"
      >
        <SidebarHeader className="p-4">
          <div className="flex items-center gap-3">
             <Avatar className="h-10 w-10">
                <AvatarImage src={establishmentLogo || undefined} alt={establishmentName} />
                <AvatarFallback>
                    {establishmentName?.split(' ').map(n => n[0]).join('').substring(0, 2) || <Logo className="h-6 w-6" />}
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
            {menuItems.find((item) => pathname.startsWith(item.href))?.label}
          </h1>
        </header>
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  )
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <UserRoleProvider>
      <DashboardLayoutContent>{children}</DashboardLayoutContent>
    </UserRoleProvider>
  )
}
