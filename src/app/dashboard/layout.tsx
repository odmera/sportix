
"use client"

import * as React from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  LogOut,
  Settings,
  Users,
  Calendar,
  ClipboardCheck,
  Shield,
  MapPin,
  Trophy,
  Sword,
  BarChart3,
  CircleHelp,
  WalletCards,
  UserCircle,
  LucideIcon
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
  SidebarGroup,
  SidebarGroupLabel,
} from '@/components/ui/sidebar'
import { Logo } from '@/components/icons'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { createClient } from '@/lib/supabase/client'
import { UserSessionProvider, useUserSession } from '@/contexts/user-role-context'
import { SUPER_ADMIN_EMAIL } from '@/lib/config'
import { useToast } from '@/hooks/use-toast'

interface MenuItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const iconMap: Record<string, LucideIcon> = {
  'LayoutDashboard': LayoutDashboard,
  'Users': Users,
  'Calendar': Calendar,
  'ClipboardCheck': ClipboardCheck,
  'MapPin': MapPin,
  'Trophy': Trophy,
  'Sword': Sword,
  'Shield': Shield,
  'Settings': Settings,
  'BarChart3': BarChart3,
  'CircleHelp': CircleHelp,
  'WalletCards': WalletCards,
  'UserCircle': UserCircle
};

function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const { toast } = useToast()
  
  const [user, setUser] = React.useState<any>(null)
  const [menuItems, setMenuItems] = React.useState<MenuItem[]>([])
  const [roleName, setRoleName] = React.useState<string | null>(null);
  
  const { 
    setUserRole, 
    setClubId, 
    primaryColor, 
    setPrimaryColor,
    isLoading,
    setIsLoading
  } = useUserSession();
  
  const [clubName, setClubName] = React.useState('Sportix');
  const [clubLogo, setClubLogo] = React.useState<string | null>(null);

   React.useEffect(() => {
    const fetchUserAndPermissions = async () => {
      setIsLoading(true);
      const { data: { user: authUser } } = await supabase.auth.getUser();

      if (!authUser) {
        router.push('/');
        return;
      }
      setUser(authUser);
      
      let finalClubId: string | null = null;
      let finalRole: 'admin' | 'professional' | null = null;
      let finalRoleId: string | null = null;

      if (authUser.email === SUPER_ADMIN_EMAIL) {
         setRoleName('Super Admin');
         finalRole = 'admin';

         const { data: firstClub, error: clubError } = await supabase
            .from('clubs')
            .select('id')
            .limit(1)
            .single();
        
        if (firstClub) {
            finalClubId = firstClub.id;
        } else {
            console.error("Super Admin has no club to associate with:", clubError);
        }

      } else {
        const { data: teamUserData, error: teamUserError } = await supabase
            .from('team_users')
            .select('club_id, role_id')
            .eq('id', authUser.id)
            .single();
        
        if (teamUserError || !teamUserData) {
          console.error("Error fetching user's role/club data:", teamUserError);
          toast({ variant: 'destructive', title: 'Error de Acceso', description: 'No se pudo verificar tu rol. Contacta al administrador.' });
          finalRole = null;
        } else {
          finalClubId = teamUserData.club_id;
          finalRoleId = teamUserData.role_id;
          
          const { data: roleInfo } = await supabase.from('roles').select('name').eq('id', finalRoleId).single();
          if(roleInfo) setRoleName(roleInfo.name);

          const { data: memberData, error: memberError } = await supabase
            .from('team_members')
            .select('member_function')
            .eq('user_id', authUser.id)
            .single();

          if (memberError || !memberData) {
            console.error("Error fetching user's member function:", memberError);
            finalRole = 'admin'; // Fallback to admin if not specified
          } else {
            if (memberData.member_function === 'PERSONAL_ADMINISTRATIVO') {
              finalRole = 'admin';
            } else if (memberData.member_function === 'PROFESIONAL_SERVICIOS') {
              finalRole = 'professional';
            }
          }
        }
      }
      
      setClubId(finalClubId);
      setUserRole(finalRole);

      const fetchPermissionsAndDetails = async (cId: string, roleId: string | null) => {
        const { data: clubData } = await supabase
          .from('clubs')
          .select('name, logo_url, primary_color')
          .eq('id', cId)
          .single();
        
        if (clubData) {
          setClubName(clubData.name);
          setClubLogo(clubData.logo_url);
          if (clubData.primary_color) {
            setPrimaryColor(clubData.primary_color);
          }
        }

        let fetchedMenuItems: MenuItem[] = [];
        if (authUser.email === SUPER_ADMIN_EMAIL) {
            const { data: allPerms } = await supabase
              .from('permissions')
              .select('*')
              .order('id', { ascending: true });
            
            if (allPerms) {
                fetchedMenuItems = allPerms.map((p: any) => ({
                  href: p.path,
                  label: p.label,
                  icon: iconMap[p.icon] || LayoutDashboard,
                }));
            }
        } else if (roleId) {
            const { data: permissionData, error: permissionError } = await supabase
                .from('role_permissions')
                .select('permissions(*)')
                .eq('role_id', roleId);

             if (permissionError) {
                console.error("Error fetching permissions for role:", permissionError);
            } else if (permissionData) {
                fetchedMenuItems = permissionData.map((p: any) => ({
                    href: p.permissions.path,
                    label: p.permissions.label,
                    icon: iconMap[p.permissions.icon] || LayoutDashboard,
                }));
            }
        }
        setMenuItems(fetchedMenuItems);
      };
      
      if(finalClubId) {
        await fetchPermissionsAndDetails(finalClubId, finalRoleId);
      }

      setIsLoading(false);
    };
    
    fetchUserAndPermissions();
  }, [router, supabase, toast, setUserRole, setClubId, setPrimaryColor, setIsLoading]);
  
  React.useEffect(() => {
    if (primaryColor) {
      document.documentElement.style.setProperty('--primary', primaryColor);
    }
  }, [primaryColor]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/')
  }
  
  if (isLoading) {
    return (
        <div className="flex h-screen w-full items-center justify-center bg-background">
            <div className="flex flex-col items-center gap-4">
              <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
              <p className="text-muted-foreground animate-pulse font-medium">Cargando plataforma deportiva...</p>
            </div>
        </div>
    )
  }
  
  if (!user) return null;

  return (
    <SidebarProvider>
      <Sidebar
        variant="sidebar"
        collapsible="icon"
        className="border-r border-border/50 shadow-sm"
      >
        <SidebarHeader className="p-4">
          <div className="flex items-center gap-3">
             <Avatar className="h-10 w-10 border shadow-sm">
                <AvatarImage src={clubLogo || undefined} alt={clubName} className="object-contain" />
                <AvatarFallback className="bg-primary/10 text-primary">
                    {clubName?.charAt(0) || <Logo className="h-8 w-8" />}
                </AvatarFallback>
            </Avatar>
            <span className="text-lg font-bold font-headline truncate tracking-tight">{clubName}</span>
          </div>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Menú Principal</SidebarGroupLabel>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === item.href}
                    tooltip={item.label}
                  >
                    <Link href={item.href}>
                      <item.icon className={cn(pathname === item.href ? "text-primary" : "text-muted-foreground")} />
                      <span className={cn(pathname === item.href && "font-bold")}>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="p-4 border-t bg-muted/20">
          <div className="flex items-center gap-3">
            <Avatar className="border h-9 w-9 shadow-sm">
                <AvatarFallback className="bg-accent text-accent-foreground font-bold">
                  {user.email?.charAt(0).toUpperCase()}
                </AvatarFallback>
            </Avatar>
            <div className="flex flex-col overflow-hidden flex-1">
                <span className="text-sm font-semibold truncate">{user.email?.split('@')[0]}</span>
                <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">{roleName || 'Usuario'}</span>
            </div>
             <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={handleLogout}>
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
          <h1 className="text-xl font-bold font-headline tracking-tight">
            {menuItems.find(i => i.href === pathname)?.label || 'Panel de Gestión'}
          </h1>
        </header>
        <main className="flex-1 p-4 sm:p-6 overflow-y-auto">{children}</main>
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
