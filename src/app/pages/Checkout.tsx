import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router';
import { Building2, CreditCard, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { useLanguage } from '../contexts/LanguageContext';
import { orderApi, type CheckoutPayload } from '../lib/order-api';
import { useRazorpayPayment } from '../lib/useRazorpayPayment';
import PaymentModal from '../components/PaymentModal';
import { BookCoverImage } from '../components/BookCoverImage';

type CheckoutField = keyof CheckoutPayload;

const validators: Record<CheckoutField, (value: string) => string> = {
  fullName: (value) => {
    const normalized = value.trim();
    if (!normalized) return 'Full name is required.';
    if (!/^[A-Za-z][A-Za-z .'-]{1,254}$/.test(normalized)) return 'Enter a valid full name.';
    return '';
  },
  email: (value) => {
    const normalized = value.trim();
    if (!normalized) return 'Email is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return 'Enter a valid email address.';
    return '';
  },
  phone: (value) => {
    const normalized = value.trim();
    if (!normalized) return 'Phone number is required.';
    if (!/^(\+91[- ]?)?[6-9]\d{9}$/.test(normalized)) return 'Enter a valid 10-digit Indian phone number.';
    return '';
  },
  address: (value) => {
    const normalized = value.trim();
    if (!normalized) return 'Address is required.';
    if (normalized.length < 10) return 'Address must be at least 10 characters.';
    return '';
  },
  city: (value) => {
    const normalized = value.trim();
    if (!normalized) return 'City is required.';
    if (!/^[A-Za-z][A-Za-z .'-]{1,254}$/.test(normalized)) return 'Enter a valid city name.';
    return '';
  },
  state: (value) => {
    const normalized = value.trim();
    if (!normalized) return 'State is required.';
    if (!/^[A-Za-z][A-Za-z .'-]{1,254}$/.test(normalized)) return 'Enter a valid state name.';
    return '';
  },
  pincode: (value) => {
    const normalized = value.trim();
    if (!normalized) return 'PIN code is required.';
    if (!/^\d{6}$/.test(normalized)) return 'PIN code must be exactly 6 digits.';
    return '';
  },
  paymentMethod: (value) => (!value ? 'Payment method is required.' : ''),
};

export const Checkout: React.FC = () => {
  const { cart, cartTotal, clearCart, isCartReady } = useCart();
  const { user, authToken } = useAuth();
  const { language, t } = useLanguage();
  const navigate = useNavigate();
  const { processPayment, isPaymentProcessing } = useRazorpayPayment(authToken || '');

  const [formData, setFormData] = useState<CheckoutPayload>({
    fullName: user?.name || '',
    email: user?.email || '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    paymentMethod: 'cod',
  });
  const [errors, setErrors] = useState<Partial<Record<CheckoutField, string>>>({});
  const [touchedFields, setTouchedFields] = useState<Partial<Record<CheckoutField, boolean>>>({});
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const fieldRefs = useRef<Record<string, HTMLElement | null>>({});
  const [liveMessage, setLiveMessage] = useState('');
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentModalStatus, setPaymentModalStatus] = useState<'initializing' | 'processing' | 'success' | 'failure' | 'idle'>('idle');
  const [paymentModalMessage, setPaymentModalMessage] = useState<string | undefined>(undefined);
  const [paymentOrderNumber, setPaymentOrderNumber] = useState<string | undefined>(undefined);
  const [paymentOrderId, setPaymentOrderId] = useState<number | undefined>(undefined);

  const copy =
    language === 'hi'
      ? {
          checkout: 'चेकआउट',
          contact: 'संपर्क जानकारी',
          fullName: 'पूरा नाम',
          email: 'ईमेल',
          phone: 'फोन नंबर',
          shippingAddress: 'शिपिंग पता',
          address: 'पता',
          city: 'शहर',
          state: 'राज्य',
          pincode: 'पिन कोड',
          paymentMethod: 'भुगतान विधि',
          cashOnDelivery: 'कैश ऑन डिलीवरी',
          payOnReceive: 'ऑर्डर मिलने पर भुगतान करें',
          card: 'क्रेडिट/डेबिट कार्ड',
          cardDemo: 'सुरक्षित भुगतान (केवल डेमो)',
          upi: 'यूपीआई / नेट बैंकिंग',
          upiDemo: 'यूपीआई या इंटरनेट बैंकिंग से भुगतान करें (केवल डेमो)',
          orderSummary: 'ऑर्डर सारांश',
          subtotal: 'उप-योग',
          qty: 'मात्रा',
          placeOrder: 'ऑर्डर करें',
          terms: 'ऑर्डर करके आप हमारे नियम और शर्तों से सहमत होते हैं',
          loadingCart: 'आपका कार्ट लोड हो रहा है...',
          addressPlaceholder: 'सड़क का पता, अपार्टमेंट, आदि',
          processing: 'प्रोसेस हो रहा है...',
        }
      : {
          checkout: 'Checkout',
          contact: 'Contact Information',
          fullName: 'Full Name',
          email: 'Email',
          phone: 'Phone Number',
          shippingAddress: 'Shipping Address',
          address: 'Address',
          city: 'City',
          state: 'State',
          pincode: 'PIN Code',
          paymentMethod: 'Payment Method',
          cashOnDelivery: 'Cash on Delivery',
          payOnReceive: 'Pay when you receive the order',
          card: 'Credit/Debit Card',
          cardDemo: 'Secure payment (Demo only)',
          upi: 'UPI / Net Banking',
          upiDemo: 'Pay via UPI or Internet Banking (Demo only)',
          orderSummary: 'Order Summary',
          subtotal: 'Subtotal',
          qty: 'Qty',
          placeOrder: 'Place Order',
          terms: 'By placing your order, you agree to our Terms & Conditions',
          loadingCart: 'Loading your cart...',
          addressPlaceholder: 'Street address, apartment, suite, etc.',
          processing: 'Processing...',
        };

  const statusCopy =
    language === 'hi'
      ? {
          emptyCartToast: 'आपका कार्ट खाली है। चेकआउट से पहले किताबें जोड़ें।',
          cartEmptyError: 'आपका कार्ट खाली है।',
          fixFields: 'कृपया हाइलाइट किए गए चेकआउट फील्ड ठीक करें।',
          loginAgain: 'चेकआउट जारी रखने के लिए फिर से लॉगिन करें।',
          orderPlaced: 'ऑर्डर सफलतापूर्वक किया गया!',
          checkoutError: 'चेकआउट पूरा नहीं हो सका।',
        }
      : {
          emptyCartToast: 'Your cart is empty. Add books before checkout.',
          cartEmptyError: 'Your cart is empty.',
          fixFields: 'Please fix the highlighted checkout fields.',
          loginAgain: 'Please login again to continue checkout.',
          orderPlaced: 'Order placed successfully!',
          checkoutError: 'Could not complete checkout.',
        };

  const getFieldClassName = (field: CheckoutField) =>
    `w-full rounded-lg border bg-white px-4 py-2 text-gray-900 placeholder:text-gray-400 caret-gray-900 focus:outline-none focus:ring-2 ${
      errors[field] ? 'border-red-400 focus:ring-red-400' : 'border-gray-300 focus:ring-blue-500'
    }`;

  const shippingCost = cartTotal >= 500 ? 0 : 50;
  const total = cartTotal + shippingCost;
  const demoFlag = (import.meta.env.VITE_DEMO_PAYMENTS as string | undefined) === 'true';

  useEffect(() => {
    if (!isCartReady || isSubmittingOrder) return;
    if (cart.length > 0) return;
    toast.info(statusCopy.emptyCartToast);
    navigate('/cart', { replace: true });
  }, [cart.length, isCartReady, isSubmittingOrder, navigate, statusCopy.emptyCartToast]);

  useEffect(() => {
    if (!user) return;
    setFormData((current) => ({
      ...current,
      fullName: current.fullName || user.name,
      email: current.email || user.email,
    }));
  }, [user]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    const field = name as CheckoutField;
    const nextValue =
      field === 'phone'
        ? value.replace(/[^\d+ -]/g, '').slice(0, 14)
        : field === 'pincode'
          ? value.replace(/\D/g, '').slice(0, 6)
          : value;

    setFormData((current) => ({ ...current, [field]: nextValue }));

    if (touchedFields[field]) {
      setErrors((current) => ({ ...current, [field]: validators[field](nextValue) }));
    }
  };

  const handleBlur = (field: CheckoutField) => {
    setTouchedFields((current) => ({ ...current, [field]: true }));
    setErrors((current) => ({ ...current, [field]: validators[field](formData[field]) }));
  };

  const validateForm = () => {
    const nextErrors = Object.fromEntries(
      (Object.keys(formData) as CheckoutField[]).map((field) => [field, validators[field](formData[field])])
    ) as Partial<Record<CheckoutField, string>>;
    setErrors(nextErrors);
    setTouchedFields({
      fullName: true,
      email: true,
      phone: true,
      address: true,
      city: true,
      state: true,
      pincode: true,
      paymentMethod: true,
    });
    const isValid = !Object.values(nextErrors).some(Boolean);
    if (!isValid) {
      setLiveMessage(statusCopy.fixFields);
      // focus first invalid field
      const firstInvalid = (Object.keys(nextErrors) as CheckoutField[]).find((f) => !!nextErrors[f]);
      const el = firstInvalid ? fieldRefs.current[firstInvalid] : null;
      if (el && typeof (el as HTMLElement).focus === 'function') {
        (el as HTMLElement).focus();
        try {
          (el as HTMLElement).scrollIntoView({ behavior: 'smooth', block: 'center' });
        } catch (_) {}
      }
    }

    return isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      toast.error(statusCopy.cartEmptyError);
      navigate('/cart');
      return;
    }
    if (!validateForm()) {
      toast.error(statusCopy.fixFields);
      return;
    }

    setIsSubmittingOrder(true);
    try {
      if (!authToken) {
        toast.error(statusCopy.loginAgain);
        setIsSubmittingOrder(false);
        navigate('/login', { replace: true, state: { from: { pathname: '/checkout' } } });
        return;
      }

      const payload: CheckoutPayload = {
        fullName: formData.fullName.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim().replace(/[\s-]/g, ''),
        address: formData.address.trim(),
        city: formData.city.trim(),
        state: formData.state.trim(),
        pincode: formData.pincode.trim(),
        paymentMethod: formData.paymentMethod,
      };

      const orderDetails = await orderApi.checkout(authToken, payload);
      localStorage.setItem('lastOrder', JSON.stringify(orderDetails));

      if (formData.paymentMethod === 'cod') {
        await clearCart();
        toast.success(statusCopy.orderPlaced);
        setLiveMessage(statusCopy.orderPlaced);
        navigate('/order-success');
        return;
      }

      // Open a visible payment modal and start the online payment flow
      setPaymentOrderNumber(orderDetails.orderNumber);
      setPaymentOrderId(orderDetails.id ?? undefined);
      setPaymentModalOpen(true);
      setPaymentModalStatus('initializing');
      setPaymentModalMessage('Initializing payment...');

      await processPayment(
        orderDetails.id ?? 0,
        orderDetails.orderId,
        async () => {
          // Payment success
          setPaymentModalStatus('success');
          setPaymentModalMessage('Payment confirmed');
          try {
            await clearCart();
          } catch (_) {}
          toast.success(statusCopy.orderPlaced);
          // close modal after a short delay and navigate
          setTimeout(() => {
            setPaymentModalOpen(false);
            navigate('/order-success');
          }, 900);
        },
        () => {
          // Payment failed or cancelled
          setIsSubmittingOrder(false);
          setPaymentModalStatus('failure');
          setPaymentModalMessage('Payment was not completed.');
        }
      );
    } catch (error) {
      setIsSubmittingOrder(false);
      const msg = error instanceof Error ? error.message : statusCopy.checkoutError;
      toast.error(msg);
      setLiveMessage(msg);
    }
  };

  if (!isCartReady) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-8">{copy.checkout}</h1>
          <div className="bg-white rounded-lg shadow-md p-6 text-gray-600">{copy.loadingCart}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-4xl font-bold text-gray-900 mb-8">{copy.checkout}</h1>

        <form onSubmit={handleSubmit}>
          {demoFlag ? (
            <div className="mb-4">
              <div className="rounded-md border border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-800">
                Demo payments enabled: card/UPI will simulate locally. Turn off `VITE_DEMO_PAYMENTS` to use real gateway.
              </div>
            </div>
          ) : null}
          <div id="checkout-live" aria-live="assertive" className="sr-only">{liveMessage}</div>
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <div id="payment-methods" tabIndex={-1} className="rounded-lg bg-white p-6 shadow-md">
                <h2 className="mb-4 text-xl font-bold text-gray-900">{copy.contact}</h2>
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-gray-700">{copy.fullName} *</label>
                    <input
                      id="checkout-fullName"
                      ref={(el) => (fieldRefs.current.fullName = el)}
                      type="text"
                      name="fullName"
                      required
                      aria-invalid={!!errors.fullName}
                      aria-describedby={errors.fullName ? 'error-fullName' : undefined}
                      value={formData.fullName}
                      onChange={handleChange}
                      onBlur={() => handleBlur('fullName')}
                      className={getFieldClassName('fullName')}
                      placeholder="John Doe"
                    />
                    {touchedFields.fullName && errors.fullName ? (
                      <p id="error-fullName" role="alert" aria-live="assertive" className="mt-2 text-sm text-red-600">{errors.fullName}</p>
                    ) : null}
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-gray-700">{copy.email} *</label>
                    <input
                      id="checkout-email"
                      ref={(el) => (fieldRefs.current.email = el)}
                      type="email"
                      name="email"
                      required
                      aria-invalid={!!errors.email}
                      aria-describedby={errors.email ? 'error-email' : undefined}
                      value={formData.email}
                      onChange={handleChange}
                      onBlur={() => handleBlur('email')}
                      className={getFieldClassName('email')}
                      placeholder="you@example.com"
                    />
                    {touchedFields.email && errors.email ? (
                      <p id="error-email" role="alert" aria-live="assertive" className="mt-2 text-sm text-red-600">{errors.email}</p>
                    ) : null}
                  </div>
                  <div className="md:col-span-2">
                    <label className="mb-2 block text-sm font-semibold text-gray-700">{copy.phone} *</label>
                    <input
                      id="checkout-phone"
                      ref={(el) => (fieldRefs.current.phone = el)}
                      type="tel"
                      name="phone"
                      required
                      aria-invalid={!!errors.phone}
                      aria-describedby={errors.phone ? 'error-phone' : undefined}
                      value={formData.phone}
                      onChange={handleChange}
                      onBlur={() => handleBlur('phone')}
                      className={getFieldClassName('phone')}
                      placeholder="+91 98765 43210"
                    />
                    {touchedFields.phone && errors.phone ? (
                      <p id="error-phone" role="alert" aria-live="assertive" className="mt-2 text-sm text-red-600">{errors.phone}</p>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="rounded-lg bg-white p-6 shadow-md">
                <h2 className="mb-4 text-xl font-bold text-gray-900">{copy.shippingAddress}</h2>
                <div className="space-y-4">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-gray-700">{copy.address} *</label>
                    <textarea
                      id="checkout-address"
                      ref={(el) => (fieldRefs.current.address = el)}
                      name="address"
                      required
                      aria-invalid={!!errors.address}
                      aria-describedby={errors.address ? 'error-address' : undefined}
                      value={formData.address}
                      onChange={handleChange}
                      onBlur={() => handleBlur('address')}
                      rows={3}
                      className={`${getFieldClassName('address')} resize-none`}
                      placeholder={copy.addressPlaceholder}
                    />
                    {touchedFields.address && errors.address ? (
                      <p id="error-address" role="alert" aria-live="assertive" className="mt-2 text-sm text-red-600">{errors.address}</p>
                    ) : null}
                  </div>
                  <div className="grid gap-4 md:grid-cols-3">
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-gray-700">{copy.city} *</label>
                      <input
                        id="checkout-city"
                        ref={(el) => (fieldRefs.current.city = el)}
                        type="text"
                        name="city"
                        required
                        aria-invalid={!!errors.city}
                        aria-describedby={errors.city ? 'error-city' : undefined}
                        value={formData.city}
                        onChange={handleChange}
                        onBlur={() => handleBlur('city')}
                        className={getFieldClassName('city')}
                        placeholder={copy.city}
                      />
                      {touchedFields.city && errors.city ? (
                        <p id="error-city" role="alert" aria-live="assertive" className="mt-2 text-sm text-red-600">{errors.city}</p>
                      ) : null}
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-gray-700">{copy.state} *</label>
                      <input
                        id="checkout-state"
                        ref={(el) => (fieldRefs.current.state = el)}
                        type="text"
                        name="state"
                        required
                        aria-invalid={!!errors.state}
                        aria-describedby={errors.state ? 'error-state' : undefined}
                        value={formData.state}
                        onChange={handleChange}
                        onBlur={() => handleBlur('state')}
                        className={getFieldClassName('state')}
                        placeholder={copy.state}
                      />
                      {touchedFields.state && errors.state ? (
                        <p id="error-state" role="alert" aria-live="assertive" className="mt-2 text-sm text-red-600">{errors.state}</p>
                      ) : null}
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-gray-700">{copy.pincode} *</label>
                      <input
                        id="checkout-pincode"
                        ref={(el) => (fieldRefs.current.pincode = el)}
                        type="text"
                        name="pincode"
                        required
                        aria-invalid={!!errors.pincode}
                        aria-describedby={errors.pincode ? 'error-pincode' : undefined}
                        value={formData.pincode}
                        onChange={handleChange}
                        onBlur={() => handleBlur('pincode')}
                        className={getFieldClassName('pincode')}
                        placeholder="123456"
                      />
                      {touchedFields.pincode && errors.pincode ? (
                        <p id="error-pincode" role="alert" aria-live="assertive" className="mt-2 text-sm text-red-600">{errors.pincode}</p>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-lg bg-white p-6 shadow-md">
                <h2 className="mb-4 text-xl font-bold text-gray-900">{copy.paymentMethod}</h2>
                <div className="space-y-3">
                  <label className="flex cursor-pointer items-center rounded-lg border-2 border-gray-200 p-4 transition hover:bg-gray-50">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cod"
                      checked={formData.paymentMethod === 'cod'}
                      onChange={handleChange}
                      className="h-5 w-5 text-blue-600"
                    />
                    <Wallet className="ml-3 mr-3 h-6 w-6 text-blue-600" />
                    <div className="flex-1">
                      <span className="font-semibold text-gray-900">{copy.cashOnDelivery}</span>
                      <p className="text-sm text-gray-600">{copy.payOnReceive}</p>
                    </div>
                  </label>

                  <label className="flex cursor-pointer items-center rounded-lg border-2 border-gray-200 p-4 transition hover:bg-gray-50">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="card"
                      checked={formData.paymentMethod === 'card'}
                      onChange={handleChange}
                      className="h-5 w-5 text-blue-600"
                    />
                    <CreditCard className="ml-3 mr-3 h-6 w-6 text-blue-600" />
                    <div className="flex-1">
                      <span className="font-semibold text-gray-900">{copy.card}</span>
                      <p className="text-sm text-gray-600">{copy.cardDemo}</p>
                    </div>
                  </label>

                  <label className="flex cursor-pointer items-center rounded-lg border-2 border-gray-200 p-4 transition hover:bg-gray-50">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="upi"
                      checked={formData.paymentMethod === 'upi'}
                      onChange={handleChange}
                      className="h-5 w-5 text-blue-600"
                    />
                    <Building2 className="ml-3 mr-3 h-6 w-6 text-blue-600" />
                    <div className="flex-1">
                      <span className="font-semibold text-gray-900">{copy.upi}</span>
                      <p className="text-sm text-gray-600">{copy.upiDemo}</p>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            <div className="lg:col-span-1">
              <div className="sticky top-20 rounded-lg bg-white p-6 shadow-md">
                <h2 className="mb-4 text-xl font-bold text-gray-900">{copy.orderSummary}</h2>

                <div className="mb-6 max-h-64 space-y-3 overflow-y-auto">
                  {cart.map((item) => (
                    <div key={item.id} className="flex gap-3">
                      <BookCoverImage src={item.image} alt={item.title} className="h-24 w-16 rounded object-cover" />
                      <div className="min-w-0 flex-1">
                        <h4 className="truncate text-sm font-semibold text-gray-900">{item.title}</h4>
                        <p className="text-xs text-gray-600">
                          {copy.qty}: {item.quantity}
                        </p>
                        <p className="text-sm font-bold text-gray-900">₹{item.price * item.quantity}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 border-t pt-4">
                  <div className="flex justify-between text-gray-700">
                    <span>{copy.subtotal}</span>
                    <span>₹{cartTotal}</span>
                  </div>
                  <div className="flex justify-between text-gray-700">
                    <span>{t('common.shipping')}</span>
                    <span className={shippingCost === 0 ? 'text-green-600' : ''}>
                      {shippingCost === 0 ? t('common.free') : `₹${shippingCost}`}
                    </span>
                  </div>
                  <div className="flex justify-between border-t pt-2 text-lg font-bold text-gray-900">
                    <span>{t('common.total')}</span>
                    <span>₹{total}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingOrder || isPaymentProcessing}
                  aria-label={copy.placeOrder}
                  aria-disabled={isSubmittingOrder || isPaymentProcessing}
                  tabIndex={0}
                  className="mt-6 w-full rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-300 disabled:cursor-not-allowed disabled:bg-gray-400"
                >
                  {isSubmittingOrder || isPaymentProcessing ? copy.processing : copy.placeOrder}
                </button>

                <PaymentModal
                  open={paymentModalOpen}
                  onOpenChange={(open) => {
                    setPaymentModalOpen(open);
                    if (!open) {
                      setPaymentModalStatus('idle');
                      setPaymentModalMessage(undefined);
                    }
                  }}
                  status={paymentModalStatus}
                  message={paymentModalMessage}
                  orderNumber={paymentOrderNumber}
                  onRetry={async () => {
                    // allow user to reattempt the payment flow
                    setPaymentModalStatus('initializing');
                    setPaymentModalMessage('Retrying payment...');
                    try {
                      if (!paymentOrderId) throw new Error('No pending order to retry');
                      await processPayment(
                        paymentOrderId,
                        paymentOrderNumber ?? '',
                        async () => {
                          setPaymentModalStatus('success');
                          setPaymentModalMessage('Payment confirmed');
                          try {
                            await clearCart();
                          } catch (_) {}
                          toast.success(statusCopy.orderPlaced);
                          setTimeout(() => {
                            setPaymentModalOpen(false);
                            navigate('/order-success');
                          }, 900);
                        },
                        () => {
                          setPaymentModalStatus('failure');
                          setPaymentModalMessage('Payment was not completed.');
                        }
                      );
                    } catch (err) {
                      setPaymentModalStatus('failure');
                      setPaymentModalMessage((err as Error)?.message ?? 'Retry failed');
                    }
                  }}
                  onBack={() => {
                    // Close modal and return focus to payment methods so user can change selection
                    setPaymentModalOpen(false);
                    setPaymentModalStatus('idle');
                    setPaymentModalMessage(undefined);
                    setIsSubmittingOrder(false);
                    setLiveMessage('You can change the payment method now.');
                    try {
                      const pm = document.getElementById('payment-methods');
                      if (pm) pm.focus();
                    } catch (_) {}
                  }}
                />

                <p className="mt-4 text-center text-xs text-gray-600">{copy.terms}</p>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
