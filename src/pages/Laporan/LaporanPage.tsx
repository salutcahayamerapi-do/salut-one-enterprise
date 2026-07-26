import React from 'react';
import LaporanView from '../../components/LaporanView';
import ExecutiveDashboardView from '../../components/ExecutiveDashboardView';
import { useAppContext } from '../../contexts/AppContext';

export const LaporanPage: React.FC = () => {
  const { activeTab, filteredStudents } = useAppContext();

  if (activeTab === 'executive') {
    return <ExecutiveDashboardView students={filteredStudents} />;
  }

  return <LaporanView students={filteredStudents} />;
};

export default LaporanPage;
