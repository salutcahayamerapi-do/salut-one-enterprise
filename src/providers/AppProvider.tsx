import React from 'react';
import { PWAProvider } from '../context/PWAContext';
import { ERPRoleProvider } from '../utils/erp';
import { FirebaseProvider } from './FirebaseProvider';
import { AuthProvider } from './AuthProvider';
import { ThemeProvider } from './ThemeProvider';
import { AppContextProvider } from '../contexts/AppContext';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <PWAProvider>
      <ERPRoleProvider>
        <FirebaseProvider>
          <AuthProvider>
            <ThemeProvider>
              <AppContextProvider>
                {children}
              </AppContextProvider>
            </ThemeProvider>
          </AuthProvider>
        </FirebaseProvider>
      </ERPRoleProvider>
    </PWAProvider>
  );
};
