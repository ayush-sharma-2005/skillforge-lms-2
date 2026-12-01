/**
 * Minimal loader + typings for Razorpay Checkout (https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/).
 * The script is only fetched when a student actually clicks "Pay".
 */

export interface RazorpaySuccessResponse {
  razorpay_order_id: string
  razorpay_payment_id: string
  razorpay_signature: string
}

export interface RazorpayOptions {
  key: string
  amount: number
  currency: string
  order_id: string
  name: string
  description?: string
  prefill?: { name?: string; email?: string }
  theme?: { color?: string }
  handler: (response: RazorpaySuccessResponse) => void
  modal?: { ondismiss?: () => void }
}

interface RazorpayInstance {
  open: () => void
  on: (event: 'payment.failed', cb: (response: { error: { description?: string } }) => void) => void
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance
  }
}

const SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js'
let loading: Promise<void> | null = null

export function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return Promise.resolve()
  if (loading) return loading

  loading = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_SRC
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      loading = null
      script.remove()
      reject(new Error('Could not load the payment window. Check your internet connection and try again.'))
    }
    document.body.appendChild(script)
  })
  return loading
}

export type CheckoutResult =
  | { status: 'success'; response: RazorpaySuccessResponse }
  | { status: 'dismissed' }
  | { status: 'failed'; message: string }

/** Opens the Razorpay popup and resolves once the student pays, closes it, or the payment fails. */
export async function openCheckout(options: Omit<RazorpayOptions, 'handler' | 'modal'>): Promise<CheckoutResult> {
  await loadRazorpay()
  const Razorpay = window.Razorpay
  if (!Razorpay) throw new Error('Payment window is unavailable.')

  return new Promise<CheckoutResult>((resolve) => {
    const instance = new Razorpay({
      ...options,
      handler: (response) => resolve({ status: 'success', response }),
      modal: { ondismiss: () => resolve({ status: 'dismissed' }) },
    })
    instance.on('payment.failed', (response) =>
      resolve({ status: 'failed', message: response.error.description ?? 'Payment failed. Please try again.' }),
    )
    instance.open()
  })
}
