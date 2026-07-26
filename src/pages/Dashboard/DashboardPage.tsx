import React from 'react';
import DashboardView from '../../components/DashboardView';
import { useAppContext } from '../../contexts/AppContext';

export const DashboardPage: React.FC = () => {
  const { filteredStudents, handleSelectStudentFromDashboard } = useAppContext();
  return <DashboardView students={filteredStudents} onSelectStudent={handleSelectStudentFromDashboard} />;
};

export default DashboardPage;
