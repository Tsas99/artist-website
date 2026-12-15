
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

const navigation = [
    { name: 'HOME', href: '/' },
    { name: 'PROJECTS', href: '/projects' },
    { name: 'EXHIBITIONS', href: '/exhibitions' },
    { name: 'COLLABORATIONS', href: '/collaborations' },
    { name: 'NEWS', href: '/news' },
    { name: 'ABOUT', href: '/about' },
    { name: 'PRESS', href: '/press' },
    { name: 'CONTACT', href: '/contact' },
];

export default function PublicHeader() {
    const pathname = usePathname();

    const [menuOpen, setMenuOpen] =
        useState(false);

    const isWorkDetail =
        /^\/projects\/[^/]+\/?$/.test(pathname);

    const isExhibitionDetail =
        /^\/exhibitions\/[^/]+\/?$/.test(pathname);


    function isActive(href: string) {
        if (href === '/') {
            return pathname === '/';
        }

        return (
            pathname === href ||
            pathname.startsWith(`${href}/`)
        );
    }
    return (
        <header
            className={`font-public-nav z-50 w-full ${isWorkDetail
                ? 'absolute inset-x-0 top-0 bg-transparent'
                : isExhibitionDetail
                    ? 'relative bg-white group-has-[[data-exhibition-banner]]/public-layout:absolute group-has-[[data-exhibition-banner]]/public-layout:inset-x-0 group-has-[[data-exhibition-banner]]/public-layout:top-0 group-has-[[data-exhibition-banner]]/public-layout:bg-transparent'
                    : 'relative bg-white'
                }`}
        >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

                <div className="flex h-20 items-center justify-between">
                    <Link
                        href="/"
                        className={`text-[24px] font-bold tracking-[0.12em] transition-colors ${isWorkDetail
                            ? 'text-white'
                            : isExhibitionDetail
                                ? 'text-neutral-950 group-has-[[data-exhibition-banner]]/public-layout:text-white'
                                : 'text-neutral-950'
                            }`}
                        onClick={() => setMenuOpen(false)}
                    >
                        Tsagaantsooj.E
                    </Link>
                    <nav
                        className="hidden items-center gap-5 xl:flex 2xl:gap-8"
                        aria-label="Main navigation"
                    >
                        {navigation.map((item) => {
                            const active = isActive(
                                item.href,
                            );

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    aria-current={
                                        active
                                            ? 'page'
                                            : undefined
                                    }
                                    className={`text-[12px] font-medium tracking-[0.1em] transition-colors ${isWorkDetail
                                        ? active
                                            ? 'text-white'
                                            : 'text-white/90 hover:text-white'
                                        : isExhibitionDetail
                                            ? active
                                                ? 'text-neutral-500 group-has-[[data-exhibition-banner]]/public-layout:text-white'
                                                : 'text-neutral-950 hover:text-neutral-500 group-has-[[data-exhibition-banner]]/public-layout:text-white/90 group-has-[[data-exhibition-banner]]/public-layout:hover:text-white'
                                            : active
                                                ? 'text-neutral-500'
                                                : 'text-neutral-950 hover:text-neutral-500'
                                        }`}
                                >
                                    {item.name}
                                </Link>
                            );
                        })}
                    </nav>
                    <button
                        type="button"
                        className={`flex h-10 w-10 items-center justify-center xl:hidden ${isWorkDetail
                            ? 'text-white'
                            : isExhibitionDetail
                                ? 'text-neutral-950 group-has-[[data-exhibition-banner]]/public-layout:text-white'
                                : 'text-neutral-950'
                            }`}
                        onClick={() =>
                            setMenuOpen(
                                (current) => !current,
                            )
                        }
                        aria-expanded={menuOpen}
                        aria-controls="mobile-navigation"
                        aria-label={
                            menuOpen
                                ? 'Close menu'
                                : 'Open menu'
                        }
                    >
                        {menuOpen ? (

                            /* CLOSE ICON */

                            <svg
                                width="22"
                                height="22"
                                viewBox="0 0 24 24"
                                fill="none"
                                aria-hidden="true"
                            >
                                <path
                                    d="M5 5L19 19M19 5L5 19"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                />
                            </svg>

                        ) : (

                            /* BURGER ICON */

                            <svg
                                width="24"
                                height="20"
                                viewBox="0 0 24 20"
                                fill="none"
                                aria-hidden="true"
                            >
                                <path
                                    d="M2 3H22M2 10H22M2 17H22"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                />
                            </svg>

                        )}
                    </button>

                </div>

            </div>

            {menuOpen && (
                <nav
                    id="mobile-navigation"
                    className="absolute left-0 top-full w-full border-t border-neutral-100 bg-white xl:hidden"
                    aria-label="Mobile navigation"
                >
                    <div className="mx-auto flex max-w-7xl flex-col px-4 py-6">

                        {navigation.map((item) => {
                            const active = isActive(
                                item.href,
                            );

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() =>
                                        setMenuOpen(false)
                                    }
                                    aria-current={
                                        active
                                            ? 'page'
                                            : undefined
                                    }
                                    className={`border-b border-neutral-100 py-4 text-sm tracking-[0.08em] transition last:border-b-0 ${active
                                        ? 'text-neutral-950'
                                        : 'text-neutral-500'
                                        }`}
                                >
                                    {item.name}
                                </Link>
                            );
                        })}

                    </div>
                </nav>
            )}

        </header>
    );
}
