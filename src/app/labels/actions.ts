"use server";

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";
import { Label } from "@/types";

export async function getLabels(): Promise<Label[]> {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return [];

    const { data, error } = await supabase
        .from("labels")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true });

    if (error) {
        console.error("Error fetching labels:", error);
        return [];
    }

    return data || [];
}

export async function createLabel(name: string, color: string) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        throw new Error("User not authenticated");
    }

    const { error } = await supabase.from("labels").insert({
        user_id: user.id,
        name,
        color,
    });

    if (error) {
        console.error("Error creating label:", error);
        throw new Error("Failed to create label");
    }

    revalidatePath("/");
}

export async function deleteLabel(id: string) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        throw new Error("User not authenticated");
    }

    const { error } = await supabase
        .from("labels")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);

    if (error) {
        console.error("Error deleting label:", error);
        throw new Error("Failed to delete label");
    }

    revalidatePath("/");
}
