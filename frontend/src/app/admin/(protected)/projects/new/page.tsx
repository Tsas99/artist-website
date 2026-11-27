
'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { adminFetch } from '@/lib/admin-fetch';

import {
    directUpload,
    type UploadedMedia,
} from '@/lib/direct-upload';

export default function NewProjectPage() {
    const router = useRouter();

    const [title, setTitle] = useState('');
    const [slug, setSlug] = useState('');
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState('');
    const [year, setYear] = useState('');
    const [location, setLocation] = useState('');
    const [organizer, setOrganizer] = useState('');
    const [collaborators, setCollaborators] = useState('');
    const [role, setRole] = useState('');

    const [isPublished, setIsPublished] = useState(false);

    const [media, setMedia] = useState<UploadedMedia[]>([]);
    const [coverUrl, setCoverUrl] = useState('');

    const [createdProjectId, setCreatedProjectId] =
        useState<number | null>(null);

    const [isUploading, setIsUploading] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');

    const busy = isUploading || isSubmitting;
    const projectCreated = createdProjectId !== null;
    const [funders, setFunders] = useState('');

    function createSlug(value: string) {
        return value
            .toLowerCase()
            .trim()
            .replace(/['’]/g, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
    }

    function handleTitleChange(value: string) {
        setTitle(value);
        setSlug(createSlug(value));
    }

    async function getErrorMessage(
        response: Response,
        fallback: string,
    ) {
        try {
            const data = await response.json();

            if (Array.isArray(data.message)) {
                return data.message.join(', ');
            }

            if (typeof data.message === 'string') {
                return data.message;
            }
        } catch {
            // Use fallback message.
        }

        return `${fallback} (${response.status})`;
    }

    // DIRECT MEDIA UPLOAD

    async function handleMediaUpload(files: FileList) {
        if (busy || projectCreated) {
            return;
        }

        setIsUploading(true);
        setError('');

        let successfulUploads = 0;

        try {
            for (const file of Array.from(files)) {
                const uploaded = await directUpload(file);

                setMedia((current) => [
                    ...current,
                    uploaded,
                ]);

                successfulUploads++;
            }
        } catch (err) {
            console.error('Media upload failed:', err);

            const message =
                err instanceof Error
                    ? err.message
                    : 'Media upload failed.';

            setError(
                `${successfulUploads} file(s) uploaded. ${message}`,
            );
        } finally {
            setIsUploading(false);
        }
    }

    // REMOVE MEDIA FROM FORM

    function handleRemoveMedia(item: UploadedMedia) {
        if (busy || projectCreated) {
            return;
        }

        setMedia((current) =>
            current.filter(
                (mediaItem) =>
                    mediaItem.publicId !== item.publicId,
            ),
        );

        if (coverUrl === item.url) {
            setCoverUrl('');
        }
    }

    // CANCEL

    function handleCancel() {
        if (busy) {
            return;
        }

        if (createdProjectId !== null) {
            router.push(
                `/admin/projects/${createdProjectId}/edit`,
            );
            return;
        }

        const confirmed = window.confirm(
            'Cancel this project? Unsaved information will be lost.',
        );

        if (confirmed) {
            router.push('/admin/projects');
        }
    }

    // CREATE PROJECT

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault();

        if (busy) {
            return;
        }

        if (!title.trim() || !slug.trim()) {
            setError('Title and slug are required.');
            return;
        }

        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
            setError(
                'Slug must contain lowercase letters, numbers and hyphens only.',
            );
            return;
        }

        const hasImages = media.some(
            (item) => item.type === 'image',
        );

        const coverMedia = media.find(
            (item) =>
                item.type === 'image' &&
                item.url === coverUrl,
        );

        if (hasImages && !coverMedia) {
            setError('Please choose a cover photo.');
            return;
        }

        setIsSubmitting(true);
        setError('');

        let projectId = createdProjectId;

        try {
            // STEP 1: Create project as draft.

            if (projectId === null) {
                const response = await adminFetch(
                    '/api/admin/projects',
                    {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            title: title.trim(),
                            slug: slug.trim(),

                            description:
                                description.trim() || undefined,

                            category:
                                category.trim() || undefined,

                            year:
                                year.trim() || undefined,

                            location:
                                location.trim() || undefined,

                            organizer:
                                organizer.trim() || undefined,

                            funders: funders
                                .split(',')
                                .map((item) => item.trim())
                                .filter(Boolean),
                            collaborators: collaborators
                                .split(',')
                                .map((item) => item.trim())
                                .filter(Boolean),

                            role:
                                role.trim() || undefined,

                            isPublished: false,
                        }),
                    },
                );

                if (!response.ok) {
                    throw new Error(
                        await getErrorMessage(
                            response,
                            'Project could not be created.',
                        ),
                    );
                }

                const createdProject = await response.json();

                if (!Number.isInteger(createdProject.id)) {
                    throw new Error(
                        'Invalid project ID returned by the server.',
                    );
                }

                projectId = createdProject.id as number;

                setCreatedProjectId(projectId);
            }

            // STEP 2: Register uploaded media.

            for (const [index, item] of media.entries()) {
                const response = await adminFetch(
                    '/api/admin/project-media',
                    {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            projectId,
                            publicId: item.publicId,
                            type: item.type,
                            sortOrder: index,
                        }),
                    },
                );

                if (!response.ok) {
                    throw new Error(
                        await getErrorMessage(
                            response,
                            `Media ${index + 1} could not be saved.`,
                        ),
                    );
                }
            }

            // STEP 3: Save cover and publish status.

            const updateResponse = await adminFetch(
                `/api/admin/projects/${projectId}`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        coverUrl:
                            coverMedia?.url || undefined,

                        coverPublicId:
                            coverMedia?.publicId || undefined,

                        isPublished,
                    }),
                },
            );

            if (!updateResponse.ok) {
                throw new Error(
                    await getErrorMessage(
                        updateResponse,
                        'Project could not be finalized.',
                    ),
                );
            }

            router.push('/admin/projects');
            router.refresh();

        } catch (err) {
            console.error('Create project failed:', err);

            const message =
                err instanceof Error
                    ? err.message
                    : 'Project could not be saved.';

            setError(
                projectId !== null
                    ? `${message} The project is saved as a draft. You can retry.`
                    : message,
            );
        } finally {
            setIsSubmitting(false);
        }
    }

    const inputClass =
        'mt-2 w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm text-neutral-900 outline-none transition focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10 disabled:opacity-60';

    const labelClass =
        'text-sm font-medium text-neutral-800';

    const sectionClass =
        'rounded-2xl border border-neutral-200 bg-white p-5 sm:p-7';

    return (
        <main className="min-h-screen bg-neutral-50">
            <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">

                {/* HEADER */}

                <div className="mb-8">
                    <p className="mb-2 text-sm text-neutral-500">
                        Admin / Projects
                    </p>

                    <h1 className="text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl">
                        Add New Project
                    </h1>

                    <p className="mt-3 max-w-2xl text-sm leading-6 text-neutral-600 sm:text-base">
                        Add collaborative projects, community
                        initiatives, and cultural programs.
                    </p>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="space-y-8"
                >

                    {/* PROJECT INFORMATION */}

                    <section className={sectionClass}>
                        <h2 className="text-lg font-semibold text-neutral-950">
                            Project information
                        </h2>

                        <fieldset
                            disabled={busy || projectCreated}
                            className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2"
                        >

                            {/* TITLE */}

                            <div className="md:col-span-2">
                                <label
                                    htmlFor="title"
                                    className={labelClass}
                                >
                                    Title
                                </label>

                                <input
                                    id="title"
                                    name="title"
                                    type="text"
                                    value={title}
                                    onChange={(event) =>
                                        handleTitleChange(
                                            event.target.value,
                                        )
                                    }
                                    className={inputClass}
                                    placeholder="Project title"
                                    required
                                />
                            </div>

                            {/* CATEGORY */}

                            <div>
                                <label
                                    htmlFor="category"
                                    className={labelClass}
                                >
                                    Category
                                </label>

                                <input
                                    id="category"
                                    name="category"
                                    type="text"
                                    value={category}
                                    onChange={(event) =>
                                        setCategory(event.target.value)
                                    }
                                    className={inputClass}
                                    placeholder="Community Art, Workshop"
                                />
                            </div>

                            {/* YEAR */}

                            <div>
                                <label
                                    htmlFor="year"
                                    className={labelClass}
                                >
                                    Year
                                </label>

                                <input
                                    id="year"
                                    name="year"
                                    type="text"
                                    value={year}
                                    onChange={(event) =>
                                        setYear(event.target.value)
                                    }
                                    className={inputClass}
                                    placeholder="e.g. June 2026"
                                />
                            </div>

                            {/* SLUG */}

                            <div className="md:col-span-2">
                                <label
                                    htmlFor="slug"
                                    className={labelClass}
                                >
                                    Slug
                                </label>

                                <input
                                    id="slug"
                                    name="slug"
                                    type="text"
                                    value={slug}
                                    onChange={(event) =>
                                        setSlug(event.target.value)
                                    }
                                    className={inputClass}
                                    placeholder="project-title"
                                    required
                                />

                                <p className="mt-2 text-xs text-neutral-500">
                                    Used in the project page URL.
                                </p>
                            </div>

                            {/* LOCATION */}

                            <div>
                                <label
                                    htmlFor="location"
                                    className={labelClass}
                                >
                                    Location
                                </label>

                                <input
                                    id="location"
                                    name="location"
                                    type="text"
                                    value={location}
                                    onChange={(event) =>
                                        setLocation(event.target.value)
                                    }
                                    className={inputClass}
                                    placeholder="Ulaanbaatar, Mongolia"
                                />
                            </div>

                            {/* ROLE */}

                            <div>
                                <label
                                    htmlFor="role"
                                    className={labelClass}
                                >
                                    Role
                                </label>

                                <input
                                    id="role"
                                    name="role"
                                    type="text"
                                    value={role}
                                    onChange={(event) =>
                                        setRole(event.target.value)
                                    }
                                    className={inputClass}
                                    placeholder="Artist, Organizer, Curator"
                                />
                            </div>

                            {/* ORGANIZER */}

                            <div className="md:col-span-2">
                                <label
                                    htmlFor="organizer"
                                    className={labelClass}
                                >
                                    Organizer
                                </label>

                                <input
                                    id="organizer"
                                    name="organizer"
                                    type="text"
                                    value={organizer}
                                    onChange={(event) =>
                                        setOrganizer(event.target.value)
                                    }
                                    className={inputClass}
                                    placeholder="Organization or institution"
                                />
                            </div>

                            <div className="md:col-span-2">
                                <label
                                    htmlFor="funders"
                                    className={labelClass}
                                >
                                    Funded by
                                </label>

                                <input
                                    id="funders"
                                    name="funders"
                                    type="text"
                                    value={funders}
                                    onChange={(event) =>
                                        setFunders(event.target.value)
                                    }
                                    className={inputClass}
                                    placeholder="Funding organizations"
                                />

                                <p className="mt-2 text-xs text-neutral-500">
                                    Separate funding organizations with commas.
                                </p>
                            </div>
                            {/* COLLABORATORS */}

                            <div className="md:col-span-2">
                                <label
                                    htmlFor="collaborators"
                                    className={labelClass}
                                >
                                    Collaborators
                                </label>

                                <input
                                    id="collaborators"
                                    name="collaborators"
                                    type="text"
                                    value={collaborators}
                                    onChange={(event) =>
                                        setCollaborators(
                                            event.target.value,
                                        )
                                    }
                                    className={inputClass}
                                    placeholder="Artist A, Artist B, Organization"
                                />

                                <p className="mt-2 text-xs text-neutral-500">
                                    Separate collaborators with commas.
                                </p>
                            </div>

                            {/* DESCRIPTION */}

                            <div className="md:col-span-2">
                                <label
                                    htmlFor="description"
                                    className={labelClass}
                                >
                                    Description
                                </label>

                                <textarea
                                    id="description"
                                    name="description"
                                    value={description}
                                    onChange={(event) =>
                                        setDescription(
                                            event.target.value,
                                        )
                                    }
                                    className={`${inputClass} min-h-40 resize-y`}
                                    placeholder="Project description..."
                                />
                            </div>

                        </fieldset>
                    </section>

                    {/* MEDIA */}

                    <section className={sectionClass}>
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                            <div>
                                <h2 className="text-lg font-semibold text-neutral-950">
                                    Media
                                </h2>

                                <p className="mt-1 text-sm text-neutral-500">
                                    Upload images or videos and choose
                                    a project cover.
                                </p>
                            </div>

                            {media.length > 0 && (
                                <p className="text-sm text-neutral-500">
                                    {media.length}{' '}
                                    {media.length === 1
                                        ? 'file'
                                        : 'files'}
                                </p>
                            )}
                        </div>

                        {/* UPLOAD */}

                        <div className="mt-6">
                            <label
                                htmlFor="media"
                                className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 px-6 py-10 text-center transition hover:border-neutral-500 hover:bg-neutral-100"
                            >
                                <span className="text-sm font-medium text-neutral-900">
                                    Choose images or videos
                                </span>

                                <span className="mt-1 text-xs text-neutral-500">
                                    JPG, PNG, WebP, MP4, WebM, MOV
                                </span>

                                <input
                                    id="media"
                                    name="media"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime,.mov"
                                    multiple
                                    disabled={busy || projectCreated}
                                    className="sr-only"
                                    onChange={(event) => {
                                        const files = event.target.files;

                                        if (files?.length) {
                                            handleMediaUpload(files);
                                        }

                                        event.target.value = '';
                                    }}
                                />
                            </label>

                            {isUploading && (
                                <p className="mt-3 text-sm text-neutral-600">
                                    Uploading media...
                                </p>
                            )}
                        </div>

                        {/* MEDIA PREVIEW */}

                        {media.length > 0 && (
                            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">

                                {media.map((item, index) => {
                                    const isCover =
                                        item.type === 'image' &&
                                        coverUrl === item.url;

                                    return (
                                        <div
                                            key={item.publicId}
                                            className="overflow-hidden rounded-2xl border border-neutral-200 bg-white"
                                        >

                                            <div className="relative aspect-[4/3] overflow-hidden bg-neutral-100">

                                                {item.type === 'image' ? (
                                                    <img
                                                        src={item.url}
                                                        alt={`Project image ${index + 1}`}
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

                                                <span className="absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-medium capitalize text-neutral-700">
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
                                                    <button
                                                        type="button"
                                                        disabled={busy}
                                                        onClick={() =>
                                                            setCoverUrl(item.url)
                                                        }
                                                        className={`min-h-11 w-full rounded-xl px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${isCover
                                                            ? 'bg-neutral-100 text-neutral-700'
                                                            : 'border border-neutral-300 text-neutral-900 hover:bg-neutral-50'
                                                            }`}
                                                    >
                                                        {isCover
                                                            ? 'Cover photo'
                                                            : 'Choose as cover'}
                                                    </button>
                                                )}

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleRemoveMedia(item)
                                                    }
                                                    disabled={busy || projectCreated}
                                                    className="min-h-11 w-full rounded-xl px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                                                >
                                                    Remove
                                                </button>

                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    {/* PUBLISH */}

                    <section className={sectionClass}>
                        <div className="flex items-start gap-3">
                            <input
                                id="isPublished"
                                name="isPublished"
                                type="checkbox"
                                checked={isPublished}
                                disabled={busy}
                                onChange={(event) =>
                                    setIsPublished(
                                        event.target.checked,
                                    )
                                }
                                className="mt-1 h-4 w-4 rounded border-neutral-300"
                            />

                            <div>
                                <label
                                    htmlFor="isPublished"
                                    className="text-sm font-medium text-neutral-900"
                                >
                                    Publish this project
                                </label>

                                <p className="mt-1 text-xs leading-5 text-neutral-500">
                                    Published projects will be displayed
                                    on the public website.
                                </p>
                            </div>
                        </div>
                    </section>

                    {/* ERROR */}

                    {error && (
                        <div
                            role="alert"
                            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                        >
                            {error}
                        </div>
                    )}

                    {/* ACTIONS */}

                    <div className="flex flex-col-reverse gap-3 border-t border-neutral-200 pt-6 sm:flex-row sm:justify-end">

                        <button
                            type="button"
                            onClick={handleCancel}
                            disabled={busy}
                            className="min-h-12 rounded-xl border border-neutral-300 px-6 py-3 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {projectCreated
                                ? 'Continue in editor'
                                : 'Cancel'}
                        </button>

                        <button
                            type="submit"
                            disabled={busy}
                            className="min-h-12 rounded-xl bg-neutral-950 px-6 py-3 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isSubmitting
                                ? 'Saving project...'
                                : projectCreated
                                    ? 'Retry save'
                                    : 'Add Project'}
                        </button>

                    </div>
                </form>
            </div>
        </main>
    );
}
