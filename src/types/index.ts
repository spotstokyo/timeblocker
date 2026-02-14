export interface Label {
    id: string;
    user_id: string;
    name: string;
    color: string;
}

export interface TimeBlock {
    id: string;
    title: string;
    start_time: string;
    end_time: string;
    description: string;
    color: string; // Keep for backward compatibility
    label_id?: string;
    is_recurring: boolean;
    recurrence_group_id: string | null;
    recurrence_rule?: string;
    is_completed: boolean;
    is_money_making: boolean;
    hourly_rate?: number;
    user_id?: string;
    created_at: string;
}
