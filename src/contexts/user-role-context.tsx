
"use client"

import { createContext, useContext, useState, ReactNode, Dispatch, SetStateAction } from 'react';

type UserRole = 'admin' | 'professional' | null;

interface UserSessionContextType {
  userRole: UserRole;
  setUserRole: Dispatch<SetStateAction<UserRole>>;
  accentColor: string;
  setAccentColor: Dispatch<SetStateAction<string>>;
  establishmentId: string | null;
  setEstablishmentId: Dispatch<SetStateAction<string | null>>;
}

const UserSessionContext = createContext<UserSessionContextType | undefined>(undefined);

export function UserSessionProvider({ children }: { children: ReactNode }) {
  const [userRole, setUserRole] = useState<UserRole>(null);
  const [accentColor, setAccentColor] = useState<string>('45 80.5% 42.9%'); // Default color
  const [establishmentId, setEstablishmentId] = useState<string | null>(null);


  return (
    <UserSessionContext.Provider value={{ 
      userRole, setUserRole, 
      accentColor, setAccentColor,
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
