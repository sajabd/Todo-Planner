import React from "react";
import { ClipboardList } from "lucide-react";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../common/EmptyOrErrorState";
import PlanCard from "./PlanCard";

export default function PlanCollection({
  plans,
  loading,
  error,
  onRetry,
  onAdd,
  onEdit,
  onDelete,
  onToggle,
  onAttachments,
  emptyTitle = "Nothing planned here yet",
  emptyText = "Add a plan to turn an intention into a next step.",
}) {
  if (loading) return <LoadingState text="Gathering your plans…" />;
  if (error) {
    return (
      <ErrorState
        title="We couldn't load these plans"
        error={error}
        onRetry={onRetry}
      />
    );
  }
  if (!plans.length) {
    return (
      <EmptyState
        icon={ClipboardList}
        title={emptyTitle}
        text={emptyText}
        actionLabel="Add a plan"
        onAction={onAdd}
      />
    );
  }

  return (
    <div className="grid gap-2.5">
      {plans.map((plan) => (
        <PlanCard
          key={plan.id}
          plan={plan}
          onEdit={onEdit}
          onDelete={onDelete}
          onToggle={onToggle}
          onAttachments={onAttachments}
        />
      ))}
    </div>
  );
}
