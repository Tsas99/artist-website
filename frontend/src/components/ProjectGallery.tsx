
'use client';

import {
    useEffect,
    useRef,
    useState,
} from 'react';

type ProjectMedia = {
    id: number;
    url: string;
    publicId: string;
    type: string;
    sortOrder: number;
};

type Props = {
    media: ProjectMedia[];
    projectTitle: string;
};

function isVideo(item: ProjectMedia): boolean {
    return (
        item.type.toLowerCase().includes('video') ||
        /\.(mp4|webm|mov)(\?|$)/i.test(item.url)
    );
}

export default function ProjectGallery({
    media,
    projectTitle,
}: Props) {
    const closeButtonRef = useRef<HTMLButtonElement>(null);
    const dialogRef = useRef<HTMLDivElement>(null);
    const previousFocusRef = useRef<HTMLElement | null>(null);

    const [activeIndex, setActiveIndex] =
        useState<number | null>(null);

    const sortedMedia = [...media].sort(
        (a, b) => a.sortOrder - b.sortOrder || a.id - b.id,
    );

    const images = sortedMedia.filter(
        (item) => !isVideo(item),
    );

    const isOpen = activeIndex !== null;

    useEffect(() => {
        if (!isOpen) return;

        previousFocusRef.current =
            document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;

        const previousOverflow =
            document.body.style.overflow;

        document.body.style.overflow = 'hidden';

        closeButtonRef.current?.focus();

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setActiveIndex(null);
            }

            if (
                event.key === 'ArrowRight' &&
                images.length > 1
            ) {
                event.preventDefault();

                setActiveIndex((current) =>
                    current === null
                        ? null
                        : (current + 1) % images.length,
                );
            }

            if (
                event.key === 'ArrowLeft' &&
                images.length > 1
            ) {
                event.preventDefault();

                setActiveIndex((current) =>
                    current === null
                        ? null
                        : (current - 1 + images.length) %
                        images.length,
                );
            }

            if (event.key === 'Tab') {
                const buttons = Array.from(
                    dialogRef.current?.querySelectorAll<HTMLButtonElement>(
                        'button:not(:disabled)',
                    ) ?? [],
                );

                if (!buttons.length) return;

                const first = buttons[0];
                const last = buttons[buttons.length - 1];

                if (
                    event.shiftKey &&
                    document.activeElement === first
                ) {
                    event.preventDefault();
                    last.focus();
                } else if (
                    !event.shiftKey &&
                    document.activeElement === last
                ) {
                    event.preventDefault();
                    first.focus();
                }
            }
        }

        window.addEventListener(
            'keydown',
            handleKeyDown,
        );

        return () => {
            document.body.style.overflow =
                previousOverflow;

            window.removeEventListener(
                'keydown',
                handleKeyDown,
            );

            previousFocusRef.current?.focus();
        };
    }, [isOpen, images.length]);

    if (!sortedMedia.length) return null;

    return (
        <>
            {/* Project Media Grid */}

            <section
                aria-label={`${projectTitle} documentation gallery`}
                className="mt-14 sm:mt-20"
            >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">

                    {sortedMedia.map((item) => {
                        if (isVideo(item)) {
                            return (
                                <div
                                    key={item.id}
                                    className="aspect-[4/3] overflow-hidden bg-neutral-100"
                                >
                                    <video
                                        src={item.url}
                                        controls
                                        playsInline
                                        preload="metadata"
                                        className="h-full w-full object-contain"
                                    />
                                </div>
                            );
                        }

                        const imageIndex =
                            images.findIndex(
                                (image) =>
                                    image.id === item.id,
                            );

                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() =>
                                    setActiveIndex(imageIndex)
                                }
                                className="group block w-full cursor-zoom-in"
                                aria-label={`Enlarge ${projectTitle} image ${imageIndex + 1}`}
                            >
                                <div className="aspect-[4/3] overflow-hidden bg-neutral-100">

                                    <img
                                        src={item.url}
                                        alt={`${projectTitle} documentation ${imageIndex + 1}`}
                                        loading="lazy"
                                        className="block h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                                    />

                                </div>
                            </button>
                        );
                    })}

                </div>
            </section>

            {/* Fullscreen Lightbox */}

            {activeIndex !== null && images[activeIndex] && (
                <div
                    ref={dialogRef}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Project image viewer"
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-3 sm:p-12"
                    onClick={() => setActiveIndex(null)}
                >

                    {/* Close button */}

                    <button
                        ref={closeButtonRef}
                        type="button"
                        onClick={() => setActiveIndex(null)}
                        aria-label="Close image viewer"
                        className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-neutral-800 text-2xl text-white transition hover:bg-white hover:text-black"
                    >
                        ×
                    </button>

                    {/* Navigation */}

                    {images.length > 1 && (
                        <>
                            <button
                                type="button"
                                onClick={(event) => {
                                    event.stopPropagation();

                                    setActiveIndex(
                                        (activeIndex - 1 + images.length) %
                                        images.length,
                                    );
                                }}
                                aria-label="Previous image"
                                className="absolute left-2 top-1/2 z-10 -translate-y-1/2 p-3 text-3xl text-white sm:left-6"
                            >
                                ←
                            </button>

                            <button
                                type="button"
                                onClick={(event) => {
                                    event.stopPropagation();

                                    setActiveIndex(
                                        (activeIndex + 1) %
                                        images.length,
                                    );
                                }}
                                aria-label="Next image"
                                className="absolute right-2 top-1/2 z-10 -translate-y-1/2 p-3 text-3xl text-white sm:right-6"
                            >
                                →
                            </button>
                        </>
                    )}

                    {/* Enlarged image */}

                    <img
                        src={images[activeIndex].url}
                        alt={`${projectTitle} enlarged documentation ${activeIndex + 1}`}
                        onClick={(event) =>
                            event.stopPropagation()
                        }
                        className="block max-h-[85dvh] max-w-[calc(100vw-72px)] object-contain sm:max-w-[calc(100vw-140px)]"
                    />

                    {/* Image counter */}

                    <span
                        aria-live="polite"
                        className="absolute bottom-5 left-1/2 -translate-x-1/2 text-xs text-white/60"
                    >
                        {activeIndex + 1} / {images.length}
                    </span>

                </div>
            )}
        </>
    );
}
