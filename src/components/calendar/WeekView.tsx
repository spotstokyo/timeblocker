"use client";

import { useCalendar } from "./CalendarContext";
import { format, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay, setHours, setMinutes, differenceInMinutes, startOfDay, isToday } from "date-fns";
import { TimeBlock } from "@/types";
import { cn } from "@/lib/utils";

interface WeekViewProps {
    blocks: TimeBlock[];
    onBlockClick?: (block: TimeBlock) => void;
    onSlotClick?: (date: Date) => void;
}

export default function WeekView({ blocks, onBlockClick, onSlotClick }: WeekViewProps) {
    const { currentDate } = useCalendar();
    const weekStart = startOfWeek(currentDate);
    const weekEnd = endOfWeek(currentDate);
    const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd });
    // Generate time slots (0 AM to 23 PM)
    const HOURS = Array.from({ length: 24 }, (_, i) => i);

    const getSlotDate = (day: Date, hour: number) => {
        return setMinutes(setHours(day, hour), 0);
    }

    return (
        <div className="flex flex-col h-full overflow-hidden" >
            {/* Header: Days */}
            < div className="grid grid-cols-8 border-b border-gray-200 dark:border-gray-800 shrink-0" >
                <div className="p-2 text-center text-xs font-medium text-gray-500 border-r border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-900">
                    Time
                </div>
                {weekDays.map((day) => (
                    <div
                        key={day.toISOString()}
                        className={`p-2 text-center border-r border-gray-100 dark:border-gray-800 ${isToday(day) ? "bg-blue-50 dark:bg-blue-900/20" : ""
                            }`}
                    >
                        <div className="text-xs font-medium text-gray-500">{format(day, "EEE")}</div>
                        <div className={`text-sm font-bold ${isToday(day) ? "text-blue-600 dark:text-blue-400" : ""}`}>
                            {format(day, "d")}
                        </div>
                    </div>
                ))
                }
            </div >

            {/* Calendar Grid: Fits Viewport */}
            < div className="flex-1 grid grid-cols-8 h-full min-h-0" >
                {/* Time Labels Column */}
                < div className="flex flex-col border-r border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 h-full" >
                    {
                        HOURS.map((hour) => (
                            <div
                                key={hour}
                                className="flex-1 border-b border-gray-100 dark:border-gray-800 text-xs text-gray-400 text-center flex items-center justify-center relative group"
                            >
                                <span className="group-hover:text-gray-900 dark:group-hover:text-gray-100 transition-colors">
                                    {format(new Date().setHours(hour, 0, 0, 0), "h a")}
                                </span>
                            </div>
                        ))
                    }
                </div >

                {/* Days Columns */}
                {
                    weekDays.map((day) => {
                        const dayBlocks = blocks.filter((block) => {
                            const blockDate = new Date(block.start_time);
                            return (
                                blockDate.getDate() === day.getDate() &&
                                blockDate.getMonth() === day.getMonth() &&
                                blockDate.getFullYear() === day.getFullYear()
                            );
                        });

                        return (
                            <div
                                key={day.toISOString()}
                                className="relative border-r border-gray-100 dark:border-gray-800 h-full flex flex-col"
                            >
                                {/* Background Lines for Hours */}
                                <div className="absolute inset-0 flex flex-col z-0">
                                    {HOURS.map((hour) => (
                                        <div
                                            key={hour}
                                            className="flex-1 border-b border-gray-50 dark:border-gray-800/50"
                                            onClick={() => onSlotClick?.(getSlotDate(day, hour))}
                                        />
                                    ))}
                                </div>

                                {/* Blocks Layer */}
                                <div className="absolute inset-0 pointer-events-none z-10 w-full h-full">
                                    {dayBlocks.map((block) => {
                                        const start = new Date(block.start_time);
                                        const end = new Date(block.end_time);

                                        // Calculate Layout Position mostly in %
                                        const startHour = start.getHours() + start.getMinutes() / 60;
                                        const endHour = end.getHours() + end.getMinutes() / 60;
                                        const durationHours = endHour - startHour;

                                        const top = (startHour / 24) * 100;
                                        const height = (durationHours / 24) * 100;

                                        return (
                                            <div
                                                key={block.id}
                                                className="absolute left-0 right-0 px-1 pointer-events-auto z-10 hover:z-30 group"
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
                                                        "h-full rounded text-xs overflow-hidden transition-all hover:brightness-95 cursor-pointer shadow-sm border border-white/20",
                                                        durationHours < 1 ? "p-0.5 leading-tight" : "p-1",
                                                        "group-hover:absolute group-hover:top-0 group-hover:left-0 group-hover:right-0 group-hover:h-auto group-hover:min-h-full group-hover:shadow-lg group-hover:z-50 group-hover:p-2",
                                                        block.is_completed && "opacity-60 grayscale"
                                                    )}
                                                    style={{ backgroundColor: block.color || "blue" }}
                                                >
                                                    <div className="font-semibold text-white truncate px-0.5 group-hover:whitespace-normal group-hover:overflow-visible">
                                                        {block.is_money_making && <span className="mr-1 text-green-300">💰</span>}
                                                        {block.title}
                                                    </div>
                                                    <div className={cn(
                                                        "text-white/80 text-[10px] truncate px-0.5",
                                                        durationHours < 0.5 && "hidden group-hover:block"
                                                    )}>
                                                        {format(start, "h:mm a")} - {format(end, "h:mm a")}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })
                }
            </div >
        </div >
    );
}
