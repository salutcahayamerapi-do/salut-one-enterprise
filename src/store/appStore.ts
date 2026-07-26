import { useAppContext } from '../contexts/AppContext';

export const useAppStore = () => {
  return useAppContext();
};
