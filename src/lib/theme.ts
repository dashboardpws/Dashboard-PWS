export type ThemeMode = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'theme'

export function applyThemeMode(mode: ThemeMode, animate = false) {
  const root = document.documentElement
  if (animate) root.classList.add('theme-anim')
  root.classList.remove('light', 'dark')
  root.classList.add(mode)
  if (mode === 'dark') {
    root.removeAttribute('data-theme')
  } else {
    root.setAttribute('data-theme', mode)
  }
  root.style.colorScheme = mode

  if (animate) {
    window.setTimeout(() => root.classList.remove('theme-anim'), 400)
  }
}

export const THEME_INIT_SCRIPT = `(function(){try{var stored=window.localStorage.getItem('${THEME_STORAGE_KEY}');var mode=(stored==='light'||stored==='dark')?stored:(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');var root=document.documentElement;root.classList.remove('light','dark');root.classList.add(mode);if(mode==='dark'){root.removeAttribute('data-theme')}else{root.setAttribute('data-theme',mode)}root.style.colorScheme=mode;}catch(e){}})();`
