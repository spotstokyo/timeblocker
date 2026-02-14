"use client";

import { useCalendar } from "./CalendarContext";
import { format, eachHourOfInterval, startOfDay, endOfDay, isSameDay, setHours, setMinutes, differenceInMinutes } from "date-fns";
import { TimeBlock } from "@/types";
import { cn } from "@/lib/utils";

interface DayViewProps {
    blocks: TimeBlock[];
    onBlockClick?: (block: TimeBlock) => void;
    onSlotClick?: (date: Date) => void;
}

export default function DayView({ blocks, onBlockClick, onSlotClick }: DayViewProps) {
    const { currentDate } = useCalendar();
    const dayStart = startOfDay(currentDate);
    const dayEnd = endOfDay(currentDate);
    const hours = eachHourOfInterval({ start: dayStart, end: dayEnd });

    const todaysBlocks = blocks.filter(b => isSameDay(new Date(b.start_time), currentDate));

    // Grid starts at 0:00 AM (0 minutes)
    const HOURS = Array.from({ length: 24 }, (_, i) => i);

    return (
        <div className="flex flex-col h-full overflow-hidden">
            {/* Header */}
            <div className="border-b border-gray-200 dark:border-gray-800 p-4 text-center shrink-0 bg-gray-50 dark:bg-gray-900">
                <h2 className="text-lg font-semibold text-blue-600">{format(currentDate, "EEEE, MMMM do")}</h2>
            </div>

            <div className="flex-1 flex w-full h-full min-h-0">
                {/* Time Sidebar */}
                <div className="w-16 flex flex-col border-r border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 h-full shrink-0">
                    {HOURS.map((hour) => (
                        <div
                            key={hour}
                            className="flex-1 border-b border-gray-100 dark:border-gray-800 text-xs text-gray-400 text-center flex items-center justify-center"
                        >
                            {format(new Date().setHours(hour, 0, 0, 0), "h a")}
                        </div>
                    ))}
                </div>

                {/* Main Day Column */}
                <div className="flex-1 relative h-full">
                    {/* Background Lines */}
                    <div className="absolute inset-0 flex flex-col z-0">
                        {HOURS.map((hour) => (
                            <div
                                key={hour}
                                className="flex-1 border-b border-gray-50 dark:border-gray-800/50 hover:bg-gray-50 dark:hover:bg-gray-800/20 transition-colors"
                                onClick={() => onSlotClick?.(setMinutes(setHours(currentDate, hour), 0))}
                            />
                        ))}
                    </div>

                    {/* Blocks */}
                    {todaysBlocks.map((block) => {
                        const start = new Date(block.start_time);
                        const end = new Date(block.end_time);

                        const startHour = start.getHours() + start.getMinutes() / 60;
                        const endHour = end.getHours() + end.getMinutes() / 60;
                        const durationHours = endHour - startHour;

                        const top = (startHour / 24) * 100;
                        const height = (durationHours / 24) * 100;

                        return (
                            <div
                                key={block.id}
                                className="absolute left-2 right-2 px-2 pointer-events-auto z-10 hover:z-30 group"
                                style={{
                                    top: `${top}%`,
                                    height: `${height}%`,
                                }}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onBlockClick?.(block);
                                }}
                            >
                                <div
                                    className={cn(
                                        "h-full rounded-md shadow-sm border border-white/20 overflow-hidden hover:brightness-95 transition-all text-white cursor-pointer",
                                        durationHours < 1 ? "p-0.5 leading-tight" : "p-2",
                                        "group-hover:absolute group-hover:top-0 group-hover:left-2 group-hover:right-2 group-hover:h-auto group-hover:min-h-full group-hover:shadow-lg group-hover:z-50 group-hover:p-3",
                                        block.is_completed && "opacity-60 grayscale"
                                    )}
                                    style={{ backgroundColor: block.color || "blue" }}
                                >
                                    <div className="font-bold text-sm group-hover:whitespace-normal group-hover:overflow-visible">
                                        {block.is_money_making && <span className="mr-1 text-green-300">💰</span>}
                                        {block.title}
                                    </div>
                                    <div className={cn(
                                        "text-xs opacity-90",
                                        durationHours < 0.5 && "hidden group-hover:block"
                                    )}>
                                        {format(start, "h:mm a")} - {format(end, "h:mm a")}
                                    </div>
                                    {block.description && (
                                        <div className="text-xs opacity-80 mt-1 line-clamp-2 group-hover:line-clamp-none">
                                            {block.description}
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
