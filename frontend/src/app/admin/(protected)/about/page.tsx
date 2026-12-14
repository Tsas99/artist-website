'use client';

import {
    type ChangeEvent,
    useEffect,
    useState,
} from 'react';

import { adminFetch } from '@/lib/admin-fetch';
import { directUpload } from '@/lib/direct-upload';

type About = {
    id: number;
    artistStatement: string;
    profileImageUrl: string | null;
    profileImagePublicId: string | null;
    photographer: string | null;
};

export default function AdminAboutPage() {
    const [artistStatement, setArtistStatement] =
        useState('');

    const [photographer, setPhotographer] =
        useState('');

    const [profileImageUrl, setProfileImageUrl] =
        useState<string | null>(null);

    const [
        profileImagePublicId,
        setProfileImagePublicId,
    ] = useState<string | null>(null);

    const [loading, setLoading] = useState(true);

    const [uploading, setUploading] =
        useState(false);

    const [saving, setSaving] = useState(false);

    const [
        savedProfileImagePublicId,
        setSavedProfileImagePublicId,
    ] = useState<string | null>(null);

    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const busy = uploading || saving;

    useEffect(() => {
        async function loadAbout() {
            try {
                const response = await adminFetch(
                    '/api/admin/about',
                );

                if (!response.ok) {
                    throw new Error(
                        'Failed to load About information.',
                    );
                }

                const text = await response.text();

                if (!text) {
                    return;
                }

                const about: About | null =
                    JSON.parse(text);

                if (about) {
                    setArtistStatement(
                        about.artistStatement ?? '',
                    );

                    setPhotographer(
                        about.photographer ?? '',
                    );

                    setProfileImageUrl(
                        about.profileImageUrl ?? null,
                    );

                    setProfileImagePublicId(
                        about.profileImagePublicId ?? null,
                    );

                    setSavedProfileImagePublicId(
                        about.profileImagePublicId ?? null,
                    );
                }
            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : 'Something went wrong.',
                );
            } finally {
                setLoading(false);
            }
        }

        loadAbout();
    }, []);

    async function handleImageChange(
        event: ChangeEvent<HTMLInputElement>,
    ) {
        const file = event.target.files?.[0];

        if (!file || busy) {
            return;
        }

        const allowedImages = [
            'image/jpeg',
            'image/png',
            'image/webp',
        ];

        if (!allowedImages.includes(file.type)) {
            setError(
                'Please select a JPG, PNG or WebP image.',
            );

            event.target.value = '';
            return;
        }

        setUploading(true);
        setError('');
        setMessage('');

        try {
            const uploaded = await directUpload(file);

            setProfileImageUrl(uploaded.url);
            setProfileImagePublicId(uploaded.publicId);

            setMessage(
                'Profile image uploaded. Save changes to update About.',
            );
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Image upload failed.',
            );
        } finally {
            setUploading(false);
            event.target.value = '';
        }
    }

    async function handleSave() {
        if (busy) {
            return;
        }

        setSaving(true);
        setError('');
        setMessage('');

        try {
            const oldPublicId =
                savedProfileImagePublicId;

            const response = await adminFetch(
                '/api/admin/about',
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        artistStatement,
                        profileImageUrl,
                        profileImagePublicId,
                        photographer:
                            photographer.trim() || null,
                    }),
                },
            );

            if (!response.ok) {
                throw new Error(
                    'Failed to save About information.',
                );
            }

            setSavedProfileImagePublicId(
                profileImagePublicId,
            );

            setPhotographer(
                photographer.trim(),
            );

            if (
                oldPublicId &&
                oldPublicId !== profileImagePublicId
            ) {
                const deleteResponse = await adminFetch(
                    '/api/admin/upload/media',
                    {
                        method: 'DELETE',
                        headers: {
                            'Content-Type':
                                'application/json',
                        },
                        body: JSON.stringify({
                            publicId: oldPublicId,
                            type: 'image',
                        }),
                    },
                );

                if (!deleteResponse.ok) {
                    console.error(
                        'Old profile image could not be deleted.',
                    );
                }
            }

            setMessage(
                'About updated successfully.',
            );
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Something went wrong.',
            );
        } finally {
            setSaving(false);
        }
    }

    if (loading) {
        return (
            <div className="p-8 text-sm text-neutral-500">
                Loading...
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-4xl p-6 sm:p-8">
            <div className="mb-10">
                <h1 className="text-3xl font-medium tracking-tight text-neutral-950">
                    About
                </h1>

                <p className="mt-2 text-sm text-neutral-500">
                    Manage your profile image, photography
                    credit and artist statement.
                </p>
            </div>

            <div className="space-y-10">

                {/* Profile Image */}
                <section>
                    <h2 className="mb-4 text-sm font-medium text-neutral-950">
                        Profile Image
                    </h2>

                    {profileImageUrl && (
                        <div className="mb-5 max-w-sm">
                            <img
                                src={profileImageUrl}
                                alt="Current profile"
                                className="h-auto w-full"
                            />
                        </div>
                    )}

                    <label
                        className={`inline-flex cursor-pointer items-center border border-neutral-300 px-4 py-2 text-sm text-neutral-800 transition hover:border-neutral-950 ${busy
                                ? 'pointer-events-none opacity-50'
                                : ''
                            }`}
                    >
                        {uploading
                            ? 'Uploading...'
                            : profileImageUrl
                                ? 'Change Image'
                                : 'Upload Image'}

                        <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            disabled={busy}
                            onChange={handleImageChange}
                        />
                    </label>

                    {/* Photography Credit */}
                    <div className="mt-6 max-w-sm">
                        <label
                            htmlFor="photographer"
                            className="mb-2 block text-sm font-medium text-neutral-950"
                        >
                            Photography by{' '}
                            <span className="font-normal text-neutral-400">
                                (optional)
                            </span>
                        </label>

                        <input
                            id="photographer"
                            type="text"
                            value={photographer}
                            onChange={(event) => {
                                setPhotographer(
                                    event.target.value,
                                );

                                setMessage('');
                            }}
                            maxLength={300}
                            disabled={busy}
                            placeholder="Photographer name"
                            className="w-full border border-neutral-300 bg-white px-3 py-2.5 text-sm text-neutral-900 outline-none transition focus:border-neutral-950 disabled:opacity-50"
                        />

                        {photographer && (
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                    setPhotographer('');
                                    setMessage('');
                                }}
                                className="mt-2 text-xs text-red-600 transition hover:text-red-800 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Remove credit
                            </button>
                        )}
                    </div>
                </section>

                {/* Artist Statement */}
                <section>
                    <label
                        htmlFor="artistStatement"
                        className="mb-4 block text-sm font-medium text-neutral-950"
                    >
                        Artist Statement
                    </label>

                    <textarea
                        id="artistStatement"
                        value={artistStatement}
                        onChange={(event) =>
                            setArtistStatement(
                                event.target.value,
                            )
                        }
                        rows={16}
                        disabled={busy}
                        className="w-full resize-y border border-neutral-300 bg-white p-4 text-sm leading-7 text-neutral-900 outline-none transition focus:border-neutral-950 disabled:opacity-50"
                        placeholder="Write your artist statement..."
                    />
                </section>

                {error && (
                    <p
                        role="alert"
                        className="text-sm text-red-600"
                    >
                        {error}
                    </p>
                )}

                {message && (
                    <p
                        role="status"
                        className="text-sm text-neutral-600"
                    >
                        {message}
                    </p>
                )}

                {/* Save Changes */}
                <div className="border-t border-neutral-200 pt-6">
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={busy}
                        className="bg-neutral-950 px-5 py-3 text-sm text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {saving
                            ? 'Saving...'
                            : 'Save Changes'}
                    </button>
                </div>
            </div>
        </div>
    );
}