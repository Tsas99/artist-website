
'use client';

import Link from 'next/link';
import { useState } from 'react';

type Work = {
    id: number;
    title: string;
    slug: string;
    imageUrl: string | null;
    mediums: string[];
};

export default function WorkCard({ work }: { work: Work }) {
    const [active, setActive] = useState(false);

    return (
        <article className="group w-full overflow-hidden">
            <Link
                href={`/works/${work.slug}`}
                className="relative block w-full overflow-hidden"
                onClick={(event) => {
                    if (
                        window.matchMedia('(hover: none)').matches &&
                        !active
                    ) {
                        event.preventDefault();
                        setActive(true);
                    }
                }}
            >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-100">

                    {/* Cover image */}

                    {work.imageUrl ? (
                        <img
                            src={work.imageUrl}
                            alt={work.title}
                            className="block h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                        />
                    ) : (
                        <div className="flex h-full w-full items-center justify-center text-sm text-neutral-400">
                            No image
                        </div>
                    )}

                    {/* Gradient overlay */}

                    <div
                        className={`pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent transition-opacity duration-500 ${active
                                ? 'opacity-100'
                                : 'opacity-0'
                            } group-hover:opacity-100 group-focus-within:opacity-100`}
                    />

                    {/* Work information */}

                    <div className="pointer-events-none absolute inset-0 flex items-end p-5 sm:p-6 lg:p-8">
                        <div
                            className={`transition-all duration-500 ease-out ${active
                                    ? 'translate-y-0 opacity-100'
                                    : 'translate-y-3 opacity-0'
                                } group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100`}
                        >
                            <h2 className="font-display text-xl font-medium leading-tight text-white lg:text-2xl">
                                {work.title}
                            </h2>

                            {work.mediums?.length > 0 && (
                                <p className="mt-2 text-xs tracking-wide text-white/75 sm:text-sm">
                                    {work.mediums.join(', ')}
                                </p>
                            )}
                        </div>
                    </div>

                </div>
            </Link>
        </article>
    );
}
