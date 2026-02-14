"use client";

import { useState } from "react";
import { useCalendar } from "./CalendarContext";
import CalendarHeader from "./CalendarHeader";
import DayView from "./DayView";
import WeekView from "./WeekView";
import MonthView from "./MonthView";
import AddBlockForm from "@/components/AddBlockForm";
import LabelManager from "@/components/LabelManager";
import { TimeBlock, Label } from "@/types";
import { useMediaQuery } from "@/hooks/use-media-query";
import { Button } from "@/components/ui/button";
import { Settings } from "lucide-react";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";

interface CalendarWrapperProps {
    blocks: TimeBlock[];
    labels: Label[];
    isViewingOwn: boolean;
    userColor?: string;
}

export default function CalendarWrapper({ blocks, labels, isViewingOwn, userColor }: CalendarWrapperProps) {
    const { viewMode, setViewMode } = useCalendar();
    const isDesktop = useMediaQuery("(min-width: 768px)");

    // State for Add Block Modal
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [selectedSlot, setSelectedSlot] = useState<Date | undefined>(undefined);
    const [blockToEdit, setBlockToEdit] = useState<TimeBlock | undefined>(undefined);

    const handleSlotClick = (date: Date) => {
        if (!isViewingOwn) return;
        setSelectedSlot(date);
        setBlockToEdit(undefined); // Reset edit state
        setIsAddModalOpen(true);
    };

    const handleBlockClick = (block: TimeBlock) => {
        if (!isViewingOwn) return;
        setBlockToEdit(block);
        setSelectedSlot(new Date(block.start_time)); // Optional, for defaults if needed
        setIsAddModalOpen(true);
    };

    return (
        <div className="h-full flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0">
                <div className="flex-1 w-full">
                    <CalendarHeader />
                </div>
                {isViewingOwn && (
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button variant="outline" size="icon" title="Manage Labels">
                                <Settings className="w-4 h-4" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-80">
                            <LabelManager labels={labels} />
                        </PopoverContent>
                    </Popover>
                )}
            </div>

            <div className="flex-1 overflow-hidden min-h-0 bg-white dark:bg-gray-950 rounded-lg shadow ring-1 ring-gray-200 dark:ring-gray-800">
                {viewMode === "day" && (
                    <DayView blocks={blocks} onSlotClick={handleSlotClick} onBlockClick={handleBlockClick} />
                )}
                {viewMode === "week" && (
                    <WeekView blocks={blocks} onSlotClick={handleSlotClick} onBlockClick={handleBlockClick} />
                )}
                {viewMode === "month" && (
                    <MonthView blocks={blocks} onSlotClick={handleSlotClick} onBlockClick={handleBlockClick} />
                )}
            </div>

            <div className="flex gap-4 flex-wrap text-sm px-2 shrink-0 pb-2">
                {labels.map(label => (
                    <div key={label.id} className="flex items-center gap-1">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: label.color }} />
                        <span>{label.name}</span>
                    </div>
                ))}
            </div>

            <AddBlockForm
                initialDate={selectedSlot}
                open={isAddModalOpen}
                onOpenChange={setIsAddModalOpen}
                labels={labels}
                blockToEdit={blockToEdit}
            />
        </div>
    );
}
