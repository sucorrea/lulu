import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  useGetAllVaquinhaHistory,
  useGetVaquinhaHistoryByYear,
  useGetAvailableYears,
  useAddVaquinhaHistory,
  useUpdateVaquinhaHistory,
  useDeleteVaquinhaHistory,
  useGetYearAssignments,
  useGetCurrentYearAssignments,
  useGetOrganizerForParticipant,
} from './vaquinhaHistory';
import { VaquinhaHistoryInput } from '../vaquinhaHistory';

const mockUseQuery = vi.fn();
const mockUseMutation = vi.fn();
const mockUseQueryClient = vi.fn();

const mockServices = vi.hoisted(() => ({
  fetchAllVaquinhaHistory: vi.fn(),
  fetchVaquinhaHistoryById: vi.fn(),
  fetchVaquinhaHistoryByYear: vi.fn(),
  fetchVaquinhaHistoryByResponsible: vi.fn(),
  fetchVaquinhaHistoryByBirthdayPerson: vi.fn(),
  fetchAvailableYears: vi.fn(),
  addVaquinhaHistory: vi.fn(),
  updateVaquinhaHistory: vi.fn(),
  deleteVaquinhaHistory: vi.fn(),
}));

vi.mock('@tanstack/react-query', () => ({
  useQuery: (args: unknown) => mockUseQuery(args),
  useMutation: (args: unknown) => mockUseMutation(args),
  useQueryClient: () => mockUseQueryClient(),
}));

vi.mock('../vaquinhaHistory', () => mockServices);

describe('vaquinhaHistory query hooks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseQueryClient.mockReturnValue({ invalidateQueries: vi.fn() });
  });

  it('useGetAllVaquinhaHistory should configure query', () => {
    useGetAllVaquinhaHistory();

    const options = mockUseQuery.mock.calls.at(-1)?.[0] as {
      queryKey: string[];
      queryFn: () => void;
      retry: number;
    };

    expect(options.queryKey).toEqual(['vaquinha-history']);
    expect(options.queryFn).toBe(mockServices.fetchAllVaquinhaHistory);
    expect(options.retry).toBe(2);
  });

  it('useGetVaquinhaHistoryByYear should disable when year is null', () => {
    useGetVaquinhaHistoryByYear(null);

    const options = mockUseQuery.mock.calls.at(-1)?.[0] as { enabled: boolean };
    expect(options.enabled).toBe(false);
  });

  it('useGetVaquinhaHistoryByYear should call fetch by year', () => {
    useGetVaquinhaHistoryByYear(2024);

    const options = mockUseQuery.mock.calls.at(-1)?.[0] as {
      queryKey: (string | number | null)[];
      queryFn: () => void;
      enabled: boolean;
    };

    expect(options.queryKey).toEqual(['vaquinha-history', 'year', 2024]);
    expect(options.enabled).toBe(true);

    options.queryFn();
    expect(mockServices.fetchVaquinhaHistoryByYear).toHaveBeenCalledWith(2024);
  });

  it('useGetAvailableYears should configure query', () => {
    useGetAvailableYears();

    const options = mockUseQuery.mock.calls.at(-1)?.[0] as {
      queryKey: string[];
      queryFn: () => void;
      retry: number;
    };

    expect(options.queryKey).toEqual(['vaquinha-history', 'years']);
    expect(options.queryFn).toBe(mockServices.fetchAvailableYears);
    expect(options.retry).toBe(2);
  });

  it('useAddVaquinhaHistory should call mutation and invalidate cache', async () => {
    const invalidateQueries = vi.fn();
    mockUseQueryClient.mockReturnValue({ invalidateQueries });

    mockServices.addVaquinhaHistory.mockResolvedValue('new-id');

    useAddVaquinhaHistory();

    const options = mockUseMutation.mock.calls.at(-1)?.[0] as {
      mutationFn: (data: VaquinhaHistoryInput) => Promise<string>;
      onSuccess: () => void;
    };

    await options.mutationFn({} as VaquinhaHistoryInput);

    expect(mockServices.addVaquinhaHistory).toHaveBeenCalled();

    options.onSuccess();
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['vaquinha-history'],
    });
  });

  it('useUpdateVaquinhaHistory should call mutation and invalidate cache', async () => {
    const invalidateQueries = vi.fn();
    mockUseQueryClient.mockReturnValue({ invalidateQueries });

    useUpdateVaquinhaHistory();

    const options = mockUseMutation.mock.calls.at(-1)?.[0] as {
      mutationFn: (data: {
        id: string;
        data: Partial<VaquinhaHistoryInput>;
      }) => Promise<void>;
      onSuccess: () => void;
    };

    await options.mutationFn({ id: '1', data: { year: 2024 } });

    expect(mockServices.updateVaquinhaHistory).toHaveBeenCalledWith('1', {
      year: 2024,
    });

    options.onSuccess();
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['vaquinha-history'],
    });
  });

  it('useGetYearAssignments should group the year history by birthday and responsible', async () => {
    const record = {
      id: 'r1',
      year: 2027,
      responsibleId: 2,
      responsibleName: 'Sylvia',
      birthdayPersonId: 1,
      birthdayPersonName: 'Deborah',
      createdAt: '2026-12-01',
    };
    mockServices.fetchVaquinhaHistoryByYear.mockResolvedValue([record]);

    useGetYearAssignments(2027);

    const options = mockUseQuery.mock.calls.at(-1)?.[0] as {
      queryKey: (string | number)[];
      queryFn: () => Promise<unknown>;
      enabled: boolean;
    };

    expect(options.queryKey).toEqual(['vaquinha-history', 'assignments', 2027]);
    expect(options.enabled).toBe(true);
    await expect(options.queryFn()).resolves.toEqual({
      byResponsible: { 2: record },
      byBirthday: { 1: record },
    });
    expect(mockServices.fetchVaquinhaHistoryByYear).toHaveBeenCalledWith(2027);
  });

  it('useGetCurrentYearAssignments should query the current year', () => {
    useGetCurrentYearAssignments();

    const options = mockUseQuery.mock.calls.at(-1)?.[0] as {
      queryKey: (string | number)[];
    };
    expect(options.queryKey).toEqual([
      'vaquinha-history',
      'assignments',
      new Date().getFullYear(),
    ]);
  });

  describe('useGetOrganizerForParticipant', () => {
    const currentYear = new Date().getFullYear();
    const assignmentFor = (year: number, responsibleId: number) => ({
      id: `r-${year}`,
      year,
      responsibleId,
      responsibleName: 'X',
      birthdayPersonId: 1,
      birthdayPersonName: 'Deborah',
      createdAt: '2026-01-01',
    });

    const mockYears = (
      byYear: Record<number, ReturnType<typeof assignmentFor>[]>,
      state: { isLoading?: boolean; isError?: boolean } = {}
    ) => {
      mockUseQuery.mockImplementation(
        (args: { queryKey: (string | number)[]; enabled: boolean }) => {
          const year = args.queryKey[2] as number;
          const records = byYear[year] ?? [];
          return {
            data: args.enabled
              ? {
                  byBirthday: Object.fromEntries(
                    records.map((r) => [r.birthdayPersonId, r])
                  ),
                }
              : undefined,
            isLoading: state.isLoading ?? false,
            isError: state.isError ?? false,
          };
        }
      );
    };

    it('returns the current year assignment without previous one', () => {
      mockYears({ [currentYear]: [assignmentFor(currentYear, 2)] });

      const result = useGetOrganizerForParticipant(1, currentYear);

      expect(result.assignment?.responsibleId).toBe(2);
      expect(result.previousAssignment).toBeNull();
      expect(result.isYearDefined).toBe(true);
      const previousCall = mockUseQuery.mock.calls.at(-1)?.[0] as {
        enabled: boolean;
      };
      expect(previousCall.enabled).toBe(false);
    });

    it('returns previous year assignment when next year is not defined', () => {
      mockYears({ [currentYear]: [assignmentFor(currentYear, 3)] });

      const result = useGetOrganizerForParticipant(1, currentYear + 1);

      expect(result.assignment).toBeNull();
      expect(result.isYearDefined).toBe(false);
      expect(result.previousAssignment?.responsibleId).toBe(3);
    });

    it('returns next year assignment once the draw is done', () => {
      mockYears({
        [currentYear]: [assignmentFor(currentYear, 3)],
        [currentYear + 1]: [assignmentFor(currentYear + 1, 4)],
      });

      const result = useGetOrganizerForParticipant(1, currentYear + 1);

      expect(result.assignment?.responsibleId).toBe(4);
      expect(result.isYearDefined).toBe(true);
    });

    it('propagates loading and error state', () => {
      mockYears({}, { isLoading: true, isError: true });

      const result = useGetOrganizerForParticipant(1, currentYear + 1);

      expect(result.isLoading).toBe(true);
      expect(result.isError).toBe(true);
    });

    it('ignores previous year loading state for the current year', () => {
      mockUseQuery.mockImplementation((args: { enabled: boolean }) => ({
        data: undefined,
        isLoading: !args.enabled,
        isError: !args.enabled,
      }));

      const result = useGetOrganizerForParticipant(1, currentYear);

      expect(result.isLoading).toBe(false);
      expect(result.isError).toBe(false);
      expect(result.isYearDefined).toBe(false);
    });
  });

  it('useDeleteVaquinhaHistory should call mutation and invalidate cache', async () => {
    const invalidateQueries = vi.fn();
    mockUseQueryClient.mockReturnValue({ invalidateQueries });

    useDeleteVaquinhaHistory();

    const options = mockUseMutation.mock.calls.at(-1)?.[0] as {
      mutationFn: (id: string) => Promise<void>;
      onSuccess: () => void;
    };

    await options.mutationFn('1');

    expect(mockServices.deleteVaquinhaHistory).toHaveBeenCalledWith('1');

    options.onSuccess();
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['vaquinha-history'],
    });
  });
});
