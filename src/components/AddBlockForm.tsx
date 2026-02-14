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
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format, addHours } from "date-fns";
import { Label as LabelType, TimeBlock } from "@/types";
import RecurrenceSelector, { RecurrenceData } from "./RecurrenceSelector";
import { Trash2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";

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

    const [isMoneyMaking, setIsMoneyMaking] = useState(false);
    const [hourlyRate, setHourlyRate] = useState(0);

    // Reset/Sync state when blockToEdit changes
    useEffect(() => {
        if (blockToEdit) {
            setIsMoneyMaking(blockToEdit.is_money_making || false);
            setHourlyRate(blockToEdit.hourly_rate || 0);

            if (blockToEdit.recurrence_rule) {
                try {
                    const rule = JSON.parse(blockToEdit.recurrence_rule);
                    setRecurrence({
                        isRecurring: true,
                        frequency: rule.frequency,
                        interval: rule.interval,
                        byWeekday: rule.byWeekday || [],
                        until: rule.until ? new Date(rule.until).toISOString().split('T')[0] : undefined,
                        count: rule.count
                    });
                } catch (e) {
                    console.error("Failed to parse recurrence rule", e);
                    // Fallback
                    setRecurrence(prev => ({ ...prev, isRecurring: false, frequency: "WEEKLY", interval: 1, byWeekday: [] }));
                }
            } else {
                setRecurrence(prev => ({ ...prev, isRecurring: false, frequency: "WEEKLY", interval: 1, byWeekday: [] }));
            }
        } else {
            setIsMoneyMaking(false);
            setHourlyRate(0);
            setRecurrence({ isRecurring: false, frequency: "WEEKLY", interval: 1, byWeekday: [] });
        }
    }, [blockToEdit]);


    const [isRecurrenceAlertOpen, setIsRecurrenceAlertOpen] = useState(false);
    const [pendingFormData, setPendingFormData] = useState<FormData | null>(null);

    async function handleRecurrenceChoice(mode: "single" | "future" | "all") {
        if (!pendingFormData) return;
        pendingFormData.append("update_mode", mode);

        // Execute the update
        if (blockToEdit) {
            await updateTimeBlock(blockToEdit.id, pendingFormData);
        }

        // Cleanup
        setPendingFormData(null);
        setIsRecurrenceAlertOpen(false);
        setOpen(false);
        setRecurrence({ isRecurring: false, frequency: "WEEKLY", interval: 1, byWeekday: [] });
        setIsMoneyMaking(false);
        setHourlyRate(0);
    }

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
        formData.append("is_money_making", isMoneyMaking ? "true" : "false");
        if (isMoneyMaking) {
            formData.append("hourly_rate", hourlyRate.toString());
        }

        if (blockToEdit) {
            // IF it is a recurring block (and we are not just creating a NEW recurrence, but editing one)
            // blockToEdit.is_recurring might be true. 
            // Note: If I edit a non-recurring block and MAKE it recurring, that's just a normal update.
            // If I edit an ALREADY recurring block, I need to ask.
            if (blockToEdit.recurrence_group_id) {
                setPendingFormData(formData);
                setIsRecurrenceAlertOpen(true);
                return; // Stop here, wait for user choice
            }

            await updateTimeBlock(blockToEdit.id, formData);
        } else {
            await addTimeBlock(formData);
        }
        setOpen(false);
        // Reset states
        setRecurrence({ isRecurring: false, frequency: "WEEKLY", interval: 1, byWeekday: [] });
        setIsMoneyMaking(false);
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

                    <div className="flex items-center space-x-2 border rounded-md p-3">
                        <Checkbox
                            id="is_money_making"
                            checked={isMoneyMaking}
                            onCheckedChange={(checked) => setIsMoneyMaking(checked as boolean)}
                        />
                        <div className="grid gap-1.5 leading-none">
                            <label
                                htmlFor="is_money_making"
                                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                            >
                                Money Making Activity 💰
                            </label>
                            <p className="text-xs text-muted-foreground">
                                Mark this block as income-generating.
                            </p>
                        </div>
                        <input type="hidden" name="is_money_making" value={isMoneyMaking ? "true" : "false"} />
                    </div>

                    {isMoneyMaking && (
                        <div className="grid gap-2 animate-in fade-in slide-in-from-top-2">
                            <Label htmlFor="hourly_rate">
                                Hourly Wage (¥)
                            </Label>
                            <Input
                                id="hourly_rate"
                                name="hourly_rate"
                                type="number"
                                placeholder="1200"
                                value={hourlyRate}
                                onChange={(e) => setHourlyRate(parseInt(e.target.value) || 0)}
                            />
                        </div>
                    )}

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

            <AlertDialog open={isRecurrenceAlertOpen} onOpenChange={setIsRecurrenceAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Edit Recurring Event</AlertDialogTitle>
                        <AlertDialogDescription>
                            This event is repeated. How would you like to apply your changes?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="flex-col sm:flex-col gap-2">
                        <AlertDialogAction onClick={() => handleRecurrenceChoice("single")}>
                            This event only
                        </AlertDialogAction>
                        <AlertDialogAction onClick={() => handleRecurrenceChoice("future")}>
                            This and following events
                        </AlertDialogAction>
                        <AlertDialogAction onClick={() => handleRecurrenceChoice("all")}>
                            All events in series
                        </AlertDialogAction>
                        <AlertDialogCancel onClick={() => { setIsRecurrenceAlertOpen(false); setPendingFormData(null); }}>
                            Cancel
                        </AlertDialogCancel>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </Dialog>
    );
}
