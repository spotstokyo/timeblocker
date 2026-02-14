"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ChartData {
    label: string;
    total: number;
    moneyMaking: number;
}

interface ProductivityChartProps {
    data: ChartData[];
}

export function ProductivityChart({ data }: ProductivityChartProps) {
    const maxVal = Math.max(...data.map(d => d.total), 1);

    return (
        <Card className="col-span-4">
            <CardHeader>
                <CardTitle>Productivity Trend (+/- 7 Days)</CardTitle>
            </CardHeader>
            <CardContent className="pl-2">
                <div className="flex h-[200px] items-end justify-between gap-2 px-4">
                    {data.map((item, i) => {
                        const heightPercent = (item.total / maxVal) * 100;
                        const moneyPercent = (item.moneyMaking / item.total) * 100;

                        return (
                            <div key={i} className="flex flex-col items-center gap-2 w-full group relative">
                                <div className="w-full max-w-[40px] bg-slate-200 dark:bg-slate-800 rounded-t-md relative overflow-hidden transition-all hover:opacity-80"
                                    style={{ height: `${heightPercent || 4}%` }}>
                                    {/* Money Making Portion */}
                                    <div
                                        className="absolute bottom-0 left-0 right-0 bg-green-500 transition-all"
                                        style={{ height: `${moneyPercent}%` }}
                                    />
                                    {/* Tooltip */}
                                    <div className="absolute bottom-full mb-2 hidden group-hover:flex flex-col items-center bg-black text-white text-[10px] p-1 rounded z-50 whitespace-nowrap">
                                        <div>Total: {item.total.toFixed(1)}h</div>
                                        <div>💰: {item.moneyMaking.toFixed(1)}h</div>
                                    </div>
                                </div>
                                <span className="text-xs text-muted-foreground truncate max-w-[40px]">
                                    {item.label}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </CardContent>
        </Card>
    );
}
