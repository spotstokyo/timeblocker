"use client";

import { useState } from "react";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

export interface RecurrenceData {
    isRecurring: boolean;
    frequency: "DAILY" | "WEEKLY" | "MONTHLY";
    interval: number;
    count?: number;
    until?: string; // ISO date string
    byWeekday: number[]; // 0=Sun, 1=Mon...
}

interface RecurrenceSelectorProps {
    value: RecurrenceData;
    onChange: (data: RecurrenceData) => void;
}

export default function RecurrenceSelector({ value, onChange }: RecurrenceSelectorProps) {
    const toggleRecurring = (checked: boolean) => {
        onChange({ ...value, isRecurring: checked });
    };

    const updateField = (field: keyof RecurrenceData, val: any) => {
        onChange({ ...value, [field]: val });
    };

    const toggleDay = (day: number) => {
        const current = value.byWeekday;
        if (current.includes(day)) {
            updateField("byWeekday", current.filter(d => d !== day));
        } else {
            updateField("byWeekday", [...current, day].sort());
        }
    };

    return (
        <div className="space-y-4 border p-4 rounded-md">
            <div className="flex items-center gap-2">
                <Checkbox
                    id="isRecurring"
                    checked={value.isRecurring}
                    onCheckedChange={toggleRecurring}
                />
                <Label htmlFor="isRecurring" className="cursor-pointer">Repeat this event</Label>
            </div>

            {value.isRecurring && (
                <div className="space-y-4 pl-6 border-l-2 border-gray-100 ml-1 mt-2">
                    <div className="flex items-center gap-2">
                        <span className="text-sm">Every</span>
                        <Input
                            type="number"
                            min={1}
                            value={value.interval}
                            onChange={e => updateField("interval", parseInt(e.target.value))}
                            className="w-16 h-8"
                        />
                        <Select value={value.frequency} onValueChange={v => updateField("frequency", v)}>
                            <SelectTrigger className="w-32 h-8">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="DAILY">Day(s)</SelectItem>
                                <SelectItem value="WEEKLY">Week(s)</SelectItem>
                                <SelectItem value="MONTHLY">Month(s)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {value.frequency === "WEEKLY" && (
                        <div className="space-y-1">
                            <Label className="text-xs text-gray-500">Repeat on</Label>
                            <div className="flex gap-1">
                                {["S", "M", "T", "W", "T", "F", "S"].map((day, idx) => (
                                    <Button
                                        key={idx}
                                        type="button"
                                        variant={value.byWeekday.includes(idx) ? "default" : "outline"}
                                        size="sm"
                                        className="w-8 h-8 p-0 text-xs"
                                        onClick={() => toggleDay(idx)}
                                    >
                                        {day}
                                    </Button>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="space-y-2">
                        <Label className="text-sm font-medium">Ends</Label>
                        <RadioGroup
                            defaultValue="never"
                            onValueChange={(v) => {
                                if (v === "never") {
                                    updateField("until", undefined);
                                    updateField("count", undefined); // We might default to something high like 365 internally if strictly needed, but 'undefined' usually implies infinite/safe limit
                                } else if (v === "on") {
                                    updateField("count", undefined);
                                } else if (v === "after") {
                                    updateField("until", undefined);
                                }
                            }}
                        >
                            <div className="flex items-center space-x-2">
                                <RadioGroupItem value="on" id="r2" checked={!!value.until} onClick={() => !value.until && updateField("until", new Date().toISOString().split('T')[0])} />
                                <Label htmlFor="r2">On date</Label>
                                {!!value.until && (
                                    <Input
                                        type="date"
                                        className="h-8 w-auto"
                                        value={value.until ? value.until.split('T')[0] : ""}
                                        onChange={(e) => updateField("until", e.target.value)}
                                    />
                                )}
                            </div>
                        </RadioGroup>
                    </div>
                </div>
            )}
        </div>
    );
}
