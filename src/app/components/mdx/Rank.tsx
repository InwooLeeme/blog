import { cn } from "@/lib/utils";
import React from "react";

export type RankType = "Bronze" | "Silver" | "Gold" | "Platinum" | "Diamond";

interface rankColorsProps extends React.HTMLAttributes<HTMLSpanElement>{
    rank : RankType | string
    level : string
}

// solved.ac 등급 색. 원래 색이 배경 대비 4.5:1에 못 미치는 테마에서는 같은 색상 계열로 밝기만 조정했다
// (accessible-color.ts의 ensureContrast로 계산).
const RANK_COLORS: Record<string, string> = {
    Bronze : "text-[#ad5600] dark:text-[#c56b26]",
    Silver : "text-[#435f7a] dark:text-[#6885a1]",
    Gold : "text-[#a95c00] dark:text-[#ec9a00]",
    Platinum : "text-[#00824b] dark:text-[#27e2a4]",
    Diamond: "text-[#0073c5] dark:text-[#39a9ff]",
}

export function Rank({rank, level, className, ...props} : rankColorsProps){
    const colorClass = RANK_COLORS[rank] || "text-gray-500";
    return (
        <span className={cn(colorClass, className)} {...props} >{level}</span>
    )
}