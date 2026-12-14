'use client';

import {
    type ChangeEvent,
    useRef,
    useState,
} from 'react';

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

import { directUpload } from '@/lib/direct-upload';

import SortablePressImage from './SortablePressImage';

import type { UploadedPressImage } from './types';

type PressImagesUploadProps = {
    images: UploadedPressImage[];

    onChange: (
        images: UploadedPressImage[],
    ) => void;

    onUploaded: (
        image: UploadedPressImage,
    ) => void;

    onUploadingChange: (
        uploading: boolean,
    ) => void;

    disabled?: boolean;
};

export default function PressImagesUpload({
    images,
    onChange,
    onUploaded,
    onUploadingChange,
    disabled = false,
}: PressImagesUploadProps) {
    const [uploading, setUploading] =
        useState(false);

    const [error, setError] =
        useState('');

    const uploadingRef = useRef(false);

    const isBusy = uploading || disabled;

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

    async function uploadFile(
        file: File,
    ): Promise<UploadedPressImage> {
        const allowedImages = [
            'image/jpeg',
            'image/png',
            'image/webp',
        ];

        if (!allowedImages.includes(file.type)) {
            throw new Error(
                `Unsupported image format: ${file.name}`,
            );
        }

        const uploaded = await directUpload(file);

        if (uploaded.type !== 'image') {
            throw new Error(
                `Only images are allowed: ${file.name}`,
            );
        }

        return {
            url: uploaded.url,
            publicId: uploaded.publicId,
        };
    }

    async function handleUpload(
        event: ChangeEvent<HTMLInputElement>,
    ) {
        const files = Array.from(
            event.target.files ?? [],
        );

        event.target.value = '';

        if (
            files.length === 0 ||
            uploadingRef.current ||
            disabled
        ) {
            return;
        }

        uploadingRef.current = true;

        setUploading(true);
        onUploadingChange(true);
        setError('');

        const uploadedImages: UploadedPressImage[] = [];

        let uploadError = '';

        try {
            for (const file of files) {
                try {
                    const uploaded =
                        await uploadFile(file);

                    onUploaded(uploaded);

                    uploadedImages.push(uploaded);
                } catch (err) {
                    console.error(
                        `Failed to upload ${file.name}:`,
                        err,
                    );

                    uploadError =
                        err instanceof Error
                            ? err.message
                            : `Failed to upload ${file.name}.`;

                    break;
                }
            }
        } catch (err) {
            console.error(
                'Press images upload error:',
                err,
            );

            uploadError =
                err instanceof Error
                    ? err.message
                    : 'Image upload failed.';
        } finally {
            if (uploadedImages.length > 0) {
                onChange([
                    ...images,
                    ...uploadedImages,
                ]);
            }

            if (uploadError) {
                setError(
                    `${uploadedImages.length} image(s) uploaded successfully. ${uploadError}`,
                );
            }

            uploadingRef.current = false;

            setUploading(false);
            onUploadingChange(false);
        }
    }

    function removeImage(
        publicId: string,
    ) {
        if (
            uploadingRef.current ||
            disabled
        ) {
            return;
        }

        onChange(
            images.filter(
                (image) =>
                    image.publicId !== publicId,
            ),
        );
    }

    function handleDragEnd(
        event: DragEndEvent,
    ) {
        const { active, over } = event;

        if (
            isBusy ||
            !over ||
            active.id === over.id
        ) {
            return;
        }

        const oldIndex = images.findIndex(
            (image) =>
                image.publicId === active.id,
        );

        const newIndex = images.findIndex(
            (image) =>
                image.publicId === over.id,
        );

        if (
            oldIndex === -1 ||
            newIndex === -1
        ) {
            return;
        }

        onChange(
            arrayMove(
                images,
                oldIndex,
                newIndex,
            ),
        );
    }

    return (
        <section>
            <div className="mb-3">
                <h2 className="text-sm font-medium text-neutral-950">
                    New Images
                </h2>

                <p className="mt-1 text-xs text-neutral-400">
                    Catalogue pages, article images
                    or other visual material.
                </p>

                <p className="mt-1 text-xs text-neutral-400">
                    Drag images to change their order.
                </p>
            </div>

            <label
                className={`inline-flex cursor-pointer border border-neutral-300 px-4 py-2.5 text-sm text-neutral-700 transition hover:border-neutral-950 hover:text-neutral-950 ${isBusy
                        ? 'pointer-events-none opacity-40'
                        : ''
                    }`}
            >
                {uploading
                    ? 'Uploading...'
                    : 'Add Images'}

                <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    disabled={isBusy}
                    onChange={handleUpload}
                    className="hidden"
                />
            </label>

            {error && (
                <p
                    role="alert"
                    className="mt-3 text-sm text-red-600"
                >
                    {error}
                </p>
            )}

            {images.length > 0 && (
                <DndContext
                    id="press-new-images"
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                >
                    <SortableContext
                        items={images.map(
                            (image) => image.publicId,
                        )}
                        strategy={rectSortingStrategy}
                    >
                        <div className="mt-5 grid grid-cols-2 items-start gap-4 sm:grid-cols-3 lg:grid-cols-4">
                            {images.map(
                                (image, index) => (
                                    <SortablePressImage
                                        key={image.publicId}
                                        id={image.publicId}
                                        url={image.url}
                                        index={index}
                                        disabled={isBusy}
                                        onRemove={() =>
                                            removeImage(
                                                image.publicId,
                                            )
                                        }
                                    />
                                ),
                            )}
                        </div>
                    </SortableContext>
                </DndContext>
            )}
        </section>
    );
}