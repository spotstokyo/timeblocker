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

    const isRecurring = formData.get("is_recurring") === "true";

    // Resolve color from label if exists
    let color = "blue"; // Default
    if (labelId && labelId !== "none") {
        const { data: label } = await supabase.from("labels").select("color").eq("id", labelId).single();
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
                is_recurring: true,
                recurrence_group_id: recurrenceGroupId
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

    // Resolve color from label if exists
    let color = "blue"; // Default
    if (labelId && labelId !== "none") {
        const { data: label } = await supabase.from("labels").select("color").eq("id", labelId).single();
        if (label) color = label.color;
    }

    const isRecurring = formData.get("is_recurring") === "true";

    const start = new Date(startTimeStr);
    const end = new Date(endTimeStr);
    const duration = differenceInMinutes(end, start);

    const updateData: any = {
        title,
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        description,
        color,
        label_id: labelId !== "none" ? labelId : null,
        is_recurring: isRecurring,
    };

    let recurrenceGroupId: string | null = null;

    if (isRecurring) {
        recurrenceGroupId = crypto.randomUUID();
        updateData.recurrence_group_id = recurrenceGroupId;

        const frequency = formData.get("recurrence_frequency") as "DAILY" | "WEEKLY" | "MONTHLY";
        const interval = parseInt(formData.get("recurrence_interval") as string) || 1;
        const untilStr = formData.get("recurrence_until") as string;
        const weekdaysStr = formData.get("recurrence_weekdays") as string;
        // Clean up logic: If this block was part of an OLD group, strictly speaking we should maybe detach it?
        // For now, we just overwrite the group ID, effectively starting a new series from here.

        const options: RecurrenceOptions = {
            frequency: frequency,
            interval: interval,
            count: untilStr ? undefined : 365,
            until: untilStr ? new Date(untilStr) : undefined,
            byWeekday: weekdaysStr ? JSON.parse(weekdaysStr) : undefined
        };

        const dates = generateRecurrenceDates(start, options);

        // Remove the first date because that is THIS block (which we are updating)
        const datesOnward = dates.slice(1);

        const blocksToInsert: any[] = [];
        datesOnward.forEach(date => {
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
                is_recurring: true,
                recurrence_group_id: recurrenceGroupId
            });
        });

        if (blocksToInsert.length > 0) {
            const { error: insertError } = await supabase.from("time_blocks").insert(blocksToInsert);
            if (insertError) {
                console.error("Error creating recurring instances:", insertError);
                // We don't throw here to at least save the main update
            }
        }
    }

    const { error } = await supabase.from("time_blocks").update(updateData).eq("id", id).eq("user_id", user.id);

    if (error) {
        console.error("Error updating time block:", error);
        throw new Error("Failed to update time block");
    }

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
