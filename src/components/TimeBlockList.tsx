"use client";

import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { deleteTimeBlock, toggleTimeBlockCompletion } from "@/app/actions";

interface TimeBlock {
    id: string;
    title: string;
    start_time: string;
    end_time: string;
    description: string;
    color: string;
    is_completed: boolean;
}

export default function TimeBlockList({ blocks }: { blocks: TimeBlock[] }) {
    // Client-side optimistic updates could be added here

    return (
        <div className="space-y-4">
            {blocks.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No time blocks for this day.</p>
            ) : (
                blocks.map((block) => (
                    <div
                        key={block.id}
                        className={`flex items-start gap-4 p-4 rounded-lg border ${block.is_completed ? "bg-gray-50 dark:bg-gray-900 opacity-75" : "bg-white dark:bg-card"
                            }`}
                        style={{ borderLeftColor: block.color, borderLeftWidth: "4px" }}
                    >
                        <Checkbox
                            checked={block.is_completed}
                            onCheckedChange={(checked) =>
                                toggleTimeBlockCompletion(block.id, checked as boolean)
                            }
                            className="mt-1"
                        />
                        <div className="flex-1">
                            <h3 className={`font-medium ${block.is_completed ? "line-through text-gray-500" : ""}`}>
                                {block.title}
                            </h3>
                            <p className="text-sm text-gray-500">
                                {format(parseISO(block.start_time), "h:mm a")} - {format(parseISO(block.end_time), "h:mm a")}
                            </p>
                            {block.description && (
                                <p className="text-sm text-gray-600 mt-1">{block.description}</p>
                            )}
                        </div>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => deleteTimeBlock(block.id)}
                            className="text-gray-400 hover:text-red-500"
                        >
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>
                ))
            )}
        </div>
    );
}
