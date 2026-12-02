import React from 'react';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 bg-white border border-dashed border-[#E5E7EB] rounded-lg">
      {icon && (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] text-[#6B7280]">
          {icon}
        </div>
      )}
      <h3 className="text-sm font-semibold text-[#111827]">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-[#6B7280]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
