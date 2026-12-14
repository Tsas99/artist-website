
'use client';

import {
    useEffect,
    useRef,
    useState,
} from 'react';

type ExhibitionMedia = {
    id: number;
    url: string;
    publicId: string;
    type: string;
    sortOrder: number;
};

type Props = {
    media: ExhibitionMedia[];
    exhibitionName: string;
};

function isVideo(item: ExhibitionMedia): boolean {
    return (
        item.type.toLowerCase().includes('video') ||
        /\.(mp4|webm|mov)(\?|$)/i.test(item.url)
    );
}

export default function ExhibitionGallery({
    media,
    exhibitionName,
}: Props) {
    const closeButtonRef =
        useRef<HTMLButtonElement>(null);

    const previousFocusRef =
        useRef<HTMLElement | null>(null);

    const [activeIndex, setActiveIndex] =
        useState<number | null>(null);

    const sortedMedia = [...media].sort(
        (a, b) => a.sortOrder - b.sortOrder,
    );

    const images = sortedMedia.filter(
        (item) => !isVideo(item),
    );

    const videos = sortedMedia.filter(
        (item) => isVideo(item),
    );

    const imageCount = images.length;

    const isLightboxOpen = activeIndex !== null;

    // ==========================================
    // LIGHTBOX NAVIGATION
    // ==========================================

    function showPrevious() {
        if (imageCount < 2) return;

        setActiveIndex((current) =>
            current === null
                ? null
                : (current - 1 + imageCount) % imageCount,
        );
    }

    function showNext() {
        if (imageCount < 2) return;

        setActiveIndex((current) =>
            current === null
                ? null
                : (current + 1) % imageCount,
        );
    }

    // ==========================================
    // KEYBOARD & FOCUS CONTROL
    // ==========================================

    useEffect(() => {
        if (!isLightboxOpen || imageCount === 0) return;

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

            if (event.key === 'ArrowRight') {
                setActiveIndex((current) =>
                    current === null
                        ? null
                        : (current + 1) % imageCount,
                );
            }

            if (event.key === 'ArrowLeft') {
                setActiveIndex((current) =>
                    current === null
                        ? null
                        : (current - 1 + imageCount) %
                        imageCount,
                );
            }

            if (event.key === 'Tab') {
                const dialog = document.getElementById(
                    'exhibition-lightbox',
                );

                if (!dialog) return;

                const buttons = Array.from(
                    dialog.querySelectorAll<HTMLButtonElement>(
                        'button:not(:disabled)',
                    ),
                );

                if (!buttons.length) return;

                const first = buttons[0];

                const last =
                    buttons[buttons.length - 1];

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
    }, [isLightboxOpen, imageCount]);

    return (
        <>
            <section
                aria-label={`${exhibitionName} documentation gallery`}
                className="w-full"
            >

                {/* ==================================
                    IMAGE GRID
                ================================== */}

                {images.length > 0 && (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">

                        {images.map((item, index) => (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() =>
                                    setActiveIndex(index)
                                }
                                aria-label={`Enlarge ${exhibitionName} image ${index + 1}`}
                                className="group relative block aspect-[4/3] w-full cursor-zoom-in overflow-hidden bg-neutral-100"
                            >
                                <img
                                    src={item.url}
                                    alt={`${exhibitionName} installation view ${index + 1}`}
                                    loading="lazy"
                                    decoding="async"
                                    className="block h-full w-full object-cover transition-opacity duration-300 group-hover:opacity-90"
                                />
                            </button>
                        ))}

                    </div>
                )}

                {/* ==================================
                    FULL-WIDTH VIDEOS
                ================================== */}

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
                                />
                            </div>
                        ))}
                    </div>
                )}

            </section>

            {/* ==================================
                FULLSCREEN LIGHTBOX
            ================================== */}

            {activeIndex !== null &&
                images[activeIndex] && (
                    <div
                        id="exhibition-lightbox"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Exhibition image viewer"
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-3 sm:p-12"
                        onClick={() => setActiveIndex(null)}
                    >

                        {/* CLOSE BUTTON */}

                        <button
                            ref={closeButtonRef}
                            type="button"
                            onClick={() =>
                                setActiveIndex(null)
                            }
                            aria-label="Close image viewer"
                            className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-neutral-800 text-2xl text-white hover:bg-white hover:text-black"
                        >
                            ×
                        </button>

                        {/* PREVIOUS / NEXT */}

                        {imageCount > 1 && (
                            <>
                                <button
                                    type="button"
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        showPrevious();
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
                                        showNext();
                                    }}
                                    aria-label="Next image"
                                    className="absolute right-2 top-1/2 z-10 -translate-y-1/2 p-3 text-3xl text-white sm:right-6"
                                >
                                    →
                                </button>
                            </>
                        )}

                        {/* ACTIVE IMAGE */}

                        <img
                            src={images[activeIndex].url}
                            alt={`${exhibitionName} enlarged installation view`}
                            onClick={(event) =>
                                event.stopPropagation()
                            }
                            className="block max-h-[85dvh] max-w-[calc(100vw-72px)] object-contain sm:max-w-[calc(100vw-140px)]"
                        />

                        {/* IMAGE COUNTER */}

                        <span className="absolute bottom-5 left-1/2 -translate-x-1/2 text-xs text-white/60">
                            {activeIndex + 1} / {imageCount}
                        </span>

                    </div>
                )}
        </>
    );
}
