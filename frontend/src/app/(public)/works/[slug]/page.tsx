import WorkGallery from '@/components/works/WorkGallerey';
import { API_URL } from '@/lib/api';
import Link from 'next/link';

type WorkMedia = {
  id: number;
  url: string;
  publicId: string;
  type: 'image' | 'video';
  sortOrder: number;
  workId: number;

};

type Work = {
  id: number;
  title: string;
  slug: string;
  description: string | null;

  imageUrl: string | null;
  imagePublicId: string | null;
  imageUrls: string[];

  mediums: string[];

  eventName: string | null;
  curator: string | null;
  organizer: string | null;
  supportedBy: string | null;
  theme: string | null;
  place: string | null;
  photographer: string | null;
  soundBy?: string | null;
  material: string | null;
  dimensions: string | null;
  year: string | null;

  isPublished: boolean;

  media: WorkMedia[];
  links: WorkLink[];
};

type WorkLink = {
  id: number;
  label: string;
  url: string;
  sortOrder: number;
  workId: number;
};



async function getWork(
  slug: string,
): Promise<Work | null> {
  const response = await fetch(
    `${API_URL}/works/slug/${encodeURIComponent(slug)}`,
    {
      cache: 'no-store',
    },
  );

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error('Failed to fetch work');
  }

  const work: Work = await response.json();

  if (!work || !work.isPublished) {
    return null;
  }

  return work;
}

export default async function WorkDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const work = await getWork(slug);

  if (!work) {
    return (
      <main className="min-h-screen bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <p className="text-sm text-neutral-500">
            Work not found.
          </p>
        </div>
      </main>
    );
  }

  const galleryMedia: WorkMedia[] = [];

  const seenUrls = new Set<string>();
  const seenPublicIds = new Set<string>();

  function addMedia(item: WorkMedia) {
    if (seenUrls.has(item.url)) return;

    if (
      item.publicId &&
      seenPublicIds.has(item.publicId)
    ) {
      return;
    }

    galleryMedia.push(item);
    seenUrls.add(item.url);

    if (item.publicId) {
      seenPublicIds.add(item.publicId);
    }
  }

  const sortedMedia = [...(work.media ?? [])].sort(
    (a, b) => a.sortOrder - b.sortOrder,
  );

  // Cover image
  if (work.imageUrl) {
    const existingCover = sortedMedia.find(
      (item) =>
        item.type === 'image' &&
        (
          item.url === work.imageUrl ||
          (
            work.imagePublicId &&
            item.publicId === work.imagePublicId
          )
        ),
    );

    addMedia(
      existingCover ?? {
        id: -1,
        url: work.imageUrl,
        publicId: work.imagePublicId ?? '',
        type: 'image',
        sortOrder: -1,
        workId: work.id,
      },
    );
  }

  // Gallery images and videos
  for (const item of sortedMedia) {
    addMedia(item);
  }

  // Legacy images
  for (const [index, url] of (work.imageUrls ?? []).entries()) {
    if (!url) continue;

    addMedia({
      id: -2 - index,
      url,
      publicId: '',
      type: 'image',
      sortOrder: sortedMedia.length + index,
      workId: work.id,
    });
  }

  return (
    <main className="min-h-screen bg-white">

      {/* Full-width hero cover image */}

      <div className="relative h-[260px] w-full overflow-hidden bg-neutral-800 sm:h-[340px] lg:h-[28vw]">

        {work.imageUrl && (
          <img
            src={work.imageUrl}
            alt={work.title}
            className="absolute inset-0 h-full w-full object-cover object-center"
            fetchPriority="high"
          />
        )}

        {/* Dark overlay */}

        <div className="absolute inset-0 bg-black/20" />

        {/* Header gradient */}

        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/40 to-transparent" />

      </div>

      {/* Work detail content */}

      <div className="mx-auto max-w-[1600px] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">

        <h1 className="mb-8 font-display text-4xl font-medium tracking-tight text-neutral-950 lg:text-5xl">
          {work.title}
        </h1>


        <div className="grid grid-cols-1 gap-10 border-t border-neutral-200 pt-10 lg:grid-cols-[380px_minmax(0,1fr)] lg:gap-16">

          <aside className="space-y-6 text-sm">
            {work.mediums.length > 0 && (
              <div className="grid grid-cols-[100px_minmax(0,1fr)] items-baseline gap-x-4">
                <span className="text-xs uppercase tracking-wider text-neutral-400">
                  Medium
                </span>
                <span className="text-neutral-900">
                  {work.mediums.join(', ')}
                </span>
              </div>
            )}

            {work.eventName && (
              <div className="grid grid-cols-[100px_minmax(0,1fr)] gap-x-4">
                <span className="text-xs uppercase tracking-wider text-neutral-400">
                  Event
                </span>
                <span className="text-neutral-900">
                  {work.eventName}
                </span>
              </div>
            )}
            {work.curator && (
              <div className="grid grid-cols-[100px_minmax(0,1fr)] gap-x-4">
                <span className="text-xs uppercase tracking-wider text-neutral-400">
                  Curator
                </span>
                <span className="min-w-0 break-words text-neutral-900">
                  {work.curator}
                </span>
              </div>
            )}

            {work.organizer && (
              <div className="grid grid-cols-[100px_minmax(0,1fr)] gap-x-4">
                <span className="text-xs uppercase tracking-wider text-neutral-400">
                  Organizer
                </span>
                <span className="min-w-0 break-words text-neutral-900">
                  {work.organizer}
                </span>
              </div>
            )}

            {work.supportedBy && (
              <div className="grid grid-cols-[100px_minmax(0,1fr)] gap-x-4">
                <span className="text-xs uppercase tracking-wider text-neutral-400">
                  Supported by
                </span>
                <span className="min-w-0 break-words text-neutral-900">
                  {work.supportedBy}
                </span>
              </div>
            )}

            {work.theme && (
              <div className="grid grid-cols-[100px_minmax(0,1fr)] gap-x-4">
                <span className="text-xs uppercase tracking-wider text-neutral-400">
                  Theme
                </span>
                <span className="text-neutral-900">
                  {work.theme}
                </span>
              </div>
            )}

            {work.year && (
              <div className="grid grid-cols-[100px_minmax(0,1fr)] gap-x-4">
                <span className="text-xs uppercase tracking-wider text-neutral-400">
                  Date
                </span>
                <span className="text-neutral-900">
                  {work.year}
                </span>
              </div>
            )}

            {work.place && (
              <div className="grid grid-cols-[100px_minmax(0,1fr)] gap-x-4">
                <span className="text-xs uppercase tracking-wider text-neutral-400">
                  Place
                </span>
                <span className="min-w-0 break-words text-neutral-900">
                  {work.place}
                </span>
              </div>
            )}

            {work.material && (
              <div className="grid grid-cols-[100px_minmax(0,1fr)] gap-x-4">
                <span className="text-xs uppercase tracking-wider text-neutral-400">
                  Material
                </span>
                <span className="min-w-0 break-words text-neutral-900">
                  {work.material}
                </span>
              </div>
            )}

            {work.dimensions && (
              <div className="grid grid-cols-[100px_minmax(0,1fr)] gap-x-4">
                <span className="text-xs uppercase tracking-wider text-neutral-400">
                  Dimensions
                </span>
                <span className="min-w-0 break-words text-neutral-900">
                  {work.dimensions}
                </span>
              </div>
            )}

            {work.links?.length > 0 && (
              <div className="grid grid-cols-[100px_minmax(0,1fr)] gap-x-4">
                <span className="text-xs uppercase tracking-wider text-neutral-400">
                  Links
                </span>

                <div className="min-w-0 space-y-2">
                  {[...work.links]
                    .sort((a, b) => a.sortOrder - b.sortOrder)
                    .map((link) => (
                      <a
                        key={link.id}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex w-fit max-w-full items-center gap-1.5 text-sm text-neutral-900 transition-colors hover:text-neutral-500"
                      >
                        <span className="min-w-0 break-words">
                          {link.label}
                        </span>

                        <span
                          aria-hidden="true"
                          className="shrink-0 text-xs"
                        >
                          🔗
                        </span>
                      </a>
                    ))}
                </div>
              </div>
            )}
            {work.photographer && (
              <div className="grid grid-cols-[100px_minmax(0,1fr)] gap-x-4">
                <span className="text-xs uppercase tracking-wider text-neutral-400">
                  Photographer
                </span>
                <span className="min-w-0 break-words text-neutral-900">
                  {work.photographer}
                </span>
              </div>
            )}
            {work.soundBy?.trim() && (
              <div className="grid grid-cols-[100px_minmax(0,1fr)] gap-x-4">
                <span className="text-xs uppercase tracking-wider text-neutral-400">
                  Sound by
                </span>
                <span className="min-w-0 break-words text-neutral-900">
                  {work.soundBy}
                </span>
              </div>
            )}

          </aside>


          <section>
            {work.description && (
              <div className="w-full">
                <p className="whitespace-pre-line text-justify text-base leading-8 text-neutral-700 sm:text-lg">
                  {work.description}
                </p>
              </div>
            )}
          </section>
        </div>

        <WorkGallery
          media={galleryMedia}
          workTitle={work.title} />
        <div className="mt-20 border-t border-neutral-200 pt-8">
          <Link
            href="/works"
            className="text-xs uppercase tracking-[0.12em] text-neutral-400 transition-colors hover:text-neutral-950"
          >
            ← Back to Projects
          </Link>
        </div>
      </div>


    </main>
  );
}