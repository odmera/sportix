
"use client"

import { Skeleton } from '@/components/ui/skeleton';
import AdminDashboard from '@/components/dashboards/admin-dashboard';
import ProfessionalDashboard from '@/components/dashboards/professional-dashboard';
import { useUserRole } from '@/contexts/user-role-context';


export default function DashboardPage() {
  const { userRole } = useUserRole();
  
  // Render loading state if userRole is not determined yet
  if (userRole === null) {
      return (
        <div className="grid gap-6">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                <Skeleton className="h-28" />
                <Skeleton className="h-28" />
                <Skeleton className="h-28" />
                <Skeleton className="h-28" />
            </div>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <Skeleton className="lg:col-span-2 h-80" />
                <Skeleton className="h-80" />
            </div>
        </div>
    );
  }

  if (userRole === 'admin') {
    return <AdminDashboard />;
  }

  if (userRole === 'professional') {
    return <ProfessionalDashboard />;
  }

  return (
    <div className="flex items-center justify-center h-full">
        <p>No tienes un rol asignado para ver este dashboard.</p>
    </div>
  )
}
