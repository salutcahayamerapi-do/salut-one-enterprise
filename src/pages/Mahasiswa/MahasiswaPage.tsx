import React from 'react';
import MahasiswaView from '../../components/MahasiswaView';
import Student360View from '../../components/Student360View';
import RegistrasiView from '../../components/RegistrasiView';
import { useAppContext } from '../../contexts/AppContext';

export const MahasiswaPage: React.FC = () => {
  const {
    activeTab,
    filteredStudents,
    handleUpdateStudent,
    handleAddStudent,
    handleDeleteStudent,
    handleRestoreStudent,
    selectedStudentForView,
    setSelectedStudentForView,
    selectedAcademicYear,
    selectedSemester
  } = useAppContext();

  if (activeTab === 'student_360') {
    return (
      <Student360View
        students={filteredStudents}
        onUpdateStudent={handleUpdateStudent}
        selectedStudentFromParent={selectedStudentForView}
        onClearSelectedStudent={() => setSelectedStudentForView(null)}
      />
    );
  }

  if (activeTab === 'registrasi') {
    return (
      <RegistrasiView
        students={filteredStudents}
        onUpdateStudent={handleUpdateStudent}
        academicYear={selectedAcademicYear}
        semesterPeriod={selectedSemester}
      />
    );
  }

  return (
    <MahasiswaView
      students={filteredStudents}
      onUpdateStudent={handleUpdateStudent}
      onAddStudent={handleAddStudent}
      onDeleteStudent={handleDeleteStudent}
      onRestoreStudent={handleRestoreStudent}
      selectedStudentFromParent={selectedStudentForView}
      onClearSelectedStudent={() => setSelectedStudentForView(null)}
    />
  );
};

export default MahasiswaPage;
