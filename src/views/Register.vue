<template>
  <div class="auth-container">
    <h2>Регистрация</h2>
    <input v-model="username" placeholder="Логин">
    <input v-model="password" type="password" placeholder="Пароль">
    <button @click="register">Зарегистрировать</button>
    <p>Есть аккаунт? <router-link to="/login">Войти</router-link></p>
  </div>
</template>

<script>
export default {
  name: 'Register',
  data() {
    return {
      username: '',
      password: '',
      API: 'http://127.0.0.1:5000'
    }
  },
  methods: {
    // Регистрация нового пользователя (POST /register с FormData)
    async register() {
      if (!this.username || !this.password) return alert('Заполните все поля')
      
      const form = new FormData()
      form.append('username', this.username)
      form.append('password', this.password)
      
      try {
        const res = await fetch(`${this.API}/register`, { 
          method: 'POST', 
          body: form 
        })
        const data = await res.json()
        alert(data.message)
        if (res.ok) this.$router.push('/login')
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