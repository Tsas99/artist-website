
'use client';

import {
    type ChangeEvent,
    useRef,
    useState,
} from 'react';

import { directUpload } from '@/lib/direct-upload';
import type { UploadedPressImage } from './types';

type PressCoverUploadProps = {
    cover: UploadedPressImage | null;

    onChange: (
        cover: UploadedPressImage,
    ) => void;

    onUploaded: (
        image: UploadedPressImage,
    ) => void;

    onUploadingChange: (
        uploading: boolean,
    ) => void;
};

export default function PressCoverUpload({
    cover,
    onChange,
    onUploaded,
    onUploadingChange,
}: PressCoverUploadProps) {
    const [uploading, setUploading] =
        useState(false);

    const [error, setError] =
        useState('');

    const uploadingRef = useRef(false);

    async function handleUpload(
        event: ChangeEvent<HTMLInputElement>,
    ) {
        const file = event.target.files?.[0];

        event.target.value = '';

        if (!file || uploadingRef.current) {
            return;
        }

        const allowedImages = [
            'image/jpeg',
            'image/png',
            'image/webp',
        ];

        if (!allowedImages.includes(file.type)) {
            setError(
                'Please select a JPG, PNG or WebP image.',
            );
            return;
        }

        uploadingRef.current = true;
        setUploading(true);
        onUploadingChange(true);
        setError('');

        try {
            const uploaded = await directUpload(file);

            if (uploaded.type !== 'image') {
                throw new Error(
                    'Press cover must be an image.',
                );
            }

            const coverImage: UploadedPressImage = {
                url: uploaded.url,
                publicId: uploaded.publicId,
            };

            // Register new asset in the parent.
            onUploaded(coverImage);

            // Update the displayed cover.
            onChange(coverImage);
        } catch (err) {
            console.error(
                'Press cover upload failed:',
                err,
            );

            setError(
                err instanceof Error
                    ? err.message
                    : 'Cover upload failed.',
            );
        } finally {
            uploadingRef.current = false;
            setUploading(false);
            onUploadingChange(false);
        }
    }

    return (
        <section>
            <div className="mb-3">
                <h2 className="text-sm font-medium text-neutral-950">
                    Cover
                </h2>

                <p className="mt-1 text-xs text-neutral-400">
                    Main cover image for
                    this publication.
                </p>
            </div>

            {cover && (
                <div className="mb-4 max-w-sm">
                    <img
                        src={cover.url}
                        alt="Press cover"
                        className="h-auto w-full"
                    />
                </div>
            )}

            <label
                className={`inline-flex cursor-pointer border border-neutral-300 px-4 py-2.5 text-sm text-neutral-700 transition hover:border-neutral-950 hover:text-neutral-950 ${uploading
                        ? 'pointer-events-none opacity-40'
                        : ''
                    }`}
            >
                {uploading
                    ? 'Uploading...'
                    : cover
                        ? 'Replace Cover'
                        : 'Upload Cover'}

                <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploading}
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
        </section>
    );
}
