import React from "react";
import { ClipboardList } from "lucide-react";
import { getTranslations } from "../../utils/i18n";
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
  onOpen,
  emptyTitle,
  emptyText,
  lang = "fa",
}) {
  const t = getTranslations(lang);

  if (loading) return <LoadingState text={t.gatheringPlans} lang={lang} />;
  if (error) {
    return (
      <ErrorState
        title={t.loadPlansError}
        error={error}
        onRetry={onRetry}
        lang={lang}
      />
    );
  }
  if (!plans.length) {
    return (
      <EmptyState
        icon={ClipboardList}
        title={emptyTitle || t.nothingPlannedTitle}
        text={emptyText || t.nothingPlannedText}
        actionLabel={t.addPlan}
        onAction={onAdd}
        lang={lang}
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
          onOpen={onOpen}
          lang={lang}
        />
      ))}
    </div>
  );
}
