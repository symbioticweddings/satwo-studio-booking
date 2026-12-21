(() => {
 const button = document.getElementById('adminThemeToggle');
 if (!button) return;
 let dark = false;
 try { dark = localStorage.getItem('satwo-admin-theme') === 'dark'; } catch (_) {}
 function apply() {
   document.documentElement.dataset.adminTheme = dark ? 'dark' : 'light';
   button.setAttribute('aria-pressed', String(dark));
   button.textContent = dark ? '☀  Light mode' : '◐  Dark mode';
 }
 button.addEventListener('click', () => {
   dark = !dark; apply();
   try { localStorage.setItem('satwo-admin-theme', dark ? 'dark' : 'light'); } catch (_) {}
 });
 apply();
})();
