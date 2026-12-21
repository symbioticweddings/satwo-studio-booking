// Installability only; no offline caching of admin or customer data.
if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('./admin-sw.js', {scope: './'}).catch(error => console.warn('Admin PWA registration failed', error));
}
