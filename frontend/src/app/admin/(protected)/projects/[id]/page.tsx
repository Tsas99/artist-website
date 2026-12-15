
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

import { adminFetch } from '@/lib/admin-fetch';
import type { Project } from '@/components/admin/ProjectInfoEditor';

export default function AdminProjectViewPage() {
    const params = useParams();
    const id = params.id as string;

    const [project, setProject] = useState<Project | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!id) return;

        let cancelled = false;

        async function loadProject() {
            try {
                setIsLoading(true);
                setError('');
                setProject(null);

                const response = await adminFetch(
                    `/api/admin/projects/${id}`,
                    {
                        cache: 'no-store',
                    },
                );

                if (!response.ok) {
                    throw new Error('Failed to load project.');
                }

                const data: Project = await response.json();

                if (!cancelled) {
                    setProject(data);
                }
            } catch (error) {
                console.error(error);

                if (!cancelled) {
                    setError('Project could not be loaded.');
                }
            } finally {
                if (!cancelled) {
                    setIsLoading(false);
                }
            }
        }

        void loadProject();

        return () => {
            cancelled = true;
        };
    }, [id]);

    if (isLoading) {
        return (
            <main className="min-h-screen bg-neutral-50">
                <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
                    <p className="text-sm text-neutral-500">
                        Loading project...
                    </p>
                </div>
            </main>
        );
    }

    if (!project) {
        return (
            <main className="min-h-screen bg-neutral-50">
                <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
                    <Link
                        href="/admin/projects"
                        className="mb-6 inline-block text-sm text-neutral-500 hover:text-neutral-950"
                    >
                        ← Back to projects
                    </Link>

                    <p className="text-sm text-red-600">
                        {error || 'Project not found.'}
                    </p>
                </div>
            </main>
        );
    }

    const media = [...(project.media ?? [])].sort(
        (a, b) => a.sortOrder - b.sortOrder || a.id - b.id,
    );

    const links = [...(project.links ?? [])].sort(
        (a, b) => a.sortOrder - b.sortOrder || a.id - b.id,
    );

    return (
        <main className="min-h-screen bg-neutral-50">
            <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">

                {/* Back */}

                <Link
                    href="/admin/projects"
                    className="text-sm text-neutral-500 transition-colors hover:text-neutral-950"
                >
                    ← Back to projects
                </Link>

                {/* Header */}

                <header className="mt-5 mb-10 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">

                    <div>
                        <div className="flex flex-wrap items-center gap-3">

                            <h1 className="text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl">
                                {project.title}
                            </h1>

                            <span
                                className={`rounded-full px-2.5 py-1 text-xs font-medium ${project.isPublished
                                    ? 'bg-green-50 text-green-700'
                                    : 'bg-neutral-200 text-neutral-600'
                                    }`}
                            >
                                {project.isPublished
                                    ? 'Published'
                                    : 'Draft'}
                            </span>

                        </div>

                        <p className="mt-2 break-all text-sm text-neutral-500">
                            /collaborations/{project.slug}
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">

                        {project.isPublished && (
                            <Link
                                href={`/collaborations/${project.slug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm font-medium text-neutral-700 transition hover:bg-neutral-100"
                            >
                                View public
                            </Link>
                        )}

                        <Link
                            href={`/admin/projects/${project.id}/edit`}
                            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-neutral-950 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800"
                        >
                            Edit
                        </Link>

                    </div>
                </header>

                {/* Cover + metadata */}

                <section className="grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(240px,0.5fr)] lg:gap-12">

                    <div>
                        {project.coverUrl ? (
                            <img
                                src={project.coverUrl}
                                alt={project.title}
                                className="h-auto w-full"
                            />
                        ) : (
                            <div className="flex min-h-64 items-center justify-center rounded-xl border border-neutral-200 bg-white text-sm text-neutral-400">
                                No cover image
                            </div>
                        )}
                    </div>

                    <div className="space-y-5">

                        {project.category && (
                            <Meta
                                label="Category"
                                value={project.category}
                            />
                        )}

                        {project.year && (
                            <Meta
                                label="Date"
                                value={project.year}
                            />
                        )}

                        {project.location && (
                            <Meta
                                label="Location"
                                value={project.location}
                            />
                        )}

                        {project.organizer && (
                            <Meta
                                label="Organizer"
                                value={project.organizer}
                            />
                        )}

                        {project.funders?.length > 0 && (
                            <Meta
                                label="Funded by"
                                value={project.funders.join('\n')}
                            />
                        )}

                        {project.collaborators?.length > 0 && (
                            <Meta
                                label="Collaborators"
                                value={project.collaborators.join('\n')}
                            />
                        )}

                        {project.role && (
                            <Meta
                                label="Role"
                                value={project.role}
                            />
                        )}

                        {/* External links */}

                        {links.length > 0 && (
                            <div>
                                <p className="mb-1 text-[10px] uppercase tracking-[0.14em] text-neutral-500">
                                    Links
                                </p>

                                <div className="space-y-2">
                                    {links.map((link) => (
                                        <a
                                            key={link.id}
                                            href={link.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="block w-fit max-w-full break-words text-sm leading-6 text-neutral-950 underline underline-offset-4 transition hover:text-neutral-500"
                                        >
                                            {link.label}
                                        </a>
                                    ))}
                                </div>
                            </div>
                        )}

                    </div>
                </section>

                {/* Description */}

                {project.description && (
                    <section className="mt-12 max-w-3xl">

                        <p className="mb-3 text-xs uppercase tracking-[0.14em] text-neutral-500">
                            Description
                        </p>

                        <p className="whitespace-pre-line text-sm leading-7 text-neutral-950">
                            {project.description}
                        </p>

                    </section>
                )}

                {/* Gallery */}

                {media.length > 0 && (
                    <section className="mt-14">

                        <p className="mb-6 text-xs uppercase tracking-[0.14em] text-neutral-500">
                            Media
                        </p>

                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">

                            {media.map((item, index) => (
                                <div key={item.id}>

                                    {item.type === 'video' ? (
                                        <video
                                            src={item.url}
                                            controls
                                            playsInline
                                            preload="metadata"
                                            className="h-auto w-full"
                                        />
                                    ) : (
                                        <img
                                            src={item.url}
                                            alt={`${project.title} image ${index + 1}`}
                                            loading="lazy"
                                            className="h-auto w-full"
                                        />
                                    )}

                                </div>
                            ))}

                        </div>
                    </section>
                )}

            </div>
        </main>
    );
}

function Meta({
    label,
    value,
}: {
    label: string;
    value: string;
}) {
    return (
        <div>
            <p className="mb-1 text-[10px] uppercase tracking-[0.14em] text-neutral-500">
                {label}
            </p>

            <p className="whitespace-pre-line break-words text-sm leading-6 text-neutral-950">
                {value}
            </p>
        </div>
    );
}
