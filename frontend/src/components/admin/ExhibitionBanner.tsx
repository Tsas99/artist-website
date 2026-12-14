
'use client';

import { useEffect, useRef, useState } from 'react';

type Props = {
    url: string;
    type: 'image' | 'video';
    exhibitionName: string;

    // Banner position
    positionX?: number;
    positionY?: number;
};

export default function ExhibitionBanner({
    url,
    type,
    exhibitionName,
    positionX = 50,
    positionY = 50,
}: Props) {
    const videoRef =
        useRef<HTMLVideoElement>(null);

    const [isPlaying, setIsPlaying] =
        useState(false);

    // ==========================================
    // BANNER POSITION
    // ==========================================

    const safePositionX = Number.isFinite(positionX)
        ? Math.min(100, Math.max(0, positionX))
        : 50;

    const safePositionY = Number.isFinite(positionY)
        ? Math.min(100, Math.max(0, positionY))
        : 50;

    const bannerStyle = {
        objectPosition:
            `${safePositionX}% ${safePositionY}%`,
    };

    // ==========================================
    // RESPECT REDUCED MOTION PREFERENCES
    // ==========================================

    useEffect(() => {
        if (type !== 'video') return;

        const video = videoRef.current;

        if (!video) return;

        const motionPreference =
            window.matchMedia(
                '(prefers-reduced-motion: reduce)',
            );

        function handleMotionPreference() {
            if (!video) return;

            if (motionPreference.matches) {
                video.pause();
            } else {
                video.play().catch(() => {
                    setIsPlaying(false);
                });
            }
        }

        handleMotionPreference();

        motionPreference.addEventListener(
            'change',
            handleMotionPreference,
        );

        return () => {
            motionPreference.removeEventListener(
                'change',
                handleMotionPreference,
            );
        };
    }, [url, type]);

    // ==========================================
    // VIDEO PLAYBACK CONTROL
    // ==========================================

    async function togglePlayback() {
        const video = videoRef.current;

        if (!video) return;

        if (video.paused) {
            try {
                await video.play();
            } catch {
                setIsPlaying(false);
            }
        } else {
            video.pause();
        }
    }

    // ==========================================
    // PUBLIC EXHIBITION BANNER
    // ==========================================

    return (
        <section
            data-exhibition-banner="true"
            aria-label={`${exhibitionName} banner`}
            className="relative h-[45svh] min-h-[280px] w-full overflow-hidden bg-neutral-900 sm:h-[55svh] lg:h-[65svh]"
        >
            {/* VIDEO BANNER */}

            {type === 'video' ? (
                <video
                    key={url}
                    ref={videoRef}
                    src={url}
                    style={bannerStyle}
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onEnded={() => setIsPlaying(false)}
                    onError={() => setIsPlaying(false)}
                    className="absolute inset-0 h-full w-full object-cover"
                />
            ) : (
                /* IMAGE BANNER */

                <img
                    src={url}
                    alt={`${exhibitionName} exhibition banner`}
                    style={bannerStyle}
                    fetchPriority="high"
                    className="absolute inset-0 h-full w-full object-cover"
                />
            )}

            {/* SUBTLE DARK OVERLAY */}

            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-black/10"
            />

            {/* HEADER READABILITY GRADIENT */}

            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/50 to-transparent"
            />

            {/* VIDEO PLAY / PAUSE BUTTON */}

            {type === 'video' && (
                <button
                    type="button"
                    onClick={togglePlayback}
                    aria-label={
                        isPlaying
                            ? 'Pause banner video'
                            : 'Play banner video'
                    }
                    className="absolute bottom-5 right-5 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/40 bg-black/20 text-white backdrop-blur-sm transition hover:bg-black/50 sm:bottom-8 sm:right-8"
                >
                    {isPlaying ? (
                        <svg
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            className="h-4 w-4"
                            aria-hidden="true"
                        >
                            <rect
                                x="6"
                                y="4"
                                width="4"
                                height="16"
                            />
                            <rect
                                x="14"
                                y="4"
                                width="4"
                                height="16"
                            />
                        </svg>
                    ) : (
                        <svg
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            className="h-4 w-4"
                            aria-hidden="true"
                        >
                            <path d="M8 5v14l11-7z" />
                        </svg>
                    )}
                </button>
            )}
        </section>
    );
}
