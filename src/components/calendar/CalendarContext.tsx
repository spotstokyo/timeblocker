"use client";

import React, { createContext, useContext, useState, ReactNode } from "react";
import { startOfDay, addDays, subDays, addWeeks, subWeeks, addMonths, subMonths } from "date-fns";

type ViewMode = "day" | "week" | "month";

interface CalendarContextType {
    currentDate: Date;
    viewMode: ViewMode;
    setCurrentDate: (date: Date) => void;
    setViewMode: (mode: ViewMode) => void;
    next: () => void;
    prev: () => void;
    today: () => void;
}

const CalendarContext = createContext<CalendarContextType | undefined>(undefined);

export function CalendarProvider({ children }: { children: ReactNode }) {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [viewMode, setViewMode] = useState<ViewMode>("week");

    const today = () => setCurrentDate(new Date());

    const next = () => {
        if (viewMode === "day") setCurrentDate(addDays(currentDate, 1));
        else if (viewMode === "week") setCurrentDate(addWeeks(currentDate, 1));
        else if (viewMode === "month") setCurrentDate(addMonths(currentDate, 1));
    };

    const prev = () => {
        if (viewMode === "day") setCurrentDate(subDays(currentDate, 1));
        else if (viewMode === "week") setCurrentDate(subWeeks(currentDate, 1));
        else if (viewMode === "month") setCurrentDate(subMonths(currentDate, 1));
    };

    return (
        <CalendarContext.Provider
            value={{ currentDate, viewMode, setCurrentDate, setViewMode, next, prev, today }}
        >
            {children}
        </CalendarContext.Provider>
    );
}

export function useCalendar() {
    const context = useContext(CalendarContext);
    if (context === undefined) {
        throw new Error("useCalendar must be used within a CalendarProvider");
    }
    return context;
}
