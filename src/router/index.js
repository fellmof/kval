import { createRouter, createWebHistory } from 'vue-router'
import Login from '../views/Login.vue'
import Register from '../views/Register.vue'
import Home from '../views/Home.vue'

const routes = [
  { path: '/login', component: Login, name: 'login' },
  { path: '/register', component: Register, name: 'register' },
  { path: '/home', component: Home, name: 'home' },
  { path: '/', redirect: '/login' } // По умолчанию — вход
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router