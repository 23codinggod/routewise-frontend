// A classic script in the head, so the saved theme is set before anything is painted.
try {
  const savedTheme = localStorage.getItem('routewise-theme');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    document.documentElement.dataset.theme = savedTheme;
  }
} catch {
  // Storage can be blocked. The page then follows the device theme.
}

// index.html holds two first views. Only the one that matches the address may flash by.
document.documentElement.dataset.firstView = ['', '#', '#/'].includes(location.hash) ? 'landing' : 'page';
