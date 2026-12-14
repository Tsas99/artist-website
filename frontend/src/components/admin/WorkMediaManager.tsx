'use client';

import { useEffect, useState } from 'react';

import {
    DndContext,
    closestCenter,
    PointerSensor,
    KeyboardSensor,
    useSensor,
    useSensors,
    type DragEndEvent,
} from '@dnd-kit/core';

import {
    SortableContext,
    sortableKeyboardCoordinates,
    rectSortingStrategy,
    useSortable,
    arrayMove,
} from '@dnd-kit/sortable';

import { CSS } from '@dnd-kit/utilities';

import type { Work } from './WorkInfoEditor';
import { adminFetch } from '@/lib/admin-fetch';
import { directUpload } from '@/lib/direct-upload';

type WorkMedia = {
    id: number;
    url: string;
    publicId: string;
    type: 'image' | 'video';
    sortOrder: number;
    workId: number;
};

type Props = {
    work: Work;
    onWorkChange: (work: Work) => void;
    onError: (message: string) => void;
};

type SortableMediaCardProps = {
    item: WorkMedia;
    index: number;
    work: Work;
    isBusy: boolean;
    hasOrderChanges: boolean;
    onSetCover: (item: WorkMedia) => void;
    onRemove: (item: WorkMedia) => void;
};

// ==========================================
// SORTABLE MEDIA CARD
// ==========================================

function SortableMediaCard({
    item,
    index,
    work,
    isBusy,
    hasOrderChanges,
    onSetCover,
    onRemove,
}: SortableMediaCardProps) {
    const {
        attributes,
        listeners,
        setNodeRef,
        setActivatorNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({
        id: item.id,
        disabled: isBusy,
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 50 : undefined,
        opacity: isDragging ? 0.75 : 1,
    };

    const isCover =
        item.type === 'image' &&
        work.imageUrl === item.url;

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={`relative overflow-hidden rounded-2xl border bg-white ${isDragging
                    ? 'border-neutral-500 shadow-xl'
                    : 'border-neutral-200'
                }`}
        >
            <div className="relative aspect-[4/3] bg-neutral-100">

                {item.type === 'image' ? (
                    <img
                        src={item.url}
                        alt={`${work.title} image ${index + 1}`}
                        draggable={false}
                        className="h-full w-full object-cover"
                    />
                ) : (
                    <video
                        src={item.url}
                        controls
                        preload="metadata"
                        className="h-full w-full object-cover"
                    />
                )}

                {/* DRAG HANDLE */}

                <button
                    ref={setActivatorNodeRef}
                    type="button"
                    {...attributes}
                    {...listeners}
                    disabled={isBusy}
                    aria-label={`Move media ${index + 1}`}
                    title="Drag to reorder"
                    className="absolute left-3 top-3 z-10 flex h-9 w-9 touch-none cursor-grab items-center justify-center rounded-lg bg-white/95 text-neutral-700 shadow-sm transition hover:bg-white active:cursor-grabbing disabled:cursor-not-allowed"
                >
                    <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                    >
                        <circle cx="9" cy="5" r="1.7" />
                        <circle cx="15" cy="5" r="1.7" />
                        <circle cx="9" cy="12" r="1.7" />
                        <circle cx="15" cy="12" r="1.7" />
                        <circle cx="9" cy="19" r="1.7" />
                        <circle cx="15" cy="19" r="1.7" />
                    </svg>
                </button>

                {/* ORDER NUMBER */}

                <span className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-medium text-neutral-700">
                    #{index + 1}
                </span>

                {/* MEDIA TYPE */}

                <span className="absolute bottom-3 right-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium capitalize text-neutral-700">
                    {item.type}
                </span>

                {/* COVER BADGE */}

                {isCover && (
                    <span className="absolute bottom-3 left-3 rounded-full bg-neutral-950 px-3 py-1 text-xs font-medium text-white">
                        Cover
                    </span>
                )}

            </div>

            <div className="space-y-2 p-4">

                {item.type === 'image' && (
                    <>
                        {isCover ? (
                            <div className="flex min-h-11 items-center justify-center rounded-xl bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-700">
                                Cover photo
                            </div>
                        ) : (
                            <button
                                type="button"
                                disabled={
                                    isBusy || hasOrderChanges
                                }
                                onClick={() => onSetCover(item)}
                                className="min-h-11 w-full rounded-xl border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-900 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                Choose as cover
                            </button>
                        )}
                    </>
                )}

                <button
                    type="button"
                    disabled={isBusy || hasOrderChanges}
                    onClick={() => onRemove(item)}
                    className="min-h-11 w-full rounded-xl px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    Remove
                </button>

            </div>
        </div>
    );
}

// ==========================================
// WORK MEDIA MANAGER
// ==========================================

export default function WorkMediaManager({
    work,
    onWorkChange,
    onError,
}: Props) {
    const [media, setMedia] = useState<WorkMedia[]>([]);

    const [savedMedia, setSavedMedia] =
        useState<WorkMedia[]>([]);

    const [isLoading, setIsLoading] = useState(true);
    const [isUploading, setIsUploading] = useState(false);
    const [isSavingOrder, setIsSavingOrder] = useState(false);
    const [isUpdating, setIsUpdating] = useState(false);

    const [successMessage, setSuccessMessage] =
        useState('');

    const isBusy =
        isLoading ||
        isUploading ||
        isSavingOrder ||
        isUpdating;

    const hasOrderChanges =
        media.length !== savedMedia.length ||
        media.some(
            (item, index) =>
                item.id !== savedMedia[index]?.id,
        );

    // ==========================================
    // DRAG & DROP SENSORS
    // ==========================================

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8,
            },
        }),

        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        }),
    );

    useEffect(() => {
        loadMedia();
    }, [work.id]);

    // ==========================================
    // LOAD MEDIA
    // ==========================================

    async function loadMedia() {
        try {
            setIsLoading(true);
            onError('');

            const response = await adminFetch(
                `/api/admin/work-media/work/${work.id}`,
                {
                    cache: 'no-store',
                },
            );

            if (!response.ok) {
                throw new Error('Failed to load media');
            }

            const data: WorkMedia[] =
                await response.json();

            const sortedMedia = [...data].sort(
                (a, b) =>
                    a.sortOrder - b.sortOrder ||
                    a.id - b.id,
            );

            setMedia(sortedMedia);
            setSavedMedia(sortedMedia);

        } catch (error) {
            console.error(error);
            onError('Media could not be loaded.');

        } finally {
            setIsLoading(false);
        }
    }

    // ==========================================
    // HANDLE DRAG END
    // ==========================================

    function handleDragEnd(event: DragEndEvent) {
        const { active, over } = event;

        if (
            isBusy ||
            !over ||
            active.id === over.id
        ) {
            return;
        }

        setSuccessMessage('');

        setMedia((current) => {
            const oldIndex = current.findIndex(
                (item) => item.id === active.id,
            );

            const newIndex = current.findIndex(
                (item) => item.id === over.id,
            );

            if (oldIndex < 0 || newIndex < 0) {
                return current;
            }

            return arrayMove(
                current,
                oldIndex,
                newIndex,
            );
        });
    }

    // ==========================================
    // SAVE MEDIA ORDER
    // ==========================================

    async function saveMediaOrder() {
        if (isBusy || !hasOrderChanges) return;

        try {
            setIsSavingOrder(true);
            setSuccessMessage('');
            onError('');

            const response = await adminFetch(
                `/api/admin/work-media/work/${work.id}/reorder`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        ids: media.map((item) => item.id),
                    }),
                },
            );

            if (!response.ok) {
                const responseText = await response.text();

                console.error(
                    'Media reorder failed:',
                    responseText,
                );

                throw new Error(
                    'Media order could not be saved.',
                );
            }

            const updatedMedia: WorkMedia[] =
                await response.json();

            setMedia(updatedMedia);
            setSavedMedia(updatedMedia);

            setSuccessMessage(
                'Media order saved successfully.',
            );

        } catch (error) {
            console.error(error);

            onError(
                error instanceof Error
                    ? error.message
                    : 'Media order could not be saved.',
            );

        } finally {
            setIsSavingOrder(false);
        }
    }

    // ==========================================
    // DISCARD ORDER CHANGES
    // ==========================================

    function discardOrderChanges() {
        if (isBusy) return;

        setMedia([...savedMedia]);
        setSuccessMessage('');
        onError('');
    }

    // ==========================================
    // UPLOAD MEDIA
    // ==========================================

    async function handleMediaUpload(files: FileList) {
        if (isBusy || hasOrderChanges) return;

        setIsUploading(true);
        setSuccessMessage('');
        onError('');

        let successfulUploads = 0;
        let uploadError = '';

        try {
            for (const file of Array.from(files)) {
                await directUpload(file, work.id);

                successfulUploads++;
            }

        } catch (error) {
            console.error(
                'Media upload failed:',
                error,
            );

            uploadError =
                error instanceof Error
                    ? error.message
                    : 'Media could not be uploaded.';

        } finally {
            try {
                await loadMedia();

                if (uploadError) {
                    onError(
                        `${successfulUploads} file(s) uploaded. ${uploadError}`,
                    );
                }

            } finally {
                setIsUploading(false);
            }
        }
    }

    // ==========================================
    // SET COVER IMAGE
    // ==========================================

    async function setCoverImage(item: WorkMedia) {
        if (
            isBusy ||
            hasOrderChanges ||
            item.type !== 'image'
        ) {
            return;
        }

        try {
            setIsUpdating(true);
            setSuccessMessage('');
            onError('');

            const response = await adminFetch(
                `/api/admin/works/${work.id}`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        imageUrl: item.url,
                        imagePublicId: item.publicId,
                    }),
                },
            );

            if (!response.ok) {
                const responseText =
                    await response.text();

                console.error(
                    'Cover update failed:',
                    responseText,
                );

                throw new Error(
                    'Failed to change cover image',
                );
            }

            const updatedWork: Work =
                await response.json();

            onWorkChange(updatedWork);

        } catch (error) {
            console.error(error);

            onError(
                'Cover image could not be changed.',
            );

        } finally {
            setIsUpdating(false);
        }
    }

    // ==========================================
    // REMOVE MEDIA
    // ==========================================

    async function removeMedia(item: WorkMedia) {
        if (isBusy || hasOrderChanges) return;

        if (!window.confirm('Remove this media?')) {
            return;
        }

        try {
            setIsUpdating(true);
            setSuccessMessage('');
            onError('');

            const response = await adminFetch(
                `/api/admin/work-media/${item.id}`,
                {
                    method: 'DELETE',
                },
            );

            if (!response.ok) {
                const responseText =
                    await response.text();

                console.error(
                    'Media deletion failed:',
                    responseText,
                );

                throw new Error(
                    'Failed to remove media',
                );
            }

            // Update the local gallery.

            setMedia((current) =>
                current.filter(
                    (mediaItem) =>
                        mediaItem.id !== item.id,
                ),
            );

            setSavedMedia((current) =>
                current.filter(
                    (mediaItem) =>
                        mediaItem.id !== item.id,
                ),
            );

            // Refresh the Work information.

            const workResponse = await adminFetch(
                `/api/admin/works/${work.id}`,
                {
                    cache: 'no-store',
                },
            );

            if (!workResponse.ok) {
                onError(
                    'Media removed, but Work information could not be refreshed. Please reload the page.',
                );

                return;
            }

            const updatedWork: Work =
                await workResponse.json();

            onWorkChange(updatedWork);

        } catch (error) {
            console.error(error);

            onError(
                'Media could not be removed.',
            );

        } finally {
            setIsUpdating(false);
        }
    }

    // ==========================================
    // UI
    // ==========================================

    return (
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-7">

            {/* HEADER */}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">

                <div>
                    <h2 className="text-lg font-semibold text-neutral-950">
                        Media
                    </h2>

                    <p className="mt-1 text-sm text-neutral-500">
                        Add images or videos, choose a cover
                        image, or drag media to change its order.
                    </p>
                </div>

                <label
                    className={`inline-flex items-center justify-center rounded-xl bg-neutral-950 px-4 py-2.5 text-sm font-medium text-white transition ${isBusy || hasOrderChanges
                            ? 'cursor-not-allowed opacity-50'
                            : 'cursor-pointer hover:bg-neutral-800'
                        }`}
                >
                    {isUploading
                        ? 'Uploading...'
                        : 'Add image / video'}

                    <input
                        type="file"
                        accept="image/*,video/*"
                        multiple
                        className="sr-only"
                        disabled={isBusy || hasOrderChanges}
                        onChange={(event) => {
                            const files = event.target.files;

                            if (files?.length) {
                                handleMediaUpload(files);
                            }

                            event.target.value = '';
                        }}
                    />
                </label>

            </div>

            {/* ORDER CONTROLS */}

            {media.length > 1 && !isLoading && (
                <div className="mt-6 flex flex-col gap-4 rounded-xl border border-neutral-200 bg-neutral-50 p-4 sm:flex-row sm:items-center sm:justify-between">

                    <div>
                        <p className="text-sm font-medium text-neutral-900">
                            Media order
                        </p>

                        <p
                            aria-live="polite"
                            className="mt-1 text-xs text-neutral-500"
                        >
                            {hasOrderChanges
                                ? 'You have unsaved order changes.'
                                : 'Use the drag handle to rearrange media.'}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">

                        <button
                            type="button"
                            disabled={
                                isBusy || !hasOrderChanges
                            }
                            onClick={discardOrderChanges}
                            className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm text-neutral-700 transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Discard Changes
                        </button>

                        <button
                            type="button"
                            disabled={
                                isBusy || !hasOrderChanges
                            }
                            onClick={saveMediaOrder}
                            className="rounded-lg bg-neutral-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            {isSavingOrder
                                ? 'Saving...'
                                : 'Save Order'}
                        </button>

                    </div>

                </div>
            )}

            {/* SUCCESS MESSAGE */}

            {successMessage && (
                <p
                    role="status"
                    className="mt-4 text-sm text-green-700"
                >
                    {successMessage}
                </p>
            )}

            {/* SORTABLE MEDIA GRID */}

            {isLoading ? (
                <p className="mt-6 text-sm text-neutral-500">
                    Loading media...
                </p>

            ) : media.length > 0 ? (

                <DndContext
                    id={`work-media-${work.id}`}
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                >
                    <SortableContext
                        items={media.map((item) => item.id)}
                        strategy={rectSortingStrategy}
                    >
                        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">

                            {media.map((item, index) => (
                                <SortableMediaCard
                                    key={item.id}
                                    item={item}
                                    index={index}
                                    work={work}
                                    isBusy={isBusy}
                                    hasOrderChanges={
                                        hasOrderChanges
                                    }
                                    onSetCover={setCoverImage}
                                    onRemove={removeMedia}
                                />
                            ))}

                        </div>
                    </SortableContext>
                </DndContext>

            ) : (
                <p className="mt-6 text-sm text-neutral-500">
                    No media added yet.
                </p>
            )}

        </section>
    );
}