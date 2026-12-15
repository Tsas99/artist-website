

import ProjectGallery from '@/components/ProjectGallery';
import { API_URL } from '@/lib/api';
import { notFound } from 'next/navigation';

type ProjectMedia = {
    id: number;
    url: string;
    publicId: string;
    type: 'image' | 'video';
    sortOrder: number;
    projectId: number;
};

type ProjectLink = {
    id: number;
    label: string;
    url: string;
    sortOrder: number;
    projectId: number;
};

type Project = {
    id: number;
    title: string;
    slug: string;
    description: string | null;

    coverUrl: string | null;
    coverPublicId: string | null;

    category: string | null;
    year: string | null;
    location: string | null;

    organizer: string | null;
    funders: string[];
    collaborators: string[];
    role: string | null;

    isPublished: boolean;

    media: ProjectMedia[];
    links: ProjectLink[];
};

async function getProject(
    slug: string,
): Promise<Project | null> {
    const response = await fetch(
        `${API_URL}/projects/slug/${encodeURIComponent(slug)}`,
        {
            cache: 'no-store',
        },
    );

    if (response.status === 404) {
        return null;
    }

    if (!response.ok) {
        throw new Error('Failed to fetch project');
    }

    const project: Project = await response.json();

    if (!project || !project.isPublished) {
        return null;
    }

    return project;
}

export default async function ProjectDetailPage({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;

    const project = await getProject(slug);

    if (!project) {
        notFound();
    }

    const galleryMedia = [...(project.media ?? [])].sort(
        (a, b) => a.sortOrder - b.sortOrder || a.id - b.id,
    );

    const links = [...(project.links ?? [])].sort(
        (a, b) =>
            a.sortOrder - b.sortOrder || a.id - b.id,
    );

    return (
        <main className="min-h-screen bg-white">
            <div className="mx-auto  max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">

                <h1 className="font-display text-4xl font-medium tracking-tight text-neutral-950 sm:text-4xl lg:text-5xl">
                    {project.title}
                </h1>

                {/* Project information */}

                <div className="grid grid-cols-1 gap-10 border-t border-neutral-200 pt-10 lg:grid-cols-[380px_minmax(0,1fr)] lg:gap-16">

                    {/* Metadata */}

                    <aside className="space-y-6 text-sm">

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
                            <div className="grid grid-cols-[100px_minmax(0,1fr)] gap-x-4">

                                <span className="text-xs uppercase tracking-wider text-neutral-400">
                                    Links
                                </span>

                                <div className="min-w-0 space-y-2">

                                    {links.map((link) => (
                                        <a
                                            key={link.id}
                                            href={link.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex w-fit max-w-full items-start gap-2 text-sm text-neutral-900 transition hover:text-neutral-500"
                                        >


                                            <span className="min-w-0 break-words ">
                                                {link.label}
                                            </span>
                                            <span
                                                aria-hidden="true"
                                                className="shrink-0 text-xs"
                                            >
                                                🔗
                                            </span>
                                        </a>
                                    ))}

                                </div>
                            </div>
                        )}

                    </aside>

                    {/* Description */}

                    <section>
                        {project.description && (
                            <div className="w-full">
                                <p className="whitespace-pre-line text-justify text-base leading-8 text-neutral-700 sm:text-lg">
                                    {project.description}
                                </p>
                            </div>
                        )}
                    </section>

                </div>

                {/* Project media grid and lightbox */}

                {galleryMedia.length > 0 && (
                    <ProjectGallery
                        media={galleryMedia}
                        projectTitle={project.title}
                    />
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
        <div className="grid grid-cols-[100px_minmax(0,1fr)] gap-x-4">

            <span className="text-xs uppercase tracking-wider text-neutral-400">
                {label}
            </span>

            <span className="min-w-0 whitespace-pre-line break-words text-neutral-900">
                {value}
            </span>

        </div>
    );
}
