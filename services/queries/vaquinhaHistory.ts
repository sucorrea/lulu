import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  VaquinhaHistory,
  VaquinhaHistoryInput,
  fetchAllVaquinhaHistory,
  fetchVaquinhaHistoryByYear,
  fetchAvailableYears,
  addVaquinhaHistory,
  updateVaquinhaHistory,
  deleteVaquinhaHistory,
  batchAddVaquinhaHistory,
} from '../vaquinhaHistory';

export const useGetAllVaquinhaHistory = () => {
  return useQuery<VaquinhaHistory[]>({
    queryKey: ['vaquinha-history'],
    queryFn: fetchAllVaquinhaHistory,
    retry: 2,
  });
};

export const useGetVaquinhaHistoryByYear = (year: number | null) => {
  return useQuery<VaquinhaHistory[]>({
    queryKey: ['vaquinha-history', 'year', year],
    queryFn: () => fetchVaquinhaHistoryByYear(year!),
    enabled: year !== null,
    retry: 2,
  });
};

export const useGetAvailableYears = () => {
  return useQuery<number[]>({
    queryKey: ['vaquinha-history', 'years'],
    queryFn: fetchAvailableYears,
    retry: 2,
  });
};

export const useAddVaquinhaHistory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: VaquinhaHistoryInput) => addVaquinhaHistory(data),
    onSuccess: () => {
      return queryClient.invalidateQueries({ queryKey: ['vaquinha-history'] });
    },
  });
};

export const useUpdateVaquinhaHistory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Partial<VaquinhaHistoryInput>;
    }) => updateVaquinhaHistory(id, data),
    onSuccess: () => {
      return queryClient.invalidateQueries({ queryKey: ['vaquinha-history'] });
    },
  });
};

export const useDeleteVaquinhaHistory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteVaquinhaHistory(id),
    onSuccess: () => {
      return queryClient.invalidateQueries({ queryKey: ['vaquinha-history'] });
    },
  });
};

export type CurrentYearAssignments = {
  byResponsible: Record<number, VaquinhaHistory>;
  byBirthday: Record<number, VaquinhaHistory>;
};

const buildAssignmentsFromHistory = (
  history: VaquinhaHistory[]
): CurrentYearAssignments => {
  const byResponsible: Record<number, VaquinhaHistory> = {};
  const byBirthday: Record<number, VaquinhaHistory> = {};
  history.forEach((record) => {
    byResponsible[record.responsibleId] = record;
    byBirthday[record.birthdayPersonId] = record;
  });
  return { byResponsible, byBirthday };
};

export const useGetYearAssignments = (year: number, enabled = true) => {
  return useQuery({
    queryKey: ['vaquinha-history', 'assignments', year],
    queryFn: async () => {
      const history = await fetchVaquinhaHistoryByYear(year);
      return buildAssignmentsFromHistory(history);
    },
    enabled,
    retry: 2,
    staleTime: 5 * 60 * 1000,
  });
};

export const useGetCurrentYearAssignments = () =>
  useGetYearAssignments(new Date().getFullYear());

export type OrganizerAssignmentResult = {
  assignment: VaquinhaHistory | null;
  previousAssignment: VaquinhaHistory | null;
  isYearDefined: boolean;
  isLoading: boolean;
  isError: boolean;
};

export const useGetOrganizerForParticipant = (
  participantId: number,
  year: number
): OrganizerAssignmentResult => {
  const isFutureYear = year > new Date().getFullYear();
  const target = useGetYearAssignments(year);
  const previous = useGetYearAssignments(year - 1, isFutureYear);
  const byBirthday = target.data?.byBirthday ?? {};

  return {
    assignment: byBirthday[participantId] ?? null,
    previousAssignment: isFutureYear
      ? (previous.data?.byBirthday[participantId] ?? null)
      : null,
    isYearDefined: Object.keys(byBirthday).length > 0,
    isLoading: target.isLoading || (isFutureYear && previous.isLoading),
    isError: target.isError || (isFutureYear && previous.isError),
  };
};

export const useBatchAddVaquinhaHistory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (items: VaquinhaHistoryInput[]) =>
      batchAddVaquinhaHistory(items),
    onSuccess: () => {
      return queryClient.invalidateQueries({ queryKey: ['vaquinha-history'] });
    },
  });
};
