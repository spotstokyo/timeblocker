"use server";

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";

export async function shareSchedule(formData: FormData) {
    const supabase = await createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        throw new Error("User not authenticated");
    }

    const email = formData.get("email") as string;
    const permission = formData.get("permission") as string;

    // Simple validation to prevent sharing with self
    if (email === user.email) {
        // In a real app we'd return a proper error state
        return;
    }

    const { error } = await supabase.from("shared_access").insert({
        owner_id: user.id,
        shared_with_email: email,
        permission_level: permission,
    });

    if (error) {
        console.error("Error sharing schedule:", error);
        throw new Error("Failed to share schedule");
    }

    revalidatePath("/");
}

export async function removeShare(id: string) {
    const supabase = await createClient();
    const { error } = await supabase.from("shared_access").delete().eq("id", id);

    if (error) {
        console.error("Error removing share:", error);
        throw new Error("Failed to remove share");
    }

    revalidatePath("/");
}
