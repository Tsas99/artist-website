
'use client';

import Link from 'next/link';
import { useState } from 'react';

import { adminFetch } from '@/lib/admin-fetch';
import DeleteProject from './DeleteProject';

export type AdminProjectListItem = {
    id: number;
    title: string;
    slug: string;
    coverUrl: string | null;
    category: string | null;
    year: string | null;
    isPublished: boolean;
};

type Props = {
    initialProjects: AdminProjectListItem[];
};

export default function ProjectsOrderList({
    initialProjects,
}: Props) {
    const [projects, setProjects] =
        useState(initialProjects);

    const [saving, setSaving] = useState(false);

    async function moveProject(
        index: number,
        direction: -1 | 1,
    ) {
        const targetIndex = index + direction;

        if (
            targetIndex < 0 ||
            targetIndex >= projects.length ||
            saving
        ) {
            return;
        }

        const previousProjects = [...projects];
        const nextProjects = [...projects];

        [nextProjects[index], nextProjects[targetIndex]] = [
            nextProjects[targetIndex],
            nextProjects[index],
        ];

        setProjects(nextProjects);
        setSaving(true);

        try {
            const response = await adminFetch(
                '/api/admin/projects/reorder',
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        ids: nextProjects.map(
                            (project) => project.id,
                        ),
                    }),
                },
            );

            if (!response.ok) {
                throw new Error(
                    'Failed to reorder projects.',
                );
            }
        } catch (error) {
            console.error(error);

            setProjects(previousProjects);

            alert('Failed to change project order.');
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="space-y-3">
            {projects.map((project, index) => (
                <article
                    key={project.id}
                    className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5"
                >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">

                        {/* ORDER */}
                        <div className="flex shrink-0 items-center gap-1 sm:flex-col">
                            <button
                                type="button"
                                onClick={() => moveProject(index, -1)}
                                disabled={index === 0 || saving}
                                aria-label={`Move ${project.title} up`}
                                title="Move up"
                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-300 text-sm text-neutral-700 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                                ↑
                            </button>

                            <button
                                type="button"
                                onClick={() => moveProject(index, 1)}
                                disabled={
                                    index === projects.length - 1 ||
                                    saving
                                }
                                aria-label={`Move ${project.title} down`}
                                title="Move down"
                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-300 text-sm text-neutral-700 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                                ↓
                            </button>
                        </div>

                        {/* COVER IMAGE */}
                        <div className="aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-neutral-100 sm:h-24 sm:w-32">
                            {project.coverUrl ? (
                                <img
                                    src={project.coverUrl}
                                    alt={project.title}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <div className="flex h-full items-center justify-center text-xs text-neutral-400">
                                    No image
                                </div>
                            )}
                        </div>

                        {/* PROJECT INFO */}
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-base font-medium text-neutral-950 sm:text-lg">
                                    {project.title}
                                </h2>

                                <span
                                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${project.isPublished
                                        ? 'bg-green-50 text-green-700'
                                        : 'bg-neutral-100 text-neutral-500'
                                        }`}
                                >
                                    {project.isPublished
                                        ? 'Published'
                                        : 'Draft'}
                                </span>
                            </div>

                            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-neutral-500">
                                {project.year && (
                                    <span>{project.year}</span>
                                )}

                                {project.category && (
                                    <span>{project.category}</span>
                                )}

                                <span className="truncate">
                                    /collaborations/{project.slug}
                                </span>
                            </div>
                        </div>

                        {/* ACTIONS */}
                        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                            <Link
                                href={`/admin/projects/${project.id}`}
                                className="inline-flex h-9 items-center justify-center rounded-lg border border-neutral-300 px-3 text-sm font-medium leading-none text-neutral-700 transition hover:bg-neutral-50"
                            >
                                View
                            </Link>

                            <Link
                                href={`/admin/projects/${project.id}/edit`}
                                className="inline-flex h-9 items-center justify-center rounded-lg border border-neutral-300 px-3 text-sm font-medium leading-none text-neutral-900 transition hover:bg-neutral-50"
                            >
                                Edit
                            </Link>

                            <DeleteProject
                                projectId={project.id}
                                title={project.title}
                                disabled={saving}
                                onDeleted={(deletedProjectId: number) => {
                                    setProjects((currentProjects) =>
                                        currentProjects.filter(
                                            (item) =>
                                                item.id !== deletedProjectId,
                                        ),
                                    );
                                }}
                            />
                        </div>
                    </div>
                </article>
            ))}
        </div>
    );
}
