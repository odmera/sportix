
"use client"

import { createContext, useContext, useState, ReactNode, Dispatch, SetStateAction } from 'react';

type UserRole = 'admin' | 'professional' | null;

interface UserSessionContextType {
  userRole: UserRole;
  setUserRole: Dispatch<SetStateAction<UserRole>>;
  primaryColor: string;
  setPrimaryColor: Dispatch<SetStateAction<string>>;
  establishmentId: string | null;
  setEstablishmentId: Dispatch<SetStateAction<string | null>>;
}

const UserSessionContext = createContext<UserSessionContextType | undefined>(undefined);

export function UserSessionProvider({ children }: { children: ReactNode }) {
  const [userRole, setUserRole] = useState<UserRole>(null);
  const [primaryColor, setPrimaryColor] = useState<string>('180 100% 25.1%'); // Default primary color
  const [establishmentId, setEstablishmentId] = useState<string | null>(null);


  return (
    <UserSessionContext.Provider value={{ 
      userRole, setUserRole, 
      primaryColor, setPrimaryColor,
      establishmentId, setEstablishmentId
    }}>
      {children}
    </UserSessionContext.Provider>
  );
}

export function useUserSession() {
  const context = useContext(UserSessionContext);
  if (context === undefined) {
    throw new Error('useUserSession must be used within a UserSessionProvider');
  }
  return context;
}
