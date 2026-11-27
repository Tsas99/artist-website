

import ProjectCard from '@/components/ProjectCard';
import { API_URL } from '@/lib/api';

type Project = {
    id: number;
    title: string;
    slug: string;
    coverUrl: string | null;
    category: string | null;
    year: string | null;
    isPublished: boolean;
};

async function getProjects(): Promise<Project[]> {
    const response = await fetch(
        `${API_URL}/projects`,
        {
            cache: 'no-store',
        },
    );

    if (!response.ok) {
        throw new Error('Failed to fetch projects');
    }

    const projects: Project[] = await response.json();

    return projects.filter(
        (project) => project.isPublished,
    );
}

export default async function ProjectsPage() {
    const projects = await getProjects();

    return (
        <main className="min-h-screen bg-white">
            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">

                {projects.length === 0 ? (
                    <p className="text-sm text-neutral-500">
                        No published projects yet.
                    </p>
                ) : (
                    <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">

                        {projects.map((project) => (
                            <ProjectCard
                                key={project.id}
                                project={project}
                            />
                        ))}

                    </div>
                )}

            </div>
        </main>
    );
}
