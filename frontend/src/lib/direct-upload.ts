
'use client';

import { adminFetch } from '@/lib/admin-fetch';

export type UploadedMedia = {
    url: string;
    publicId: string;
    type: 'image' | 'video';
};

type SignedUpload = {
    cloudName: string;
    apiKey: string;
    timestamp: number;
    folder: string;
    publicId: string;
    fullPublicId: string;
    signature: string;
    resourceType: 'image' | 'video';
    overwrite: boolean;
    allowedFormats: string;
};

const MB = 1024 * 1024;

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

async function optimizeImage(file: File): Promise<File> {
    const bitmap = await createImageBitmap(file);

    try {
        const maxSize = 3200;

        const scale = Math.min(
            1,
            maxSize / Math.max(bitmap.width, bitmap.height),
        );

        const canvas = document.createElement('canvas');

        canvas.width = Math.max(
            1,
            Math.round(bitmap.width * scale),
        );

        canvas.height = Math.max(
            1,
            Math.round(bitmap.height * scale),
        );

        const context = canvas.getContext('2d');

        if (!context) {
            throw new Error('Image processing failed.');
        }

        context.drawImage(
            bitmap,
            0,
            0,
            canvas.width,
            canvas.height,
        );

        const blob = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob(
                (result) => {
                    if (!result) {
                        reject(
                            new Error('Image conversion failed.'),
                        );
                        return;
                    }

                    resolve(result);
                },
                'image/webp',
                0.88,
            );
        });

        if (blob.type !== 'image/webp') {
            throw new Error('WebP conversion is not supported.');
        }

        return new File(
            [blob],
            file.name.replace(/\.[^.]+$/, '') + '.webp',
            {
                type: 'image/webp',
            },
        );
    } finally {
        bitmap.close();
    }
}

export async function directUpload(
    file: File,
    workId: number | null = null,
): Promise<UploadedMedia> {

    const isImage = ALLOWED_IMAGES.includes(file.type);
    const isVideo = ALLOWED_VIDEOS.includes(file.type);

    if (!isImage && !isVideo) {
        throw new Error(
            'Only JPG, PNG, WebP, MP4, WebM and MOV files are allowed.',
        );
    }

    const type: 'image' | 'video' =
        isImage ? 'image' : 'video';

    if (file.size <= 0) {
        throw new Error('The selected file is empty.');
    }

    if (isImage && file.size > 30 * MB) {
        throw new Error(
            'Original image must be smaller than 30 MB.',
        );
    }

    if (isVideo && file.size > 100 * MB) {
        throw new Error(
            'Video must be smaller than 100 MB.',
        );
    }

    // 1. Optimize image.

    const uploadFile = isImage
        ? await optimizeImage(file)
        : file;

    if (isImage && uploadFile.size > 10 * MB) {
        throw new Error(
            'Optimized image is larger than 10 MB.',
        );
    }

    // 2. Request signed upload permission.

    const signatureResponse = await adminFetch(
        '/api/admin/upload/signature',
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                workId,
                type,
            }),
        },
    );

    if (!signatureResponse.ok) {
        throw new Error(
            'Could not create upload permission: ' +
            await signatureResponse.text(),
        );
    }

    const signed: SignedUpload =
        await signatureResponse.json();

    if (
        !signed.cloudName ||
        !signed.apiKey ||
        !signed.signature ||
        !signed.publicId ||
        !signed.fullPublicId ||
        !signed.folder ||
        !Number.isFinite(signed.timestamp) ||
        !signed.allowedFormats ||
        signed.overwrite !== false ||
        signed.resourceType !== type
    ) {
        throw new Error(
            'Invalid upload permission response.',
        );
    }

    // 3. Upload directly to Cloudinary.

    const formData = new FormData();

    formData.append('file', uploadFile);
    formData.append('api_key', signed.apiKey);
    formData.append('timestamp', String(signed.timestamp));
    formData.append('signature', signed.signature);
    formData.append('folder', signed.folder);
    formData.append('public_id', signed.publicId);
    formData.append('overwrite', String(signed.overwrite));
    formData.append('allowed_formats', signed.allowedFormats);

    const cloudinaryResponse = await fetch(
        `https://api.cloudinary.com/v1_1/${signed.cloudName}/${signed.resourceType}/upload`,
        {
            method: 'POST',
            body: formData,
        },
    );

    if (!cloudinaryResponse.ok) {
        throw new Error(
            'Cloudinary upload failed: ' +
            await cloudinaryResponse.text(),
        );
    }

    const uploaded = await cloudinaryResponse.json();

    if (
        uploaded.public_id !== signed.fullPublicId ||
        uploaded.resource_type !== type
    ) {
        throw new Error(
            'Uploaded media does not match upload permission.',
        );
    }

    // 4. Select confirmation endpoint.

    const confirmEndpoint =
        workId === null
            ? '/api/admin/upload/confirm'
            : '/api/admin/work-media/confirm';

    const confirmResponse = await adminFetch(
        confirmEndpoint,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                ...(workId !== null ? { workId } : {}),
                publicId: uploaded.public_id,
                type,
            }),
        },
    );

    if (!confirmResponse.ok) {
        throw new Error(
            'Media confirmation failed: ' +
            await confirmResponse.text(),
        );
    }

    const confirmed = await confirmResponse.json();

    return {
        url: confirmed.url,
        publicId: confirmed.publicId,
        type: confirmed.type,
    };
}
