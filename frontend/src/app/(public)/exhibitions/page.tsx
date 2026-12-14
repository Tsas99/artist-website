
import Link from 'next/link';

type Exhibition = {
    id: number;
    name: string;
    slug: string;
    coverUrl: string | null;
    venue: string | null;
    location: string | null;
    startDate: string | null;
    endDate: string | null;
    isPublished: boolean;
};

const API_URL =
    process.env.NEXT_PUBLIC_API_URL ??
    'http://localhost:3001';

async function getExhibitions(): Promise<Exhibition[]> {
    const response = await fetch(`${API_URL}/exhibitions`, {
        cache: 'no-store',
    });

    if (!response.ok) {
        throw new Error('Failed to fetch exhibitions');
    }

    const exhibitions: Exhibition[] = await response.json();

    return exhibitions
        .filter((exhibition) => exhibition.isPublished)
        .sort((a, b) => {
            const dateA = a.startDate
                ? new Date(a.startDate).getTime()
                : 0;

            const dateB = b.startDate
                ? new Date(b.startDate).getTime()
                : 0;

            return dateB - dateA;
        });
}


export default async function ExhibitionsPage() {
    const exhibitions = await getExhibitions();

    return (
        <main className="min-h-screen bg-white">
            <div className="mx-auto max-w-[700px] px-4 pb-20 pt-6 sm:px-6 sm:pt-10 lg:px-8">

                {exhibitions.length === 0 ? (
                    <p className="py-12 text-sm text-neutral-500">
                        No published exhibitions yet.
                    </p>
                ) : (
                    <div className="flex flex-col gap-8 sm:gap-12 lg:gap-16">

                        {exhibitions.map((exhibition, index) => (
                            <article
                                key={exhibition.id}
                                className="w-full"
                            >
                                <Link
                                    href={`/exhibitions/${exhibition.slug}`}
                                    className="block w-full"
                                    aria-label={exhibition.name}
                                >
                                    {exhibition.coverUrl ? (
                                        <img
                                            src={exhibition.coverUrl}
                                            alt={exhibition.name}
                                            loading={index === 0 ? 'eager' : 'lazy'}
                                            className="block h-auto w-full"
                                        />
                                    ) : (
                                        <div className="flex aspect-[4/3] w-full items-center justify-center bg-neutral-100">
                                            <p className="text-xs text-neutral-400">
                                                No cover image
                                            </p>
                                        </div>
                                    )}
                                </Link>
                            </article>
                        ))}

                    </div>
                )}

            </div>
        </main>
    );
}
