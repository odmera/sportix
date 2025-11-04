
"use client"

import { createContext, useContext, useState, ReactNode, Dispatch, SetStateAction } from 'react';

type UserRole = 'admin' | 'professional' | null;

interface UserRoleContextType {
  userRole: UserRole;
  setUserRole: Dispatch<SetStateAction<UserRole>>;
}

const UserRoleContext = createContext<UserRoleContextType | undefined>(undefined);

export function UserRoleProvider({ children }: { children: ReactNode }) {
  const [userRole, setUserRole] = useState<UserRole>(null);

  return (
    <UserRoleContext.Provider value={{ userRole, setUserRole }}>
      {children}
    </UserRoleContext.Provider>
  );
}

export function useUserRole() {
  const context = useContext(UserRoleContext);
  if (context === undefined) {
    throw new Error('useUserRole must be used within a UserRoleProvider');
  }
  return context;
}
