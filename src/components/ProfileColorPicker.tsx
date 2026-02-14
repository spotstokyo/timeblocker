"use client";

import { useState } from "react";
import { updateProfileColor } from "@/app/actions";
import { Button } from "@/components/ui/button";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { PaintBucket } from "lucide-react";

const COLORS = [
    "#ef4444", // Red
    "#f97316", // Orange
    "#f59e0b", // Amber
    "#84cc16", // Lime
    "#10b981", // Emerald
    "#06b6d4", // Cyan
    "#3b82f6", // Blue
    "#6366f1", // Indigo
    "#8b5cf6", // Violet
    "#d946ef", // Fuchsia
    "#f43f5e", // Rose
    "#64748b", // Slate
];

interface ProfileColorPickerProps {
    initialColor?: string;
}

export default function ProfileColorPicker({ initialColor = "#3b82f6" }: ProfileColorPickerProps) {
    const [color, setColor] = useState(initialColor);
    const [isOpen, setIsOpen] = useState(false);

    async function handleSelect(newColor: string) {
        setColor(newColor);
        setIsOpen(false);
        await updateProfileColor(newColor);
    }

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full">
                    <div
                        className="w-5 h-5 rounded-full border border-gray-200 dark:border-gray-700"
                        style={{ backgroundColor: color }}
                    />
                    <span className="sr-only">Pick profile color</span>
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-64">
                <div className="grid grid-cols-4 gap-2">
                    {COLORS.map((c) => (
                        <button
                            key={c}
                            className={`w-10 h-10 rounded-full border-2 focus:outline-none transition-transform hover:scale-110 ${color === c ? "border-gray-900 dark:border-white" : "border-transparent"
                                }`}
                            style={{ backgroundColor: c }}
                            onClick={() => handleSelect(c)}
                        />
                    ))}
                </div>
            </PopoverContent>
        </Popover>
    );
}
