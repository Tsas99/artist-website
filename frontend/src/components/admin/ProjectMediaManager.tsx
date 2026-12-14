'use client';

import { useState } from 'react';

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
    useSortable,
    arrayMove,
    rectSortingStrategy,
    sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';

import { CSS } from '@dnd-kit/utilities';

import type {
    Project,
    ProjectMedia,
} from './ProjectInfoEditor';

import { adminFetch } from '@/lib/admin-fetch';
import { directUpload } from '@/lib/direct-upload';

type Props = {
    project: Project;
    onProjectChange: (project: Project) => void;
    onError: (message: string) => void;
};

type SortableMediaProps = {
    item: ProjectMedia;
    index: number;
    projectTitle: string;
    isCover: boolean;
    busy: boolean;
    actionsDisabled: boolean;
    onSetCover: (item: ProjectMedia) => void;
    onRemove: (item: ProjectMedia) => void;
};

// SORTABLE MEDIA CARD

function SortableProjectMediaCard({
    item,
    index,
    projectTitle,
    isCover,
    busy,
    actionsDisabled,
    onSetCover,
    onRemove,
}: SortableMediaProps) {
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
        disabled: busy,
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.65 : 1,
        zIndex: isDragging ? 50 : undefined,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={`relative overflow-hidden rounded-2xl border bg-white ${isDragging
                    ? 'border-neutral-500 shadow-xl'
                    : 'border-neutral-200'
                }`}
        >
            <div className="relative aspect-[4/3] overflow-hidden bg-neutral-100">

                {/* IMAGE / VIDEO */}

                {item.type === 'image' ? (
                    <img
                        src={item.url}
                        alt={`${projectTitle} image ${index + 1}`}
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
                    disabled={busy}
                    title="Drag to reorder"
                    aria-label={`Reorder media ${index + 1}`}
                    className="absolute left-3 top-3 z-10 flex h-9 w-9 touch-none cursor-grab items-center justify-center rounded-lg bg-white/95 text-neutral-700 shadow-sm transition hover:bg-white active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                    >
                        <circle cx="9" cy="5" r="1.6" />
                        <circle cx="15" cy="5" r="1.6" />
                        <circle cx="9" cy="12" r="1.6" />
                        <circle cx="15" cy="12" r="1.6" />
                        <circle cx="9" cy="19" r="1.6" />
                        <circle cx="15" cy="19" r="1.6" />
                    </svg>
                </button>

                {/* ORDER NUMBER */}

                <span className="absolute right-3 top-3 z-10 flex h-8 min-w-8 items-center justify-center rounded-lg bg-neutral-950/85 px-2 text-xs font-medium text-white">
                    {index + 1}
                </span>

                {/* MEDIA TYPE */}

                <span className="pointer-events-none absolute right-3 top-14 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium capitalize text-neutral-700">
                    {item.type}
                </span>

                {/* COVER BADGE */}

                {isCover && (
                    <span className="absolute left-3 top-14 rounded-full bg-neutral-950 px-3 py-1 text-xs font-medium text-white">
                        Cover
                    </span>
                )}
            </div>

            {/* MEDIA ACTIONS */}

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
                                disabled={actionsDisabled}
                                onClick={() => onSetCover(item)}
                                className="min-h-11 w-full rounded-xl border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-900 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Choose as cover
                            </button>
                        )}
                    </>
                )}

                <button
                    type="button"
                    disabled={actionsDisabled}
                    onClick={() => onRemove(item)}
                    className="min-h-11 w-full rounded-xl px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    Remove
                </button>
            </div>
        </div>
    );
}

// PROJECT MEDIA MANAGER

export default function ProjectMediaManager({
    project,
    onProjectChange,
    onError,
}: Props) {
    const [isUploading, setIsUploading] =
        useState(false);

    const [isSaving, setIsSaving] =
        useState(false);

    const [isSavingOrder, setIsSavingOrder] =
        useState(false);

    const [draftOrder, setDraftOrder] =
        useState<number[] | null>(null);

    const [message, setMessage] =
        useState('');

    const busy =
        isUploading ||
        isSaving ||
        isSavingOrder;

    // SAVED MEDIA ORDER

    const savedMedia = [
        ...(project.media ?? []),
    ].sort(
        (a, b) =>
            a.sortOrder - b.sortOrder ||
            a.id - b.id,
    );

    const savedIds = savedMedia.map(
        (item) => item.id,
    );

    const mediaById = new Map(
        savedMedia.map((item) => [
            item.id,
            item,
        ]),
    );

    // Validate draft order against current media.

    const validDraftOrder =
        draftOrder !== null &&
        draftOrder.length === savedIds.length &&
        new Set(draftOrder).size === savedIds.length &&
        draftOrder.every((id) => mediaById.has(id));

    const orderedIds =
        validDraftOrder && draftOrder
            ? draftOrder
            : savedIds;

    const media = orderedIds
        .map((id) => mediaById.get(id))
        .filter(
            (item): item is ProjectMedia =>
                item !== undefined,
        );

    const hasOrderChanges =
        orderedIds.some(
            (id, index) =>
                id !== savedIds[index],
        );

    const actionsDisabled =
        busy || hasOrderChanges;

    // DRAG & DROP SENSORS

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8,
            },
        }),

        useSensor(KeyboardSensor, {
            coordinateGetter:
                sortableKeyboardCoordinates,
        }),
    );

    // REFRESH PROJECT

    async function refreshProject() {
        const response = await adminFetch(
            `/api/admin/projects/${project.id}`,
            {
                cache: 'no-store',
            },
        );

        if (!response.ok) {
            throw new Error(
                'Failed to refresh project.',
            );
        }

        const updatedProject: Project =
            await response.json();

        onProjectChange(updatedProject);
    }

    async function getErrorMessage(
        response: Response,
        fallback: string,
    ) {
        const data = await response
            .json()
            .catch(() => null);

        return Array.isArray(data?.message)
            ? data.message.join(', ')
            : typeof data?.message === 'string'
                ? data.message
                : fallback;
    }

    // DRAG END

    function handleDragEnd(event: DragEndEvent) {
        const { active, over } = event;

        if (
            busy ||
            !over ||
            active.id === over.id
        ) {
            return;
        }

        const oldIndex = orderedIds.indexOf(
            Number(active.id),
        );

        const newIndex = orderedIds.indexOf(
            Number(over.id),
        );

        if (
            oldIndex === -1 ||
            newIndex === -1
        ) {
            return;
        }

        setDraftOrder(
            arrayMove(
                orderedIds,
                oldIndex,
                newIndex,
            ),
        );

        setMessage('');
        onError('');
    }

    // SAVE MEDIA ORDER

    async function saveMediaOrder() {
        if (busy || !hasOrderChanges) {
            return;
        }

        setIsSavingOrder(true);
        setMessage('');
        onError('');

        try {
            const response = await adminFetch(
                `/api/admin/project-media/project/${project.id}/reorder`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type':
                            'application/json',
                    },
                    body: JSON.stringify({
                        ids: orderedIds,
                    }),
                },
            );

            if (!response.ok) {
                throw new Error(
                    await getErrorMessage(
                        response,
                        'Failed to save media order.',
                    ),
                );
            }

            const updatedMedia: ProjectMedia[] =
                await response.json();

            onProjectChange({
                ...project,
                media: updatedMedia,
            });

            setDraftOrder(null);

            setMessage(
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

    // RESET UNSAVED ORDER

    function resetMediaOrder() {
        if (busy) return;

        setDraftOrder(null);
        setMessage('');
        onError('');
    }

    // UPLOAD MEDIA

    async function handleMediaUpload(
        files: FileList,
    ) {
        if (actionsDisabled) return;

        setIsUploading(true);
        setDraftOrder(null);
        setMessage('');
        onError('');

        let successfulUploads = 0;
        let uploadError = '';

        try {
            for (const file of Array.from(files)) {
                const uploaded =
                    await directUpload(file);

                const response = await adminFetch(
                    '/api/admin/project-media',
                    {
                        method: 'POST',
                        headers: {
                            'Content-Type':
                                'application/json',
                        },
                        body: JSON.stringify({
                            projectId: project.id,
                            publicId: uploaded.publicId,
                            type: uploaded.type,
                        }),
                    },
                );

                if (!response.ok) {
                    throw new Error(
                        await getErrorMessage(
                            response,
                            'Failed to save media.',
                        ),
                    );
                }

                successfulUploads++;
            }
        } catch (error) {
            console.error(error);

            uploadError =
                error instanceof Error
                    ? error.message
                    : 'Media could not be uploaded.';
        } finally {
            try {
                await refreshProject();
            } catch (error) {
                console.error(error);

                uploadError = [
                    uploadError,
                    'Project could not be refreshed.',
                ]
                    .filter(Boolean)
                    .join(' ');
            }

            if (uploadError) {
                onError(
                    `${successfulUploads} file(s) saved. ${uploadError}`,
                );
            }

            setIsUploading(false);
        }
    }

    // SET COVER IMAGE

    async function setCoverImage(
        item: ProjectMedia,
    ) {
        if (
            actionsDisabled ||
            item.type !== 'image'
        ) {
            return;
        }

        setIsSaving(true);
        setDraftOrder(null);
        setMessage('');
        onError('');

        try {
            const response = await adminFetch(
                `/api/admin/projects/${project.id}`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type':
                            'application/json',
                    },
                    body: JSON.stringify({
                        coverUrl: item.url,
                        coverPublicId: item.publicId,
                    }),
                },
            );

            if (!response.ok) {
                throw new Error(
                    await getErrorMessage(
                        response,
                        'Failed to change cover image.',
                    ),
                );
            }

            const updatedProject: Project =
                await response.json();

            onProjectChange(updatedProject);

        } catch (error) {
            console.error(error);

            onError(
                error instanceof Error
                    ? error.message
                    : 'Cover image could not be changed.',
            );
        } finally {
            setIsSaving(false);
        }
    }

    // REMOVE MEDIA

    async function removeMedia(
        item: ProjectMedia,
    ) {
        if (actionsDisabled) return;

        const confirmed = window.confirm(
            'Remove this media from the project?',
        );

        if (!confirmed) return;

        setIsSaving(true);
        setDraftOrder(null);
        setMessage('');
        onError('');

        try {
            const response = await adminFetch(
                `/api/admin/project-media/${item.id}`,
                {
                    method: 'DELETE',
                },
            );

            if (!response.ok) {
                throw new Error(
                    await getErrorMessage(
                        response,
                        'Failed to remove media.',
                    ),
                );
            }

            await refreshProject();

        } catch (error) {
            console.error(error);

            onError(
                error instanceof Error
                    ? error.message
                    : 'Media could not be removed.',
            );
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-7">

            {/* HEADER */}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h2 className="text-lg font-semibold text-neutral-950">
                        Media
                    </h2>

                    <p className="mt-1 text-sm text-neutral-500">
                        Add images or videos, drag to reorder,
                        choose a cover image, or remove media.
                    </p>
                </div>

                <label
                    className={`inline-flex items-center justify-center rounded-xl bg-neutral-950 px-4 py-2.5 text-sm font-medium text-white transition ${actionsDisabled
                            ? 'cursor-not-allowed opacity-50'
                            : 'cursor-pointer hover:bg-neutral-800'
                        }`}
                >
                    {isUploading
                        ? 'Uploading...'
                        : 'Add image / video'}

                    <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime,.mov"
                        multiple
                        className="sr-only"
                        disabled={actionsDisabled}
                        onChange={(event) => {
                            const files =
                                event.target.files;

                            if (files?.length) {
                                handleMediaUpload(files);
                            }

                            event.target.value = '';
                        }}
                    />
                </label>
            </div>

            {/* SORTABLE MEDIA GRID */}

            {media.length > 0 ? (
                <DndContext
                    id={`project-media-${project.id}`}
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                >
                    <SortableContext
                        items={orderedIds}
                        strategy={rectSortingStrategy}
                    >
                        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">

                            {media.map((item, index) => {
                                const isCover =
                                    item.type === 'image' &&
                                    (
                                        project.coverPublicId ===
                                        item.publicId ||
                                        project.coverUrl ===
                                        item.url
                                    );

                                return (
                                    <SortableProjectMediaCard
                                        key={item.id}
                                        item={item}
                                        index={index}
                                        projectTitle={project.title}
                                        isCover={isCover}
                                        busy={busy}
                                        actionsDisabled={
                                            actionsDisabled
                                        }
                                        onSetCover={setCoverImage}
                                        onRemove={removeMedia}
                                    />
                                );
                            })}

                        </div>
                    </SortableContext>
                </DndContext>
            ) : (
                <p className="mt-6 text-sm text-neutral-500">
                    No media added yet.
                </p>
            )}

            {/* SAVE / RESET ORDER */}

            {media.length > 1 && (
                <div className="mt-6 border-t border-neutral-200 pt-5">

                    <div className="flex flex-wrap items-center gap-3">

                        <button
                            type="button"
                            disabled={
                                busy || !hasOrderChanges
                            }
                            onClick={saveMediaOrder}
                            className="rounded-xl bg-neutral-950 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            {isSavingOrder
                                ? 'Saving order...'
                                : 'Save Order'}
                        </button>

                        <button
                            type="button"
                            disabled={
                                busy || !hasOrderChanges
                            }
                            onClick={resetMediaOrder}
                            className="rounded-xl border border-neutral-300 px-5 py-2.5 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Reset Order
                        </button>

                        {hasOrderChanges && (
                            <span className="text-xs text-amber-700">
                                Unsaved order changes
                            </span>
                        )}

                    </div>

                    {hasOrderChanges && (
                        <p className="mt-3 text-xs leading-5 text-neutral-500">
                            Save or reset the media order before
                            adding, removing or changing the
                            cover image.
                        </p>
                    )}

                </div>
            )}

            {/* SUCCESS MESSAGE */}

            {message && (
                <p
                    role="status"
                    className="mt-4 text-sm text-green-700"
                >
                    {message}
                </p>
            )}

        </section>
    );
}