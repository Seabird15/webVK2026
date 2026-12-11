import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import router from './router'
import logoVikingas, { usarLogoAniversario } from './utils/logoVikingas'

const app = createApp(App)

document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]').forEach((link) => {
  link.href = logoVikingas
  if (link.rel === 'icon') link.type = 'image/webp'
})
document.querySelectorAll('meta[property="og:image"], meta[name="twitter:image"]').forEach((meta) => {
  meta.content = logoVikingas
})
document.querySelectorAll('script[type="application/ld+json"]').forEach((script) => {
  const structuredData = JSON.parse(script.textContent)
  if (structuredData.logo) {
    structuredData.logo = logoVikingas
    script.textContent = JSON.stringify(structuredData)
  }
})
document.querySelector('link[rel="manifest"]')?.setAttribute(
  'href',
  usarLogoAniversario ? '/manifest-aniversario.json' : '/manifest.json'
)

app.use(router)
app.mount('#app')
