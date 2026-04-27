/**
 * API Error Handler Utility
 * Provides consistent error handling across all API calls
 * Categorizes errors and provides meaningful messages to users
 */

export interface ApiError {
  type: 'network' | 'validation' | 'authentication' | 'authorization' | 'not_found' | 'server' | 'payment' | 'unknown';
  message: string;
  statusCode?: number;
  validationErrors?: Record<string, string>;
  details?: unknown;
}

/**
 * Parse error response from API
 */
export async function parseApiError(response: Response): Promise<ApiError> {
  const statusCode = response.status;

  // Determine error type based on status code
  if (statusCode === 0 || !response.ok) {
    // Network error
    if (statusCode === 0 || statusCode === 408 || statusCode === 504) {
      return {
        type: 'network',
        message: 'Network error. Check your connection and try again.',
        statusCode,
      };
    }

    // Authentication error
    if (statusCode === 401) {
      return {
        type: 'authentication',
        message: 'Session expired. Please login again.',
        statusCode,
      };
    }

    // Authorization error
    if (statusCode === 403) {
      return {
        type: 'authorization',
        message: 'You do not have permission to access this resource.',
        statusCode,
      };
    }

    // Not found
    if (statusCode === 404) {
      return {
        type: 'not_found',
        message: 'Resource not found.',
        statusCode,
      };
    }

    // Validation error
    if (statusCode === 400) {
      try {
        const data = await response.json();
        const validationErrors = data.validationErrors || {};
        const firstError =
          Object.values(validationErrors)[0] || data.message || 'Validation failed. Please check your input.';
        return {
          type: 'validation',
          message: String(firstError),
          statusCode,
          validationErrors,
        };
      } catch {
        return {
          type: 'validation',
          message: 'Invalid input. Please check your data.',
          statusCode,
        };
      }
    }

    // Payment error
    if (statusCode === 402) {
      return {
        type: 'payment',
        message: 'Payment failed. Please try again or use a different payment method.',
        statusCode,
      };
    }

    // Server error
    if (statusCode >= 500) {
      try {
        const data = await response.json();
        return {
          type: 'server',
          message: data.message || 'Server error. Please try again later.',
          statusCode,
          details: data,
        };
      } catch {
        return {
          type: 'server',
          message: 'Server error. Please try again later.',
          statusCode,
        };
      }
    }

    // Other errors
    try {
      const data = await response.json();
      return {
        type: 'unknown',
        message: data.message || `Error: ${statusCode}`,
        statusCode,
      };
    } catch {
      return {
        type: 'unknown',
        message: `An error occurred. (Status: ${statusCode})`,
        statusCode,
      };
    }
  }

  return {
    type: 'unknown',
    message: 'An unexpected error occurred.',
  };
}

/**
 * Get user-friendly error message based on error type
 */
export function getErrorMessage(error: ApiError): string {
  switch (error.type) {
    case 'network':
      return error.message || 'Network connection error. Please check your internet connection.';
    case 'validation':
      return error.message || 'Please check your input and try again.';
    case 'authentication':
      return error.message || 'Your session has expired. Please login again.';
    case 'authorization':
      return error.message || 'You do not have permission to perform this action.';
    case 'not_found':
      return error.message || 'The requested resource was not found.';
    case 'payment':
      return error.message || 'Payment processing failed. Please try again.';
    case 'server':
      return error.message || 'Server error. Our team has been notified. Please try again later.';
    default:
      return error.message || 'An unexpected error occurred. Please try again.';
  }
}

/**
 * Log error for debugging (can be sent to monitoring service)
 */
export function logError(error: ApiError, context?: string): void {
  const errorLog = {
    timestamp: new Date().toISOString(),
    type: error.type,
    message: error.message,
    statusCode: error.statusCode,
    context: context || 'Unknown',
    validationErrors: error.validationErrors,
  };

  // Log to console in development
  if (import.meta.env.DEV) {
    console.error('[API Error]', errorLog);
  }

  // Send to monitoring service in production
  if (import.meta.env.PROD) {
    // Example: sendToMonitoringService(errorLog);
    console.error('[API Error - Production]', errorLog);
  }
}

/**
 * Check if error is retriable
 */
export function isRetriableError(error: ApiError): boolean {
  return (
    error.type === 'network' || 
    error.type === 'server' || 
    (error.statusCode !== undefined && [408, 429, 500, 502, 503, 504].includes(error.statusCode))
  );
}

/**
 * Enhanced fetch with error handling
 */
export async function fetchWithErrorHandling<T>(
  url: string,
  options: RequestInit = {},
  context: string = 'API Call'
): Promise<T> {
  try {
    const response = await fetch(url, options);

    if (!response.ok) {
      const error = await parseApiError(response);
      logError(error, context);
      throw error;
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof Error && 'type' in err) {
      throw err; // Re-throw API errors
    }

    const networkError: ApiError = {
      type: 'network',
      message: 'Network request failed. Please check your connection.',
      details: err,
    };
    logError(networkError, context);
    throw networkError;
  }
}
