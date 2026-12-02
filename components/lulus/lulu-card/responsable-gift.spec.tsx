import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import ResponsableGift from './responsable-gift';
import type { Person } from '../types';

const mockUseGetOrganizerForParticipant = vi.fn();

vi.mock('@/services/queries/vaquinhaHistory', () => ({
  useGetOrganizerForParticipant: (participantId: number, year: number) =>
    mockUseGetOrganizerForParticipant(participantId, year),
}));

vi.mock('@/components/ui/avatar', () => ({
  Avatar: vi.fn(({ children, className }) => (
    <div data-testid="avatar" className={className}>
      {children}
    </div>
  )),
  AvatarImage: vi.fn(({ src, alt }) => (
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img data-testid="avatar-image" data-src={src} data-alt={alt} />
  )),
  AvatarFallback: vi.fn(({ children, className }) => (
    <div data-testid="avatar-fallback" className={className}>
      {children}
    </div>
  )),
}));

vi.mock('../participant-photo', () => ({
  getParticipantPhotoUrl: vi.fn((participant: Person | null) => {
    return participant?.photoURL || null;
  }),
}));

vi.mock('@/components/ui/skeleton', () => ({
  Skeleton: vi.fn(({ className }) => (
    <div data-testid="skeleton" className={className} />
  )),
}));

const mockParticipant = {
  id: 1,
  name: 'John Doe',
  date: '1990-01-15',
  photoURL: 'https://example.com/photo.jpg',
  email: 'john@example.com',
  phone: '1234567890',
  instagram: 'johndoe',
  pix_key: '12345678900',
  pix_key_type: 'cpf',
} as unknown as Person;

const mockParticipants = [
  mockParticipant,
  {
    id: 2,
    name: 'Jane Smith',
    date: '1992-06-20',
    photoURL: 'https://example.com/photo2.jpg',
    email: null,
    phone: null,
    instagram: null,
    pix_key: null,
    pix_key_type: null,
  },
  {
    id: 3,
    name: 'Bob Johnson',
    date: '1985-03-10',
    photoURL: null,
    email: null,
    phone: null,
    instagram: null,
    pix_key: null,
    pix_key_type: null,
  },
] as unknown as Person[];

describe('ResponsableGift', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-01-02T15:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('Next year birthday (birthday already passed this year)', () => {
    const pastBirthday = {
      ...mockParticipant,
      date: '1980-01-01',
    } as unknown as Person;

    const previous = {
      id: 'assignment-2026',
      year: 2026,
      responsibleId: 2,
      responsibleName: 'Jane Smith',
      birthdayPersonId: 1,
      birthdayPersonName: 'John Doe',
      createdAt: '2026-01-01T00:00:00.000Z',
    };

    beforeEach(() => {
      vi.setSystemTime(new Date('2026-12-01T15:00:00Z'));
    });

    it('keeps the current year before December', () => {
      vi.setSystemTime(new Date('2026-11-30T15:00:00Z'));
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: null,
        previousAssignment: null,
        isYearDefined: false,
        isLoading: false,
        isError: false,
      });

      render(
        <ResponsableGift
          participant={pastBirthday}
          participants={mockParticipants}
        />
      );

      expect(mockUseGetOrganizerForParticipant).toHaveBeenCalledWith(1, 2026);
      expect(
        screen.getByText('Não participa da vaquinha este ano')
      ).toBeInTheDocument();
    });

    it('asks for the next birthday year', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: null,
        previousAssignment: null,
        isYearDefined: false,
        isLoading: false,
        isError: false,
      });

      render(
        <ResponsableGift
          participant={pastBirthday}
          participants={mockParticipants}
        />
      );

      expect(mockUseGetOrganizerForParticipant).toHaveBeenCalledWith(1, 2027);
    });

    it('shows pending organizer and previous year organizer', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: null,
        previousAssignment: previous,
        isYearDefined: false,
        isLoading: false,
        isError: false,
      });

      render(
        <ResponsableGift
          participant={pastBirthday}
          participants={mockParticipants}
        />
      );

      expect(screen.getByTestId('organizer-pending')).toBeInTheDocument();
      expect(
        screen.getByText('responsável pela vaquinha · 2027')
      ).toBeInTheDocument();
      expect(screen.getByText('ainda não definida')).toBeInTheDocument();
      expect(screen.getByTestId('previous-organizer')).toHaveTextContent(
        'em 2026 foi Jane Smith'
      );
      expect(screen.getByTestId('avatar')).toHaveClass('h-6', 'w-6');
    });

    it('shows initial fallback for previous organizer without photo', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: null,
        previousAssignment: { ...previous, responsibleId: 3 },
        isYearDefined: false,
        isLoading: false,
        isError: false,
      });

      render(
        <ResponsableGift
          participant={pastBirthday}
          participants={mockParticipants}
        />
      );

      expect(screen.getByTestId('avatar-fallback')).toHaveTextContent('B');
      expect(screen.getByTestId('avatar-fallback')).toHaveClass('text-xs');
    });

    it('hides previous line when there was no organizer last year', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: null,
        previousAssignment: null,
        isYearDefined: false,
        isLoading: false,
        isError: false,
      });

      render(
        <ResponsableGift
          participant={pastBirthday}
          participants={mockParticipants}
        />
      );

      expect(screen.getByText('ainda não definida')).toBeInTheDocument();
      expect(
        screen.queryByTestId('previous-organizer')
      ).not.toBeInTheDocument();
    });

    it('shows the organizer as today once next year draw is done', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: { ...previous, year: 2027, responsibleId: 3 },
        previousAssignment: previous,
        isYearDefined: true,
        isLoading: false,
        isError: false,
      });

      render(
        <ResponsableGift
          participant={pastBirthday}
          participants={mockParticipants}
        />
      );

      expect(screen.getByText('responsável pela vaquinha')).toBeInTheDocument();
      expect(screen.getByText('Bob Johnson')).toBeInTheDocument();
      expect(screen.queryByTestId('organizer-pending')).not.toBeInTheDocument();
      expect(
        screen.queryByTestId('previous-organizer')
      ).not.toBeInTheDocument();
    });

    it('shows not participating in next year when draw is done without her', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: null,
        previousAssignment: previous,
        isYearDefined: true,
        isLoading: false,
        isError: false,
      });

      render(
        <ResponsableGift
          participant={pastBirthday}
          participants={mockParticipants}
        />
      );

      expect(
        screen.getByText('Não participa da vaquinha em 2027')
      ).toBeInTheDocument();
    });
  });

  describe('Loading state', () => {
    it('should render skeleton when isLoading is true', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: null,
        isLoading: true,
        isError: false,
      });

      render(
        <ResponsableGift
          participant={mockParticipant}
          participants={mockParticipants}
        />
      );

      expect(screen.getAllByTestId('skeleton').length).toBeGreaterThan(0);
      expect(
        screen.queryByText('Não participa da vaquinha este ano')
      ).not.toBeInTheDocument();
    });
  });

  describe('No Participation (no assignment)', () => {
    it('should render no participation message when assignment is null', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: null,
        isLoading: false,
        isError: false,
      });

      render(
        <ResponsableGift
          participant={mockParticipant}
          participants={mockParticipants}
        />
      );

      expect(
        screen.getByText('Não participa da vaquinha este ano')
      ).toBeInTheDocument();
    });

    it('should not render avatar when assignment is null', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: null,
        isLoading: false,
        isError: false,
      });

      render(
        <ResponsableGift
          participant={mockParticipant}
          participants={mockParticipants}
        />
      );

      expect(screen.queryByTestId('avatar')).not.toBeInTheDocument();
    });

    it('should apply correct text styling for no participation message', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: null,
        isLoading: false,
        isError: false,
      });

      const { container } = render(
        <ResponsableGift
          participant={mockParticipant}
          participants={mockParticipants}
        />
      );

      const textElement = container.querySelector('p');
      expect(textElement).toHaveTextContent(
        'Não participa da vaquinha este ano'
      );
      expect(textElement).toHaveClass('italic', 'text-muted-foreground');
      expect(container.firstElementChild).toHaveClass('bg-surface-warm');
    });
  });

  describe('Participation (has assignment)', () => {
    it('should render avatar when assignment exists', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: {
          id: 'assignment-1',
          year: 2026,
          responsibleId: 2,
          responsibleName: 'Jane Smith',
          birthdayPersonId: 1,
          birthdayPersonName: 'John Doe',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        isLoading: false,
        isError: false,
      });

      render(
        <ResponsableGift
          participant={mockParticipant}
          participants={mockParticipants}
        />
      );

      expect(screen.getByTestId('avatar')).toBeInTheDocument();
    });

    it('should render avatar image when organizer has photo', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: {
          id: 'assignment-1',
          year: 2026,
          responsibleId: 2,
          responsibleName: 'Jane Smith',
          birthdayPersonId: 1,
          birthdayPersonName: 'John Doe',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        isLoading: false,
        isError: false,
      });

      render(
        <ResponsableGift
          participant={mockParticipant}
          participants={mockParticipants}
        />
      );

      expect(screen.getByTestId('avatar-image')).toBeInTheDocument();
    });

    it('should render avatar fallback when organizer has no photo', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: {
          id: 'assignment-1',
          year: 2026,
          responsibleId: 3,
          responsibleName: 'Bob Johnson',
          birthdayPersonId: 1,
          birthdayPersonName: 'John Doe',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        isLoading: false,
        isError: false,
      });

      render(
        <ResponsableGift
          participant={mockParticipant}
          participants={mockParticipants}
        />
      );

      expect(screen.getByTestId('avatar-fallback')).toBeInTheDocument();
    });

    it('should render organizer name', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: {
          id: 'assignment-1',
          year: 2026,
          responsibleId: 2,
          responsibleName: 'Jane Smith',
          birthdayPersonId: 1,
          birthdayPersonName: 'John Doe',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        isLoading: false,
        isError: false,
      });

      render(
        <ResponsableGift
          participant={mockParticipant}
          participants={mockParticipants}
        />
      );

      expect(screen.getByText(/Jane Smith/)).toBeInTheDocument();
    });

    it('should render responsible message text', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: {
          id: 'assignment-1',
          year: 2026,
          responsibleId: 2,
          responsibleName: 'Jane Smith',
          birthdayPersonId: 1,
          birthdayPersonName: 'John Doe',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        isLoading: false,
        isError: false,
      });

      render(
        <ResponsableGift
          participant={mockParticipant}
          participants={mockParticipants}
        />
      );

      expect(screen.getByText('responsável pela vaquinha')).toHaveClass(
        'text-gold'
      );
      expect(screen.getByText('Jane Smith')).toHaveClass(
        'font-serif',
        'text-primary'
      );
    });

    it('should apply correct avatar classes', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: {
          id: 'assignment-1',
          year: 2026,
          responsibleId: 2,
          responsibleName: 'Jane Smith',
          birthdayPersonId: 1,
          birthdayPersonName: 'John Doe',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        isLoading: false,
        isError: false,
      });

      render(
        <ResponsableGift
          participant={mockParticipant}
          participants={mockParticipants}
        />
      );

      const avatar = screen.getByTestId('avatar');
      expect(avatar).toHaveClass('h-10', 'w-10', 'ring-accent');
    });

    it('should render fallback with first letter of name', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: {
          id: 'assignment-1',
          year: 2026,
          responsibleId: 3,
          responsibleName: 'Bob Johnson',
          birthdayPersonId: 1,
          birthdayPersonName: 'John Doe',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        isLoading: false,
        isError: false,
      });

      render(
        <ResponsableGift
          participant={mockParticipant}
          participants={mockParticipants}
        />
      );

      expect(screen.getByTestId('avatar-fallback')).toHaveTextContent('B');
    });

    it('should render no participation when organizer not found in participants', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: {
          id: 'assignment-1',
          year: 2026,
          responsibleId: 999,
          responsibleName: 'Unknown Person',
          birthdayPersonId: 1,
          birthdayPersonName: 'John Doe',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        isLoading: false,
        isError: false,
      });

      render(
        <ResponsableGift
          participant={mockParticipant}
          participants={mockParticipants}
        />
      );

      expect(
        screen.getByText('Não participa da vaquinha este ano')
      ).toBeInTheDocument();
    });
  });

  describe('useMemo Behavior', () => {
    it('should calculate responsable correctly from participants array', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: {
          id: 'assignment-1',
          year: 2026,
          responsibleId: 2,
          responsibleName: 'Jane Smith',
          birthdayPersonId: 1,
          birthdayPersonName: 'John Doe',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        isLoading: false,
        isError: false,
      });

      render(
        <ResponsableGift
          participant={mockParticipant}
          participants={mockParticipants}
        />
      );

      expect(screen.getByText(/Jane Smith/)).toBeInTheDocument();
    });

    it('should recalculate when participants array changes', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: {
          id: 'assignment-1',
          year: 2026,
          responsibleId: 2,
          responsibleName: 'Jane Smith',
          birthdayPersonId: 1,
          birthdayPersonName: 'John Doe',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        isLoading: false,
        isError: false,
      });

      const { rerender } = render(
        <ResponsableGift
          participant={mockParticipant}
          participants={mockParticipants}
        />
      );

      expect(screen.getByText(/Jane Smith/)).toBeInTheDocument();

      const newParticipants = [
        mockParticipant,
        {
          id: 2,
          name: 'Updated Name',
          date: '1992-06-20',
          photoURL: null,
          email: null,
          phone: null,
          instagram: null,
          pix_key: null,
          pix_key_type: null,
        },
      ] as unknown as Person[];

      rerender(
        <ResponsableGift
          participant={mockParticipant}
          participants={newParticipants}
        />
      );

      expect(screen.getByText(/Updated Name/)).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('should render no participation when participants array is empty', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: {
          id: 'assignment-1',
          year: 2026,
          responsibleId: 2,
          responsibleName: 'Jane Smith',
          birthdayPersonId: 1,
          birthdayPersonName: 'John Doe',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        isLoading: false,
        isError: false,
      });

      render(
        <ResponsableGift participant={mockParticipant} participants={[]} />
      );

      expect(
        screen.getByText('Não participa da vaquinha este ano')
      ).toBeInTheDocument();
    });

    it('should handle organizer with very long name', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: {
          id: 'assignment-1',
          year: 2026,
          responsibleId: 2,
          responsibleName: 'Jane Smith',
          birthdayPersonId: 1,
          birthdayPersonName: 'John Doe',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        isLoading: false,
        isError: false,
      });

      const longNameParticipants = [
        mockParticipant,
        {
          id: 2,
          name: 'A'.repeat(100),
          date: '1992-06-20',
          photoURL: null,
          email: null,
          phone: null,
          instagram: null,
          pix_key: null,
          pix_key_type: null,
        },
      ] as unknown as Person[];

      render(
        <ResponsableGift
          participant={mockParticipant}
          participants={longNameParticipants}
        />
      );

      expect(screen.getByText(/A{100}/)).toBeInTheDocument();
    });

    it('should handle organizer with special characters in name', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: {
          id: 'assignment-1',
          year: 2026,
          responsibleId: 2,
          responsibleName: "João D'Silva",
          birthdayPersonId: 1,
          birthdayPersonName: 'John Doe',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        isLoading: false,
        isError: false,
      });

      const specialCharParticipants = [
        mockParticipant,
        {
          id: 2,
          name: "João D'Silva",
          date: '1992-06-20',
          photoURL: null,
          email: null,
          phone: null,
          instagram: null,
          pix_key: null,
          pix_key_type: null,
        },
      ] as unknown as Person[];

      render(
        <ResponsableGift
          participant={mockParticipant}
          participants={specialCharParticipants}
        />
      );

      expect(
        screen.getByText((content) => content.includes("João D'Silva"))
      ).toBeInTheDocument();
    });
  });

  describe('Layout Structure', () => {
    it('should render with correct container class', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: {
          id: 'assignment-1',
          year: 2026,
          responsibleId: 2,
          responsibleName: 'Jane Smith',
          birthdayPersonId: 1,
          birthdayPersonName: 'John Doe',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        isLoading: false,
        isError: false,
      });

      const { container } = render(
        <ResponsableGift
          participant={mockParticipant}
          participants={mockParticipants}
        />
      );

      const divElement = container.querySelector('div.bg-surface-warm');
      expect(divElement).toBeInTheDocument();
    });

    it('should render avatar and name in flex container', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: {
          id: 'assignment-1',
          year: 2026,
          responsibleId: 2,
          responsibleName: 'Jane Smith',
          birthdayPersonId: 1,
          birthdayPersonName: 'John Doe',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        isLoading: false,
        isError: false,
      });

      const { container } = render(
        <ResponsableGift
          participant={mockParticipant}
          participants={mockParticipants}
        />
      );

      const flexContainer = container.querySelector('div.flex.items-center');
      expect(flexContainer).toBeInTheDocument();
    });

    it('should have correct gap between avatar and text', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: {
          id: 'assignment-1',
          year: 2026,
          responsibleId: 2,
          responsibleName: 'Jane Smith',
          birthdayPersonId: 1,
          birthdayPersonName: 'John Doe',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        isLoading: false,
        isError: false,
      });

      const { container } = render(
        <ResponsableGift
          participant={mockParticipant}
          participants={mockParticipants}
        />
      );

      const flexContainer = container.querySelector('div.flex');
      expect(flexContainer).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should render avatar with semantic structure', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: {
          id: 'assignment-1',
          year: 2026,
          responsibleId: 2,
          responsibleName: 'Jane Smith',
          birthdayPersonId: 1,
          birthdayPersonName: 'John Doe',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        isLoading: false,
        isError: false,
      });

      render(
        <ResponsableGift
          participant={mockParticipant}
          participants={mockParticipants}
        />
      );

      const avatar = screen.getByTestId('avatar');
      expect(avatar).toBeInTheDocument();
    });

    it('should have descriptive text for screen readers', () => {
      mockUseGetOrganizerForParticipant.mockReturnValue({
        assignment: {
          id: 'assignment-1',
          year: 2026,
          responsibleId: 2,
          responsibleName: 'Jane Smith',
          birthdayPersonId: 1,
          birthdayPersonName: 'John Doe',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        isLoading: false,
        isError: false,
      });

      render(
        <ResponsableGift
          participant={mockParticipant}
          participants={mockParticipants}
        />
      );

      expect(screen.getByText('responsável pela vaquinha')).toBeInTheDocument();
      expect(screen.getByText(/Jane Smith/)).toBeInTheDocument();
    });
  });
});
