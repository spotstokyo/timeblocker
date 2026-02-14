"use server";

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { generateRecurrenceDates, RecurrenceOptions } from "@/lib/recurrence";
import { format, differenceInMinutes, addMinutes } from "date-fns";

export async function addTimeBlock(formData: FormData) {
    const supabase = await createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        return redirect("/login");
    }

    const title = formData.get("title") as string;
    const startTimeStr = formData.get("start_time") as string;
    const endTimeStr = formData.get("end_time") as string;
    const description = formData.get("description") as string;
    // const color = formData.get("color") as string; // Legacy
    const labelId = formData.get("label_id") as string;
    const isMoneyMaking = formData.get("is_money_making") === "true";
    const hourlyRate = parseInt(formData.get("hourly_rate") as string) || 0;

    const isRecurring = formData.get("is_recurring") === "true";

    // Resolve color from label if exists
    let color = "blue"; // Default
    if (labelId && labelId !== "none") {
        const { data: label } = await supabase.from("labels").select("color").eq("id", labelId).maybeSingle();
        if (label) color = label.color;
    }

    const start = new Date(startTimeStr);
    const end = new Date(endTimeStr);
    const duration = differenceInMinutes(end, start);

    const blocksToInsert: any[] = [];
    const recurrenceGroupId = isRecurring ? crypto.randomUUID() : null;

    if (isRecurring) {
        const frequency = formData.get("recurrence_frequency") as "DAILY" | "WEEKLY" | "MONTHLY";
        const interval = parseInt(formData.get("recurrence_interval") as string) || 1;
        const untilStr = formData.get("recurrence_until") as string;
        const weekdaysStr = formData.get("recurrence_weekdays") as string;

        const options: RecurrenceOptions = {
            frequency: frequency,
            interval: interval,
            count: untilStr ? undefined : 365, // Safe limit for infinite
            until: untilStr ? new Date(untilStr) : undefined,
            byWeekday: weekdaysStr ? JSON.parse(weekdaysStr) : undefined
        };

        // Generate start dates
        const dates = generateRecurrenceDates(start, options);
        const recurrenceRule = JSON.stringify(options);

        dates.forEach(date => {
            // Keep the time from original start
            const instanceStart = new Date(date);
            instanceStart.setHours(start.getHours(), start.getMinutes());
            const instanceEnd = addMinutes(instanceStart, duration);

            blocksToInsert.push({
                user_id: user.id,
                title,
                start_time: instanceStart.toISOString(),
                end_time: instanceEnd.toISOString(),
                description,
                color,
                label_id: labelId !== "none" ? labelId : null,
                is_completed: false,
                is_money_making: isMoneyMaking,
                hourly_rate: isMoneyMaking ? hourlyRate : 0, // Save wage
                is_recurring: true,
                recurrence_group_id: recurrenceGroupId,
                recurrence_rule: recurrenceRule
            });
        });
    } else {
        blocksToInsert.push({
            user_id: user.id,
            title,
            start_time: start.toISOString(),
            end_time: end.toISOString(),
            description,
            color,
            label_id: labelId !== "none" ? labelId : null,
            is_completed: false,
            is_money_making: isMoneyMaking,
            hourly_rate: isMoneyMaking ? hourlyRate : 0, // Save wage
        });
    }

    // Batch insert
    // Supabase allows massive batch inserts
    const { error } = await supabase.from("time_blocks").insert(blocksToInsert);

    if (error) {
        console.error("Error creating time block(s):", error);
        throw new Error("Failed to create time block(s)");
    }

    revalidatePath("/");
    return { success: true };
}

export async function updateTimeBlock(id: string, formData: FormData) {
    const supabase = await createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        return redirect("/login");
    }

    const title = formData.get("title") as string;
    const startTimeStr = formData.get("start_time") as string;
    const endTimeStr = formData.get("end_time") as string;
    const description = formData.get("description") as string;
    const labelId = formData.get("label_id") as string;
    const updateMode = formData.get("update_mode") as "single" | "future" | "all" | undefined;

    // Resolve color from label if exists
    let color = "blue"; // Default
    if (labelId && labelId !== "none") {
        const { data: label } = await supabase.from("labels").select("color").eq("id", labelId).maybeSingle();
        if (label) color = label.color;
    }

    const isRecurring = formData.get("is_recurring") === "true";
    const isMoneyMaking = formData.get("is_money_making") === "true";
    const hourlyRate = parseInt(formData.get("hourly_rate") as string) || 0;

    const start = new Date(startTimeStr);
    const end = new Date(endTimeStr);
    const duration = differenceInMinutes(end, start);

    // Fetch the original block first to know its recurrence group
    const { data: originalBlock } = await supabase
        .from("time_blocks")
        .select("*")
        .eq("id", id)
        .single();

    if (!originalBlock) {
        throw new Error("Original block not found");
    }

    const recurrenceGroupId = originalBlock.recurrence_group_id;

    // --- Scenario 1: Not recurring or specific "Single" update (Break chain) ---
    if (!isRecurring || !recurrenceGroupId || updateMode === "single") {
        const updateData: any = {
            title,
            start_time: start.toISOString(),
            end_time: end.toISOString(),
            description,
            color,
            label_id: labelId !== "none" ? labelId : null,
            is_recurring: false, // Detach from recurrence if it was part of one
            recurrence_group_id: null, // Detach
            is_money_making: isMoneyMaking,
            hourly_rate: isMoneyMaking ? hourlyRate : 0,
        };

        // If the USER explicitly set is_recurring=true in the form for a SINGLE update, 
        // they effectively want to start a NEW series from this single block? 
        // Or if they edited a recurring block and said "Single", they usually just want an exception.
        // For simplicity: "Single" means "Make this an exception/non-recurring".
        // If they want to start a NEW series, they should probably delete and create new? 
        // Or we can support "Future" which does that.

        // If the user *checked* recurring but selected *single*, it's ambiguous. 
        // Let's assume "Single" implies breaking the link. The form usually forces "Future" or "All" to keep recurrence?
        // Actually, if I edit a recurring event and uncheck "Recurring", I expect "All" or "Future" to stop recurrence.
        // If I check "Recurring", I expect to update the rule.

        // Implementation decision: "Single" always detaches.
        const { error } = await supabase.from("time_blocks").update(updateData).eq("id", id).eq("user_id", user.id);
        if (error) throw error;
        revalidatePath("/");
        return { success: true };
    }

    // --- Scenario 2: Future or All (Bulk Update) ---
    if (updateMode === "future" || updateMode === "all") {
        let seriesStart = start;
        let newRecurrenceGroupId = recurrenceGroupId; // Keep ID for "All", New ID for "Future"?

        // 1. Identify which blocks to delete
        let deleteFilter = supabase.from("time_blocks").delete().eq("recurrence_group_id", recurrenceGroupId).eq("user_id", user.id);

        if (updateMode === "future") {
            // Delete this and future
            deleteFilter = deleteFilter.gte("start_time", originalBlock.start_time); // Use original start to find matches

            // For future, we start a NEW series
            newRecurrenceGroupId = crypto.randomUUID();
            seriesStart = start; // The new series starts at the user's selected Time
        } else {
            // "All" - Delete EVERYTHING in group
            // We need to find the *original* start time of the series to preserve the "anchor" 
            // if we want to keep the schedule aligned?
            // Actually, if the user moves "9am" to "10am", they want the whole series moved.
            // So we should find the earliest block, calculate the shift?
            // Simpler: Just re-generate from the *earliest block's date* but with NEW start TIME.

            // Fetch earliest block in group
            const { data: earliestBlock } = await supabase
                .from("time_blocks")
                .select("start_time")
                .eq("recurrence_group_id", recurrenceGroupId)
                .order("start_time", { ascending: true })
                .limit(1)
                .single();

            if (earliestBlock) {
                const earliestDate = new Date(earliestBlock.start_time);
                // We want to keep the DATE of the earliest block, but use the TIME from the edited form `start`.
                seriesStart = new Date(earliestDate);
                seriesStart.setHours(start.getHours(), start.getMinutes());
            } else {
                seriesStart = start; // Fallback
            }
        }

        // Execute Delete
        const { error: deleteError } = await deleteFilter;
        if (deleteError) {
            console.error("Error deleting old blocks:", deleteError);
            throw new Error("Failed to delete old blocks for update");
        }

        // 2. Re-generate Series
        const frequency = formData.get("recurrence_frequency") as "DAILY" | "WEEKLY" | "MONTHLY";
        const interval = parseInt(formData.get("recurrence_interval") as string) || 1;
        const untilStr = formData.get("recurrence_until") as string;
        const weekdaysStr = formData.get("recurrence_weekdays") as string;

        const options: RecurrenceOptions = {
            frequency: frequency,
            interval: interval,
            count: untilStr ? undefined : 365,
            until: untilStr ? new Date(untilStr) : undefined,
            byWeekday: weekdaysStr ? JSON.parse(weekdaysStr) : undefined
        };

        const dates = generateRecurrenceDates(seriesStart, options);
        const recurrenceRule = JSON.stringify(options);

        const blocksToInsert: any[] = [];
        dates.forEach(date => {
            const instanceStart = new Date(date);
            instanceStart.setHours(start.getHours(), start.getMinutes());
            const instanceEnd = addMinutes(instanceStart, duration);

            blocksToInsert.push({
                user_id: user.id,
                title,
                start_time: instanceStart.toISOString(),
                end_time: instanceEnd.toISOString(),
                description,
                color,
                label_id: labelId !== "none" ? labelId : null,
                is_completed: false,
                is_money_making: isMoneyMaking,
                hourly_rate: isMoneyMaking ? hourlyRate : 0,
                is_recurring: true,
                recurrence_group_id: newRecurrenceGroupId,
                recurrence_rule: recurrenceRule
            });
        });

        if (blocksToInsert.length > 0) {
            const { error: insertError } = await supabase.from("time_blocks").insert(blocksToInsert);
            if (insertError) {
                console.error("Error re-inserting blocks:", insertError);
                throw new Error("Failed to re-insert blocks");
            }
        }

        revalidatePath("/");
        return { success: true };
    }

    // Fallback? Should not reach here if logic is covered above. 
    // If updateMode is undefined but isRecurring is true? (Legacy) -> Treat as Single
    const updateData: any = {
        title,
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        description,
        color,
        label_id: labelId !== "none" ? labelId : null,
        is_recurring: isRecurring,
        is_money_making: isMoneyMaking,
        hourly_rate: isMoneyMaking ? hourlyRate : 0,
    };
    const { error } = await supabase.from("time_blocks").update(updateData).eq("id", id).eq("user_id", user.id);
    if (error) throw error;

    revalidatePath("/");
    return { success: true };
}

export async function deleteTimeBlock(id: string) {
    const supabase = await createClient();
    const { error } = await supabase.from("time_blocks").delete().eq("id", id);

    if (error) {
        console.error("Error deleting time block:", error);
        throw new Error("Failed to delete time block");
    }

    revalidatePath("/");
}

export async function toggleTimeBlockCompletion(id: string, is_completed: boolean) {
    const supabase = await createClient();
    const { error } = await supabase.from("time_blocks").update({ is_completed }).eq("id", id);

    if (error) {
        console.error("Error updating time block:", error);
        throw new Error("Failed to update time block");
    }

    revalidatePath("/");
}

export async function updateProfileColor(color: string) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return;

    const { error } = await supabase.from("profiles").update({ color }).eq("id", user.id);

    if (error) {
        console.error("Error updating profile color:", error);
        throw new Error("Failed to update profile color");
    }

    revalidatePath("/");
}
