import React, { useState, useEffect, useRef } from 'react';
import { Lock, Unlock, Delete } from 'lucide-react';

interface LockScreenProps {
  onUnlock?: () => void;
  onClose: () => void;
  onSetPasscode?: (passcode: string) => void;
  correctPasscode?: string;
  mode?: 'enter' | 'setup';
}

export const LockScreen: React.FC<LockScreenProps> = ({
  onUnlock,
  onClose,
  onSetPasscode,
  correctPasscode = '1234',
  mode = 'enter',
}) => {
  const [passcode, setPasscode] = useState<string>('');
  const [error, setError] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleKeyPress = (num: string) => {
    if (passcode.length < 4 && !isSuccess) {
      setError(false);
      const newPasscode = passcode + num;
      setPasscode(newPasscode);
      inputRef.current?.focus();
    }
  };

  const handleDelete = () => {
    if (passcode.length > 0 && !isSuccess) {
      setError(false);
      setPasscode(passcode.slice(0, -1));
      inputRef.current?.focus();
    }
  };

  useEffect(() => {
    if (passcode.length === 4) {
      if (mode === 'enter') {
        if (passcode === correctPasscode) {
          setIsSuccess(true);
          setTimeout(() => {
            if (onUnlock) onUnlock();
          }, 220);
        } else {
          setError(true);
          setTimeout(() => {
            setPasscode('');
            inputRef.current?.focus();
          }, 450);
        }
      } else if (mode === 'setup') {
        setIsSuccess(true);
        setTimeout(() => {
          if (onSetPasscode) onSetPasscode(passcode);
        }, 220);
      }
    }
  }, [passcode, correctPasscode, mode, onUnlock, onSetPasscode]);

  useEffect(() => {
    inputRef.current?.focus();

    if (document.activeElement instanceof HTMLElement && document.activeElement !== inputRef.current) {
      document.activeElement.blur();
    }

    const handleGlobalClick = () => {
      inputRef.current?.focus();
    };

    document.addEventListener('click', handleGlobalClick);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('click', handleGlobalClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-[#101112]/95 flex flex-col items-center justify-center p-6 text-[#E8E5DE] select-none">
      <input
        ref={inputRef}
        type="text"
        pattern="[0-9]*"
        inputMode="numeric"
        maxLength={4}
        value={passcode}
        onChange={(e) => {
          if (isSuccess) return;
          const val = e.target.value.replace(/[^0-9]/g, '');
          if (val.length <= 4) {
            setError(false);
            setPasscode(val);
          }
        }}
        className="absolute w-0 h-0 opacity-0 pointer-events-none"
        autoFocus
      />

      <div className="w-full max-w-sm bg-[#1C1E20] border border-[#2B2E31] p-8 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 px-3 py-1.5 border border-[#2B2E31] text-xs font-medium text-[#A3A3A3] hover:text-[#E8E5DE] hover:border-[#C5A46D] transition-colors cursor-pointer uppercase tracking-wider"
        >
          Cancel
        </button>

        {/* Lock Header */}
        <div className="flex flex-col items-center mb-8 text-center pt-4">
          <div className={`w-12 h-12 border flex items-center justify-center mb-4 transition-colors ${
            isSuccess
              ? 'border-[#C5A46D] bg-[#C5A46D]/15 text-[#C5A46D]'
              : error
                ? 'border-[#E8E5DE] bg-[#101112] text-[#E8E5DE]'
                : 'border-[#2B2E31] bg-[#101112] text-[#C5A46D]'
          }`}>
            {isSuccess ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
          </div>
          <h2 className="text-lg font-semibold tracking-tight text-[#E8E5DE] mb-1">
            {mode === 'setup' ? 'Set Document Passcode' : 'Protected Document'}
          </h2>
          <p className="text-xs text-[#A3A3A3]">
            {mode === 'setup'
              ? 'Enter a 4-digit code to lock this document'
              : error
                ? 'Incorrect passcode. Please try again.'
                : 'Enter your 4-digit passcode to unlock'}
          </p>
        </div>

        {/* Square Pin Indicators */}
        <div className={`flex gap-4 mb-8 items-center justify-center ${error ? 'animate-shake' : ''}`}>
          {[0, 1, 2, 3].map((index) => (
            <div
              key={index}
              className={`w-4 h-4 border transition-colors ${
                index < passcode.length
                  ? 'bg-[#C5A46D] border-[#C5A46D]'
                  : error
                    ? 'border-[#E8E5DE]/60 bg-[#101112]'
                    : 'border-[#3A3E42] bg-[#101112]'
              }`}
            />
          ))}
        </div>

        {/* Sharp Rectangular Keypad */}
        <div className="grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => handleKeyPress(num)}
              disabled={isSuccess}
              className="h-12 bg-[#101112] hover:bg-[#232629] hover:border-[#C5A46D] active:bg-[#C5A46D] active:text-[#101112] text-sm font-mono font-semibold flex items-center justify-center border border-[#2B2E31] transition-colors cursor-pointer"
            >
              {num}
            </button>
          ))}
          <div className="h-12" />
          <button
            type="button"
            onClick={() => handleKeyPress('0')}
            disabled={isSuccess}
            className="h-12 bg-[#101112] hover:bg-[#232629] hover:border-[#C5A46D] active:bg-[#C5A46D] active:text-[#101112] text-sm font-mono font-semibold flex items-center justify-center border border-[#2B2E31] transition-colors cursor-pointer"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isSuccess}
            className="h-12 bg-[#101112] hover:bg-[#232629] hover:border-[#C5A46D] text-sm font-medium flex items-center justify-center border border-[#2B2E31] text-[#A3A3A3] hover:text-[#E8E5DE] transition-colors cursor-pointer"
            title="Backspace"
          >
            <Delete className="w-4 h-4" />
          </button>
        </div>
      </div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25%, 75% { transform: translateX(-6px); }
          50% { transform: translateX(6px); }
        }
        .animate-shake {
          animation: shake 0.25s ease-in-out;
        }
      `}</style>
    </div>
  );
};
