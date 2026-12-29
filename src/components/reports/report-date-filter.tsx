"use client";

import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DATE_RANGE_PRESETS,
  type DateRangePreset,
} from "@/lib/report-analytics";

export interface ReportDateFilterProps {
  preset: DateRangePreset;
  customStart: string;
  customEnd: string;
  onPresetChange: (preset: DateRangePreset) => void;
  onCustomStartChange: (value: string) => void;
  onCustomEndChange: (value: string) => void;
  onApplyCustom: () => void;
}

export function ReportDateFilter({
  preset,
  customStart,
  customEnd,
  onPresetChange,
  onCustomStartChange,
  onCustomEndChange,
  onApplyCustom,
}: ReportDateFilterProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <label
          htmlFor="report-date-preset"
          className="flex items-center gap-1.5 text-sm font-medium text-secondary-text"
        >
          <SlidersHorizontal className="h-4 w-4 text-accent-gold" />
          Period
        </label>
        <Select value={preset} onValueChange={(value) => onPresetChange(value as DateRangePreset)}>
          <SelectTrigger id="report-date-preset" className="h-9 w-[170px]">
            <SelectValue placeholder="Select period" />
          </SelectTrigger>
          <SelectContent>
            {DATE_RANGE_PRESETS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {preset === "custom" && (
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-xs font-medium text-secondary-text">
            From
            <Input
              type="date"
              value={customStart}
              max={customEnd || undefined}
              onChange={(event) => onCustomStartChange(event.target.value)}
              className="h-9 w-[150px]"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-secondary-text">
            To
            <Input
              type="date"
              value={customEnd}
              min={customStart || undefined}
              onChange={(event) => onCustomEndChange(event.target.value)}
              className="h-9 w-[150px]"
            />
          </label>
          <Button type="button" variant="navy" size="sm" onClick={onApplyCustom}>
            Apply range
          </Button>
        </div>
      )}
    </div>
  );
}


