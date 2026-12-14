
'use client';

import { useEffect, useState } from 'react';

type WorkMedia = {
    id: number;
    url: string;
    publicId: string;
    type: 'image' | 'video';
    sortOrder: number;
    workId: number;
};

type WorkGalleryProps = {
    media: WorkMedia[];
    workTitle: string;
};

export default function WorkGallery({
    media,
    workTitle,
}: WorkGalleryProps) {
    const [activeImageIndex, setActiveImageIndex] =
        useState<number | null>(null);

    const sortedMedia = [...media].sort(
        (a, b) =>
            a.sortOrder - b.sortOrder ||
            a.id - b.id,
    );

    // Separate images and videos

    const images = sortedMedia.filter(
        (item) => item.type === 'image',
    );

    const videos = sortedMedia.filter(
        (item) => item.type === 'video',
    );


    const imageCount = images.length;

    const activeImage =
        activeImageIndex !== null
            ? images[activeImageIndex]
            : null;

    const isLightboxOpen = activeImageIndex !== null;

    function closeLightbox() {
        setActiveImageIndex(null);
    }

    function showPreviousImage() {
        setActiveImageIndex((current) => {
            if (current === null || imageCount === 0) {
                return current;
            }

            return (
                (current - 1 + imageCount) %
                imageCount
            );
        });
    }

    function showNextImage() {
        setActiveImageIndex((current) => {
            if (current === null || imageCount === 0) {
                return current;
            }

            return (current + 1) % imageCount;
        });
    }

    // Keyboard navigation and scroll lock
    useEffect(() => {
        if (!isLightboxOpen || imageCount === 0) {
            return;
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setActiveImageIndex(null);
            }

            if (event.key === 'ArrowLeft') {
                event.preventDefault();

                setActiveImageIndex((current) =>
                    current === null
                        ? null
                        : (current - 1 + imageCount) %
                        imageCount,
                );
            }

            if (event.key === 'ArrowRight') {
                event.preventDefault();

                setActiveImageIndex((current) =>
                    current === null
                        ? null
                        : (current + 1) % imageCount,
                );
            }
        }

        document.addEventListener(
            'keydown',
            handleKeyDown,
        );

        const previousOverflow =
            document.body.style.overflow;

        document.body.style.overflow = 'hidden';

        return () => {
            document.removeEventListener(
                'keydown',
                handleKeyDown,
            );

            document.body.style.overflow =
                previousOverflow;
        };
    }, [isLightboxOpen, imageCount]);

    if (media.length === 0) {
        return null;
    }

    return (
        <>
            <section className="mt-14 border-t border-neutral-200 pt-10 sm:mt-20 sm:pt-14">
                {/* Images — Gapless Grid */}

                {images.length > 0 && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-0">

                        {images.map((item, index) => (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() =>
                                    setActiveImageIndex(index)
                                }
                                className="group relative block aspect-[4/3] w-full cursor-zoom-in overflow-hidden bg-neutral-100"
                                aria-label={`Open ${workTitle} image ${index + 1}`}
                            >
                                <img
                                    src={item.url}
                                    alt={`${workTitle} detail ${index + 1}`}
                                    loading="lazy"
                                    decoding="async"
                                    className="block h-full w-full object-cover transition-opacity duration-300 group-hover:opacity-90"
                                />
                            </button>
                        ))}

                    </div>
                )}

                {/* Videos — full width below images */}

                {videos.length > 0 && (
                    <div
                        className={`space-y-10 sm:space-y-14 ${images.length > 0
                            ? 'mt-10 sm:mt-14'
                            : ''
                            }`}
                    >
                        {videos.map((item) => (
                            <div
                                key={item.id}
                                className="w-full"
                            >
                                <video
                                    src={item.url}
                                    controls
                                    playsInline
                                    preload="metadata"
                                    className="block h-auto w-full bg-black"
                                    aria-label={`${workTitle} video`}
                                />
                            </div>
                        ))}
                    </div>
                )}

            </section>

            {/* Image Lightbox */}

            {activeImage && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95"
                    role="dialog"
                    aria-modal="true"
                    aria-label={`${workTitle} image viewer`}
                    onClick={closeLightbox}
                >

                    {/* Close button */}

                    <button
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation();
                            closeLightbox();
                        }}
                        className="absolute right-4 top-4 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-2xl text-white transition hover:bg-white/20 sm:right-6 sm:top-6"
                        aria-label="Close image viewer"
                    >
                        ×
                    </button>

                    {/* Previous and next buttons */}

                    {imageCount > 1 && (
                        <>
                            <button
                                type="button"
                                onClick={(event) => {
                                    event.stopPropagation();
                                    showPreviousImage();
                                }}
                                className="absolute left-3 top-1/2 z-20 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-3xl text-white transition hover:bg-white/20 sm:left-6"
                                aria-label="Previous image"
                            >
                                ‹
                            </button>

                            <button
                                type="button"
                                onClick={(event) => {
                                    event.stopPropagation();
                                    showNextImage();
                                }}
                                className="absolute right-3 top-1/2 z-20 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-3xl text-white transition hover:bg-white/20 sm:right-6"
                                aria-label="Next image"
                            >
                                ›
                            </button>
                        </>
                    )}

                    {/* Enlarged image */}

                    <div className="flex h-full w-full items-center justify-center px-4 py-20 sm:px-20 sm:py-16">
                        <img
                            src={activeImage.url}
                            alt={`${workTitle} enlarged image ${activeImageIndex! + 1}`}
                            className="max-h-full max-w-full object-contain"
                            onClick={(event) =>
                                event.stopPropagation()
                            }
                        />
                    </div>

                    {/* Image counter */}

                    {imageCount > 1 && (
                        <div className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-black/40 px-3 py-1.5 text-xs text-white/80">
                            {activeImageIndex! + 1} /{' '}
                            {imageCount}
                        </div>
                    )}

                </div>
            )}
        </>
    );
}
