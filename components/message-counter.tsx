"use client";

import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";

function formatTimeLeft(lockTime?: number | null, now = Date.now()): string | null {
    if (!lockTime) {
        return null;
    }

    const diff = lockTime + 24 * 60 * 60 * 1000 - now;

    if (diff <= 0) {
        return null;
    }

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    return `${hours.toString().padStart(2, "0")}:${minutes
        .toString()
        .padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
}

export function MessageCounter({ count, limit, lockTime }: { count: number; limit: number; lockTime?: number | null }) {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        if (!lockTime) {
            return;
        }

        const interval = setInterval(() => {
            setNow(Date.now());
        }, 1000);

        return () => clearInterval(interval);
    }, [lockTime]);

    const timeLeft = formatTimeLeft(lockTime, now);

    const percentage = (count / limit) * 100;

    let colorClass = "text-green-500";
    if (percentage >= 90) {
        colorClass = "text-red-500";
    } else if (percentage >= 50) {
        colorClass = "text-yellow-500";
    }

    return (
        <div className="flex flex-col items-end gap-2">
            <div className="ui-glass flex items-center justify-center rounded-full px-4 py-2 text-foreground">
                <span className={cn("font-mono font-bold mr-2", colorClass)}>
                    {count}
                </span>
                <span className="text-muted-foreground">/</span>
                <span className="ml-2 font-mono font-bold text-foreground">
                    {limit}
                </span>
            </div>
            {timeLeft && (
                <div className="rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-1 text-xs font-mono text-red-500">
                    {timeLeft}
                </div>
            )}
        </div>
    );
}
