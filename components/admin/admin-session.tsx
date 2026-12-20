'use client';

import { useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { LoadingState } from '@/components/dashboard/async-state';
import { getUserFacingMessage, toApiError } from '@/lib/api/errors';
import {
  getOperatorMe,
  getOperatorYearStatus,
  listOperatorYears,
  logoutOperator,
  type OperatorMe,
  type OperatorYear,
  type OperatorYearStatus,
} from '@/lib/api/operator';

const YEAR_STORAGE_KEY = 'ditscf.admin.yearId';

interface AdminSessionValue {
  operator: OperatorMe;
  years: OperatorYear[];
  selectedYear: OperatorYear | null;
  yearStatus: OperatorYearStatus;
  setSelectedYearId: (yearId: string) => void;
  refreshYears: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AdminSessionContext = createContext<AdminSessionValue | null>(null);

export function AdminSessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [operator, setOperator] = useState<OperatorMe | null>(null);
  const [years, setYears] = useState<OperatorYear[]>([]);
  const [selectedYearId, setSelectedYearIdState] = useState<string | null>(null);
  const [yearStatus, setYearStatus] = useState<OperatorYearStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refreshYears = useCallback(async () => {
    const [nextYears, nextStatus] = await Promise.all([
      listOperatorYears(),
      getOperatorYearStatus(),
    ]);
    setYears(nextYears);
    setYearStatus(nextStatus);
    setSelectedYearIdState((current) => {
      const stored =
        current ??
        (typeof window === 'undefined'
          ? null
          : window.sessionStorage.getItem(YEAR_STORAGE_KEY));
      if (stored && nextYears.some((year) => year.id === stored)) {
        return stored;
      }
      return nextStatus.operativeYear?.id ?? nextYears[0]?.id ?? null;
    });
  }, []);

  useEffect(() => {
    let current = true;
    void getOperatorMe()
      .then(async (me) => {
        if (!current) return;
        setOperator(me);
        await refreshYears();
      })
      .catch((caught: unknown) => {
        if (!current) return;
        const apiError = toApiError(caught);
        if (apiError.kind === 'unauthenticated') {
          router.replace('/admin/signin');
          return;
        }
        setError(getUserFacingMessage(caught));
      });
    return () => {
      current = false;
    };
  }, [refreshYears, router]);

  const setSelectedYearId = useCallback((yearId: string) => {
    setSelectedYearIdState(yearId);
    window.sessionStorage.setItem(YEAR_STORAGE_KEY, yearId);
  }, []);

  const signOut = useCallback(async () => {
    await logoutOperator();
    router.replace('/admin/signin');
  }, [router]);

  const selectedYear = useMemo(
    () => years.find((year) => year.id === selectedYearId) ?? null,
    [selectedYearId, years],
  );

  if (error) {
    return <p className="p-6 text-sm text-destructive">{error}</p>;
  }

  if (!operator || !yearStatus) {
    return (
      <div className="p-6">
        <LoadingState label="Checking operator session" />
      </div>
    );
  }

  return (
    <AdminSessionContext.Provider
      value={{
        operator,
        years,
        selectedYear,
        yearStatus,
        setSelectedYearId,
        refreshYears,
        signOut,
      }}
    >
      {children}
    </AdminSessionContext.Provider>
  );
}

export function useAdminSession(): AdminSessionValue {
  const value = useContext(AdminSessionContext);
  if (!value) {
    throw new Error('useAdminSession must be used within AdminSessionProvider.');
  }
  return value;
}
