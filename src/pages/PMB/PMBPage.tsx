import React from 'react';
import AdmissionCenterView from '../../components/AdmissionCenterView';
import { useAppContext } from '../../contexts/AppContext';

export const PMBPage: React.FC = () => {
  const { students, handleAddStudent } = useAppContext();
  return <AdmissionCenterView students={students} onAddStudent={handleAddStudent} />;
};

export default PMBPage;
