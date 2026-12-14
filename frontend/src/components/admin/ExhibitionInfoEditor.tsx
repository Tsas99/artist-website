
'use client';

import { useState } from 'react';
import { adminFetch } from '@/lib/admin-fetch';

export type ExhibitionMedia = {
    id: number;
    url: string;
    publicId: string;
    type: string;
    sortOrder: number;
};

export type Exhibition = {
    id: number;
    name: string;
    slug: string;
    venue: string | null;
    exhibitionType?: string | null;
    mediums?: string[];
    venueUrl?: string | null;
    location: string | null;
    curator: string | null;
    supportedBy: string | null;
    photographer: string | null;
    soundBy?: string | null;
    startDate: string | null;
    endDate: string | null;
    curatorialText: string | null;
    linkTitle: string | null;
    link: string | null;
    coverUrl: string | null;
    coverPublicId: string | null;
    bannerUrl?: string | null;
    bannerPublicId?: string | null;
    bannerType?: 'image' | 'video' | null;
    bannerPositionX?: number;
    bannerPositionY?: number;
    isPublished: boolean;
    media: ExhibitionMedia[];
};

type Props = {
    exhibition: Exhibition;
    onExhibitionChange: (exhibition: Exhibition) => void;
    onError: (message: string) => void;
};

function dateValue(value: string | null) {
    return value ? value.slice(0, 10) : '';
}

export default function ExhibitionInfoEditor({
    exhibition,
    onExhibitionChange,
    onError,
}: Props) {
    const [name, setName] = useState(exhibition.name);
    const [slug, setSlug] = useState(exhibition.slug);
    const [exhibitionType, setExhibitionType] = useState(
        exhibition.exhibitionType ?? '',
    );

    const [mediums, setMediums] = useState<string[]>(
        exhibition.mediums ?? [],
    );

    const [mediumInput, setMediumInput] = useState('');

    const [venue, setVenue] = useState(
        exhibition.venue ?? '',
    );
    const [venueUrl, setVenueUrl] = useState(
        exhibition.venueUrl ?? '',
    );

    const [location, setLocation] = useState(
        exhibition.location ?? '',
    );
    const [curator, setCurator] = useState(
        exhibition.curator ?? '',
    );

    const [supportedBy, setSupportedBy] = useState(
        exhibition.supportedBy ?? '',
    );
    const [photographer, setPhotographer] = useState(
        exhibition.photographer ?? '',
    );
    const [soundBy, setSoundBy] = useState(
        exhibition.soundBy ?? '',
    );

    const [startDate, setStartDate] = useState(
        dateValue(exhibition.startDate),
    );

    const [endDate, setEndDate] = useState(
        dateValue(exhibition.endDate),
    );

    const [curatorialText, setCuratorialText] =
        useState(exhibition.curatorialText ?? '');

    // External link fields
    const [linkTitle, setLinkTitle] = useState(
        exhibition.linkTitle ?? '',
    );

    const [link, setLink] = useState(
        exhibition.link ?? '',
    );

    const [saving, setSaving] = useState(false);
    const [success, setSuccess] = useState('');

    function addMedium() {
        const value = mediumInput.trim();

        if (!value) return;

        const exists = mediums.some(
            (medium) =>
                medium.toLowerCase() === value.toLowerCase(),
        );

        if (exists) {
            setMediumInput('');
            return;
        }

        setMediums((current) => [...current, value]);
        setMediumInput('');
    }

    function removeMedium(value: string) {
        setMediums((current) =>
            current.filter((medium) => medium !== value),
        );
    }

    async function handleSave(
        event: React.FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault();

        if (!name.trim() || !slug.trim()) {
            onError('Name and slug are required.');
            return;
        }
        if (mediumInput.trim()) {
            onError(
                'Please add or clear the pending art category before saving.',
            );
            return;
        }


        if (
            startDate &&
            endDate &&
            endDate < startDate
        ) {
            onError(
                'End date cannot be before start date.',
            );
            return;
        }
        // Validate venue URL

        if (venueUrl.trim()) {
            try {
                const url = new URL(venueUrl.trim());

                if (
                    url.protocol !== 'https:' &&
                    url.protocol !== 'http:'
                ) {
                    throw new Error('Invalid URL');
                }
            } catch {
                onError(
                    'Please enter a valid venue URL beginning with https:// or http://.',
                );
                return;
            }
        }

        // Validate external link
        if (link.trim()) {
            try {
                const url = new URL(link.trim());

                if (
                    url.protocol !== 'https:' &&
                    url.protocol !== 'http:'
                ) {
                    throw new Error('Invalid URL');
                }
            } catch {
                onError(
                    'Please enter a valid link URL beginning with https:// or http://.',
                );
                return;
            }
        }

        setSaving(true);
        setSuccess('');
        onError('');

        try {
            const response = await adminFetch(
                `/api/admin/exhibitions/${exhibition.id}`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        name: name.trim(),
                        slug: slug.trim(),
                        exhibitionType: exhibitionType.trim() || null,
                        mediums: mediums,
                        venue: venue.trim(),
                        venueUrl: venueUrl.trim() || null,
                        location: location.trim(),
                        curator: curator.trim() || null,
                        supportedBy: supportedBy.trim() || null,
                        photographer: photographer.trim() || null,
                        soundBy: soundBy.trim() || null,

                        startDate: startDate
                            ? `${startDate}T00:00:00.000Z`
                            : undefined,

                        endDate: endDate
                            ? `${endDate}T00:00:00.000Z`
                            : undefined,

                        curatorialText:
                            curatorialText.trim(),

                        linkTitle: linkTitle.trim(),
                        link: link.trim() || null,
                    }),
                },
            );

            if (!response.ok) {
                const data = await response
                    .json()
                    .catch(() => null);

                const message = data?.message;

                throw new Error(
                    Array.isArray(message)
                        ? message.join(', ')
                        : typeof message === 'string'
                            ? message
                            : 'Failed to save exhibition.',
                );
            }

            const updated: Exhibition =
                await response.json();

            onExhibitionChange(updated);
            setSuccess(
                'Exhibition information saved.',
            );
        } catch (error) {
            onError(
                error instanceof Error
                    ? error.message
                    : 'Failed to save exhibition.',
            );
        } finally {
            setSaving(false);
        }
    }

    const inputClass =
        'mt-2 w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm text-neutral-900 outline-none focus:border-neutral-900';

    return (
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-7">
            <h2 className="mb-6 text-xl font-semibold text-neutral-950">
                Exhibition Information
            </h2>

            <form
                onSubmit={handleSave}
                className="space-y-5"
            >
                <div>
                    <label
                        htmlFor="exhibition-name"
                        className="text-sm font-medium"
                    >
                        Exhibition Name *
                    </label>

                    <input
                        id="exhibition-name"
                        value={name}
                        onChange={(event) =>
                            setName(event.target.value)
                        }
                        className={inputClass}
                        required
                    />
                </div>

                <div>
                    <label
                        htmlFor="exhibition-slug"
                        className="text-sm font-medium"
                    >
                        Slug *
                    </label>

                    <input
                        id="exhibition-slug"
                        value={slug}
                        onChange={(event) =>
                            setSlug(event.target.value)
                        }
                        pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                        className={inputClass}
                        required
                    />
                </div>

                {/* ==================================
    EXHIBITION TYPE
================================== */}

                <div>
                    <label
                        htmlFor="exhibition-type"
                        className="text-sm font-medium"
                    >
                        Exhibition Type
                    </label>

                    <input
                        id="exhibition-type"
                        type="text"
                        list="exhibition-type-options"
                        value={exhibitionType}
                        onChange={(event) =>
                            setExhibitionType(event.target.value)
                        }
                        className={inputClass}
                        placeholder="Select or enter exhibition type"
                        maxLength={100}
                        disabled={saving}
                    />

                    <datalist id="exhibition-type-options">
                        <option value="Solo Exhibition" />
                        <option value="Duo Exhibition" />
                        <option value="Group Exhibition" />
                        <option value="Biennale" />
                        <option value="Art Festival" />
                        <option value="Art Fair" />
                        <option value="Open Studio" />
                    </datalist>

                    <p className="mt-2 text-xs text-neutral-500">
                        Select an existing type or enter a custom exhibition type.
                    </p>
                </div>

                {/* ==================================
    MEDIUMS / ART CATEGORIES
================================== */}

                <div>
                    <label
                        htmlFor="exhibition-medium"
                        className="text-sm font-medium"
                    >
                        Mediums / Art Categories
                    </label>

                    {/* SELECTED MEDIUMS */}

                    {mediums.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">

                            {mediums.map((medium) => (
                                <div
                                    key={medium}
                                    className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-100 px-3 py-2 text-sm text-neutral-700"
                                >
                                    <span>{medium}</span>

                                    <button
                                        type="button"
                                        onClick={() => removeMedium(medium)}
                                        disabled={saving}
                                        aria-label={`Remove ${medium}`}
                                        className="text-lg leading-none text-neutral-400 transition hover:text-neutral-950 disabled:opacity-50"
                                    >
                                        ×
                                    </button>
                                </div>
                            ))}

                        </div>
                    )}

                    {/* ADD MEDIUM */}

                    <div className="mt-2 flex items-stretch gap-2">

                        <input
                            id="exhibition-medium"
                            type="text"
                            list="exhibition-medium-options"
                            value={mediumInput}
                            onChange={(event) =>
                                setMediumInput(event.target.value)
                            }
                            onKeyDown={(event) => {
                                if (
                                    event.key === 'Enter' &&
                                    !event.nativeEvent.isComposing
                                ) {
                                    event.preventDefault();
                                    addMedium();
                                }
                            }}
                            className={`${inputClass} !mt-0 min-w-0 flex-1`}
                            placeholder="e.g. Contemporary Sculpture"
                            maxLength={100}
                            disabled={saving}
                        />

                        <button
                            type="button"
                            onClick={addMedium}
                            disabled={saving || !mediumInput.trim()}
                            className="shrink-0 rounded-xl border border-neutral-300 px-5 text-sm font-medium text-neutral-700 transition hover:border-neutral-950 hover:bg-neutral-50 disabled:opacity-40"
                        >
                            Add
                        </button>

                    </div>

                    <datalist id="exhibition-medium-options">
                        <option value="Contemporary Sculpture" />
                        <option value="Installation Art" />
                        <option value="Media Art" />
                        <option value="Video Art" />
                        <option value="Light Art" />
                        <option value="Land Art" />
                        <option value="Sound Art" />
                        <option value="Digital Art" />
                        <option value="Interactive Art" />
                        <option value="Contemporary Jewelry" />
                        <option value="Ceramics" />
                        <option value="Printmaking" />
                        <option value="Photography" />
                        <option value="Painting" />
                        <option value="Mixed Media" />
                        <option value="Multidisciplinary Art" />
                    </datalist>

                    <p className="mt-2 text-xs text-neutral-500">
                        Add multiple art categories using the Add button
                        or press Enter.
                    </p>
                </div>

                <div className="grid gap-5 md:grid-cols-2">

                    {/* VENUE */}

                    <div>
                        <label
                            htmlFor="exhibition-venue"
                            className="text-sm font-medium"
                        >
                            Venue
                        </label>

                        <input
                            id="exhibition-venue"
                            value={venue}
                            onChange={(event) =>
                                setVenue(event.target.value)
                            }
                            className={inputClass}
                            placeholder="Gallery or exhibition venue"
                        />
                    </div>

                    {/* VENUE URL */}

                    <div>
                        <label
                            htmlFor="exhibition-venue-url"
                            className="text-sm font-medium"
                        >
                            Venue URL (optional)
                        </label>

                        <input
                            id="exhibition-venue-url"
                            type="url"
                            value={venueUrl}
                            onChange={(event) =>
                                setVenueUrl(event.target.value)
                            }
                            className={inputClass}
                            placeholder="https://www.instagram.com/..."
                            maxLength={2048}
                        />

                        <p className="mt-2 text-xs text-neutral-500">
                            Gallery website, Instagram or other social media.
                        </p>
                    </div>

                    {/* LOCATION */}

                    <div>
                        <label
                            htmlFor="exhibition-location"
                            className="text-sm font-medium"
                        >
                            Location
                        </label>

                        <input
                            id="exhibition-location"
                            value={location}
                            onChange={(event) =>
                                setLocation(event.target.value)
                            }
                            className={inputClass}
                        />
                    </div>

                    {/* CURATOR */}

                    <div>
                        <label
                            htmlFor="exhibition-curator"
                            className="text-sm font-medium"
                        >
                            Curator
                        </label>

                        <input
                            id="exhibition-curator"
                            type="text"
                            value={curator}
                            onChange={(event) =>
                                setCurator(event.target.value)
                            }
                            className={inputClass}
                            placeholder="Curator name"
                            maxLength={300}
                        />
                    </div>

                    {/* SUPPORTED BY */}

                    <div className="md:col-span-2">
                        <label
                            htmlFor="exhibition-supported-by"
                            className="text-sm font-medium"
                        >
                            Supported by
                        </label>

                        <input
                            id="exhibition-supported-by"
                            type="text"
                            value={supportedBy}
                            onChange={(event) =>
                                setSupportedBy(event.target.value)
                            }
                            className={inputClass}
                            placeholder="Supporting organizations or foundations"
                            maxLength={1000}
                        />
                    </div>

                    {/* START DATE */}

                    <div>
                        <label
                            htmlFor="exhibition-start"
                            className="text-sm font-medium"
                        >
                            Start Date
                        </label>

                        <input
                            id="exhibition-start"
                            type="date"
                            value={startDate}
                            onChange={(event) =>
                                setStartDate(event.target.value)
                            }
                            className={inputClass}
                        />
                    </div>

                    {/* END DATE */}

                    <div>
                        <label
                            htmlFor="exhibition-end"
                            className="text-sm font-medium"
                        >
                            End Date
                        </label>

                        <input
                            id="exhibition-end"
                            type="date"
                            value={endDate}
                            min={startDate || undefined}
                            onChange={(event) =>
                                setEndDate(event.target.value)
                            }
                            className={inputClass}
                        />
                    </div>

                </div>


                <div>
                    <label
                        htmlFor="exhibition-text"
                        className="text-sm font-medium"
                    >
                        Curatorial Text
                    </label>

                    <textarea
                        id="exhibition-text"
                        value={curatorialText}
                        onChange={(event) =>
                            setCuratorialText(
                                event.target.value,
                            )
                        }
                        rows={10}
                        className={inputClass}
                    />
                </div>
                <div>
                    <label
                        htmlFor="exhibition-photographer"
                        className="text-sm font-medium"
                    >
                        Photographer
                    </label>

                    <input
                        id="exhibition-photographer"
                        type="text"
                        value={photographer}
                        onChange={(event) =>
                            setPhotographer(event.target.value)
                        }
                        className={inputClass}
                        placeholder="Photographer name"
                        maxLength={300}
                    />
                </div>
                {/* SOUND BY */}

                <div>
                    <label
                        htmlFor="exhibition-sound-by"
                        className="text-sm font-medium"
                    >
                        Sound by
                    </label>

                    <input
                        id="exhibition-sound-by"
                        type="text"
                        value={soundBy}
                        onChange={(event) =>
                            setSoundBy(event.target.value)
                        }
                        className={inputClass}
                        placeholder="Sound artist or composer name"
                        maxLength={300}
                        disabled={saving}
                    />
                </div>
                {/* EXTERNAL LINK */}
                <div className="border-t border-neutral-200 pt-6">
                    <h3 className="text-base font-medium text-neutral-950">
                        External Link
                    </h3>

                    <p className="mt-1 text-sm text-neutral-500">
                        Add a website, exhibition article,
                        catalogue or other external resource.
                    </p>

                    <div className="mt-5 grid gap-5 md:grid-cols-2">
                        <div>
                            <label
                                htmlFor="exhibition-link-title"
                                className="text-sm font-medium"
                            >
                                Link Title
                            </label>

                            <input
                                id="exhibition-link-title"
                                value={linkTitle}
                                onChange={(event) =>
                                    setLinkTitle(
                                        event.target.value,
                                    )
                                }
                                placeholder="Official Exhibition Website"
                                className={inputClass}
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="exhibition-link"
                                className="text-sm font-medium"
                            >
                                Link URL
                            </label>

                            <input
                                id="exhibition-link"
                                type="url"
                                value={link}
                                onChange={(event) =>
                                    setLink(event.target.value)
                                }
                                placeholder="https://example.com"
                                className={inputClass}
                            />
                        </div>
                    </div>
                </div>

                {success && (
                    <p
                        role="status"
                        className="text-sm text-green-700"
                    >
                        {success}
                    </p>
                )}

                <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-neutral-950 px-6 py-3 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:opacity-50"
                >
                    {saving
                        ? 'Saving...'
                        : 'Save Information'}
                </button>
            </form>
        </section>
    );
}
