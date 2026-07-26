import React from 'react';
import PengaturanView from '../../components/PengaturanView';
import SystemAdminView from '../../components/SystemAdminView';
import { useAppContext } from '../../contexts/AppContext';

export const SettingsPage: React.FC = () => {
  const { activeTab } = useAppContext();

  if (activeTab === 'system_admin') {
    return <SystemAdminView />;
  }

  return <PengaturanView />;
};

export default SettingsPage;
