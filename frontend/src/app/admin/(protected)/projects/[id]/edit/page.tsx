
'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';

import ProjectInfoEditor, {
    type Project,
} from '@/components/admin/ProjectInfoEditor';

import ProjectMediaManager from '@/components/admin/ProjectMediaManager';
import ProjectPublishToggle from '@/components/admin/ProjectPublishToggle';
import ProjectLinkManager from '@/components/admin/ProjectLinkManager';

import { adminFetch } from '@/lib/admin-fetch';

export default function AdminProjectEditPage() {
    const params = useParams();
    const router = useRouter();

    const id = params?.id as string;

    const [project, setProject] =
        useState<Project | null>(null);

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
                    throw new Error(
                        'Failed to load project.',
                    );
                }

                const data: Project =
                    await response.json();

                if (!cancelled) {
                    setProject(data);
                }

            } catch (error) {
                console.error(error);

                if (!cancelled) {
                    setError(
                        'Project could not be loaded.',
                    );
                }
            } finally {
                if (!cancelled) {
                    setIsLoading(false);
                }
            }
        }

        loadProject();

        return () => {
            cancelled = true;
        };
    }, [id]);

    if (isLoading) {
        return (
            <main className="min-h-screen bg-neutral-50">
                <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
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
                <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">

                    <button
                        type="button"
                        onClick={() =>
                            router.push('/admin/projects')
                        }
                        className="mb-4 text-sm text-neutral-500 hover:text-neutral-950"
                    >
                        ← Back to projects
                    </button>

                    <p className="text-sm text-red-600">
                        {error || 'Project not found.'}
                    </p>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-neutral-50">
            <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">

                <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">

                    <div>
                        <button
                            type="button"
                            onClick={() =>
                                router.push('/admin/projects')
                            }
                            className="mb-4 text-sm text-neutral-500 transition hover:text-neutral-950"
                        >
                            ← Back to projects
                        </button>

                        <h1 className="text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl">
                            {project.title}
                        </h1>

                        <p className="mt-2 text-sm text-neutral-500">
                            Manage project
                        </p>
                    </div>

                    <ProjectPublishToggle
                        project={project}
                        onProjectChange={setProject}
                        onError={setError}
                    />

                </header>

                {error && (
                    <div
                        role="alert"
                        className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                        {error}
                    </div>
                )}

                <div className="space-y-8">

                    <ProjectInfoEditor
                        key={`info-${project.id}`}
                        project={project}
                        onProjectChange={setProject}
                        onError={setError}
                    />

                    <ProjectLinkManager
                        key={`links-${project.id}`}
                        projectId={project.id}
                        initialLinks={project.links ?? []}
                        onError={setError}
                    />

                    <ProjectMediaManager
                        key={`media-${project.id}`}
                        project={project}
                        onProjectChange={setProject}
                        onError={setError}
                    />

                </div>
            </div>
        </main>
    );
}
