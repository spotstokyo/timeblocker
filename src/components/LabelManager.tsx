"use client";

import { useState, useEffect } from "react";
import { Label } from "@/types";
import { createLabel, deleteLabel } from "@/app/labels/actions"; // We need to ensure these exist
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, X, Tag } from "lucide-react";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";

interface LabelManagerProps {
    labels: Label[];
}

export default function LabelManager({ labels: initialLabels }: LabelManagerProps) {
    const [labels, setLabels] = useState<Label[]>(initialLabels);
    const [newLabelName, setNewLabelName] = useState("");
    const [newLabelColor, setNewLabelColor] = useState("#3b82f6"); // Default blue

    // Sync with props if they change (e.g. after server action revalidate)
    useEffect(() => {
        setLabels(initialLabels);
    }, [initialLabels]);

    const handleCreate = async () => {
        if (!newLabelName.trim()) return;

        // Optimistic update
        const tempId = Math.random().toString();
        const newLabel: Label = {
            id: tempId,
            user_id: "temp",
            name: newLabelName,
            color: newLabelColor
        };
        setLabels([...labels, newLabel]);
        setNewLabelName("");

        try {
            await createLabel(newLabelName, newLabelColor);
        } catch (e) {
            console.error(e);
            // Revert on error would be ideal
        }
    };

    const handleDelete = async (id: string) => {
        // Optimistic
        setLabels(labels.filter(l => l.id !== id));
        try {
            await deleteLabel(id);
        } catch (e) {
            console.error(e);
        }
    };

    return (
        <div className="space-y-4 p-4 border rounded-md">
            <h3 className="font-medium text-sm flex items-center gap-2">
                <Tag className="w-4 h-4" /> Manage Labels
            </h3>

            <div className="space-y-2">
                {labels.map(label => (
                    <div key={label.id} className="flex items-center justify-between text-sm group">
                        <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: label.color }} />
                            <span>{label.name}</span>
                        </div>
                        <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100" onClick={() => handleDelete(label.id)}>
                            <X className="w-3 h-3" />
                        </Button>
                    </div>
                ))}
                {labels.length === 0 && <p className="text-xs text-gray-400">No labels created.</p>}
            </div>

            <div className="flex items-center gap-2 pt-2 border-t mt-2">
                <Input
                    placeholder="New label..."
                    value={newLabelName}
                    onChange={e => setNewLabelName(e.target.value)}
                    className="h-8 text-sm"
                />
                <input
                    type="color"
                    value={newLabelColor}
                    onChange={e => setNewLabelColor(e.target.value)}
                    className="h-8 w-8 rounded cursor-pointer border-none bg-transparent"
                />
                <Button size="icon" className="h-8 w-8 shrink-0" onClick={handleCreate}>
                    <Plus className="w-4 h-4" />
                </Button>
            </div>
        </div>
    );
}
