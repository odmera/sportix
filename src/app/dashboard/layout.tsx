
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
  Repeat,
  PieChart,
  Wallet,
  BellRing,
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
  SidebarSeparator,
} from '@/components/ui/sidebar'
import { Logo } from '@/components/icons'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/hooks/use-toast'
import { UserSessionProvider, useUserSession } from '@/contexts/user-role-context'
import { ToastAction } from '@/components/ui/toast'
import { SUPER_ADMIN_EMAIL } from '@/lib/config'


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
  Repeat,
  PieChart,
  Wallet,
};

const menuGroups = [
  {
    title: 'Operaciones Diarias',
    items: ['/dashboard', '/dashboard/agenda', '/dashboard/turnos-fijos', '/dashboard/caja'],
  },
  {
    title: 'Gestión del Negocio',
    items: ['/dashboard/profesionales', '/dashboard/servicios', '/dashboard/inventario', '/dashboard/configuracion'],
  },
  {
    title: 'Finanzas',
    items: ['/dashboard/reportes', '/dashboard/comisiones', '/dashboard/gastos', '/dashboard/solicitar-vale', '/dashboard/gestionar-vales'],
  },
  {
    title: 'Administración',
    items: ['/dashboard/negocios'],
  }
];


function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const { toast } = useToast();
  
  const [user, setUser] = React.useState<any>(null)
  const [menuItems, setMenuItems] = React.useState<MenuItem[]>([])
  const [roleName, setRoleName] = React.useState<string | null>(null);
  const { 
    userRole,
    setUserRole, 
    establishmentId,
    setEstablishmentId, 
    primaryColor, 
    setPrimaryColor,
    isLoading,
    setIsLoading
  } = useUserSession();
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
      let finalRoleId: string | null = null;

      if (authUser.email === SUPER_ADMIN_EMAIL) {
         setRoleName('Super Admin');
         finalRole = 'admin';

         const { data: firstEstablishment, error: establishmentError } = await supabase
            .from('establishments')
            .select('id')
            .limit(1)
            .single();
        
        if (firstEstablishment) {
            finalEstablishmentId = firstEstablishment.id;
        } else {
            console.error("Super Admin has no establishment to associate with:", establishmentError);
        }

      } else {
        const { data: teamUserData, error: teamUserError } = await supabase
            .from('team_users')
            .select('establishment_id, role_id')
            .eq('id', authUser.id)
            .single();
        
        if (teamUserError || !teamUserData) {
          console.error("Error fetching user's role/establishment data:", teamUserError);
          toast({ variant: 'destructive', title: 'Error de Acceso', description: 'No se pudo verificar tu rol. Contacta al administrador.' });
          finalRole = null;
        } else {
          finalEstablishmentId = teamUserData.establishment_id;
          finalRoleId = teamUserData.role_id;
          
          const { data: roleInfo } = await supabase.from('roles').select('name').eq('id', finalRoleId).single();
          if(roleInfo) setRoleName(roleInfo.name);

          // Determine role based on member_function
          const { data: memberData, error: memberError } = await supabase
            .from('team_members')
            .select('member_function')
            .eq('user_id', authUser.id)
            .single();

          if (memberError || !memberData) {
            console.error("Error fetching user's member function:", memberError);
            toast({ variant: 'destructive', title: 'Error de Rol', description: 'No se pudo determinar tu función en el equipo.' });
            finalRole = null;
          } else {
            if (memberData.member_function === 'PERSONAL_ADMINISTRATIVO') {
              finalRole = 'admin';
            } else if (memberData.member_function === 'PROFESIONAL_SERVICIOS') {
              finalRole = 'professional';
            }
          }
        }
      }
      
      setEstablishmentId(finalEstablishmentId);
      setUserRole(finalRole); // Setting role for dashboard rendering

      const fetchPermissionsAndDetails = async (estId: string, roleId: string | null) => {
        const { data: establishmentData, error: establishmentError } = await supabase
          .from('establishments')
          .select('name, logo_url, primary_color')
          .eq('id', estId)
          .single();
        
        if (establishmentData) {
          setEstablishmentName(establishmentData.name);
          setEstablishmentLogo(establishmentData.logo_url);
          if (establishmentData.primary_color) {
            setPrimaryColor(establishmentData.primary_color);
          }
        } else {
          console.error("Error fetching establishment details:", establishmentError);
        }

        let fetchedMenuItems: MenuItem[] = [];
        if (authUser.email === SUPER_ADMIN_EMAIL) {
            const { data: allPerms, error: allPermsError } = await supabase.from('permissions').select('*').order('order', { ascending: true });
             if (allPermsError) {
                console.error("Error fetching all permissions for admin:", allPermsError);
             } else {
                fetchedMenuItems = allPerms.map((p: any) => ({
                  href: p.path,
                  label: p.label,
                  icon: iconMap[p.icon] || LayoutDashboard,
                }));
             }
        } else if (roleId) {
             const { data: roleInfo, error: roleError } = await supabase
                .from('roles')
                .select('name')
                .eq('id', roleId as string)
                .single();
            if(roleInfo) setRoleName(roleInfo.name);

            const { data: permissionData, error: permissionError } = await supabase.rpc('get_role_permissions', {
                p_role_id: roleId
            });
             if (permissionError) {
                console.error("Error fetching permissions for role:", permissionError);
            } else {
                fetchedMenuItems = permissionData.map((p: any) => ({
                    href: p.path,
                    label: p.label,
                    icon: iconMap[p.icon] || LayoutDashboard,
                }));
            }
        }
        setMenuItems(fetchedMenuItems);
      };
      
      if(finalEstablishmentId) {
        await fetchPermissionsAndDetails(finalEstablishmentId, finalRoleId);
      }

      setIsLoading(false);
    };
    
    fetchUserAndPermissions();
  }, [router, supabase, toast, setUserRole, setEstablishmentId, setPrimaryColor, setIsLoading]);
  
  React.useEffect(() => {
    if (primaryColor) {
      document.documentElement.style.setProperty('--primary', primaryColor);
    }
  }, [primaryColor]);


  // --- Real-time Notification for Admins ---
  React.useEffect(() => {
    if (userRole !== 'admin' || !establishmentId) {
      return;
    }

    const playSound = () => {
      try {
        const audio = new Audio('/sounds/notification.mp3');
        audio.play().catch(error => {
          console.warn("Audio playback failed, likely due to browser policy:", error);
        });
      } catch (error) {
        console.error("Could not play sound", error);
      }
    };

    const handleNewVoucher = async (payload: any) => {
      const newVoucher = payload.new;
      if (!newVoucher) return;

      playSound();

      let requesterName = 'Un miembro del equipo';
      if (newVoucher.professional_id) {
          const { data: memberData, error } = await supabase
              .from('team_members')
              .select('first_name, last_name')
              .eq('id', newVoucher.professional_id)
              .single();
          if (memberData) {
              requesterName = `${memberData.first_name} ${memberData.last_name}`;
          }
      }

      toast({
          className: 'bg-accent border-accent text-accent-foreground',
          title: (
            <div className="flex items-center gap-2">
              <BellRing className="h-5 w-5" />
              <span className="font-bold">¡Nueva Solicitud de Vale!</span>
            </div>
          ),
          description: `${requesterName} ha solicitado un nuevo vale.`,
          duration: 3600000, // 1 hour
          action: (
             <ToastAction altText="Ir a Vales" onClick={() => router.push('/dashboard/gestionar-vales')}>
              Ir a Vales
            </ToastAction>
          ),
      });
    };
    
    const channel = supabase.channel(`vouchers:establishment:${establishmentId}`)
      .on(
        'postgres_changes',
        { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'vouchers',
          filter: `establishment_id=eq.${establishmentId}`
        },
        (payload) => {
           if (payload.new && payload.new.status === 'pending') {
             handleNewVoucher(payload);
           }
        }
      )
      .subscribe((status, err) => {
        if (status === 'SUBSCRIBED') {
          console.log('Realtime channel for vouchers is active.');
        }
        if (status === 'CHANNEL_ERROR') {
          console.error('Realtime channel error:', err);
        }
      });
    
    return () => {
      console.log('Cleaning up realtime voucher channel.');
      supabase.removeChannel(channel);
    };

  }, [userRole, establishmentId, supabase, toast, router]);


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

        <SidebarContent>
          {menuGroups.map((group, index) => {
            const visibleItems = menuItems.filter(item => group.items.includes(item.href));
            if (visibleItems.length === 0) return null;
            
            return (
              <React.Fragment key={group.title}>
                {index > 0 && <SidebarSeparator />}
                <SidebarGroup>
                  <SidebarGroupLabel>{group.title}</SidebarGroupLabel>
                  <SidebarMenu>
                    {visibleItems.map((item) => (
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
                </SidebarGroup>
              </React.Fragment>
            );
          })}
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
