"use client";

import { useCalendar } from "./CalendarContext";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, startOfWeek, endOfWeek, isSameMonth, isSameDay } from "date-fns";
import { TimeBlock } from "@/types";
import { cn } from "@/lib/utils";

interface MonthViewProps {
    blocks: TimeBlock[];
    onBlockClick?: (block: TimeBlock) => void;
    onSlotClick?: (date: Date) => void;
}

export default function MonthView({ blocks, onBlockClick, onSlotClick }: MonthViewProps) {
    const { currentDate, setCurrentDate, setViewMode } = useCalendar();
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);

    const days = eachDayOfInterval({ start: startDate, end: endDate });
    const weekDays = eachDayOfInterval({ start: startOfWeek(currentDate), end: endOfWeek(currentDate) });

    return (
        <div className="h-full flex flex-col">
            {/* Week Day Headers */}
            <div className="grid grid-cols-7 border-b dark:border-gray-800 shrink-0">
                {weekDays.map((day) => (
                    <div key={day.toString()} className="text-center py-2 text-sm font-medium text-gray-500">
                        {format(day, "EEE")}
                    </div>
                ))}
            </div>

            {/* Calendar Grid */}
            <div className="flex-1 grid grid-cols-7 grid-rows-6 min-h-0">
                {days.map((day) => {
                    const dayBlocks = blocks.filter(b => isSameDay(new Date(b.start_time), day));
                    return (
                        <div
                            key={day.toString()}
                            className={cn(
                                "border-b border-r dark:border-gray-800 p-1 relative hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors cursor-pointer",
                                !isSameMonth(day, monthStart) && "bg-gray-50 dark:bg-gray-900/50 text-gray-400"
                            )}
                            onClick={() => {
                                setCurrentDate(day);
                                setViewMode("day");
                            }}
                        >
                            <div className={cn(
                                "text-right text-sm p-1",
                                isSameDay(day, new Date()) && "bg-blue-600 text-white rounded-full w-7 h-7 flex items-center justify-center ml-auto"
                            )}>
                                {format(day, "d")}
                            </div>

                            {/* Block Indicators */}
                            <div className="flex flex-col gap-1 mt-1 overflow-hidden max-h-[60px]">
                                {dayBlocks.slice(0, 3).map(block => (
                                    <div
                                        key={block.id}
                                        className="text-[10px] px-1 rounded truncate border-l-2 bg-gray-100 dark:bg-gray-800"
                                        style={{ borderLeftColor: block.color }}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onBlockClick && onBlockClick(block);
                                        }}
                                    >
                                        {block.title}
                                    </div>
                                ))}
                                {dayBlocks.length > 3 && (
                                    <div className="text-[10px] text-gray-500 text-center">
                                        +{dayBlocks.length - 3} more
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
