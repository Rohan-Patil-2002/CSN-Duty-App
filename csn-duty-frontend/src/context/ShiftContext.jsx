import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import shiftService from '../services/shiftService';
import { useAuth } from '../hooks/useAuth';
import { extractErrorMessage } from '../utils/errorHandler';

const ShiftContext = createContext(null);

export function ShiftProvider({ children }) {
  const { isAuthenticated, isAdmin } = useAuth();
  const [shifts, setShifts] = useState([]);
  const [loadingShifts, setLoadingShifts] = useState(false);
  const [shiftsError, setShiftsError] = useState('');

  const refreshShifts = useCallback(async () => {
    if (!isAuthenticated || !isAdmin) {
      setShifts([]);
      setShiftsError('');
      return [];
    }
    setLoadingShifts(true);
    setShiftsError('');
    try {
      const data = await shiftService.getAllShifts();
      const list = Array.isArray(data) ? data : [];
      setShifts(list);
      return list;
    } catch (err) {
      setShiftsError(extractErrorMessage(err, 'Failed to load shifts.'));
      return [];
    } finally {
      setLoadingShifts(false);
    }
  }, [isAuthenticated, isAdmin]);

  useEffect(() => {
    refreshShifts();
  }, [refreshShifts]);

  const activeShifts = useMemo(
    () => shifts.filter((s) => String(s?.status || 'ACTIVE').toUpperCase() === 'ACTIVE'),
    [shifts]
  );

  const createShift = useCallback(
    async (payload) => {
      const created = await shiftService.createShift(payload);
      await refreshShifts();
      return created;
    },
    [refreshShifts]
  );

  const updateShift = useCallback(
    async (id, payload) => {
      const updated = await shiftService.updateShift(id, payload);
      await refreshShifts();
      return updated;
    },
    [refreshShifts]
  );

  const deleteShift = useCallback(
    async (id) => {
      const res = await shiftService.deleteShift(id);
      await refreshShifts();
      return res;
    },
    [refreshShifts]
  );

  const value = useMemo(
    () => ({
      shifts,
      activeShifts,
      loadingShifts,
      shiftsError,
      refreshShifts,
      createShift,
      updateShift,
      deleteShift,
    }),
    [shifts, activeShifts, loadingShifts, shiftsError, refreshShifts, createShift, updateShift, deleteShift]
  );

  return <ShiftContext.Provider value={value}>{children}</ShiftContext.Provider>;
}

export function useShifts() {
  const ctx = useContext(ShiftContext);
  if (!ctx) {
    throw new Error('useShifts must be used within a ShiftProvider.');
  }
  return ctx;
}
