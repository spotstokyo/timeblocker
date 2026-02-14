import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { ProductivityChart } from "@/components/dashboard/ProductivityChart";
import { Clock, DollarSign, TrendingUp, Activity, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { startOfDay, endOfDay, subDays, addDays, isSameDay, differenceInMinutes, format } from "date-fns";

export default async function DashboardPage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return redirect("/login");
    }

    // Fetch blocks for the last 90 days to show monthly history
    const today = new Date();
    const startRange = subDays(startOfDay(today), 90);
    const endRange = addDays(endOfDay(today), 30);

    const { data: blocksRaw } = await supabase
        .from("time_blocks")
        .select(`
            *,
            labels (
                name,
                color
            )
        `)
        .eq("user_id", user.id)
        .gte("start_time", startRange.toISOString())
        .lte("end_time", endRange.toISOString());

    const blocks = blocksRaw || [];

    if (!blocks) {
        return <div>Failed to load data</div>;
    }

    // --- Calculations ---

    // 1. Total Hours (All time in range)
    const totalMinutes = blocks.reduce((acc, block) => {
        return acc + differenceInMinutes(new Date(block.end_time), new Date(block.start_time));
    }, 0);
    const totalHours = totalMinutes / 60;

    // 2. Money Making Hours
    const moneyMakingBlocks = blocks.filter(b => b.is_money_making);
    const moneyMakingMinutes = moneyMakingBlocks.reduce((acc, block) => {
        return acc + differenceInMinutes(new Date(block.end_time), new Date(block.start_time));
    }, 0);
    const moneyMakingHours = moneyMakingMinutes / 60;

    // 3. Percentage
    const efficiency = totalHours > 0 ? (moneyMakingHours / totalHours) * 100 : 0;

    // 4. Chart Data (Last 7 days + Next 7 days)
    const chartData = [];
    for (let i = -7; i <= 7; i++) {
        // i=0 is today. i<0 is past (subDays). i>0 is future (addDays).
        const date = addDays(today, i);
        const dayBlocks = blocks.filter(b => isSameDay(new Date(b.start_time), date));

        const dayTotalMin = dayBlocks.reduce((acc, b) => acc + differenceInMinutes(new Date(b.end_time), new Date(b.start_time)), 0);
        const dayMoneyMin = dayBlocks.filter(b => b.is_money_making).reduce((acc, b) => acc + differenceInMinutes(new Date(b.end_time), new Date(b.start_time)), 0);

        chartData.push({
            label: format(date, "EEE d"), // Mon 12
            total: dayTotalMin / 60,
            moneyMaking: dayMoneyMin / 60
        });
    }

    // 5. Monthly Breakdown Logic
    type MonthlyData = {
        monthLabel: string; // "February 2026"
        totalEarnings: number;
        totalHours: number;
        sources: { [key: string]: { earnings: number; hours: number } };
        sortKey: number; // For sorting months blocks
    };

    const monthlyGroups: { [key: string]: MonthlyData } = {};

    moneyMakingBlocks.forEach(block => {
        const date = new Date(block.start_time);
        const monthKey = format(date, "MMMM yyyy");
        const sortKey = date.getFullYear() * 100 + date.getMonth(); // 202602

        if (!monthlyGroups[monthKey]) {
            monthlyGroups[monthKey] = {
                monthLabel: monthKey,
                totalEarnings: 0,
                totalHours: 0,
                sources: {},
                sortKey
            };
        }

        const durationHours = differenceInMinutes(new Date(block.end_time), new Date(block.start_time)) / 60;
        const earnings = durationHours * (block.hourly_rate || 0);

        // Update Month Total
        monthlyGroups[monthKey].totalEarnings += earnings;
        monthlyGroups[monthKey].totalHours += durationHours;

        // Grouping Logic (Smart Source)
        // @ts-ignore
        const labelName = block.labels?.name || "";
        const title = block.title;
        let groupKey = title;

        if (labelName.includes("TIMS") || labelName.includes("Lykeio")) {
            groupKey = labelName;
        } else if (labelName.includes("Home Tutoring")) {
            groupKey = title;
        }

        if (!monthlyGroups[monthKey].sources[groupKey]) {
            monthlyGroups[monthKey].sources[groupKey] = { earnings: 0, hours: 0 };
        }
        monthlyGroups[monthKey].sources[groupKey].earnings += earnings;
        monthlyGroups[monthKey].sources[groupKey].hours += durationHours;
    });

    // Convert to Array and Sort (Newest Month First)
    const monthlyReports = Object.values(monthlyGroups)
        .sort((a, b) => b.sortKey - a.sortKey)
        .map(group => ({
            ...group,
            sourceList: Object.entries(group.sources)
                .map(([name, data]) => ({ name, ...data }))
                .sort((a, b) => b.earnings - a.earnings)
        }));

    // Current Month Earnings (for Top Card)
    const currentMonthLabel = format(today, "MMMM yyyy");
    const currentMonthData = monthlyGroups[currentMonthLabel];
    const currentMonthEarnings = currentMonthData?.totalEarnings || 0;
    const currentMonthHours = currentMonthData?.totalHours || 0;

    // Total Earnings (Range)
    const totalEarningsRange = moneyMakingBlocks.reduce((acc, block) => {
        const durationHours = differenceInMinutes(new Date(block.end_time), new Date(block.start_time)) / 60;
        return acc + (durationHours * (block.hourly_rate || 0));
    }, 0);


    // 6. Recent Activity
    const recentActivity = [...blocks]
        .filter(b => b.is_money_making)
        .sort((a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime())
        .slice(0, 5);


    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
                        <p className="text-muted-foreground">Your productivity insights and money-making metrics.</p>
                    </div>
                    <Link href="/">
                        <Button variant="outline">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Calendar
                        </Button>
                    </Link>
                </div>

                {/* Stats Grid */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <StatsCard
                        title="Total Hours"
                        value={`${totalHours.toFixed(1)}h`}
                        icon={Clock}
                        description="Past & Future 90 Days"
                    />
                    <StatsCard
                        title="Total Earnings"
                        value={`¥${totalEarningsRange.toLocaleString()}`}
                        icon={DollarSign}
                        description="Past & Future 90 Days"
                    />
                    <StatsCard
                        title="This Month"
                        value={`¥${currentMonthEarnings.toLocaleString()}`}
                        icon={Activity}
                        description={`${currentMonthHours.toFixed(1)}h in ${currentMonthLabel}`}
                    />
                    <StatsCard
                        title="Tracked Events"
                        value={blocks.length}
                        icon={TrendingUp}
                        description="Total blocks created"
                    />
                </div>

                {/* Main Content Grid */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                    <ProductivityChart data={chartData} />

                    {/* Right Column */}
                    <div className="col-span-3 space-y-4">

                        {/* Monthly Reports */}
                        {monthlyReports.map((report) => (
                            <div key={report.monthLabel} className="rounded-xl border bg-card text-card-foreground shadow">
                                <div className="flex items-center justify-between p-6">
                                    <div className="flex flex-col space-y-1.5">
                                        <h3 className="font-semibold leading-none tracking-tight">{report.monthLabel}</h3>
                                        <p className="text-sm text-muted-foreground">Monthly Total</p>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-2xl font-bold text-green-600">
                                            ¥{Math.round(report.totalEarnings).toLocaleString()}
                                        </div>
                                        <div className="text-sm text-muted-foreground">
                                            {report.totalHours.toFixed(1)} hours
                                        </div>
                                    </div>
                                </div>
                                <div className="p-6 pt-0">
                                    <div className="space-y-3">
                                        {report.sourceList.map((source, i) => (
                                            <div key={i} className="flex items-center justify-between text-sm">
                                                <div className="flex items-center gap-2">
                                                    <div className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                                                    <span className="font-medium text-slate-700 dark:text-slate-300">{source.name}</span>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <span className="text-muted-foreground">{source.hours.toFixed(1)}h</span>
                                                    <span className="font-mono text-slate-600 dark:text-slate-400 w-20 text-right">
                                                        ¥{Math.round(source.earnings).toLocaleString()}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ))}

                        {/* Recent Activity */}
                        <div className="rounded-xl border bg-card text-card-foreground shadow">
                            <div className="flex flex-col space-y-1.5 p-6">
                                <h3 className="font-semibold leading-none tracking-tight">Recent Sessions</h3>
                                <p className="text-sm text-muted-foreground">Latest income generating blocks.</p>
                            </div>
                            <div className="p-6 pt-0">
                                <div className="space-y-4">
                                    {recentActivity.length > 0 ? recentActivity.map(block => (
                                        <div key={block.id} className="flex items-center">
                                            <div className="ml-4 space-y-1">
                                                <p className="text-sm font-medium leading-none">{block.title}</p>
                                                <p className="text-sm text-muted-foreground">
                                                    {format(new Date(block.start_time), "MMM d, h:mm a")}
                                                </p>
                                            </div>
                                            <div className="ml-auto font-medium text-green-500 flex flex-col items-end">
                                                <span>+{(differenceInMinutes(new Date(block.end_time), new Date(block.start_time)) / 60).toFixed(1)}h</span>
                                                {block.hourly_rate > 0 && (
                                                    <span className="text-xs text-green-600">
                                                        +¥{Math.round((differenceInMinutes(new Date(block.end_time), new Date(block.start_time)) / 60) * block.hourly_rate).toLocaleString()}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    )) : (
                                        <div className="text-sm text-muted-foreground">No recent money making blocks found.</div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
