

import { API_URL } from '@/lib/api';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import ProjectsOrderList from '@/components/admin/ProjectOrderList';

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
    const cookieStore = await cookies();

    const token = cookieStore.get(
        'admin_access_token',
    )?.value;

    if (!token) {
        redirect('/admin/login');
    }

    const response = await fetch(
        `${API_URL}/projects/admin`,
        {
            headers: {
                Authorization: `Bearer ${token}`,
            },
            cache: 'no-store',
        },
    );

    if (response.status === 401) {
        redirect('/admin/login');
    }

    if (!response.ok) {
        throw new Error('Failed to fetch projects');
    }

    return response.json();
}

export default async function AdminProjectsPage() {
    const projects = await getProjects();

    return (
        <main className="min-h-screen bg-neutral-50">
            <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
                <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="mb-2 text-sm text-neutral-500">
                            Admin / Projects
                        </p>

                        <h1 className="text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl">
                            Projects
                        </h1>

                        <p className="mt-2 text-sm text-neutral-500">
                            Manage collaborative and community projects.
                        </p>
                    </div>

                    <Link
                        href="/admin/projects/new"
                        className="inline-flex min-h-11 items-center justify-center rounded-xl bg-neutral-950 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800"
                    >
                        Add new project
                    </Link>
                </header>

                {projects.length === 0 ? (
                    <div className="rounded-2xl border border-neutral-200 bg-white px-6 py-12 text-center">
                        <p className="text-sm text-neutral-500">
                            No projects yet.
                        </p>

                        <Link
                            href="/admin/projects/new"
                            className="mt-4 inline-block text-sm font-medium text-neutral-950 underline underline-offset-4"
                        >
                            Add your first project
                        </Link>
                    </div>
                ) : (
                    <ProjectsOrderList initialProjects={projects} />
                )}
            </div>
        </main>
    );
}
