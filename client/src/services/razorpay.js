let checkoutLoadPromise;

export function loadRazorpayCheckout() {
  if (window.Razorpay) return Promise.resolve();
  if (checkoutLoadPromise) return checkoutLoadPromise;

  checkoutLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      checkoutLoadPromise = null;
      reject(new Error('Unable to load secure payment checkout. Please try again.'));
    };
    document.body.appendChild(script);
  });

  return checkoutLoadPromise;
}
