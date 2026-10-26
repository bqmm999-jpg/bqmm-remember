import type { Directive } from 'vue'

type RevealElement = HTMLElement & { __revealObserver?: IntersectionObserver }

export const revealDirective: Directive<RevealElement> = {
  mounted(el) {
    el.classList.add('reveal-item')

    if (!('IntersectionObserver' in window)) {
      el.classList.add('is-visible')
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            el.classList.add('is-visible')
            observer.unobserve(el)
          }
        })
      },
      { threshold: 0.08, rootMargin: '0px 0px -36px 0px' },
    )

    observer.observe(el)
    el.__revealObserver = observer
  },
  unmounted(el) {
    el.__revealObserver?.disconnect()
  },
}
