"use client";

import { useState, useEffect } from "react";
import { addTimeBlock, updateTimeBlock, deleteTimeBlock } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format, addHours } from "date-fns";
import { Label as LabelType, TimeBlock } from "@/types";
import RecurrenceSelector, { RecurrenceData } from "./RecurrenceSelector";
import { Trash2 } from "lucide-react";

interface AddBlockFormProps {
    initialDate?: Date;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    labels?: LabelType[];
    blockToEdit?: TimeBlock;
}

export default function AddBlockForm({ initialDate, open: controlledOpen, onOpenChange, labels = [], blockToEdit }: AddBlockFormProps) {
    const [internalOpen, setInternalOpen] = useState(false);

    const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
    const setOpen = onOpenChange || setInternalOpen;

    // Derived defaults
    const defaultStart = blockToEdit
        ? format(new Date(blockToEdit.start_time), "yyyy-MM-dd'T'HH:mm")
        : (initialDate ? format(initialDate, "yyyy-MM-dd'T'HH:mm") : "");

    const defaultEnd = blockToEdit
        ? format(new Date(blockToEdit.end_time), "yyyy-MM-dd'T'HH:mm")
        : (initialDate ? format(addHours(initialDate, 1), "yyyy-MM-dd'T'HH:mm") : "");

    // Recurrence State
    const [recurrence, setRecurrence] = useState<RecurrenceData>({
        isRecurring: false,
        frequency: "WEEKLY",
        interval: 1,
        byWeekday: [],
        count: 10
    });

    // Reset/Sync state when blockToEdit changes
    // Reset/Sync state when blockToEdit changes
    useEffect(() => {
        if (blockToEdit) {
            // We reset recurrence state to "off" when opening an existing block.
            // If the user wants to add/overwrite recurrence, they can check the box.
            // Future improvement: Parse blockToEdit.recurrence_rule to pre-fill detailed state.
            setRecurrence(prev => ({ ...prev, isRecurring: false, frequency: "WEEKLY", interval: 1, byWeekday: [] }));
        }
    }, [blockToEdit]);


    async function clientAction(formData: FormData) {
        // Handle timezone conversion
        const startStr = formData.get("start_time") as string;
        const endStr = formData.get("end_time") as string;

        if (startStr) {
            formData.set("start_time", new Date(startStr).toISOString());
        }
        if (endStr) {
            formData.set("end_time", new Date(endStr).toISOString());
        }

        // Append recurrence data
        if (recurrence.isRecurring) {
            formData.append("is_recurring", "true");
            formData.append("recurrence_frequency", recurrence.frequency);
            formData.append("recurrence_interval", recurrence.interval.toString());
            if (recurrence.until) formData.append("recurrence_until", recurrence.until);
            if (recurrence.byWeekday.length > 0) formData.append("recurrence_weekdays", JSON.stringify(recurrence.byWeekday));
        }

        if (blockToEdit) {
            await updateTimeBlock(blockToEdit.id, formData);
        } else {
            await addTimeBlock(formData);
        }
        setOpen(false);
        setRecurrence({ isRecurring: false, frequency: "WEEKLY", interval: 1, byWeekday: [] });
    }

    async function handleDelete() {
        if (!blockToEdit) return;
        if (confirm("Are you sure you want to delete this event?")) {
            await deleteTimeBlock(blockToEdit.id);
            setOpen(false);
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={setOpen}>
            {!onOpenChange && (
                <DialogTrigger asChild>
                    <Button>Add Time Block</Button>
                </DialogTrigger>
            )}
            <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{blockToEdit ? "Edit Time Block" : "Add Time Block"}</DialogTitle>
                    <DialogDescription>
                        {blockToEdit ? "Update existing time block." : "Create a new time block."}
                    </DialogDescription>
                </DialogHeader>
                <form action={clientAction} className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="title">
                            Title
                        </Label>
                        <Input
                            id="title"
                            name="title"
                            required
                            placeholder="Event title"
                            defaultValue={blockToEdit?.title}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="start_time">
                                Start
                            </Label>
                            <Input
                                id="start_time"
                                name="start_time"
                                type="datetime-local"
                                defaultValue={defaultStart}
                                required
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="end_time">
                                End
                            </Label>
                            <Input
                                id="end_time"
                                name="end_time"
                                type="datetime-local"
                                defaultValue={defaultEnd}
                                required
                            />
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="label_id">
                            Label
                        </Label>
                        <Select name="label_id" defaultValue={blockToEdit?.label_id || "none"}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select a label" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">No Label</SelectItem>
                                {labels.map(label => (
                                    <SelectItem key={label.id} value={label.id}>
                                        <div className="flex items-center gap-2">
                                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: label.color }} />
                                            {label.name}
                                        </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="border rounded-md p-3">
                        <RecurrenceSelector value={recurrence} onChange={setRecurrence} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="description">
                            Description
                        </Label>
                        <Textarea
                            id="description"
                            name="description"
                            placeholder="Add details..."
                            defaultValue={blockToEdit?.description}
                        />
                    </div>
                    <DialogFooter className="flex sm:justify-between w-full gap-2">
                        {blockToEdit ? (
                            <Button type="button" variant="destructive" onClick={handleDelete} className="mr-auto">
                                <Trash2 className="w-4 h-4 mr-2" />
                                Delete
                            </Button>
                        ) : <div></div>}
                        <Button type="submit">Save changes</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
