'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

type Props = {
    id: number | string;
    url: string;
    index: number;
    disabled?: boolean;
    onRemove: () => void;
};

export default function SortablePressImage({
    id,
    url,
    index,
    disabled = false,
    onRemove,
}: Props) {
    const {
        attributes,
        listeners,
        setNodeRef,
        setActivatorNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({
        id,
        disabled,
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.7 : 1,
        zIndex: isDragging ? 50 : undefined,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className="relative min-w-0"
        >
            <div className="relative overflow-hidden bg-neutral-100">
                <img
                    src={url}
                    alt=""
                    draggable={false}
                    className="block h-auto w-full"
                />

                {/* Drag handle */}
                <button
                    ref={setActivatorNodeRef}
                    type="button"
                    {...attributes}
                    {...listeners}
                    disabled={disabled}
                    aria-label={`Move image ${index + 1}`}
                    className="absolute left-2 top-2 flex h-8 w-8 touch-none cursor-grab items-center justify-center rounded bg-white/90 text-neutral-700 shadow-sm transition hover:bg-white active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                    >
                        <circle cx="9" cy="5" r="1.8" />
                        <circle cx="15" cy="5" r="1.8" />
                        <circle cx="9" cy="12" r="1.8" />
                        <circle cx="15" cy="12" r="1.8" />
                        <circle cx="9" cy="19" r="1.8" />
                        <circle cx="15" cy="19" r="1.8" />
                    </svg>
                </button>

                {/* Order number */}
                <span className="absolute right-2 top-2 rounded bg-black/70 px-2 py-1 text-xs text-white">
                    {index + 1}
                </span>
            </div>

            <div className="mt-2 flex justify-end">
                <button
                    type="button"
                    disabled={disabled}
                    onClick={onRemove}
                    className="text-xs text-red-600 transition hover:text-red-800 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    Remove
                </button>
            </div>
        </div>
    );
}