import { useCallback, useMemo, useRef, useState } from "react";
import {
  blockUser,
  reportContent,
  reportUser,
  unblockUser,
  type ReportReason,
  type ReportTargetType,
} from "services/usersApi";
import { getErrorMessage } from "utils/common/getErrorMessage";

export type SafetyModalStep = "actions" | "report" | "block" | "status";
type ForumReportSubject = "post" | "comment" | "reply";

export type SafetyActionsModalProps = {
  visible: boolean;
  step: SafetyModalStep;
  username?: string | null;
  canBlock: boolean;
  isBlocked: boolean;
  pending: boolean;
  reportSubject?: ForumReportSubject;
  reportError: string | null;
  statusTitle: string;
  statusMessage: string;
  onClose: () => void;
  onBack: () => void;
  onChooseReport: () => void;
  onChooseBlock: () => void;
  onSubmitReport: (reason: ReportReason, details?: string) => Promise<void>;
  onConfirmBlock: () => Promise<void>;
};

export function useSafetyActions(options: {
  userId: string | number | null | undefined;
  username?: string | null;
  targetType: ReportTargetType;
  targetId: string | number;
  reportSubject?: ForumReportSubject;
  onBlocked?: () => void;
  onBlockChanged?: () => void | Promise<void>;
  isBlocked?: boolean;
}) {
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const [step, setStep] = useState<SafetyModalStep>("actions");
  const [visible, setVisible] = useState(false);
  const [status, setStatus] = useState({ title: "", message: "" });
  const [reportError, setReportError] = useState<string | null>(null);

  const close = useCallback(() => {
    if (!pendingRef.current) setVisible(false);
  }, []);

  const open = useCallback(() => {
    if (pendingRef.current) return;
    setReportError(null);
    setStep("actions");
    setVisible(true);
  }, []);

  const back = useCallback(() => {
    if (pendingRef.current) return;
    setReportError(null);
    setStep("actions");
  }, []);

  const showStatus = useCallback((title: string, message: string) => {
    setStatus({ title, message });
    setStep("status");
  }, []);

  const submitReport = useCallback(
    async (reason: ReportReason, details?: string) => {
      if (pendingRef.current) return;
      pendingRef.current = true;
      setPending(true);
      setReportError(null);
      try {
        if (options.targetType === "user") {
          await reportUser(options.targetId, reason);
        } else {
          await reportContent(
            options.targetType,
            options.targetId,
            reason,
            details,
          );
        }
        showStatus(
          "Report received",
          options.reportSubject
            ? "Your report was sent for review."
            : "Thanks for helping keep Tempo safe.",
        );
      } catch (error) {
        if (options.reportSubject) {
          setReportError(
            getErrorMessage(
              error,
              "Could not submit the report. Please try again.",
            ),
          );
        } else {
          showStatus("Could not submit report", "Please try again later.");
        }
      } finally {
        pendingRef.current = false;
        setPending(false);
      }
    },
    [options.reportSubject, options.targetId, options.targetType, showStatus],
  );

  const confirmBlock = useCallback(async () => {
    if (!options.userId || pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    try {
      if (options.isBlocked) await unblockUser(options.userId);
      else await blockUser(options.userId);
      setVisible(false);
      if (!options.isBlocked) options.onBlocked?.();
      await options.onBlockChanged?.();
    } catch {
      showStatus("Could not block account", "Please try again later.");
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }, [options, showStatus]);

  const modalProps = useMemo<SafetyActionsModalProps>(
    () => ({
      visible,
      step,
      username: options.username,
      canBlock: Boolean(options.userId),
      isBlocked: options.isBlocked === true,
      pending,
      reportSubject: options.reportSubject,
      reportError,
      statusTitle: status.title,
      statusMessage: status.message,
      onClose: close,
      onBack: back,
      onChooseReport: () => setStep("report"),
      onChooseBlock: () => setStep("block"),
      onSubmitReport: submitReport,
      onConfirmBlock: confirmBlock,
    }),
    [
      back,
      close,
      confirmBlock,
      options.isBlocked,
      options.reportSubject,
      options.userId,
      options.username,
      pending,
      reportError,
      status,
      step,
      submitReport,
      visible,
    ],
  );

  return { open, pending, modalProps };
}
