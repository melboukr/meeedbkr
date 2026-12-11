export type Theme = 'dark' | 'light';

export function setupTheme(onChange?: (theme: Theme) => void) {
  const root = document.documentElement;
  const lightPreference = window.matchMedia('(prefers-color-scheme: light)');
  const button = document.querySelector<HTMLButtonElement>('#theme-toggle');
  const icon = button?.querySelector('span');
  const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!;

  function updateTheme() {
    const light = root.dataset.theme === 'light' || (!root.dataset.theme && lightPreference.matches);
    button?.setAttribute('aria-pressed', String(light));
    if (icon) icon.textContent = light ? '☾' : '☼';
    themeColor.content = light ? '#eee7dc' : '#111413';
    onChange?.(light ? 'light' : 'dark');
  }

  if (button) {
    button.hidden = false;
    button.addEventListener('click', () => {
      const preference = button.getAttribute('aria-pressed') === 'true' ? 'dark' : 'light';
      root.dataset.theme = preference;
      try { localStorage.setItem('observatory-theme', preference); } catch {}
      updateTheme();
    });
  }
  lightPreference.addEventListener('change', updateTheme);
  updateTheme();
}
