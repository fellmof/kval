<template>
  <div class="auth-container">
    <h2>Вход</h2>
    <input v-model="username" placeholder="Логин">
    <input v-model="password" type="password" placeholder="Пароль">
    <button @click="login">Войти</button>
    <p>Нет аккаунта? <router-link to="/register">Регистрация</router-link></p>
  </div>
</template>

<script>
export default {
  name: 'Login',
  data() {
    return {
      username: '',
      password: '',
      API: 'http://127.0.0.1:5000' // Адрес сервера из документации
    }
  },
  methods: {
    // Авторизация пользователя (POST /login с FormData)
    async login() {
      if (!this.username || !this.password) return alert('Заполните все поля')
      
      // По документации: /login принимает FormData
      const form = new FormData()
      form.append('username', this.username)
      form.append('password', this.password)
      
      try {
        const res = await fetch(`${this.API}/login`, { 
          method: 'POST', 
          body: form 
        })
        const data = await res.json()
        
        if (res.ok && data.access_token) {
          // Сохраняем токены и логин для приветствия
          localStorage.setItem('access_token', data.access_token)
          localStorage.setItem('refresh_token', data.refresh_token)
          localStorage.setItem('current_user', this.username)
          // Переход в приложение
          this.$router.push('/home')
        } else {
          alert(data.message || 'Ошибка входа')
        }
      } catch (err) {
        alert('Не удалось подключиться к серверу')
      }
    }
  }
}
</script>

<style scoped>
.auth-container { max-width: 400px; margin: 50px auto; padding: 20px; }
input { display: block; width: 100%; padding: 8px; margin: 10px 0; box-sizing: border-box; }
button { padding: 8px 16px; cursor: pointer; }
@media (max-width: 640px) { button { width: 100%; } }
</style>