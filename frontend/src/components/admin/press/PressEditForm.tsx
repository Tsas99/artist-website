
'use client';

import {
    type FormEvent,
    useRef,
    useState,
} from 'react';

import { useRouter } from 'next/navigation';
import { adminFetch } from '@/lib/admin-fetch';

import PressCoverUpload from './PressCoverUpload';
import PressImagesUpload from './PressImagesUpload';

import type {
    PressEntry,
    PressFormData,
    PressMedia,
    UploadedPressImage,
} from './types';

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
    arrayMove,
} from '@dnd-kit/sortable';

import SortablePressImage from './SortablePressImage';

type PressEditFormProps = {
    press: PressEntry;
};

function createSlug(value: string) {
    return value
        .normalize('NFKD')
        .toLowerCase()
        .trim()
        .replace(/['’]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

export default function PressEditForm({
    press,
}: PressEditFormProps) {
    const router = useRouter();

    const [form, setForm] = useState<PressFormData>({
        name: press.name,
        details: press.details ?? '',
        linkTitle: press.linkTitle ?? '',
        link: press.link ?? '',
        isPublished: press.isPublished,
    });

    const [cover, setCover] =
        useState<UploadedPressImage | null>(
            press.coverUrl && press.coverPublicId
                ? {
                    url: press.coverUrl,
                    publicId: press.coverPublicId,
                }
                : null,
        );

    const [existingMedia, setExistingMedia] =
        useState<PressMedia[]>(() =>
            [...(press.media ?? [])].sort(
                (a, b) =>
                    a.sortOrder - b.sortOrder ||
                    a.id - b.id,
            ),
        );

    const [newImages, setNewImages] =
        useState<UploadedPressImage[]>([]);

    const [saving, setSaving] = useState(false);
    const [cancelling, setCancelling] = useState(false);

    const [coverUploading, setCoverUploading] =
        useState(false);

    const [imagesUploading, setImagesUploading] =
        useState(false);

    const [error, setError] = useState('');

    const mediaUploading =
        coverUploading || imagesUploading;

    const busy =
        saving || cancelling || mediaUploading;

    // Existing images selected for removal.
    // They are removed only when Save is pressed.
    const [removedMediaIds, setRemovedMediaIds] =
        useState<number[]>([]);

    // Prevent duplicate Save requests.
    const savingRef = useRef(false);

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

    function handleExistingDragEnd(
        event: DragEndEvent,
    ) {
        const { active, over } = event;

        if (
            busy ||
            !over ||
            active.id === over.id
        ) {
            return;
        }

        setExistingMedia((current) => {
            const oldIndex = current.findIndex(
                (media) => media.id === active.id,
            );

            const newIndex = current.findIndex(
                (media) => media.id === over.id,
            );

            if (oldIndex === -1 || newIndex === -1) {
                return current;
            }

            return arrayMove(
                current,
                oldIndex,
                newIndex,
            );
        });
    }
    function updateForm<
        K extends keyof PressFormData,
    >(
        field: K,
        value: PressFormData[K],
    ) {
        setForm((current) => ({
            ...current,
            [field]: value,
        }));
    }

    function registerUploadedAsset(
        image: UploadedPressImage,
    ) {
        // Direct Upload has already confirmed
        // this asset with the backend.
        // No deletion is performed here.
        void image;
    }

    function handleRemoveExistingMedia(
        media: PressMedia,
    ) {
        if (busy) {
            return;
        }

        const confirmed = window.confirm(
            'Remove this image when you save changes?',
        );

        if (!confirmed) {
            return;
        }

        setRemovedMediaIds((current) =>
            current.includes(media.id)
                ? current
                : [...current, media.id],
        );

        setExistingMedia((current) =>
            current.filter(
                (item) => item.id !== media.id,
            ),
        );
    }

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault();

        if (busy || savingRef.current) {
            return;
        }

        const name = form.name.trim();

        if (!name) {
            setError('Name is required.');
            return;
        }

        const slug = createSlug(name);

        if (!slug) {
            setError(
                'Please use a name that can generate a valid URL slug.',
            );
            return;
        }

        if (!cover) {
            setError('Cover image is required.');
            return;
        }

        savingRef.current = true;
        setSaving(true);
        setError('');

        try {
            // 1. Save Press fields and cover.
            // Existing media is managed separately.
            const response = await adminFetch(
                `/api/admin/press/${press.id}`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type':
                            'application/json',
                    },
                    body: JSON.stringify({
                        name,
                        slug,
                        details: form.details.trim(),
                        linkTitle: form.linkTitle.trim(),
                        link: form.link.trim(),
                        coverUrl: cover.url,
                        coverPublicId: cover.publicId,
                        isPublished: form.isPublished,
                    }),
                },
            );

            if (!response.ok) {
                let message =
                    'Failed to update press entry.';

                try {
                    const data = await response.json();

                    if (
                        typeof data?.message === 'string'
                    ) {
                        message = data.message;
                    } else if (
                        Array.isArray(data?.message)
                    ) {
                        message = data.message.join(', ');
                    }
                } catch {
                    // Keep the default message.
                }

                throw new Error(message);
            }

            // 2. Collect existing media IDs
            // in the current drag-and-drop order.
            const orderedMediaIds = existingMedia.map(
                (media) => media.id,
            );

            // 3. Attach newly uploaded images.
            for (
                let index = 0;
                index < newImages.length;
                index++
            ) {
                const image = newImages[index];

                const mediaResponse = await adminFetch(
                    '/api/admin/press-media',
                    {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            url: image.url,
                            publicId: image.publicId,
                            pressId: press.id,
                            sortOrder:
                                existingMedia.length + index,
                        }),
                    },
                );

                if (!mediaResponse.ok) {
                    throw new Error(
                        'Press fields were updated, but some new images could not be saved. Please reload the entry before retrying.',
                    );
                }

                const createdMedia: PressMedia =
                    await mediaResponse.json();

                orderedMediaIds.push(createdMedia.id);
            }

            // 4. Remove selected existing images.
            for (const mediaId of removedMediaIds) {
                const deleteResponse = await adminFetch(
                    `/api/admin/press-media/${mediaId}`,
                    {
                        method: 'DELETE',
                    },
                );

                if (!deleteResponse.ok) {
                    throw new Error(
                        'Press was updated, but some images could not be removed. Please reload before retrying.',
                    );
                }
            }

            // 5. Save the final image order.
            const reorderResponse = await adminFetch(
                `/api/admin/press-media/press/${press.id}/reorder`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        ids: orderedMediaIds,
                    }),
                },
            );

            if (!reorderResponse.ok) {
                throw new Error(
                    'Press was updated, but the image order could not be saved. Please reload before retrying.',
                );
            }

            // Old cover is deliberately NOT deleted
            // from Cloudinary here.
            router.push('/admin/press');
            router.refresh();
        } catch (err) {
            console.error(
                'Failed to update Press:',
                err,
            );

            setError(
                err instanceof Error
                    ? err.message
                    : 'Something went wrong.',
            );
        } finally {
            savingRef.current = false;
            setSaving(false);
        }
    }

    function handleCancel() {
        if (busy) {
            return;
        }

        setCancelling(true);

        // Leave saved database records unchanged.
        // Newly uploaded but unused assets are
        // intentionally not deleted here.
        router.push('/admin/press');
    }

    return (
        <form
            onSubmit={handleSubmit}
            className="space-y-10"
        >
            <section className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                    <label
                        htmlFor="press-name"
                        className="mb-2 block text-sm text-neutral-700"
                    >
                        Name
                    </label>

                    <input
                        id="press-name"
                        type="text"
                        value={form.name}
                        onChange={(event) =>
                            updateForm(
                                'name',
                                event.target.value,
                            )
                        }
                        required
                        disabled={busy}
                        className="w-full border border-neutral-300 px-3 py-2.5 text-sm outline-none transition focus:border-neutral-950 disabled:opacity-50"
                    />

                    {form.name.trim() && (
                        <p className="mt-2 text-xs text-neutral-400">
                            /press/
                            {createSlug(form.name) || '...'}
                        </p>
                    )}
                </div>

                <div className="sm:col-span-2">
                    <label
                        htmlFor="press-details"
                        className="mb-2 block text-sm text-neutral-700"
                    >
                        Details{' '}
                        <span className="text-neutral-400">
                            (optional)
                        </span>
                    </label>

                    <textarea
                        id="press-details"
                        value={form.details}
                        onChange={(event) =>
                            updateForm(
                                'details',
                                event.target.value,
                            )
                        }
                        rows={4}
                        disabled={busy}
                        className="w-full resize-y border border-neutral-300 px-3 py-2.5 text-sm leading-6 outline-none transition focus:border-neutral-950 disabled:opacity-50"
                    />
                </div>

                <div className="sm:col-span-2">
                    <div className="sm:col-span-2">
                        <label
                            htmlFor="press-link-title"
                            className="mb-2 block text-sm text-neutral-700"
                        >
                            Link Title{' '}
                            <span className="text-neutral-400">
                                (optional)
                            </span>
                        </label>

                        <input
                            id="press-link-title"
                            type="text"
                            value={form.linkTitle}
                            onChange={(event) =>
                                updateForm(
                                    'linkTitle',
                                    event.target.value,
                                )
                            }
                            placeholder="Read interview"
                            disabled={busy}
                            className="w-full border border-neutral-300 px-3 py-2.5 text-sm outline-none transition focus:border-neutral-950 disabled:opacity-50"
                        />
                    </div>

                    <label
                        htmlFor="press-link"
                        className="mb-2 block text-sm text-neutral-700"
                    >
                        Link{' '}
                        <span className="text-neutral-400">
                            (optional)
                        </span>
                    </label>

                    <input
                        id="press-link"
                        type="url"
                        value={form.link}
                        onChange={(event) =>
                            updateForm(
                                'link',
                                event.target.value,
                            )
                        }
                        placeholder="https://..."
                        disabled={busy}
                        className="w-full border border-neutral-300 px-3 py-2.5 text-sm outline-none transition focus:border-neutral-950 disabled:opacity-50"
                    />
                </div>
            </section>

            <div className="border-t border-neutral-200 pt-8">
                <PressCoverUpload
                    cover={cover}
                    onChange={setCover}
                    onUploaded={registerUploadedAsset}
                    onUploadingChange={setCoverUploading}
                />
            </div>

            <div className="border-t border-neutral-200 pt-8">
                <h2 className="text-sm font-medium text-neutral-950">
                    Existing Images
                </h2>

                <p className="mt-1 text-xs text-neutral-400">
                    Drag images to change their order.
                    Changes are applied when you save.
                </p>

                {existingMedia.length === 0 ? (
                    <p className="mt-3 text-sm text-neutral-400">
                        No existing images.
                    </p>
                ) : (
                    <DndContext
                        id={`press-existing-${press.id}`}
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        onDragEnd={handleExistingDragEnd}
                    >
                        <SortableContext
                            items={existingMedia.map(
                                (media) => media.id,
                            )}
                            strategy={rectSortingStrategy}
                        >
                            <div className="mt-5 grid grid-cols-2 items-start gap-4 sm:grid-cols-3 lg:grid-cols-4">
                                {existingMedia.map(
                                    (media, index) => (
                                        <SortablePressImage
                                            key={media.id}
                                            id={media.id}
                                            url={media.url}
                                            index={index}
                                            disabled={busy}
                                            onRemove={() =>
                                                handleRemoveExistingMedia(
                                                    media,
                                                )
                                            }
                                        />
                                    ),
                                )}
                            </div>
                        </SortableContext>
                    </DndContext>
                )}
            </div>

            <div className="border-t border-neutral-200 pt-8">
                <PressImagesUpload
                    images={newImages}
                    onChange={setNewImages}
                    onUploaded={registerUploadedAsset}
                    onUploadingChange={setImagesUploading}
                    disabled={busy}
                />
            </div>

            <div className="border-t border-neutral-200 pt-8">
                <label className="flex cursor-pointer items-center gap-3">
                    <input
                        type="checkbox"
                        checked={form.isPublished}
                        onChange={(event) =>
                            updateForm(
                                'isPublished',
                                event.target.checked,
                            )
                        }
                        disabled={busy}
                        className="h-4 w-4"
                    />

                    <span className="text-sm text-neutral-700">
                        Published
                    </span>
                </label>
            </div>

            {error && (
                <p
                    role="alert"
                    className="text-sm text-red-600"
                >
                    {error}
                </p>
            )}

            <div className="flex flex-wrap items-center gap-4 border-t border-neutral-200 pt-8">
                <button
                    type="submit"
                    disabled={busy}
                    className="bg-neutral-950 px-5 py-3 text-sm text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {saving
                        ? 'Saving...'
                        : mediaUploading
                            ? 'Uploading media...'
                            : 'Save Changes'}
                </button>

                <button
                    type="button"
                    disabled={busy}
                    onClick={handleCancel}
                    className="px-2 py-3 text-sm text-neutral-500 transition hover:text-neutral-950 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {cancelling
                        ? 'Cancelling...'
                        : 'Cancel'}
                </button>
            </div>
        </form>
    );
}
