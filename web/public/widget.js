/* PawReps MIT · Use the location of the classic script, not the host page. */
;(function () {
  const tag = 'pawreps-widget'
  if (!window.customElements || customElements.get(tag)) return
  const root = new URL('.', document.currentScript.src)
  const roster = new Map([
    ['milo', 'Milo'],
    ['nori', 'Nori'],
    ['pip', 'Pip'],
    ['peach', 'Peach'],
    ['bean', 'Bean'],
    ['chai', 'Chai'],
  ])
  class PawRepsWidget extends HTMLElement {
    static get observedAttributes() {
      return ['pet-id']
    }
    constructor() {
      super()
      this.attachShadow({ mode: 'open' })
    }
    connectedCallback() {
      this.render()
    }
    attributeChangedCallback() {
      this.render()
    }
    render() {
      const id = this.getAttribute('pet-id')
      const name = roster.get(id)
      const style = document.createElement('style')
      style.textContent =
        ':host{display:block;max-width:430px}section{display:grid;gap:12px;padding:21px;border-radius:22px;color:#19261f;background:#dafa68;font:16px/1.45 system-ui;text-align:left}header{display:flex;align-items:center;gap:14px}strong{font-size:1.45em;letter-spacing:-.04em;display:block;font-weight:800}small{display:block;font-size:.85em;font-weight:650}img{height:66px;width:66px;border-radius:50%;object-fit:cover;background:white}a{font-weight:700;text-align:center;padding:12px 20px;border-radius:28px;background:#19261f;color:#fff;text-decoration:none}a:focus-visible{outline:3px solid #174fda;outline-offset:3px}'
      const card = document.createElement('section')
      if (!name) {
        card.textContent = 'PawReps · This pet has no approved demo challenge.'
      } else {
        const head = document.createElement('header')
        const image = document.createElement('img')
        image.src = new URL(id + '.webp', root).href
        image.referrerPolicy = 'no-referrer'
        image.alt = ''
        const block = document.createElement('div')
        const brand = document.createElement('small')
        brand.textContent = 'PawReps · Simulated funding'
        const title = document.createElement('strong')
        title.textContent = 'Move for ' + name
        block.append(brand, title)
        head.append(image, block)
        const link = document.createElement('a')
        link.href = new URL('#challenge?pet=' + id, root).href
        link.rel = 'noopener noreferrer'
        link.target = '_blank'
        link.textContent = 'Try the 60-second challenge →'
        card.append(
          head,
          'Complete a workout to try unlocking RM1 for care. Demo only. No real payment.',
          link,
        )
      }
      this.shadowRoot.replaceChildren(style, card)
    }
  }
  customElements.define(tag, PawRepsWidget)
})()
