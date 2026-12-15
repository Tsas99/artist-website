
import WorkCard from '@/components/WorkCard';

type Work = {
  id: number;
  title: string;
  slug: string;
  imageUrl: string | null;
  mediums: string[];
  isPublished: boolean;
};

async function getWorks(): Promise<Work[]> {
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/works`,
    { cache: 'no-store' },
  );

  if (!response.ok) {
    throw new Error('Failed to fetch works');
  }

  const works: Work[] = await response.json();

  return works.filter((work) => work.isPublished);
}

export default async function WorksPage() {
  const works = await getWorks();

  return (
    <main className="min-h-screen bg-white">
      <div className="mx-auto max-w-[1680px] px-4 pb-16 pt-4 sm:px-6 sm:pt-6 lg:px-8">

        {works.length === 0 ? (
          <p className="py-12 text-sm text-neutral-500">
            No published works yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-y-4 sm:grid-cols-2 sm:gap-0 lg:grid-cols-3">
            {works.map((work, index) => (
              <div
                key={work.id}
                className="work-card-enter"
                style={{
                  animationDelay: `${1000 + index * 150}ms`,
                }}
              >
                <WorkCard work={work} />
              </div>
            ))}
          </div>
        )}

      </div>
    </main>
  );
}
