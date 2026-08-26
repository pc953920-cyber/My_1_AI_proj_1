import React, { useState, useEffect, useCallback } from "react";
import { Lock, KeyRound, ShieldCheck, ArrowRight, Delete, RotateCcw } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface PinLockScreenProps {
  isPinSet: boolean;
  onUnlock: (pin: string) => Promise<boolean>;
  onSetupPin: (pin: string) => Promise<boolean>;
}

export const PinLockScreen: React.FC<PinLockScreenProps> = ({
  isPinSet,
  onUnlock,
  onSetupPin,
}) => {
  const [pin, setPin] = useState<string>("");
  const [confirmPin, setConfirmPin] = useState<string>("");
  const [step, setStep] = useState<"enter" | "setup_initial" | "setup_confirm">("enter");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [shake, setShake] = useState<boolean>(false);

  useEffect(() => {
    if (!isPinSet) {
      setStep("setup_initial");
    } else {
      setStep("enter");
    }
    setPin("");
    setConfirmPin("");
    setErrorMsg(null);
  }, [isPinSet]);

  const triggerShake = (msg: string) => {
    setErrorMsg(msg);
    setShake(true);
    setTimeout(() => setShake(false), 500);
    setPin("");
    if (step === "setup_confirm") {
      // return to initial step on mismatch
      setTimeout(() => {
        setStep("setup_initial");
        setConfirmPin("");
      }, 700);
    }
  };

  const handleDigit = useCallback(
    async (digit: string) => {
      if (loading || pin.length >= 4) return;
      setErrorMsg(null);

      const nextPin = pin + digit;
      setPin(nextPin);

      if (nextPin.length === 4) {
        if (step === "enter") {
          setLoading(true);
          try {
            const success = await onUnlock(nextPin);
            if (!success) {
              triggerShake("Incorrect PIN. Please try again.");
            }
          } catch (err: any) {
            triggerShake(err.message || "Failed to verify PIN");
          } finally {
            setLoading(false);
          }
        } else if (step === "setup_initial") {
          setConfirmPin(nextPin);
          setPin("");
          setStep("setup_confirm");
        } else if (step === "setup_confirm") {
          if (nextPin === confirmPin) {
            setLoading(true);
            try {
              const success = await onSetupPin(nextPin);
              if (!success) {
                triggerShake("Failed to save PIN. Try again.");
              }
            } catch (err: any) {
              triggerShake(err.message || "Error saving PIN");
            } finally {
              setLoading(false);
            }
          } else {
            triggerShake("PINs did not match. Let's try again.");
          }
        }
      }
    },
    [pin, step, confirmPin, loading, onUnlock, onSetupPin]
  );

  const handleBackspace = () => {
    if (loading || pin.length === 0) return;
    setPin((prev) => prev.slice(0, -1));
    setErrorMsg(null);
  };

  const handleClear = () => {
    if (loading) return;
    setPin("");
    setErrorMsg(null);
  };

  // Listen to physical keyboard typing
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= "0" && e.key <= "9") {
        handleDigit(e.key);
      } else if (e.key === "Backspace") {
        handleBackspace();
      } else if (e.key === "Escape") {
        handleClear();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleDigit]);

  const getTitle = () => {
    if (step === "setup_initial") return "Set Your 4-Digit Security PIN";
    if (step === "setup_confirm") return "Confirm Your 4-Digit PIN";
    return "Enter Your Security PIN";
  };

  const getSubtitle = () => {
    if (step === "setup_initial") return "Create a private passcode to secure your time tracking dataset.";
    if (step === "setup_confirm") return "Re-enter the same 4 digits to confirm passcode.";
    return "Protected personal dataset. Enter your 4-digit PIN to access.";
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 text-slate-100 selection:bg-indigo-500 selection:text-white">
      {/* Background ambient glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 left-1/3 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="relative z-10 w-full max-w-sm flex flex-col items-center"
      >
        {/* Brand Icon */}
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 mb-6 ring-1 ring-white/20">
          {step === "enter" ? (
            <Lock className="w-7 h-7 text-white" />
          ) : (
            <KeyRound className="w-7 h-7 text-white" />
          )}
        </div>

        {/* Title and Subtitle */}
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-center text-white mb-2">
          {getTitle()}
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 text-center max-w-xs mb-8 leading-relaxed">
          {getSubtitle()}
        </p>

        {/* PIN Indicators */}
        <motion.div
          animate={shake ? { x: [-12, 12, -8, 8, -4, 4, 0] } : {}}
          transition={{ duration: 0.4 }}
          className="flex items-center justify-center gap-4 mb-6"
        >
          {[0, 1, 2, 3].map((index) => {
            const isFilled = pin.length > index;
            return (
              <div
                key={index}
                className={`w-4 h-4 rounded-full transition-all duration-200 ${
                  isFilled
                    ? "bg-indigo-400 scale-110 shadow-md shadow-indigo-400/40 ring-4 ring-indigo-500/20"
                    : "bg-slate-800 border border-slate-700"
                }`}
              />
            );
          })}
        </motion.div>

        {/* Error message */}
        <div className="h-6 mb-4 flex items-center justify-center">
          <AnimatePresence>
            {errorMsg && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-xs font-medium text-rose-400 bg-rose-950/60 border border-rose-800/60 px-3 py-1 rounded-full text-center"
              >
                {errorMsg}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-3 w-full max-w-[280px]">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <button
              key={num}
              id={`keypad-${num}`}
              type="button"
              disabled={loading}
              onClick={() => handleDigit(num.toString())}
              className="h-14 rounded-2xl bg-slate-900/80 hover:bg-slate-800 active:bg-indigo-600/40 border border-slate-800/80 text-xl font-medium text-white shadow-sm transition-all duration-150 flex items-center justify-center active:scale-95 disabled:opacity-50"
            >
              {num}
            </button>
          ))}

          {/* Clear Button */}
          <button
            type="button"
            id="keypad-clear"
            disabled={loading || pin.length === 0}
            onClick={handleClear}
            className="h-14 rounded-2xl bg-slate-900/40 hover:bg-slate-800/60 active:bg-slate-800 border border-slate-800/50 text-xs font-medium text-slate-400 hover:text-slate-200 transition-all duration-150 flex items-center justify-center active:scale-95 disabled:opacity-30"
          >
            Clear
          </button>

          {/* Zero Button */}
          <button
            type="button"
            id="keypad-0"
            disabled={loading}
            onClick={() => handleDigit("0")}
            className="h-14 rounded-2xl bg-slate-900/80 hover:bg-slate-800 active:bg-indigo-600/40 border border-slate-800/80 text-xl font-medium text-white shadow-sm transition-all duration-150 flex items-center justify-center active:scale-95 disabled:opacity-50"
          >
            0
          </button>

          {/* Backspace Button */}
          <button
            type="button"
            id="keypad-backspace"
            disabled={loading || pin.length === 0}
            onClick={handleBackspace}
            className="h-14 rounded-2xl bg-slate-900/40 hover:bg-slate-800/60 active:bg-slate-800 border border-slate-800/50 text-slate-400 hover:text-slate-200 transition-all duration-150 flex items-center justify-center active:scale-95 disabled:opacity-30"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        {/* Helper Footer */}
        <div className="mt-8 text-center">
          <p className="text-xs text-slate-500 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            End-to-end local persistence with hashed PIN protection
          </p>
        </div>
      </motion.div>
    </div>
  );
};
