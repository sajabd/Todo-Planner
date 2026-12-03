import React from "react";
import { ClipboardList } from "lucide-react";
import { fmtNum, getTranslations } from "../../utils/i18n";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../common/EmptyOrErrorState";
import { useBulkPlanSelection } from "../../hooks";
import BulkDeleteToolbar from "../tasks/BulkDeleteToolbar";
import PlanCard from "./PlanCard";

export default function PlanCollection({
  plans = [],
  loading,
  error,
  onRetry,
  onAdd,
  onEdit,
  onDelete,
  onToggle,
  onAttachments,
  onOpen,
  onNotice,
  scopeKey,
  emptyTitle,
  emptyText,
  lang = "fa",
}) {
  const t = getTranslations(lang);

  const {
    selectedCount,
    allSelected,
    bulkDeleting,
    isSelected,
    toggleItem,
    toggleAll,
    clearSelection,
    deleteSelected,
  } = useBulkPlanSelection(plans, {
    scopeKey,
    onRefresh: onRetry,
    setNotice: onNotice,
    lang,
  });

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
      <BulkDeleteToolbar
        selectedCount={selectedCount}
        selectedCountText={t.selectedPlansCount(
          fmtNum(selectedCount, lang)
        )}
        allSelected={allSelected}
        bulkDeleting={bulkDeleting}
        onToggleAll={toggleAll}
        onDeleteSelected={deleteSelected}
        onClear={clearSelection}
        lang={lang}
      />

      {plans.map((plan) => (
        <PlanCard
          key={plan.id}
          plan={plan}
          selectable
          selected={isSelected(plan.id)}
          onSelectToggle={toggleItem}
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
