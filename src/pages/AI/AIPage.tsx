import React from 'react';
import AIStudentInsightView from '../../components/AIStudentInsightView';
import { useAppContext } from '../../contexts/AppContext';

export const AIPage: React.FC = () => {
  const { students } = useAppContext();
  return <AIStudentInsightView students={students} />;
};

export default AIPage;
