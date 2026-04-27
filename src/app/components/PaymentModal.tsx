"use client";

import React from 'react';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from './ui/alert-dialog';

type Status = 'initializing' | 'processing' | 'success' | 'failure' | 'idle';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  status: Status;
  message?: string;
  orderNumber?: string;
  onRetry?: () => void;
  onBack?: () => void;
}

export const PaymentModal: React.FC<Props> = ({ open, onOpenChange, status, message, orderNumber, onRetry }) => {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {status === 'initializing' && 'Initializing payment'}
            {status === 'processing' && 'Processing payment'}
            {status === 'success' && 'Payment successful'}
            {status === 'failure' && 'Payment failed'}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {message || (
              status === 'initializing' ? 'Preparing payment...' : status === 'processing' ? 'Completing transaction...' : ''
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="mt-4">
          {status === 'initializing' || status === 'processing' ? (
            <div className="flex flex-col items-center gap-3">
              <div className="h-12 w-12 animate-spin rounded-full border-4 border-t-transparent border-blue-500" />
              <div className="text-sm text-gray-600">{message}</div>
              <div className="mt-3 text-sm text-gray-700 max-w-md text-center">
                If the payment modal does not open, ensure popup blockers are disabled and your network allows the Razorpay checkout script.
              </div>
              <div className="mt-3 w-full max-w-md">
                <div className="border rounded p-3 bg-gray-50">
                  <div className="text-sm font-medium text-gray-800">Payment interface</div>
                  <div className="mt-2 h-40 w-full rounded bg-white shadow-inner flex items-center justify-center text-gray-400">
                    {/* Placeholder where Razorpay modal/iframe will appear */}
                    <span>Razorpay checkout will appear here</span>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {status === 'success' ? (
            <div className="text-center">
              <p className="text-lg font-semibold">Your payment was successful.</p>
              {orderNumber ? <p className="mt-2 text-sm text-gray-600">Order: {orderNumber}</p> : null}
            </div>
          ) : null}

          {status === 'failure' ? (
            <div className="text-center">
              <p className="text-lg font-semibold text-red-600">Payment could not be completed.</p>
              <p className="mt-2 text-sm text-gray-600">{message}</p>
            </div>
          ) : null}
        </div>

        <AlertDialogFooter>
          {status === 'success' ? (
            <AlertDialogAction onClick={() => onOpenChange(false)}>Continue</AlertDialogAction>
          ) : status === 'failure' ? (
            <>
              <AlertDialogAction onClick={() => { onRetry?.(); }}>
                Retry
              </AlertDialogAction>
              <AlertDialogCancel onClick={() => onOpenChange(false)}>Close</AlertDialogCancel>
            </>
          ) : (
            <>
              {(status === 'initializing' || status === 'processing') && (
                <button
                  type="button"
                  onClick={() => {
                    if (typeof onBack === 'function') onBack();
                    else onOpenChange(false);
                  }}
                  className="mr-auto rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  Back to payment methods
                </button>
              )}
              <AlertDialogCancel onClick={() => onOpenChange(false)}>Cancel</AlertDialogCancel>
            </>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default PaymentModal;
