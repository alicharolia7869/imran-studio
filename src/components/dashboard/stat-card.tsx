"use client";

import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";

interface StatCardProps {
  title: string;
  value: string | number;
  change?: string;
  changeType?: "positive" | "negative" | "neutral";
  icon?: React.ReactNode;
  iconColor?: "navy" | "gold" | "green" | "red" | "blue";
}

export function StatCard({ title, value, change, changeType = "positive", icon, iconColor = "navy" }: StatCardProps) {
  const changeColor =
    changeType === "positive"
      ? "text-success-500"
      : changeType === "negative"
        ? "text-danger-500"
        : "text-muted-text";

  const iconBg = iconColor === "gold"
    ? "bg-accent-gold/10"
    : iconColor === "green"
      ? "bg-success-10"
      : iconColor === "red"
        ? "bg-danger-10"
        : iconColor === "blue"
          ? "bg-accent-gold/10"
          : "bg-accent-gold/10";
  const iconText = iconColor === "gold"
    ? "text-accent-gold"
    : iconColor === "green"
      ? "text-success-500"
      : iconColor === "red"
        ? "text-danger-500"
        : iconColor === "blue"
          ? "text-secondary-text"
          : "text-secondary-text";

  return (
    <Card className="border-input-border shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold text-muted-text uppercase tracking-wider">{title}</CardTitle>
            <div className="text-2xl font-bold text-foreground mt-1">{value}</div>
            {change && (
              <CardDescription className={`flex items-center gap-1 mt-2 ${changeColor} text-xs font-medium`}>
                {change}
              </CardDescription>
            )}
          </div>
          {icon && (
            <div className={`w-10 h-10 rounded-lg ${iconBg} flex items-center justify-center ${iconText}`}>
              {icon}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}


