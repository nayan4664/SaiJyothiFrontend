import { useCallback, useEffect, useState } from 'react';
import { useErrorToast } from './useErrorToast';
import type { ApiError } from './error-handler';
import { parseApiError, fetchWithErrorHandling } from './error-handler';

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || 'http://localhost:8080/api';

interface RazorpayPaymentInitiateResponse {
  orderId: number;
  razorpayOrderId: string;
  razorpayKeyId: string;
  amount: number;
  currency: string;
  customerEmail: string;
  customerName: string;
  orderNumber: string;
}

interface RazorpayPaymentVerifyRequest {
  orderId: number;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

interface PaymentResponse {
  success: boolean;
  message: string;
  paymentId: string;
  orderNumber: string;
  paymentStatus: string;
}

declare global {
  interface Window {
    Razorpay: any;
  }
}

/**
 * Hook for Razorpay payment integration
 * Handles payment initialization, checkout, and verification
 */
export function useRazorpayPayment(token: string) {
  const { showError, showSuccess, showInfo } = useErrorToast();
  const [isPaymentProcessing, setIsPaymentProcessing] = useState(false);

  // Load Razorpay script
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onerror = () => {
      showError('Failed to load Razorpay. Please try again.', 'Razorpay Setup');
    };
    document.head.appendChild(script);

    return () => {
      if (document.head.contains(script)) {
        document.head.removeChild(script);
      }
    };
  }, [showError]);

  /**
   * Get authorization headers with JWT token
   */
  const getAuthHeaders = useCallback((): HeadersInit => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }), [token]);

  /**
   * Initiate payment - create Razorpay order
   */
  const initiatePayment = useCallback(
    async (orderId: number) => {
      try {
        setIsPaymentProcessing(true);
        showInfo('Initializing payment...');

        const response = await fetch(`${API_BASE_URL}/payments/initiate`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            orderId,
          }),
        });

        if (!response.ok) {
          const error = await parseApiError(response);
          throw error;
        }

        const data = (await response.json()) as RazorpayPaymentInitiateResponse;
        return data;
      } catch (error) {
        showError(error as ApiError | Error, 'Payment Initialization');
        throw error;
      } finally {
        setIsPaymentProcessing(false);
      }
    },
    [getAuthHeaders, showError, showInfo]
  );

  const markPaymentFailure = useCallback(
    async (orderId: number) => {
      try {
        await fetchWithErrorHandling<void>(`${API_BASE_URL}/payments/failure`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ orderId }),
        }, 'payment-failure');
      } catch {
        // Failure marking should not block the UI.
      }
    },
    [getAuthHeaders]
  );

  /**
   * Verify payment signature with backend
   */
  const verifyPayment = useCallback(
    async (
      orderId: number,
      razorpayOrderId: string,
      razorpayPaymentId: string,
      razorpaySignature: string
    ) => {
      try {
        const response = await fetch(`${API_BASE_URL}/payments/verify`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            orderId,
            razorpayOrderId,
            razorpayPaymentId,
            razorpaySignature,
          } as RazorpayPaymentVerifyRequest),
        });

        if (!response.ok) {
          const error = await parseApiError(response);
          throw error;
        }

        const data = (await response.json()) as PaymentResponse;
        return data;
      } catch (error) {
        showError(error as ApiError | Error, 'Payment Verification');
        throw error;
      }
    },
    [getAuthHeaders, showError]
  );

  /**
   * Open Razorpay checkout modal
   */
  const openRazorpayCheckout = useCallback(
    async (
      paymentData: RazorpayPaymentInitiateResponse,
      onSuccess: (data: PaymentResponse) => void,
      onFailure?: () => void
    ) => {
      if (!window.Razorpay) {
        showError('Razorpay is not loaded. Please refresh and try again.', 'Payment Setup');
        onFailure?.();
        return;
      }

      try {
        const options = {
          key: paymentData.razorpayKeyId,
          amount: Math.round(paymentData.amount * 100), // Convert to paise
          currency: paymentData.currency,
          name: 'Sai Jyothi Publication',
          description: `Order ${paymentData.orderNumber}`,
          order_id: paymentData.razorpayOrderId,
          prefill: {
            name: paymentData.customerName,
            email: paymentData.customerEmail,
          },
          theme: {
            color: '#06B6D4', // Cyan color to match app theme
          },
          handler: async (response: any) => {
            try {
              // Payment successful on Razorpay side, now verify with backend
              const verifyResponse = await verifyPayment(
                paymentData.orderId,
                paymentData.razorpayOrderId,
                response.razorpay_payment_id,
                response.razorpay_signature
              );

              if (verifyResponse.success) {
                showSuccess(`Payment successful! Order ${paymentData.orderNumber} confirmed.`);
                onSuccess(verifyResponse);
              } else {
                throw new Error('Payment verification failed: ' + verifyResponse.message);
              }
            } catch (error) {
              await markPaymentFailure(paymentData.orderId);
              showError(error as ApiError | Error, 'Payment Finalization');
              onFailure?.();
            }
          },
          modal: {
            ondismiss: async () => {
              await markPaymentFailure(paymentData.orderId);
              showInfo('Payment cancelled');
              onFailure?.();
            },
          },
        };

        const razorpay = new window.Razorpay(options);
        razorpay.on('payment.failed', (response: any) => {
          void markPaymentFailure(paymentData.orderId);
          showError(
            `Payment failed: ${response.error.description || 'Unknown error'}`,
            'Payment Error'
          );
          onFailure?.();
        });

        razorpay.open();
      } catch (error) {
        showError(error as Error, 'Razorpay Checkout');
        onFailure?.();
      }
    },
    [markPaymentFailure, verifyPayment, showSuccess, showError, showInfo]
  );

  /**
   * Complete payment flow - initiate and open checkout
   */
  const processPayment = useCallback(
    async (
      orderId: number,
      _orderNumber: string,
      onSuccess: (data: PaymentResponse) => void,
      onFailure?: () => void
    ) => {
      try {
        setIsPaymentProcessing(true);
        const paymentData = await initiatePayment(orderId);
        await openRazorpayCheckout(paymentData, onSuccess, onFailure);
      } catch (error) {
        showError(error as ApiError | Error, 'Payment Processing');
        onFailure?.();
      } finally {
        setIsPaymentProcessing(false);
      }
    },
    [initiatePayment, openRazorpayCheckout, showError]
  );

  return {
    processPayment,
    initiatePayment,
    verifyPayment,
    openRazorpayCheckout,
    isPaymentProcessing,
  };
}
