
'use client';

import {
    type ChangeEvent,
    useRef,
    useState,
} from 'react';

import { directUpload } from '@/lib/direct-upload';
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
};

export default function PressImagesUpload({
    images,
    onChange,
    onUploaded,
    onUploadingChange,
}: PressImagesUploadProps) {
    const [uploading, setUploading] =
        useState(false);

    const [error, setError] =
        useState('');

    const uploadingRef = useRef(false);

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
            uploadingRef.current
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

                    // Register each successful upload
                    // for parent cleanup tracking.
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
            // Keep successfully uploaded images,
            // even if a later upload fails.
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
        if (uploadingRef.current) {
            return;
        }

        onChange(
            images.filter(
                (image) =>
                    image.publicId !== publicId,
            ),
        );
    }

    return (
        <section>
            <div className="mb-3">
                <h2 className="text-sm font-medium text-neutral-950">
                    Images
                </h2>

                <p className="mt-1 text-xs text-neutral-400">
                    Catalogue pages,
                    article images or other
                    visual material.
                </p>
            </div>

            <label
                className={`inline-flex cursor-pointer border border-neutral-300 px-4 py-2.5 text-sm text-neutral-700 transition hover:border-neutral-950 hover:text-neutral-950 ${uploading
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
                    disabled={uploading}
                    onChange={handleUpload}
                    className="hidden"
                />
            </label>

            {error && (
                <p className="mt-3 text-sm text-red-600">
                    {error}
                </p>
            )}

            {images.length > 0 && (
                <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                    {images.map((image, index) => (
                        <div key={image.publicId}>
                            <img
                                src={image.url}
                                alt=""
                                className="h-auto w-full"
                            />

                            <div className="mt-2 flex items-center justify-between gap-3">
                                <span className="text-xs text-neutral-400">
                                    {index + 1}
                                </span>

                                <button
                                    type="button"
                                    disabled={uploading}
                                    onClick={() =>
                                        removeImage(
                                            image.publicId,
                                        )
                                    }
                                    className="text-xs text-red-600 transition hover:text-red-800 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Remove
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}
