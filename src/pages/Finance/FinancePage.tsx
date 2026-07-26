import React from 'react';
import PembayaranView from '../../components/PembayaranView';
import { useAppContext } from '../../contexts/AppContext';

export const FinancePage: React.FC = () => {
  const { filteredStudents, handleUpdateStudent } = useAppContext();
  return <PembayaranView students={filteredStudents} onUpdateStudent={handleUpdateStudent} />;
};

export default FinancePage;
