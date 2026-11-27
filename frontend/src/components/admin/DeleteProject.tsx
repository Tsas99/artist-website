
'use client';

import { useState } from 'react';
import { adminFetch } from '@/lib/admin-fetch';

type Props = {
    projectId: number;
    title: string;
    disabled?: boolean;
    onDeleted?: (projectId: number) => void;
};

export default function DeleteProject({
    projectId,
    title,
    disabled = false,
    onDeleted,
}: Props) {
    const [deleting, setDeleting] = useState(false);

    async function handleDelete() {
        if (deleting || disabled) {
            return;
        }

        const confirmed = window.confirm(
            `Are you sure you want to delete "${title}"? This action cannot be undone.`,
        );

        if (!confirmed) {
            return;
        }

        setDeleting(true);

        try {
            const response = await adminFetch(
                `/api/admin/projects/${projectId}`,
                {
                    method: 'DELETE',
                },
            );

            if (!response.ok) {
                throw new Error(
                    'Failed to delete project.',
                );
            }

            onDeleted?.(projectId);
        } catch (error) {
            console.error(error);

            alert('Failed to delete project.');
        } finally {
            setDeleting(false);
        }
    }

    return (
        <button
            type="button"
            onClick={handleDelete}
            disabled={deleting || disabled}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-red-200 px-3 text-sm font-medium leading-none text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
            {deleting ? 'Deleting...' : 'Delete'}
        </button>
    );
}
