"use client";

import { createContext, useContext, useState, ReactNode } from "react";

export interface ActionButtonConfig {
  label: string;
  icon?: ReactNode;
  onClick: () => void;
}

const ActionButtonContext = createContext<{
  actionButton: ActionButtonConfig | undefined;
  setActionButton: (button: ActionButtonConfig | undefined) => void;
} | undefined>(undefined);

export function ActionButtonProvider({ children }: { children: ReactNode }) {
  const [actionButton, setActionButton] = useState<ActionButtonConfig | undefined>(undefined);

  return (
    <ActionButtonContext.Provider value={{ actionButton, setActionButton }}>
      {children}
    </ActionButtonContext.Provider>
  );
}

export function useActionButton() {
  const context = useContext(ActionButtonContext);
  if (!context) {
    throw new Error("useActionButton must be used within ActionButtonProvider");
  }
  return context;
}
