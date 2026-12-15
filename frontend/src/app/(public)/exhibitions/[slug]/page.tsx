
import Link from 'next/link';
import { notFound } from 'next/navigation';

import ExhibitionGallery from '@/components/ExhibitionGallery';
import CuratorialText from '@/components/CuratorialText';
import ExhibitionBanner from '@/components/admin/ExhibitionBanner';

type ExhibitionMedia = {
    id: number;
    url: string;
    publicId: string;
    type: string;
    sortOrder: number;
};

type Exhibition = {
    id: number;
    name: string;
    slug: string;
    exhibitionType?: string | null;
    mediums?: string[];

    curatorialText: string | null;

    // External Link
    linkTitle: string | null;
    link: string | null;

    // Exhibition Poster
    coverUrl: string | null;

    // Exhibition Banner
    bannerUrl?: string | null;
    bannerPublicId?: string | null;
    bannerType?: 'image' | 'video' | null;

    // Banner Position
    bannerPositionX?: number;
    bannerPositionY?: number;

    venue: string | null;
    venueUrl?: string | null;
    location: string | null;
    curator?: string | null;
    supportedBy: string | null;
    startDate: string | null;
    endDate: string | null;
    photographer: string | null;
    soundBy?: string | null;
    isPublished: boolean;
    media: ExhibitionMedia[];
};

type PageProps = {
    params: Promise<{ slug: string }>;
};

const API_URL =
    process.env.NEXT_PUBLIC_API_URL ??
    'http://localhost:3001';

// ==========================================
// FETCH EXHIBITION
// ==========================================

async function getExhibition(
    slug: string,
): Promise<Exhibition | null> {
    const response = await fetch(
        `${API_URL}/exhibitions/slug/${encodeURIComponent(slug)}`,
        {
            cache: 'no-store',
        },
    );

    if (response.status === 404) {
        return null;
    }

    if (!response.ok) {
        throw new Error(
            'Failed to fetch exhibition',
        );
    }

    const exhibition: Exhibition =
        await response.json();

    if (!exhibition.isPublished) {
        return null;
    }

    return exhibition;
}

// ==========================================
// FORMAT EXHIBITION DATE
// ==========================================

function formatDateRange(
    startDate: string | null,
    endDate: string | null,
): string {
    if (!startDate && !endDate) return '';

    const format = (date: string) =>
        new Date(date).toLocaleDateString(
            'en-US',
            {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
                timeZone: 'UTC',
            },
        );

    if (!startDate) return format(endDate!);
    if (!endDate) return format(startDate);

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (start.getTime() === end.getTime()) {
        return format(startDate);
    }

    const sameYear =
        start.getUTCFullYear() ===
        end.getUTCFullYear();

    const sameMonth =
        sameYear &&
        start.getUTCMonth() ===
        end.getUTCMonth();

    if (sameMonth) {
        const month =
            start.toLocaleDateString(
                'en-US',
                {
                    month: 'long',
                    timeZone: 'UTC',
                },
            );

        return `${month} ${start.getUTCDate()}–${end.getUTCDate()}, ${start.getUTCFullYear()}`;
    }

    if (sameYear) {
        const startText =
            start.toLocaleDateString(
                'en-US',
                {
                    month: 'long',
                    day: 'numeric',
                    timeZone: 'UTC',
                },
            );

        return `${startText} – ${format(endDate)}`;
    }

    return `${format(startDate)} – ${format(endDate)}`;
}

// ==========================================
// VALIDATE EXTERNAL LINK
// ==========================================

function getExternalUrl(
    value: string | null,
): string | null {
    if (!value?.trim()) return null;

    try {
        const url = new URL(value.trim());

        if (
            url.protocol !== 'https:' &&
            url.protocol !== 'http:'
        ) {
            return null;
        }

        return url.toString();
    } catch {
        return null;
    }
}

// ==========================================
// EXHIBITION DETAIL PAGE
// ==========================================

export default async function ExhibitionDetailPage({
    params,
}: PageProps) {
    const { slug } = await params;

    const exhibition =
        await getExhibition(slug);

    if (!exhibition) {
        notFound();
    }

    const dateRange = formatDateRange(
        exhibition.startDate,
        exhibition.endDate,
    );

    const externalUrl =
        getExternalUrl(exhibition.link);

    const venueUrl =
        getExternalUrl(exhibition.venueUrl ?? null);
    // ======================================
    // BANNER DATA
    // ======================================

    const bannerUrl = exhibition.bannerUrl;

    const bannerType = exhibition.bannerType;

    const bannerPositionX =
        exhibition.bannerPositionX ?? 50;

    const bannerPositionY =
        exhibition.bannerPositionY ?? 50;

    const hasBanner = Boolean(
        bannerUrl &&
        (
            bannerType === 'image' ||
            bannerType === 'video'
        ),
    );
    const hasCuratorialText = Boolean(
        exhibition.curatorialText?.trim(),
    );

    const exhibitionCategories = [
        exhibition.exhibitionType ?? '',
        ...(exhibition.mediums ?? []),
    ]
        .map((value) => value.trim())
        .filter(Boolean);
    return (
        <main className="min-h-screen bg-white">

            {/* ==================================
                FULL-WIDTH EXHIBITION BANNER
            ================================== */}

            {bannerUrl &&
                (
                    bannerType === 'image' ||
                    bannerType === 'video'
                ) && (
                    <ExhibitionBanner
                        url={bannerUrl}
                        type={bannerType}
                        exhibitionName={
                            exhibition.name
                        }
                        positionX={bannerPositionX}
                        positionY={bannerPositionY}
                    />
                )}

            {/* ==================================
                EXHIBITION CONTENT
            ================================== */}

            <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-8">

                {/* ==================================
    EXHIBITION INFORMATION & TEXT
================================== */}

                <div
                    className={`grid grid-cols-1 items-start gap-10 ${hasCuratorialText
                        ? 'lg:grid-cols-[2fr_3fr] lg:gap-16 xl:gap-24'
                        : ''
                        } ${hasBanner
                            ? 'pt-12 sm:pt-16 lg:pt-20'
                            : 'pt-16 sm:pt-24'
                        }`}
                >

                    {/* ==================================
        LEFT — TITLE & INFORMATION
    ================================== */}

                    <header
                        className={`min-w-0 ${hasCuratorialText
                            ? 'text-left'
                            : 'mx-auto max-w-5xl text-center'
                            }`}
                    >

                        {/* EXHIBITION TYPE & ART CATEGORIES */}

                        {exhibitionCategories.length > 0 && (
                            <p className="mb-4 break-words text-[11px] font-normal uppercase leading-relaxed tracking-[0.14em] text-neutral-500 sm:mb-5 sm:text-xs">
                                {exhibitionCategories.join(' · ')}
                            </p>
                        )}

                        {/* EXHIBITION TITLE */}

                        <h1 className="font-display break-words text-4xl font-medium leading-[1.05] tracking-tight text-neutral-950 sm:text-5xl lg:text-6xl xl:text-7xl">
                            {exhibition.name}
                        </h1>

                        {/* EXHIBITION INFORMATION */}

                        <div className="space-y-1.5 mt-6 text-sm leading-6 text-neutral-600 sm:text-base">

                            {/* VENUE */}

                            {exhibition.venue && (
                                <p>
                                    {venueUrl ? (
                                        <a
                                            href={venueUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1.5 transition-colors hover:text-neutral-950
                                            "
                                        >
                                            {exhibition.venue}

                                            <span
                                                aria-hidden="true"
                                                className="text-xs"
                                            >
                                                🔗
                                            </span>
                                        </a>
                                    ) : (
                                        exhibition.venue
                                    )}
                                </p>
                            )}

                            {/* LOCATION */}

                            {exhibition.location && (
                                <p>{exhibition.location}</p>
                            )}

                            {/* DATE */}

                            {dateRange && (
                                <p>{dateRange}</p>
                            )}
                            {/* CURATOR */}

                            {exhibition.curator?.trim() && (
                                <div className="flex items-baseline gap-2">

                                    <p className="shrink-0 text-sm text-neutral-700">
                                        Curator
                                    </p>

                                    <p className="min-w-0 whitespace-pre-line break-words text-sm text-neutral-700">
                                        {exhibition.curator}
                                    </p>

                                </div>
                            )}

                            {/* SUPPORTED BY */}

                            {exhibition.supportedBy?.trim() && (
                                <div className=" grid grid-cols-[100px_minmax(0,1fr)] items-baseline ">

                                    <p className="text-sm text-neutral-700">
                                        Supported by
                                    </p>

                                    <p className=" whitespace-pre-line text-sm text-neutral-700">
                                        {exhibition.supportedBy}
                                    </p>

                                </div>
                            )}
                            {/* SOUND BY */}

                            {exhibition.soundBy?.trim() && (
                                <div className="flex items-baseline gap-2">

                                    <p className="shrink-0 text-sm text-neutral-700">
                                        Sound by
                                    </p>

                                    <p className="min-w-0 whitespace-pre-line break-words text-sm text-neutral-700">
                                        {exhibition.soundBy}
                                    </p>

                                </div>
                            )}

                        </div>

                        {/* EXTERNAL LINK */}

                        {externalUrl && (
                            <a
                                href={externalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group inline-flex items-center gap-2 text-sm text-neutral-600 transition-colors hover:text-neutral-950"
                            >
                                <span className="underline-offset-4 group-hover:underline">
                                    {exhibition.linkTitle?.trim() ||
                                        'View Exhibition'}
                                </span>

                                <span
                                    aria-hidden="true"
                                    className="shrink-0 text-xs"
                                >
                                    🔗
                                </span>
                            </a>
                        )}
                        {/* PHOTOGRAPHER */}

                        {exhibition.photographer && (
                            <div className="mt-1">

                                <p className="text-sm text-neutral-700">
                                    Photography by{' '}

                                    <span className="text-neutral-700">
                                        {exhibition.photographer}
                                    </span>
                                </p>

                            </div>
                        )}

                    </header>

                    {/* ==================================
        RIGHT — CURATORIAL TEXT
    ================================== */}

                    {hasCuratorialText && exhibition.curatorialText && (
                        <section className="min-w-0 w-full">

                            <CuratorialText
                                text={exhibition.curatorialText}
                            />

                        </section>
                    )}

                </div>

                {/* ==================================
                    EXHIBITION GALLERY
                ================================== */}

                {exhibition.media?.length > 0 && (
                    <section className="mt-16 sm:mt-20">

                        <ExhibitionGallery
                            media={exhibition.media}
                            exhibitionName={
                                exhibition.name
                            }
                        />

                    </section>
                )}



                {/* FOOTER NAVIGATION */}

                <div className="mt-20 border-t border-neutral-200 pb-12 pt-8">

                    <Link
                        href="/exhibitions"
                        className="text-xs uppercase tracking-[0.12em] text-neutral-400 transition-colors hover:text-neutral-950"
                    >
                        ← Back to Exhibitions
                    </Link>

                </div>

            </div>

        </main>
    );
}
