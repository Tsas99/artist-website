
'use client';

import { useRef, useState } from 'react';
import { adminFetch } from '@/lib/admin-fetch';

import type { Exhibition } from './ExhibitionInfoEditor';

type Props = {
    exhibition: Exhibition;
    onExhibitionChange: (exhibition: Exhibition) => void;
    onError: (message: string) => void;
};

type PreviewMode = 'desktop' | 'mobile';

type Position = {
    x: number;
    y: number;
};

const ALLOWED_IMAGES = [
    'image/jpeg',
    'image/png',
    'image/webp',
];

const ALLOWED_VIDEOS = [
    'video/mp4',
    'video/webm',
    'video/quicktime',
];

const MAX_FILE_SIZE = 30 * 1024 * 1024;

function getPosition(exhibition: Exhibition): Position {
    return {
        x: exhibition.bannerPositionX ?? 50,
        y: exhibition.bannerPositionY ?? 50,
    };
}

async function getErrorMessage(
    response: Response,
    fallback: string,
) {
    const data = await response
        .json()
        .catch(() => null);

    const message = data?.message;

    if (Array.isArray(message)) {
        return message.join(', ');
    }

    if (typeof message === 'string') {
        return message;
    }

    return fallback;
}

export default function ExhibitionBannerManager({
    exhibition,
    onExhibitionChange,
    onError,
}: Props) {
    const bannerInputRef =
        useRef<HTMLInputElement>(null);

    const [uploading, setUploading] =
        useState(false);

    const [removing, setRemoving] =
        useState(false);

    const [savingPosition, setSavingPosition] =
        useState(false);

    const [success, setSuccess] =
        useState('');

    // ==========================================
    // BANNER POSITION STATE
    // ==========================================

    const [draftPosition, setDraftPosition] =
        useState<Position | null>(null);

    const [previewMode, setPreviewMode] =
        useState<PreviewMode>('desktop');

    const savedPosition = getPosition(exhibition);

    const position =
        draftPosition ?? savedPosition;

    const positionX = position.x;
    const positionY = position.y;

    const hasPositionChanges =
        positionX !== savedPosition.x ||
        positionY !== savedPosition.y;

    const hasBanner = Boolean(
        exhibition.bannerUrl &&
        (
            exhibition.bannerType === 'image' ||
            exhibition.bannerType === 'video'
        ),
    );

    const isBusy =
        uploading ||
        removing ||
        savingPosition;

    const bannerStyle = {
        objectPosition:
            `${positionX}% ${positionY}%`,
    };

    // ==========================================
    // UPLOAD / REPLACE BANNER
    // ==========================================

    async function handleBannerUpload(
        event: React.ChangeEvent<HTMLInputElement>,
    ) {
        const file = event.target.files?.[0];

        if (!file || isBusy) {
            return;
        }

        setSuccess('');
        onError('');

        const isImage =
            ALLOWED_IMAGES.includes(file.type);

        const isVideo =
            ALLOWED_VIDEOS.includes(file.type);

        if (!isImage && !isVideo) {
            onError(
                'Banner must be JPG, PNG, WebP, MP4, WebM or MOV.',
            );

            event.target.value = '';
            return;
        }

        if (file.size > MAX_FILE_SIZE) {
            onError(
                'Banner must not exceed 30 MB.',
            );

            event.target.value = '';
            return;
        }

        if (file.size === 0) {
            onError(
                'The selected file is empty.',
            );

            event.target.value = '';
            return;
        }

        if (
            hasPositionChanges &&
            !window.confirm(
                'Replace banner and discard unsaved position changes?',
            )
        ) {
            event.target.value = '';
            return;
        }

        setUploading(true);

        try {
            const formData = new FormData();

            formData.append('file', file);

            const response = await adminFetch(
                `/api/admin/exhibitions/${exhibition.id}/banner`,
                {
                    method: 'POST',
                    body: formData,
                },
            );

            if (!response.ok) {
                throw new Error(
                    await getErrorMessage(
                        response,
                        'Failed to upload exhibition banner.',
                    ),
                );
            }

            const updated: Exhibition =
                await response.json();

            onExhibitionChange(updated);

            setDraftPosition(null);

            setSuccess(
                'Exhibition banner saved successfully.',
            );
        } catch (error) {
            onError(
                error instanceof Error
                    ? error.message
                    : 'Banner upload failed.',
            );
        } finally {
            setUploading(false);

            if (bannerInputRef.current) {
                bannerInputRef.current.value = '';
            }
        }
    }

    // ==========================================
    // REMOVE BANNER
    // ==========================================

    async function handleBannerDelete() {
        if (isBusy) {
            return;
        }

        if (
            !window.confirm(
                'Remove exhibition banner?',
            )
        ) {
            return;
        }

        setRemoving(true);
        setSuccess('');
        onError('');

        try {
            const response = await adminFetch(
                `/api/admin/exhibitions/${exhibition.id}/banner`,
                {
                    method: 'DELETE',
                },
            );

            if (!response.ok) {
                throw new Error(
                    await getErrorMessage(
                        response,
                        'Failed to remove exhibition banner.',
                    ),
                );
            }

            const updated: Exhibition =
                await response.json();

            onExhibitionChange(updated);

            setDraftPosition(null);

            setSuccess(
                'Exhibition banner removed.',
            );
        } catch (error) {
            onError(
                error instanceof Error
                    ? error.message
                    : 'Could not remove banner.',
            );
        } finally {
            setRemoving(false);
        }
    }

    // ==========================================
    // SAVE BANNER POSITION
    // ==========================================

    async function handleSavePosition() {
        if (
            isBusy ||
            !hasBanner ||
            !hasPositionChanges
        ) {
            return;
        }

        setSavingPosition(true);
        setSuccess('');
        onError('');

        try {
            const response = await adminFetch(
                `/api/admin/exhibitions/${exhibition.id}`,
                {
                    method: 'PATCH',

                    headers: {
                        'Content-Type':
                            'application/json',
                    },

                    body: JSON.stringify({
                        bannerPositionX: positionX,
                        bannerPositionY: positionY,
                    }),
                },
            );

            if (!response.ok) {
                throw new Error(
                    await getErrorMessage(
                        response,
                        'Failed to save banner position.',
                    ),
                );
            }

            const updated: Exhibition =
                await response.json();

            onExhibitionChange(updated);

            setDraftPosition(null);

            setSuccess(
                'Banner position saved successfully.',
            );
        } catch (error) {
            onError(
                error instanceof Error
                    ? error.message
                    : 'Could not save banner position.',
            );
        } finally {
            setSavingPosition(false);
        }
    }

    // ==========================================
    // POSITION CONTROLS
    // ==========================================

    function handlePositionX(value: number) {
        setDraftPosition({
            x: value,
            y: positionY,
        });

        setSuccess('');
    }

    function handlePositionY(value: number) {
        setDraftPosition({
            x: positionX,
            y: value,
        });

        setSuccess('');
    }

    function handleResetPosition() {
        setDraftPosition({
            x: 50,
            y: 50,
        });

        setSuccess('');
    }

    function handleDiscardPosition() {
        setDraftPosition(null);
        setSuccess('');
    }

    // ==========================================
    // BANNER MANAGER UI
    // ==========================================

    return (
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-7">

            <h2 className="text-xl font-semibold text-neutral-950">
                Exhibition Banner
            </h2>

            <p className="mt-2 text-sm text-neutral-500">
                Upload a panoramic image or a short
                promotional video displayed at the top
                of the public exhibition detail page.
            </p>

            {/* ==================================
                PREVIEW MODE
            ================================== */}

            {hasBanner && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">

                    <h3 className="text-sm font-medium text-neutral-900">
                        Banner Preview
                    </h3>

                    <div className="flex rounded-lg bg-neutral-100 p-1">

                        <button
                            type="button"
                            aria-pressed={
                                previewMode === 'desktop'
                            }
                            onClick={() =>
                                setPreviewMode('desktop')
                            }
                            className={`rounded-md px-4 py-2 text-xs font-medium transition ${previewMode === 'desktop'
                                    ? 'bg-white text-neutral-950 shadow-sm'
                                    : 'text-neutral-500 hover:text-neutral-950'
                                }`}
                        >
                            Desktop
                        </button>

                        <button
                            type="button"
                            aria-pressed={
                                previewMode === 'mobile'
                            }
                            onClick={() =>
                                setPreviewMode('mobile')
                            }
                            className={`rounded-md px-4 py-2 text-xs font-medium transition ${previewMode === 'mobile'
                                    ? 'bg-white text-neutral-950 shadow-sm'
                                    : 'text-neutral-500 hover:text-neutral-950'
                                }`}
                        >
                            Mobile
                        </button>

                    </div>
                </div>
            )}

            {/* ==================================
                BANNER LIVE PREVIEW
            ================================== */}

            <div className="mt-4 rounded-xl bg-neutral-100 p-3 sm:p-4">

                <div
                    className={`relative mx-auto overflow-hidden rounded-lg bg-neutral-900 transition-[max-width] duration-300 ${previewMode === 'mobile' &&
                            hasBanner
                            ? 'aspect-[390/380] w-full max-w-[320px]'
                            : 'aspect-[1440/585] w-full'
                        }`}
                >

                    {exhibition.bannerUrl &&
                        exhibition.bannerType === 'video' ? (

                        <video
                            key={exhibition.bannerUrl}
                            src={exhibition.bannerUrl}
                            style={bannerStyle}
                            controls
                            muted
                            loop
                            playsInline
                            preload="metadata"
                            className="absolute inset-0 h-full w-full object-cover"
                        />

                    ) : exhibition.bannerUrl &&
                        exhibition.bannerType === 'image' ? (

                        <img
                            src={exhibition.bannerUrl}
                            alt={`${exhibition.name} banner`}
                            style={bannerStyle}
                            className="absolute inset-0 h-full w-full object-cover"
                        />

                    ) : (

                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-neutral-100 px-4 text-center">

                            <span className="text-sm font-medium text-neutral-500">
                                No banner uploaded
                            </span>

                            <span className="text-xs text-neutral-400">
                                Upload an image or video
                            </span>

                        </div>
                    )}

                    {/* Simulated public header */}

                    {hasBanner && (
                        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-black/50 to-transparent px-4 pb-8 pt-4">

                            <div className="flex items-center justify-between gap-4 text-white">

                                <span className={`font-bold tracking-wider ${previewMode === 'mobile'
                                        ? 'text-sm'
                                        : 'text-base sm:text-lg'
                                    }`}>
                                    Tsagaantsooj.E
                                </span>

                                {previewMode === 'desktop' ? (

                                    <div className="hidden items-center gap-3 text-[8px] tracking-wider lg:flex">

                                        <span>HOME</span>
                                        <span>PROJECTS</span>
                                        <span>SOLO EXHIBITIONS</span>
                                        <span>ABOUT</span>
                                        <span>CONTACT</span>

                                    </div>

                                ) : (

                                    <svg
                                        width="18"
                                        height="18"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        aria-hidden="true"
                                    >
                                        <path
                                            d="M3 5H21M3 12H21M3 19H21"
                                            stroke="currentColor"
                                            strokeWidth="1.5"
                                            strokeLinecap="round"
                                        />
                                    </svg>
                                )}

                            </div>
                        </div>
                    )}

                </div>

            </div>

            {/* CURRENT BANNER TYPE */}

            {exhibition.bannerUrl && (
                <div className="mt-3 flex items-center gap-2">

                    <span className="rounded-md bg-neutral-100 px-2 py-1 text-xs font-medium uppercase tracking-wide text-neutral-600">
                        {exhibition.bannerType ?? 'Unknown'}
                    </span>

                    <span className="text-xs text-neutral-500">
                        Current banner
                    </span>

                </div>
            )}

            {/* ==================================
                BANNER POSITION ADJUSTMENT
            ================================== */}

            {hasBanner && (
                <div className="mt-6 rounded-xl border border-neutral-200 p-4 sm:p-6">

                    <div className="flex flex-wrap items-center justify-between gap-2">

                        <h3 className="text-base font-semibold text-neutral-950">
                            Banner Position
                        </h3>

                        {hasPositionChanges && (
                            <span className="text-xs font-medium text-amber-600">
                                Unsaved changes
                            </span>
                        )}

                    </div>

                    <p className="mt-2 text-sm leading-6 text-neutral-500">
                        Adjust the visible area of your
                        banner without cropping or
                        re-uploading the original file.
                    </p>

                    {/* VERTICAL POSITION */}

                    <div className="mt-7">

                        <div className="flex items-center justify-between">

                            <label
                                htmlFor="banner-position-y"
                                className="text-sm font-medium text-neutral-900"
                            >
                                Vertical Position (Y)
                            </label>

                            <span className="rounded-md bg-neutral-100 px-3 py-1 text-sm tabular-nums text-neutral-700">
                                {Number(positionY.toFixed(1))}%
                            </span>

                        </div>

                        <input
                            id="banner-position-y"
                            type="range"
                            min={0}
                            max={100}
                            step={0.5}
                            value={positionY}
                            disabled={isBusy}
                            onChange={(event) =>
                                handlePositionY(
                                    Number(event.target.value),
                                )
                            }
                            className="mt-4 h-2 w-full cursor-pointer accent-neutral-950 disabled:cursor-not-allowed disabled:opacity-50"
                        />

                        <div className="mt-2 flex justify-between text-xs text-neutral-400">

                            <span>Top</span>
                            <span>Center</span>
                            <span>Bottom</span>

                        </div>

                    </div>

                    {/* HORIZONTAL POSITION */}

                    <div className="mt-7">

                        <div className="flex items-center justify-between">

                            <label
                                htmlFor="banner-position-x"
                                className="text-sm font-medium text-neutral-900"
                            >
                                Horizontal Position (X)
                            </label>

                            <span className="rounded-md bg-neutral-100 px-3 py-1 text-sm tabular-nums text-neutral-700">
                                {Number(positionX.toFixed(1))}%
                            </span>

                        </div>

                        <input
                            id="banner-position-x"
                            type="range"
                            min={0}
                            max={100}
                            step={0.5}
                            value={positionX}
                            disabled={isBusy}
                            onChange={(event) =>
                                handlePositionX(
                                    Number(event.target.value),
                                )
                            }
                            className="mt-4 h-2 w-full cursor-pointer accent-neutral-950 disabled:cursor-not-allowed disabled:opacity-50"
                        />

                        <div className="mt-2 flex justify-between text-xs text-neutral-400">

                            <span>Left</span>
                            <span>Center</span>
                            <span>Right</span>

                        </div>

                    </div>

                    {/* POSITION VALUE */}

                    <div className="mt-6 rounded-lg bg-neutral-50 px-4 py-3">

                        <p className="text-xs text-neutral-500">
                            Current position
                        </p>

                        <p className="mt-1 font-mono text-sm text-neutral-700">
                            X: {positionX}% / Y: {positionY}%
                        </p>

                    </div>

                    {/* POSITION ACTIONS */}

                    <div className="mt-6 flex flex-wrap items-center gap-3">

                        <button
                            type="button"
                            onClick={handleSavePosition}
                            disabled={
                                isBusy ||
                                !hasPositionChanges
                            }
                            className="rounded-xl bg-neutral-950 px-5 py-3 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            {savingPosition
                                ? 'Saving...'
                                : 'Save Position'}
                        </button>

                        <button
                            type="button"
                            onClick={handleResetPosition}
                            disabled={
                                isBusy ||
                                (
                                    positionX === 50 &&
                                    positionY === 50
                                )
                            }
                            className="rounded-xl border border-neutral-300 px-5 py-3 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Reset Position
                        </button>

                        {hasPositionChanges && (
                            <button
                                type="button"
                                onClick={handleDiscardPosition}
                                disabled={isBusy}
                                className="px-3 py-3 text-sm text-neutral-500 transition hover:text-neutral-950 disabled:opacity-40"
                            >
                                Discard Changes
                            </button>
                        )}

                    </div>

                    <p className="mt-4 text-xs leading-5 text-neutral-400">
                        Position settings apply to both
                        desktop and mobile layouts.
                        The visible area may vary depending
                        on the screen size.
                    </p>

                </div>
            )}

            {/* ==================================
                HIDDEN FILE INPUT
            ================================== */}

            <input
                ref={bannerInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
                onChange={handleBannerUpload}
                disabled={isBusy}
                className="hidden"
            />

            {/* ==================================
                BANNER MEDIA ACTIONS
            ================================== */}

            <div className="mt-6 flex flex-wrap items-center gap-3">

                <button
                    type="button"
                    onClick={() =>
                        bannerInputRef.current?.click()
                    }
                    disabled={isBusy}
                    className="rounded-xl bg-neutral-950 px-5 py-3 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {uploading
                        ? 'Uploading...'
                        : exhibition.bannerUrl
                            ? 'Replace Banner'
                            : 'Upload Banner'}
                </button>

                {exhibition.bannerUrl && (
                    <button
                        type="button"
                        onClick={handleBannerDelete}
                        disabled={isBusy}
                        className="rounded-xl border border-red-200 px-5 py-3 text-sm text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {removing
                            ? 'Removing...'
                            : 'Remove Banner'}
                    </button>
                )}

            </div>

            {/* UPLOAD INFORMATION */}

            <div className="mt-5 space-y-1 text-xs leading-5 text-neutral-500">

                <p>
                    Supported formats: JPG, PNG, WebP,
                    MP4, WebM and MOV.
                </p>

                <p>
                    Maximum file size: 30 MB.
                </p>

                <p>
                    Recommended aspect ratio: 21:9 or 16:9.
                </p>

                <p>
                    Recommended video: MP4 (H.264),
                    8–15 seconds, optimized for the web.
                </p>

            </div>

            {/* ==================================
                LOADING STATUS
            ================================== */}

            {isBusy && (
                <div
                    role="status"
                    className="mt-5 rounded-xl bg-neutral-100 px-4 py-3"
                >
                    <div className="flex items-center gap-3">

                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-900" />

                        <span className="text-sm text-neutral-600">

                            {uploading
                                ? 'Uploading exhibition banner...'
                                : removing
                                    ? 'Removing exhibition banner...'
                                    : 'Saving banner position...'}

                        </span>

                    </div>
                </div>
            )}

            {/* SUCCESS MESSAGE */}

            {success && (
                <p
                    role="status"
                    className="mt-4 text-sm text-green-700"
                >
                    {success}
                </p>
            )}

        </section>
    );
}
