"use client"

import { createContext, useContext, useState, ReactNode, Dispatch, SetStateAction } from 'react';

type UserRole = 'admin' | 'professional' | null;

interface UserSessionContextType {
  userRole: UserRole;
  setUserRole: Dispatch<SetStateAction<UserRole>>;
  primaryColor: string;
  setPrimaryColor: Dispatch<SetStateAction<string>>;
  clubId: string | null;
  setClubId: Dispatch<SetStateAction<string | null>>;
  isLoading: boolean;
  setIsLoading: Dispatch<SetStateAction<boolean>>;
}

const UserSessionContext = createContext<UserSessionContextType | undefined>(undefined);

export function UserSessionProvider({ children }: { children: ReactNode }) {
  const [userRole, setUserRole] = useState<UserRole>(null);
  const [primaryColor, setPrimaryColor] = useState<string>('180 100% 25.1%'); // Default primary color
  const [clubId, setClubId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);


  return (
    <UserSessionContext.Provider value={{ 
      userRole, setUserRole, 
      primaryColor, setPrimaryColor,
      clubId, setClubId,
      isLoading, setIsLoading
    }}>
      {children}
    </UserSessionContext.Provider>
  );
}

export function useUserSession() {
  const context = useContext(UserSessionContext);
  console.log('context', context);  
  console.log('UserSessionContext', UserSessionContext);  
  if (context === undefined) {
    throw new Error('useUserSession must be used within a UserSessionProvider');
  }
  return context;
}
