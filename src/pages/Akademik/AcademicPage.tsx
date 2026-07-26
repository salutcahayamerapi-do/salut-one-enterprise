import React from 'react';
import AcademicCenterView from '../../components/AcademicCenterView';
import ModulView from '../../components/ModulView';
import { useAppContext } from '../../contexts/AppContext';

export const AcademicPage: React.FC = () => {
  const { activeTab, filteredStudents, handleUpdateStudent } = useAppContext();

  if (activeTab === 'modul') {
    return <ModulView students={filteredStudents} onUpdateStudent={handleUpdateStudent} />;
  }

  return <AcademicCenterView students={filteredStudents} onUpdateStudent={handleUpdateStudent} />;
};

export default AcademicPage;
