
'use client';

import { useState } from 'react';
import { adminFetch } from '@/lib/admin-fetch';

export type ProjectMedia = {
    id: number;
    projectId: number;
    url: string;
    publicId: string;
    type: 'image' | 'video';
    sortOrder: number;
};

export type ProjectLink = {
    id: number;
    projectId: number;
    label: string;
    url: string;
    sortOrder: number;
};

export type Project = {
    id: number;
    title: string;
    slug: string;
    description: string | null;
    category: string | null;
    year: string | null;
    location: string | null;
    organizer: string | null;
    funders: string[];
    collaborators: string[];
    role: string | null;
    coverUrl: string | null;
    coverPublicId: string | null;
    isPublished: boolean;
    sortOrder: number;
    media: ProjectMedia[];
    links: ProjectLink[];
};

type EditableField =
    | 'title'
    | 'slug'
    | 'category'
    | 'year'
    | 'location'
    | 'organizer'
    | 'funders'
    | 'collaborators'
    | 'role'
    | 'description';

type Props = {
    project: Project;
    onProjectChange: (project: Project) => void;
    onError: (message: string) => void;
};

export default function ProjectInfoEditor({
    project,
    onProjectChange,
    onError,
}: Props) {
    const [editingField, setEditingField] =
        useState<EditableField | null>(null);

    const [editValue, setEditValue] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const fields: {
        field: EditableField;
        label: string;
        multiline?: boolean;
    }[] = [
            { field: 'title', label: 'Title' },
            { field: 'slug', label: 'Slug' },
            { field: 'category', label: 'Category' },
            { field: 'year', label: 'Date' },
            { field: 'location', label: 'Location' },
            { field: 'organizer', label: 'Organizer' },
            { field: 'funders', label: 'Funded by' },
            { field: 'collaborators', label: 'Collaborators' },
            { field: 'role', label: 'Role' },
            {
                field: 'description',
                label: 'Description',
                multiline: true,
            },
        ];

    function startEditing(field: EditableField) {
        if (isSaving) return;

        setEditingField(field);
        onError('');

        if (
            field === 'funders' ||
            field === 'collaborators'
        ) {
            setEditValue(
                (project[field] ?? []).join(', '),
            );
            return;
        }

        setEditValue(project[field] ?? '');
    }

    function cancelEditing() {
        setEditingField(null);
        setEditValue('');
    }

    function displayValue(field: EditableField) {
        if (
            field === 'funders' ||
            field === 'collaborators'
        ) {
            return project[field]?.length
                ? project[field].join(', ')
                : 'Not added';
        }

        return project[field] || 'Not added';
    }

    async function saveField(field: EditableField) {
        if (isSaving) return;

        onError('');

        const trimmedValue = editValue.trim();

        if (
            (field === 'title' || field === 'slug') &&
            !trimmedValue
        ) {
            onError('Title and slug cannot be empty.');
            return;
        }

        if (
            field === 'slug' &&
            !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(trimmedValue)
        ) {
            onError(
                'Slug must contain lowercase letters, numbers and hyphens only.',
            );
            return;
        }

        setIsSaving(true);

        try {
            let value: string | string[] | null;

            if (
                field === 'funders' ||
                field === 'collaborators'
            ) {
                value = editValue
                    .split(',')
                    .map((item) => item.trim())
                    .filter(Boolean);
            } else {
                value = trimmedValue || null;
            }

            const response = await adminFetch(
                `/api/admin/projects/${project.id}`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        [field]: value,
                    }),
                },
            );

            if (!response.ok) {
                const data = await response
                    .json()
                    .catch(() => null);

                const message = data?.message;

                throw new Error(
                    Array.isArray(message)
                        ? message.join(', ')
                        : typeof message === 'string'
                            ? message
                            : 'Failed to update project.',
                );
            }

            const updatedProject: Project =
                await response.json();

            onProjectChange(updatedProject);

            setEditingField(null);
            setEditValue('');

        } catch (error) {
            console.error(error);

            onError(
                error instanceof Error
                    ? error.message
                    : 'Changes could not be saved.',
            );
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
            {fields.map(({ field, label, multiline }, index) => {
                const isEditing = editingField === field;
                const value = displayValue(field);

                return (
                    <div
                        key={field}
                        className={`p-5 sm:p-6 ${index !== fields.length - 1
                                ? 'border-b border-neutral-200'
                                : ''
                            }`}
                    >
                        <div className="flex items-start justify-between gap-6">
                            <div className="min-w-0 flex-1">

                                <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">
                                    {label}
                                </p>

                                {isEditing ? (
                                    <div className="mt-3">

                                        {multiline ? (
                                            <textarea
                                                value={editValue}
                                                disabled={isSaving}
                                                onChange={(event) =>
                                                    setEditValue(
                                                        event.target.value,
                                                    )
                                                }
                                                className="min-h-48 w-full resize-y rounded-xl border border-neutral-300 px-4 py-3 text-sm leading-7 outline-none transition focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
                                            />
                                        ) : (
                                            <input
                                                type="text"
                                                value={editValue}
                                                disabled={isSaving}
                                                onChange={(event) =>
                                                    setEditValue(
                                                        event.target.value,
                                                    )
                                                }
                                                placeholder={
                                                    field === 'year'
                                                        ? 'e.g. June 2026'
                                                        : undefined
                                                }
                                                className="w-full rounded-xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
                                            />
                                        )}

                                        {field === 'funders' && (
                                            <p className="mt-2 text-xs text-neutral-500">
                                                Separate funding organizations with commas.
                                            </p>
                                        )}

                                        {field === 'collaborators' && (
                                            <p className="mt-2 text-xs text-neutral-500">
                                                Separate collaborators with commas.
                                            </p>
                                        )}

                                        <div className="mt-3 flex gap-2">

                                            <button
                                                type="button"
                                                disabled={isSaving}
                                                onClick={() =>
                                                    saveField(field)
                                                }
                                                className="rounded-lg bg-neutral-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:opacity-50"
                                            >
                                                {isSaving
                                                    ? 'Saving...'
                                                    : 'Save'}
                                            </button>

                                            <button
                                                type="button"
                                                disabled={isSaving}
                                                onClick={cancelEditing}
                                                className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-50"
                                            >
                                                Cancel
                                            </button>

                                        </div>
                                    </div>
                                ) : (
                                    <p
                                        className={`mt-2 break-words text-sm leading-7 ${value === 'Not added'
                                                ? 'text-neutral-400'
                                                : 'whitespace-pre-line text-neutral-800'
                                            }`}
                                    >
                                        {value}
                                    </p>
                                )}
                            </div>

                            {!isEditing && (
                                <button
                                    type="button"
                                    disabled={isSaving}
                                    onClick={() =>
                                        startEditing(field)
                                    }
                                    className="shrink-0 text-sm font-medium text-neutral-500 transition hover:text-neutral-950 disabled:opacity-50"
                                >
                                    Edit
                                </button>
                            )}
                        </div>
                    </div>
                );
            })}
        </section>
    );
}
