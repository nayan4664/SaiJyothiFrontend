import { useCallback } from 'react';
import { toast } from 'sonner';
import type { ApiError } from './error-handler';
import { getErrorMessage, logError } from './error-handler';

/**
 * Hook for showing error toasts with consistent styling
 * Handles different error types with appropriate messaging
 */
export function useErrorToast() {
  const showError = useCallback((error: ApiError | string | Error, context?: string) => {
    let errorObj: ApiError | null = null;
    let message = '';

    if (typeof error === 'string') {
      // Simple string error
      message = error;
      errorObj = {
        type: 'unknown',
        message: error,
      };
    } else if (error instanceof Error && 'type' in error) {
      // ApiError object
      errorObj = error as ApiError;
      message = getErrorMessage(errorObj);
    } else if (error instanceof Error) {
      // Regular error object
      message = error.message || 'An unexpected error occurred';
      errorObj = {
        type: 'unknown',
        message,
      };
    }

    // Log for debugging
    if (errorObj) {
      logError(errorObj, context);
    }

    // Show toast
    if (message) {
      try {
        const live = document.getElementById('global-live-announcer');
        if (live) {
          // update ARIA live region for screen readers
          live.textContent = message;
        }
      } catch (_) {
        // ignore DOM errors in non-browser environments
      }
      toast.error(message, {
        duration: 5000,
        position: 'top-right',
        description: errorObj?.type === 'validation' ? 'Please check your input' : undefined,
      });
    }
  }, []);

  const showSuccess = useCallback((message: string, description?: string) => {
    try {
      const live = document.getElementById('global-live-announcer');
      if (live) live.textContent = message;
    } catch (_) {}
    toast.success(message, {
      duration: 3000,
      position: 'top-right',
      description,
    });
  }, []);

  const showInfo = useCallback((message: string, description?: string) => {
    try {
      const live = document.getElementById('global-live-announcer');
      if (live) live.textContent = message;
    } catch (_) {}
    toast.info(message, {
      duration: 3000,
      position: 'top-right',
      description,
    });
  }, []);

  const showWarning = useCallback((message: string, description?: string) => {
    try {
      const live = document.getElementById('global-live-announcer');
      if (live) live.textContent = message;
    } catch (_) {}
    toast.warning(message, {
      duration: 4000,
      position: 'top-right',
      description,
    });
  }, []);

  return {
    showError,
    showSuccess,
    showInfo,
    showWarning,
  };
}

/**
 * Hook for loading toast
 * Useful for async operations
 */
export function useLoadingToast() {
  const showLoading = useCallback((message: string) => {
    return toast.loading(message, {
      position: 'top-right',
    });
  }, []);

  const updateLoading = useCallback((toastId: string | number, message: string) => {
    toast.loading(message, {
      id: toastId,
    });
  }, []);

  const dismissLoading = useCallback((toastId: string | number) => {
    toast.dismiss(toastId);
  }, []);

  const successLoading = useCallback((toastId: string | number, message: string, description?: string) => {
    toast.success(message, {
      id: toastId,
      description,
    });
  }, []);

  const errorLoading = useCallback((toastId: string | number, message: string, description?: string) => {
    toast.error(message, {
      id: toastId,
      description,
    });
  }, []);

  return {
    showLoading,
    updateLoading,
    dismissLoading,
    successLoading,
    errorLoading,
  };
}
