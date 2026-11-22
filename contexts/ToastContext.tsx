"use client";

import React, { createContext, useContext, useState, useCallback, useRef } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export type ToastType = "success" | "error" | "info";

export interface Toast {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastContextType {
  toast: (message: string, type?: ToastType) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const lastToastRef = useRef<{ message: string; timestamp: number } | null>(null);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, type: ToastType = "success") => {
      const now = Date.now();
      // Drop duplicate toasts triggered within 600ms (e.g., StrictMode, double-clicks)
      if (
        lastToastRef.current &&
        lastToastRef.current.message === message &&
        now - lastToastRef.current.timestamp < 600
      ) {
        return;
      }
      lastToastRef.current = { message, timestamp: now };

      const id = `${now}-${Math.random().toString(36).slice(2, 7)}`;
      // Schedule toast state update asynchronously to avoid conflicts with render cycles
      setTimeout(() => {
        setToasts((prev) => [...prev, { id, type, message }]);
      }, 0);

      setTimeout(() => {
        removeToast(id);
      }, 3500);
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ toast, removeToast }}>
      {children}
      {/* Toast container floating at bottom center */}
      <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-2.5 px-4 py-2.5 rounded-full shadow-2xl backdrop-blur-md text-sm font-medium border animate-in fade-in slide-in-from-bottom-2 duration-200 ${
              t.type === "success"
                ? "bg-[#181818]/95 border-[#1db954]/40 text-white"
                : t.type === "error"
                ? "bg-red-950/90 border-red-500/40 text-red-200"
                : "bg-[#282828]/95 border-white/20 text-white"
            }`}
          >
            {t.type === "success" && <CheckCircle2 className="w-4 h-4 text-[#1db954]" />}
            {t.type === "error" && <AlertCircle className="w-4 h-4 text-red-400" />}
            {t.type === "info" && <Info className="w-4 h-4 text-blue-400" />}
            <span>{t.message}</span>
            <button
              onClick={() => removeToast(t.id)}
              className="text-[#a0a0a0] hover:text-white ml-1 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}

