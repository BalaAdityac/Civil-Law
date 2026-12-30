"use client";

import { Plus, Trash2 } from "lucide-react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import type { TimelineEventType } from "@/lib/types";

export interface TimelineEventFormItem {
  eventType: TimelineEventType;
  eventDate: string;
  isDateUncertain: boolean;
  description: string;
}

export interface TimelineFormState {
  events: TimelineEventFormItem[];
  commercialSuitCheck: boolean;
  urgentInterimReliefSought: boolean;
}

const EVENT_TYPE_LABELS: Array<{ value: TimelineEventType; label: string }> = [
  { value: "cause_of_action", label: "Cause of action / breach date" },
  { value: "discovery", label: "Date of discovery" },
  { value: "written_acknowledgment", label: "Written acknowledgment of debt/right" },
  { value: "part_payment", label: "Part payment made" },
  { value: "notice_sent", label: "Legal notice sent" },
  { value: "next_hearing", label: "Next court hearing date" },
  { value: "court_closure", label: "Court closure affecting filing" },
  { value: "disability", label: "Legal disability indicator" },
  { value: "fraud_or_mistake", label: "Fraud or mistake indicator" },
  { value: "other", label: "Other relevant event" },
];

interface Props {
  data: TimelineFormState;
  onChange: (next: TimelineFormState) => void;
  errors: Record<string, string>;
}

export default function DisputeTimelineStep({ data, onChange, errors }: Props) {
  const addEvent = () => {
    onChange({
      ...data,
      events: [
        ...data.events,
        { eventType: "notice_sent", eventDate: "", isDateUncertain: false, description: "" },
      ],
    });
  };

  const updateEvent = (index: number, patch: Partial<TimelineEventFormItem>) => {
    const next = data.events.map((ev, idx) => (idx === index ? { ...ev, ...patch } : ev));
    onChange({ ...data, events: next });
  };

  const removeEvent = (index: number) => {
    onChange({ ...data, events: data.events.filter((_, idx) => idx !== index) });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-serif text-2xl text-chalk">Dispute timeline</h2>
          <p className="mt-1 text-sm text-stone">
            Record key dates for limitation review. Any missing or uncertain date automatically flags the matter for manual advocate review rather than low priority.
          </p>
        </div>
        <Button variant="secondary" onClick={addEvent} className="shrink-0 px-3 py-2 text-xs">
          <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
          Add event
        </Button>
      </div>

      {errors.events && <p className="text-sm text-chalk">{errors.events}</p>}

      <div className="space-y-4">
        {data.events.map((ev, idx) => (
          <div key={idx} className="space-y-4 border border-hairline bg-ink p-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label className="block">
                  <span className="mb-1 block text-xs text-stone">Event type</span>
                  <Select
                    value={ev.eventType}
                    onChange={(e) =>
                      updateEvent(idx, { eventType: e.target.value as TimelineEventType })
                    }
                  >
                    {EVENT_TYPE_LABELS.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </Select>
                </label>
              </div>

              <div className="sm:col-span-4">
                <label className="block">
                  <span className="mb-1 block text-xs text-stone">Date</span>
                  <Input
                    type="date"
                    value={ev.eventDate}
                    disabled={ev.isDateUncertain}
                    onChange={(e) => updateEvent(idx, { eventDate: e.target.value })}
                  />
                </label>
              </div>

              <div className="flex items-end justify-between gap-2 sm:col-span-3">
                <label className="flex items-center gap-2 pb-3 text-xs text-chalk">
                  <input
                    type="checkbox"
                    checked={ev.isDateUncertain}
                    onChange={(e) =>
                      updateEvent(idx, {
                        isDateUncertain: e.target.checked,
                        eventDate: e.target.checked ? "" : ev.eventDate,
                      })
                    }
                    className="h-4 w-4 accent-white"
                  />
                  Date uncertain
                </label>
                {data.events.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeEvent(idx)}
                    aria-label="Remove timeline event"
                    className="mb-2 p-1.5 text-stone hover:text-chalk"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                )}
              </div>
            </div>

            <label className="block">
              <span className="mb-1 block text-xs text-stone">Description *</span>
              <Input
                value={ev.description}
                onChange={(e) => updateEvent(idx, { description: e.target.value })}
                placeholder="Briefly describe what occurred on this date"
              />
            </label>
          </div>
        ))}
      </div>

      <div className="space-y-3 border-t border-hairline pt-6">
        <p className="text-sm font-medium text-chalk">
          Commercial Courts Act, 2015 (Section 12A) screening
        </p>
        <label className="flex items-start gap-3 text-sm text-chalk">
          <input
            type="checkbox"
            checked={data.commercialSuitCheck}
            onChange={(e) => onChange({ ...data, commercialSuitCheck: e.target.checked })}
            className="mt-1 h-4 w-4 accent-white"
          />
          <span>
            This dispute arises from a commercial transaction (pre-institution mediation screening may apply).
          </span>
        </label>
        <label className="flex items-start gap-3 text-sm text-chalk">
          <input
            type="checkbox"
            checked={data.urgentInterimReliefSought}
            onChange={(e) =>
              onChange({ ...data, urgentInterimReliefSought: e.target.checked })
            }
            className="mt-1 h-4 w-4 accent-white"
          />
          <span>
            Urgent interim relief (such as an immediate injunction) may be sought.
          </span>
        </label>
      </div>
    </div>
  );
}