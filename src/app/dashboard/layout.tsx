"use client"

import * as React from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  LogOut,
  Settings,
  Users,
  ClipboardCheck,
  Shield,
  MapPin,
  Trophy,
  Sword,
  BarChart3,
  CircleHelp,
  UserCircle,
  Ticket,
  TrendingUp,
  Briefcase,
  WalletCards,
  LucideIcon,
  ShieldAlert,
  PowerOff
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
import { ALLOWED_ADMIN_EMAILS } from '@/lib/config'
import { useToast } from '@/hooks/use-toast'

interface MenuItem {
  id: string;
  href: string;
  label: string;
  icon: string;
  category?: string;
  description?: string;
}

const iconMap: Record<string, LucideIcon> = {
  'LayoutDashboard': LayoutDashboard,
  'Users': Users,
  'ClipboardCheck': ClipboardCheck,
  'MapPin': MapPin,
  'Trophy': Trophy,
  'Sword': Sword,
  'Shield': Shield,
  'Settings': Settings,
  'BarChart3': BarChart3,
  'CircleHelp': CircleHelp,
  'UserCircle': UserCircle,
  'Ticket': Ticket,
  'TrendingUp': TrendingUp,
  'Briefcase': Briefcase,
  'WalletCards': WalletCards,
};

function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const { toast } = useToast()
  
  const [user, setUser] = React.useState<any>(null)
  const [groupedMenu, setGroupedMenu] = React.useState<Record<string, MenuItem[]>>({})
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
  const [isClubActive, setIsClubActive] = React.useState(true);
  const [isSuperAdmin, setIsSuperAdmin] = React.useState(false);

  const activeItem = React.useMemo(() => {
    const allItems = Object.values(groupedMenu).flat();
    let found = allItems.find(item => item.href === pathname);
    if (!found && pathname !== '/dashboard') {
      found = allItems.find(item => item.href !== '/dashboard' && pathname.startsWith(item.href));
    }
    return found;
  }, [groupedMenu, pathname]);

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

      const isAllowedAdmin = authUser.email ? ALLOWED_ADMIN_EMAILS.includes(authUser.email) : false;
      setIsSuperAdmin(isAllowedAdmin);

      if (isAllowedAdmin) {
         setRoleName('Super Admin');
         finalRole = 'admin';
         const { data: firstClub } = await supabase.from('clubs').select('id').limit(1).single();
         if (firstClub) finalClubId = firstClub.id;
      } else {
        const { data: clubUserData, error: clubUserError } = await supabase
            .from('club_users')
            .select('club_id, role_id')
            .eq('id', authUser.id)
            .single();
        
        if (clubUserError || !clubUserData) {
          console.error("Session fetch error:", clubUserError);
          toast({ variant: 'destructive', title: 'Error de Acceso', description: 'No se pudo verificar tu vinculación con el club.' });
          finalRole = null;
        } else {
          finalClubId = clubUserData.club_id;
          finalRoleId = clubUserData.role_id;
          const { data: roleInfo } = await supabase.from('roles').select('name').eq('id', finalRoleId).single();
          if(roleInfo) setRoleName(roleInfo.name);
          
          const { data: memberData } = await supabase.from('club_members').select('member_function').eq('user_id', authUser.id).single();
          if (memberData) {
            finalRole = memberData.member_function === 'PROFESIONAL_SERVICIOS' ? 'professional' : 'admin';
          }
        }
      }
      
      setClubId(finalClubId);
      setUserRole(finalRole);

      if(finalClubId || isAllowedAdmin) {
        if (finalClubId) {
          const { data: clubData } = await supabase.from('clubs').select('name, logo_url, primary_color, is_active').eq('id', finalClubId).single();
          if (clubData) {
            setClubName(clubData.name);
            setClubLogo(clubData.logo_url);
            setIsClubActive(clubData.is_active ?? true);
            if (clubData.primary_color) setPrimaryColor(clubData.primary_color);
          }
        }

        let fetchedMenuItems: MenuItem[] = [];
        if (isAllowedAdmin) {
            const { data: allPerms } = await supabase.from('permissions').select('*').order('id', { ascending: true });
            if (allPerms) {
              fetchedMenuItems = allPerms.map((p: any) => ({
                ...p,
                href: p.path || p.href || '/dashboard'
              }));
            }
        } else if (finalRoleId) {
            const { data: permissionData } = await supabase
                .from('role_permissions')
                .select('permissions(*)')
                .eq('role_id', finalRoleId);
            
            if (permissionData) {
                // Seguridad Crítica: Solo super administradores ven la gestión global de clubes
                fetchedMenuItems = permissionData
                  .filter((p: any) => p.permissions.path !== '/dashboard/negocios')
                  .map((p: any) => ({
                    ...p.permissions,
                    href: p.permissions.path || p.permissions.href || '/dashboard'
                  }));
            }
        }

        const groups: Record<string, MenuItem[]> = {};
        fetchedMenuItems.forEach(item => {
          let category = item.category || 'General';
          const href = item.href || '';
          
          if (!item.category) {
            if (href.includes('jugadores') || href.includes('partidos') || href.includes('convocatorias') || href === '/dashboard') {
              category = 'Gestión Deportiva';
            } else if (href.includes('rifas') || href.includes('pagos') || href.includes('finanzas')) {
              category = 'Finanzas y Recaudación';
            } else if (href.includes('rivales') || href.includes('ligas') || href.includes('canchas')) {
              category = 'Parametrización';
            } else {
              category = 'Administración';
            }
          }

          if (!groups[category]) groups[category] = [];
          groups[category].push(item);
        });

        setGroupedMenu(groups);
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

  // Bloqueo por inactividad del club (Excepto Super Admin)
  if (!isClubActive && !isSuperAdmin) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background p-6">
        <div className="max-w-md w-full text-center space-y-8 animate-in fade-in zoom-in duration-500">
          <div className="mx-auto h-24 w-24 rounded-3xl bg-destructive/10 flex items-center justify-center border-4 border-destructive/20 shadow-2xl">
            <PowerOff className="h-12 w-12 text-destructive animate-pulse" />
          </div>
          <div className="space-y-3">
            <h1 className="text-4xl font-black font-headline tracking-tighter text-slate-900 italic uppercase">
              Club <span className="text-destructive">Suspendido</span>
            </h1>
            <p className="text-muted-foreground font-medium text-lg leading-tight">
              Tu ecosistema deportivo se encuentra temporalmente inactivo por disposición administrativa.
            </p>
          </div>
          <div className="p-6 bg-muted/50 rounded-2xl border-2 border-dashed border-muted-foreground/20">
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-4">¿Deseas reactivar tu cuenta?</p>
            <p className="text-sm text-slate-600 mb-6 italic">Contacta con el soporte de Sportix para regularizar el estado de tu suscripción o gestión administrativa.</p>
            <Button 
              variant="outline" 
              className="w-full h-12 gap-2 font-headline text-destructive hover:bg-destructive/10 border-destructive/20"
              onClick={handleLogout}
            >
              <LogOut className="h-5 w-5" /> Cerrar Sesión Segura
            </Button>
          </div>
          <p className="text-[10px] font-black uppercase text-muted-foreground tracking-[0.3em]">Sportix Platform</p>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <Sidebar variant="sidebar" collapsible="icon" className="border-r border-border/50 shadow-sm">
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
          {Object.entries(groupedMenu).map(([category, items]) => (
            <SidebarGroup key={category}>
              <SidebarGroupLabel>{category}</SidebarGroupLabel>
              <SidebarMenu>
                {items.map((item) => {
                  const Icon = iconMap[item.icon] || CircleHelp;
                  
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={pathname === item.href}
                        tooltip={item.label}
                      >
                        <Link href={item.href}>
                          <Icon className={cn(pathname === item.href ? "text-primary" : "text-muted-foreground")} />
                          <span className={cn(pathname === item.href && "font-bold")}>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroup>
          ))}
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
          <div className="flex flex-col overflow-hidden">
            <h1 className="text-lg font-bold font-headline tracking-tight truncate flex items-center gap-2">
              {activeItem?.label || 'Panel de Gestión'}
              {activeItem?.description && (
                <span className="hidden md:inline text-muted-foreground font-normal opacity-60">—</span>
              )}
              {activeItem?.description && (
                <span className="hidden md:inline text-sm font-normal text-muted-foreground truncate max-w-[400px]">
                  {activeItem.description}
                </span>
              )}
            </h1>
            {activeItem?.description && (
              <span className="md:hidden text-[10px] text-muted-foreground truncate">
                {activeItem.description}
              </span>
            )}
          </div>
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
