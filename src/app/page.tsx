import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import AddBlockForm from "@/components/AddBlockForm";
import ShareManager from "@/components/ShareManager";
import ProfileColorPicker from "@/components/ProfileColorPicker";
import { CalendarProvider } from "@/components/calendar/CalendarContext";
import CalendarWrapper from "@/components/calendar/CalendarWrapper";
import Link from "next/link";

export default async function Home({
    searchParams,
}: {
    searchParams: Promise<{ view_user?: string }>;
}) {
    const supabase = await createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        return redirect("/login");
    }

    const params = await searchParams;
    // Determine whose blocks to show
    // If view_user is present, verify we have access
    const viewingUserId = params.view_user || user.id;
    const isViewingOwn = viewingUserId === user.id;

    let hasAccess = true;
    if (!isViewingOwn) {
        const { data: access } = await supabase
            .from("shared_access")
            .select("*")
            .eq("owner_id", viewingUserId)
            .eq("shared_with_email", user.email)
            .single();

        if (!access) {
            hasAccess = false;
        }
    }

    // Fetch time blocks
    // We fetch ALL blocks for the user to keep client-side navigation simple for now.
    // Optimisation: Fetch only current month range based on params? 
    // For MVP, fetching all is fine unless they have thousands.
    const { data: time_blocks, error } = await supabase
        .from("time_blocks")
        .select("*")
        .eq("user_id", viewingUserId)
        .order("start_time", { ascending: true });

    if (error) {
        console.error("Error fetching blocks:", error);
    }

    // Fetch list of people I share with
    const { data: sharedWith } = await supabase
        .from("shared_access")
        .select("id, shared_with_email, permission_level")
        .eq("owner_id", user.id);

    // Fetch list of people who shared with me
    const { data: sharedWithMe } = await supabase
        .from("shared_access")
        .select("owner_id")
        .eq("shared_with_email", user.email!);

    let sharedSchedules: any[] = [];
    if (sharedWithMe && sharedWithMe.length > 0) {
        const ownerIds = sharedWithMe.map(s => s.owner_id);
        const { data: owners } = await supabase
            .from("profiles")
            .select("id, email, full_name, color")
            .in("id", ownerIds);
        sharedSchedules = owners || [];
    }

    // Fetch current user profile for color
    const { data: userProfile } = await supabase
        .from("profiles")
        .select("color")
        .eq("id", user.id)
        .maybeSingle();

    // Determine the color of the user being viewed
    let viewingUserColor = userProfile?.color || "#3b82f6"; // Default blue
    if (!isViewingOwn) {
        const viewedOwner = sharedSchedules.find(s => s.id === viewingUserId);
        if (viewedOwner?.color) {
            viewingUserColor = viewedOwner.color;
        }
    }

    // Fetch Labels
    const { data: labels } = await supabase
        .from("labels")
        .select("*")
        .eq("user_id", viewingUserId)
        .order("name", { ascending: true });

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-950 pb-20 sm:pb-0 flex flex-col h-screen overflow-hidden">
            <header className="bg-white shadow dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 z-10 shrink-0">
                <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8 flex justify-between items-center">
                    <h1 className="text-xl font-bold tracking-tight text-gray-900 dark:text-gray-100 truncate">
                        {isViewingOwn ? "My Schedule" : "Shared Schedule"}
                    </h1>
                    <div className="flex items-center gap-2">
                        {isViewingOwn && <ShareManager sharedUsers={sharedWith || []} />}
                        {isViewingOwn && <ProfileColorPicker initialColor={userProfile?.color || "#3b82f6"} />}
                        <Link href="/dashboard">
                            <Button variant="ghost" size="sm">Dashboard</Button>
                        </Link>
                        <form action="/auth/signout" method="post">
                            <Button variant="ghost" size="sm">Sign out</Button>
                        </form>
                    </div>
                </div>
            </header>
            <main className="flex-1 overflow-hidden">
                <div className="h-full flex flex-col max-w-7xl mx-auto sm:px-6 lg:px-8">
                    <div className="px-4 py-2 sm:px-0 h-full flex flex-col">
                        {/* Shared Schedules Navigation */}
                        {sharedSchedules.length > 0 && (
                            <div className="mb-2 flex gap-2 overflow-x-auto pb-2 shrink-0">
                                <Button
                                    variant={isViewingOwn ? "default" : "secondary"}
                                    asChild
                                >
                                    <a href="/">Me</a>
                                </Button>
                                {sharedSchedules.map(owner => (
                                    <Button
                                        key={owner.id}
                                        variant={viewingUserId === owner.id ? "default" : "secondary"}
                                        asChild
                                    >
                                        <a href={`/?view_user=${owner.id}`}>
                                            {owner.full_name || owner.email}
                                        </a>
                                    </Button>
                                ))}
                            </div>
                        )}

                        {!hasAccess ? (
                            <div className="text-center py-12">
                                <p className="text-red-500">You do not have permission to view this schedule.</p>
                                <Button asChild className="mt-4"><a href="/">Return to My Schedule</a></Button>
                            </div>
                        ) : (
                            <CalendarProvider>
                                <CalendarWrapper
                                    blocks={time_blocks || []}
                                    labels={labels || []}
                                    isViewingOwn={isViewingOwn}
                                    userColor={viewingUserColor}
                                />
                            </CalendarProvider>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
