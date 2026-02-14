"use client";

import { useCalendar } from "./CalendarContext";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export default function CalendarHeader() {
    const { currentDate, viewMode, setViewMode, next, prev, today } = useCalendar();

    return (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2">
                <Button variant="outline" size="icon" onClick={prev}>
                    <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="outline" onClick={today}>
                    Today
                </Button>
                <Button variant="outline" size="icon" onClick={next}>
                    <ChevronRight className="h-4 w-4" />
                </Button>
                <h2 className="text-lg font-semibold min-w-[150px] text-center">
                    {format(currentDate, viewMode === "month" ? "MMMM yyyy" : "MMM yyyy")}
                </h2>
            </div>

            <ToggleGroup type="single" value={viewMode} onValueChange={(v) => v && setViewMode(v as any)}>
                <ToggleGroupItem value="day" aria-label="Day view">
                    Day
                </ToggleGroupItem>
                <ToggleGroupItem value="week" aria-label="Week view">
                    Week
                </ToggleGroupItem>
                <ToggleGroupItem value="month" aria-label="Month view">
                    Month
                </ToggleGroupItem>
            </ToggleGroup>
        </div>
    );
}
