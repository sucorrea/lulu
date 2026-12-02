'use client';
import { useMemo } from 'react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { Person } from '../types';
import { getParticipantPhotoUrl } from '../participant-photo';
import { getTodayKey, getVaquinhaYear, todayFromKey } from '../birthday';
import { useGetOrganizerForParticipant } from '@/services/queries/vaquinhaHistory';

interface ResponsableGiftProps {
  participant: Person;
  participants: Person[];
}

interface OrganizerAvatarProps {
  organizer: Person;
  small?: boolean;
}

const OrganizerAvatar = ({
  organizer,
  small = false,
}: OrganizerAvatarProps) => (
  <Avatar
    className={cn(
      small
        ? 'h-6 w-6 ring-1 ring-accent'
        : 'h-10 w-10 ring-2 ring-accent ring-offset-2 ring-offset-surface-warm'
    )}
    key={getParticipantPhotoUrl(organizer)}
  >
    <AvatarImage
      src={getParticipantPhotoUrl(organizer)}
      alt={organizer.name}
      width={small ? 24 : 40}
      height={small ? 24 : 40}
    />
    <AvatarFallback
      className={cn(
        'bg-primary font-bold text-primary-foreground',
        small ? 'text-xs' : 'text-sm'
      )}
    >
      {(organizer.name ?? '').charAt(0).toUpperCase() || '?'}
    </AvatarFallback>
  </Avatar>
);

const findParticipant = (participants: Person[], id: number | undefined) =>
  id === undefined ? null : (participants.find((p) => p.id === id) ?? null);

const ResponsableGift = ({
  participant,
  participants,
}: ResponsableGiftProps) => {
  const { year, isFutureYear } = useMemo(() => {
    const today = todayFromKey(getTodayKey());
    const nextYear = getVaquinhaYear(participant.date, today);
    return { year: nextYear, isFutureYear: nextYear > today.getFullYear() };
  }, [participant.date]);

  const { assignment, previousAssignment, isYearDefined, isLoading } =
    useGetOrganizerForParticipant(participant.id, year);

  const organizer = useMemo(
    () => findParticipant(participants, assignment?.responsibleId),
    [assignment, participants]
  );

  const previousOrganizer = useMemo(
    () => findParticipant(participants, previousAssignment?.responsibleId),
    [previousAssignment, participants]
  );

  if (isLoading) {
    return (
      <div className="flex items-center gap-2.5 rounded-2xl bg-surface-warm p-2.5">
        <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
        <div className="flex flex-col gap-1">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-4 w-20" />
        </div>
      </div>
    );
  }

  if (isFutureYear && !isYearDefined) {
    return (
      <div data-testid="organizer-pending">
        <div className="flex items-center gap-2.5 rounded-2xl bg-surface-warm p-2.5">
          <div
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-accent font-bold text-gold"
          >
            ?
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-widest text-gold">
              {`responsável pela vaquinha · ${year}`}
            </p>
            <p className="font-serif text-xl font-bold italic leading-tight text-muted-foreground">
              ainda não definida
            </p>
          </div>
        </div>
        {previousOrganizer && (
          <p
            data-testid="previous-organizer"
            className="mt-2 flex items-center gap-1.5 px-1 text-sm text-muted-foreground"
          >
            <OrganizerAvatar organizer={previousOrganizer} small />
            <span>
              em {year - 1} foi{' '}
              <span className="font-bold text-primary">
                {previousOrganizer.name}
              </span>
            </span>
          </p>
        )}
      </div>
    );
  }

  if (!assignment || !organizer) {
    return (
      <div className="flex items-center justify-center rounded-2xl bg-surface-warm p-2.5">
        <p className="text-sm italic text-muted-foreground">
          {isFutureYear
            ? `Não participa da vaquinha em ${year}`
            : 'Não participa da vaquinha este ano'}
        </p>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5 rounded-2xl bg-surface-warm p-2.5">
      <OrganizerAvatar organizer={organizer} />
      <div className="min-w-0">
        <p className="text-xs font-bold tracking-widest text-gold">
          responsável pela vaquinha
        </p>
        <p className="break-words font-serif text-xl font-bold leading-tight text-primary">
          {organizer.name}
        </p>
      </div>
    </div>
  );
};

export default ResponsableGift;
