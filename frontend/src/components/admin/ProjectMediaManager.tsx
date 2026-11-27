
'use client';

import { useState } from 'react';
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

export default function ProjectMediaManager({
    project,
    onProjectChange,
    onError,
}: Props) {
    const [isUploading, setIsUploading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    const busy = isUploading || isSaving;

    const media = [...(project.media ?? [])].sort(
        (a, b) => a.sortOrder - b.sortOrder || a.id - b.id,
    );

    async function refreshProject() {
        const response = await adminFetch(
            `/api/admin/projects/${project.id}`,
            {
                cache: 'no-store',
            },
        );

        if (!response.ok) {
            throw new Error('Failed to refresh project.');
        }

        const updatedProject: Project =
            await response.json();

        onProjectChange(updatedProject);
    }

    async function getErrorMessage(
        response: Response,
        fallback: string,
    ) {
        const data = await response.json().catch(() => null);

        return Array.isArray(data?.message)
            ? data.message.join(', ')
            : typeof data?.message === 'string'
                ? data.message
                : fallback;
    }

    // UPLOAD MEDIA

    async function handleMediaUpload(files: FileList) {
        if (busy) return;

        setIsUploading(true);
        onError('');

        let successfulUploads = 0;
        let uploadError = '';

        try {
            for (const file of Array.from(files)) {
                const uploaded = await directUpload(file);

                const response = await adminFetch(
                    '/api/admin/project-media',
                    {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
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
                ].filter(Boolean).join(' ');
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

    async function setCoverImage(item: ProjectMedia) {
        if (busy || item.type !== 'image') return;

        setIsSaving(true);
        onError('');

        try {
            const response = await adminFetch(
                `/api/admin/projects/${project.id}`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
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

    async function removeMedia(item: ProjectMedia) {
        if (busy) return;

        const confirmed = window.confirm(
            'Remove this media from the project?',
        );

        if (!confirmed) return;

        setIsSaving(true);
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

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h2 className="text-lg font-semibold text-neutral-950">
                        Media
                    </h2>

                    <p className="mt-1 text-sm text-neutral-500">
                        Add images or videos, choose a cover
                        image, or remove media.
                    </p>
                </div>

                <label
                    className={`inline-flex items-center justify-center rounded-xl bg-neutral-950 px-4 py-2.5 text-sm font-medium text-white transition ${busy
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
                        disabled={busy}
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

            {media.length > 0 ? (
                <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">

                    {media.map((item, index) => {
                        const isCover =
                            item.type === 'image' &&
                            (
                                project.coverPublicId === item.publicId ||
                                project.coverUrl === item.url
                            );

                        return (
                            <div
                                key={item.id}
                                className="overflow-hidden rounded-2xl border border-neutral-200 bg-white"
                            >
                                <div className="relative aspect-[4/3] overflow-hidden bg-neutral-100">

                                    {item.type === 'image' ? (
                                        <img
                                            src={item.url}
                                            alt={`${project.title} image ${index + 1}`}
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

                                    <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium capitalize text-neutral-700">
                                        {item.type}
                                    </span>

                                    {isCover && (
                                        <span className="absolute left-3 top-3 rounded-full bg-neutral-950 px-3 py-1 text-xs font-medium text-white">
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
                                                    disabled={busy}
                                                    onClick={() =>
                                                        setCoverImage(item)
                                                    }
                                                    className="min-h-11 w-full rounded-xl border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-900 transition hover:bg-neutral-50 disabled:opacity-50"
                                                >
                                                    Choose as cover
                                                </button>
                                            )}
                                        </>
                                    )}

                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() =>
                                            removeMedia(item)
                                        }
                                        className="min-h-11 w-full rounded-xl px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                                    >
                                        Remove
                                    </button>

                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <p className="mt-6 text-sm text-neutral-500">
                    No media added yet.
                </p>
            )}

        </section>
    );
}
