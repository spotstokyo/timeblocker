"use client";

import { useState, useEffect } from "react";
import { shareSchedule, removeShare } from "@/app/share/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Trash2, Users } from "lucide-react";

interface SharedUser {
    id: string;
    shared_with_email: string;
    permission_level: string;
}

export default function ShareManager({ sharedUsers }: { sharedUsers: SharedUser[] }) {
    const [open, setOpen] = useState(false);
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    async function clientAction(formData: FormData) {
        await shareSchedule(formData);
        setOpen(false);
    }

    if (!isMounted) {
        return (
            <Button variant="outline" size="sm" className="gap-2">
                <Users className="h-4 w-4" />
                Share
            </Button>
        );
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                    <Users className="h-4 w-4" />
                    Share
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Share Schedule</DialogTitle>
                    <DialogDescription>
                        Invite others to view or edit your schedule.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-6">
                    <form action={clientAction} className="flex items-end gap-2">
                        <div className="grid gap-2 flex-1">
                            <Label htmlFor="email" className="sr-only">
                                Email
                            </Label>
                            <Input
                                id="email"
                                name="email"
                                type="email"
                                placeholder="friend@example.com"
                                required
                            />
                        </div>
                        <div className="w-[110px]">
                            <Select name="permission" defaultValue="view">
                                <SelectTrigger>
                                    <SelectValue placeholder="Access" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="view">View</SelectItem>
                                    <SelectItem value="edit">Edit</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <Button type="submit">Invite</Button>
                    </form>

                    {sharedUsers.length > 0 && (
                        <div className="space-y-4">
                            <h4 className="text-sm font-medium">People with access</h4>
                            <div className="grid gap-3">
                                {sharedUsers.map((user) => (
                                    <div
                                        key={user.id}
                                        className="flex items-center justify-between space-x-4 rounded-md border p-3"
                                    >
                                        <div className="flex items-center space-x-4">
                                            <div className="space-y-1">
                                                <p className="text-sm font-medium leading-none">
                                                    {user.shared_with_email}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    Can {user.permission_level}
                                                </p>
                                            </div>
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => removeShare(user.id)}
                                        >
                                            <Trash2 className="h-4 w-4 text-red-500" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
