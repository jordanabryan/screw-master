import { createPinia } from 'pinia'
import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router'
import { storage } from './services/storageService'
import { initialisePersistence } from './stores/persistence'
import './style.css'

const app = createApp(App).use(createPinia())
// The save has to be loaded before routing, because level access depends on it.
await initialisePersistence(storage)
app.use(router).mount('#app')
