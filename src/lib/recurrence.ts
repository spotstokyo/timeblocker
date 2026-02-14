import { RRule, RRuleSet, rrulestr } from 'rrule';

export interface RecurrenceOptions {
    frequency: "DAILY" | "WEEKLY" | "MONTHLY";
    interval: number;
    count?: number;
    until?: Date;
    byWeekday?: number[]; // [0, 1, 2, 3, 4, 5, 6] -> mon, tue, wed, thu, fri, sat, sun
}

export function generateRecurrenceDates(
    startDate: Date,
    options: RecurrenceOptions
): Date[] {
    const ruleOptions: any = {
        freq: RRule[options.frequency],
        interval: options.interval,
        dtstart: startDate,
    };

    if (options.count) {
        ruleOptions.count = options.count;
    }

    if (options.until) {
        ruleOptions.until = options.until;
    }

    if (options.byWeekday && options.byWeekday.length > 0) {
        ruleOptions.byweekday = options.byWeekday.map(day => {
            // RRule days: MO=0, TU=1, ... SU=6
            // Our input assumes 0=Sun, 1=Mon... wait, let's standardize.
            // date-fns: 0=Sun, 1=Mon
            // RRule: RRule.MO is a distinct object. 
            // Let's map 0(Sun) -> RRule.SU, 1(Mon) -> RRule.MO
            const map = [RRule.SU, RRule.MO, RRule.TU, RRule.WE, RRule.TH, RRule.FR, RRule.SA];
            return map[day];
        });
    }

    const rule = new RRule(ruleOptions);
    return rule.all();
}
