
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

const menuGroups = [
  {
    title: 'Gestión Deportiva',
    items: [
      { href: '/dashboard', label: 'Panel de Control', icon: LayoutDashboard },
      { href: '/dashboard/jugadores', label: 'Jugadores', icon: Users },
      { href: '/dashboard/partidos', label: 'Partidos', icon: Calendar },
      { href: '/dashboard/convocatorias', label: 'Convocatorias', icon: ClipboardCheck },
    ],
  },
  {
    title: 'Parametrización',
    items: [
      { href: '/dashboard/canchas', label: 'Canchas', icon: MapPin },
      { href: '/dashboard/ligas', label: 'Ligas', icon: Trophy },
      { href: '/dashboard/rivales', label: 'Rivales', icon: Sword },
    ],
  },
  {
    title: 'Administración Global',
    items: [
      { href: '/dashboard/negocios', label: 'Clubes', icon: Shield },
    ],
  },
  {
    title: 'Configuración',
    items: [
      { href: '/dashboard/configuracion', label: 'Ajustes', icon: Settings },
    ],
  },
];


function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  
  const [user, setUser] = React.useState<any>(null)
  const [roleName, setRoleName] = React.useState<string | null>(null);
  const { 
    setUserRole, 
    setEstablishmentId, 
    primaryColor, 
    setPrimaryColor,
    isLoading,
    setIsLoading
  } = useUserSession();
  
  const [establishmentName, setEstablishmentName] = React.useState('TeamControl');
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
      
      if (authUser.email === SUPER_ADMIN_EMAIL) {
         setRoleName('Super Admin');
         setUserRole('admin');
      } else {
         setRoleName('Gestor');
         setUserRole('admin');
      }
      
      const { data: teamData } = await supabase
        .from('establishments')
        .select('name, logo_url, primary_color')
        .limit(1)
        .single();
      
      if (teamData) {
        setEstablishmentName(teamData.name);
        setEstablishmentLogo(teamData.logo_url);
        if (teamData.primary_color) setPrimaryColor(teamData.primary_color);
      }

      setIsLoading(false);
    };
    
    fetchUserAndPermissions();
  }, [router, supabase, setUserRole, setEstablishmentId, setPrimaryColor, setIsLoading]);
  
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
        <div className="flex h-screen w-full items-center justify-center">
            <p>Cargando plataforma deportiva...</p>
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
             <Avatar className="h-10 w-10 border">
                <AvatarImage src={establishmentLogo || undefined} alt={establishmentName} />
                <AvatarFallback>
                    {establishmentName?.charAt(0) || <Logo className="h-8 w-8" />}
                </AvatarFallback>
            </Avatar>
            <span className="text-lg font-semibold font-headline truncate">{establishmentName}</span>
          </div>
        </SidebarHeader>

        <SidebarContent>
          {menuGroups.map((group) => (
            <SidebarGroup key={group.title}>
              <SidebarGroupLabel>{group.title}</SidebarGroupLabel>
              <SidebarMenu>
                {group.items.map((item) => (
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
          ))}
        </SidebarContent>

        <SidebarFooter className="p-4">
          <div className="flex items-center gap-3">
            <Avatar className="border h-8 w-8">
                <AvatarFallback>{user.email?.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col overflow-hidden">
                <span className="text-sm font-medium truncate">{user.email}</span>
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
            {menuGroups.flatMap(g => g.items).find(i => i.href === pathname)?.label || 'Gestión Deportiva'}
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
