
import Link from 'next/link';

type Project = {
    id: number;
    title: string;
    slug: string;
    coverUrl: string | null;
    category: string | null;
    year: string | null;
};

type Props = {
    project: Project;
};

export default function ProjectCard({
    project,
}: Props) {
    return (
        <Link
            href={`/collaborations/${project.slug}`}
            className="group block"
        >
            <div className="aspect-[4/3] overflow-hidden bg-neutral-100">

                {project.coverUrl ? (
                    <img
                        src={project.coverUrl}
                        alt={project.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                ) : (
                    <div className="flex h-full w-full items-center justify-center text-sm text-neutral-400">
                        No image
                    </div>
                )}

            </div>

            <div className="mt-4">

                <h2 className="font-display text-xl font-medium tracking-tight text-neutral-950 transition-colors group-hover:text-neutral-500">
                    {project.title}
                </h2>

                {(project.category || project.year) && (
                    <p className="mt-1 text-sm text-neutral-500">
                        {[project.category, project.year]
                            .filter(Boolean)
                            .join(' · ')}
                    </p>
                )}

            </div>
        </Link>
    );
}
