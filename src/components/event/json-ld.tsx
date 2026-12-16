import { appUrl, formatEventDate } from "@/lib/utils";
import { categoryLabel } from "@/lib/constants";

type EventLd = {
  slug: string;
  title: string;
  description: string;
  category: string;
  coverImage: string;
  venue: string;
  address?: string | null;
  city: string;
  startsAt: Date;
  endsAt: Date;
  organizer: { name: string };
  _count: { attendances: number };
};

export function EventJsonLd({ event }: { event: EventLd }) {
  const ld = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.description.slice(0, 300),
    image: event.coverImage,
    startDate: event.startsAt.toISOString(),
    endDate: event.endsAt.toISOString(),
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    location: {
      "@type": "Place",
      name: event.venue,
      address: {
        "@type": "PostalAddress",
        addressLocality: event.city,
        ...(event.address ? { streetAddress: event.address } : {}),
      },
    },
    organizer: {
      "@type": "Person",
      name: event.organizer.name,
    },
    url: appUrl(`/e/${event.slug}`),
    isAccessibleForFree: true,
    ...(event._count.attendances > 0 ? { maximumAttendeeCapacity: undefined, remainingAttendeeCapacity: undefined } : {}),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }}
    />
  );
}
