<template>
  <!-- Корневой контейнер компонента -->
  <div class="home">
    
    <!-- Шапка: приветствие и кнопка выхода -->
    <div class="header">
      <span>Привет, {{ currentUser }}!</span>
      <button @click="logout">Выйти</button>
    </div>
    
    <!-- Заголовок раздела блогов -->
    <h2>Блоги</h2>
    
    <!-- Форма добавления нового блога -->
    <input v-model="blogForm.title" placeholder="Заголовок">
    <textarea v-model="blogForm.text" placeholder="Текст"></textarea>
    <button @click="addBlog">Добавить</button>
    
    <!-- Цикл отображения списка блогов -->
    <div v-for="blog in blogs" :key="blog.id" class="blog">
      <h3>{{ blog.title }}</h3>
      <p>{{ blog.text }}</p>
      
      <!-- Кнопки управления блогом (дополнительные требования) -->
      <button @click="editBlog(blog)">Редактировать</button>
      <button @click="deleteBlog(blog.id)">Удалить</button>
      
      <!-- Блок сообщений к блогу -->
      <h4>Сообщения:</h4>
      <!-- Показываем сообщения, только если они есть -->
      <div v-if="blog.messages && blog.messages.length > 0">
        <!-- Цикл отображения сообщений -->
        <div v-for="msg in blog.messages" :key="msg.id" class="message">
          <!-- Автор сообщения (поле username, а не user_name как в документации) -->
          <span class="message-author">{{ msg.username }}:</span>
          <p class="message-text">{{ msg.text }}</p>
        </div>
      </div>
      
      <!-- Форма добавления нового сообщения к блогу -->
      <textarea v-model="msgForm[blog.id]" placeholder="Сообщение"></textarea>
      <button @click="addMessage(blog.id)">Отправить</button>
    </div>
    
    <!-- Пагинация списка блогов: ← Стр.1 → -->
    <div class="pagination">
      <button @click="loadBlogs(-1)" :disabled="blogsPage===0">←</button>
      <span>Стр.{{ blogsPage+1 }}</span>
      <button @click="loadBlogs(1)">→</button>
    </div>
  </div>
</template>

<script>
export default {
  // === ДАННЫЕ КОМПОНЕНТА ===
  data() {
    return {
      API: 'http://127.0.0.1:5000',           // Адрес сервера из документации
      LIMIT: 10,                               // Количество записей на странице (по умолчанию)
      // Токены и пользователь из localStorage
      accessToken: localStorage.getItem('access_token'),
      refreshToken: localStorage.getItem('refresh_token'),
      currentUser: localStorage.getItem('current_user') || '',
      // Формы ввода
      blogForm: { title: '', text: '' },       // Данные для нового блога
      msgForm: {},                              // { blogId: текст_сообщения }
      // Списки данных
      blogs: [],                                // Массив блогов
      blogsPage: 0,                             // Текущая страница блогов (0, 1, 2...)
      messagesPages: {}                         // { blogId: текущая_страница_сообщений }
    }
  },
  
  // === ЖИЗНЕННЫЙ ЦИКЛ: после монтирования компонента ===
  mounted() {
    // Если нет токена — редирект на вход, иначе загружаем блоги
    if (!this.accessToken) this.$router.push('/login');
    else this.loadBlogs(0);
  },
  
  // === МЕТОДЫ КОМПОНЕНТА ===
  methods: {
    
    // === УНИВЕРСАЛЬНАЯ ФУНКЦИЯ ЗАПРОСА С ОБРАБОТКОЙ ТОКЕНА ===
    // Автоматически добавляет access_token и обновляет его при 401
    async request(url, data) {
      // Формируем тело запроса с токеном
      const body = { ...data, access_token: this.accessToken };
      
      // Первый запрос к серверу
      let res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      
      // Если токен истёк (401) — пробуем обновить через /refresh
      if (res.status === 401) {
        const r = await fetch(`${this.API}/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          // По документации: поле называется access_token, но передаём refresh_token
          body: JSON.stringify({ access_token: this.refreshToken })
        });
        
        // Если обновление успешно — сохраняем новые токены и повторяем запрос
        if (r.ok) {
          const tokens = await r.json();
          this.accessToken = tokens.access_token;
          this.refreshToken = tokens.refresh_token;
          localStorage.setItem('access_token', tokens.access_token);
          localStorage.setItem('refresh_token', tokens.refresh_token);
          
          body.access_token = this.accessToken;
          res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
          });
        } else { 
          // Не удалось обновить — выходим из аккаунта
          this.logout(); 
          return null; 
        }
      }
      return res;
    },
    
    // === ВЫХОД ИЗ АККАУНТА ===
    logout() { 
      localStorage.clear(); 
      this.$router.push('/login'); 
    },
    
    // === ЗАГРУЗКА СПИСКА БЛОГОВ С ПАГИНАЦИЕЙ ===
    async loadBlogs(dir) {
      // Обновляем номер страницы (не уходим в минус)
      this.blogsPage = Math.max(0, this.blogsPage + dir);
      
      // Запрос к API: shift = номер страницы (0, 1, 2...), а НЕ смещение!
      const res = await this.request(`${this.API}/blogs`, {
        shift: this.blogsPage,
        limit: this.LIMIT
      });
      
      // Если запрос успешен — сохраняем блоги и инициализируем сообщения
      if (res?.ok) {
        const data = await res.json();
        this.blogs = data.blogs || [];
        this.blogs.forEach(b => {
          b.messages = [];  // Пустой список сообщений для нового блога
          if (!this.messagesPages[b.id]) this.messagesPages[b.id] = 0;  // Страница сообщений = 0
          if (!this.msgForm[b.id]) this.msgForm[b.id] = '';  // Пустое поле ввода
          this.loadMessages(b.id, 0);  // Загружаем сообщения для этого блога
        });
      }
    },
    
    // === ДОБАВЛЕНИЕ НОВОГО БЛОГА ===
    async addBlog() {
      // Проверка заполнения формы
      if (!this.blogForm.title || !this.blogForm.text) return alert('Заполните поля');
      
      // Отправка запроса на создание блога
      const res = await this.request(`${this.API}/add_blog`, {
        title: this.blogForm.title, 
        text: this.blogForm.text
      });
      
      // Если успешно — очищаем форму, сбрасываем на первую страницу и перезагружаем
      if (res?.ok) {
        this.blogForm.title = ''; 
        this.blogForm.text = '';
        this.blogsPage = 0; 
        this.loadBlogs(0);
      }
    },
    
    // === РЕДАКТИРОВАНИЕ БЛОГА (дополнительное требование) ===
    async editBlog(blog) {
      // Диалоговые окна для ввода новых данных
      const title = prompt('Заголовок:', blog.title);
      const text = prompt('Текст:', blog.text);
      
      if (title && text) {
        // Запрос на редактирование (эндпоинт предположительный, т.к. нет в документации)
        const res = await this.request(`${this.API}/edit_blog`, {
          blog_id: blog.id, 
          title, 
          text
        });
        if (res?.ok) { 
          this.blogsPage = 0; 
          this.loadBlogs(0); 
        }
        else alert('Эндпоинт не найден');
      }
    },
    
    // === УДАЛЕНИЕ БЛОГА (дополнительное требование) ===
    async deleteBlog(blogId) {
      // Подтверждение действия
      if (!confirm('Удалить?')) return;
      
      // Запрос на удаление (эндпоинт предположительный)
      const res = await this.request(`${this.API}/delete_blog`, { 
        blog_id: blogId 
      });
      if (res?.ok) { 
        this.blogsPage = 0; 
        this.loadBlogs(0); 
      }
      else alert('Эндпоинт не найден');
    },
    
    // === ЗАГРУЗКА СООБЩЕНИЙ ДЛЯ КОНКРЕТНОГО БЛОГА ===
    async loadMessages(blogId, dir) {
      // Инициализация страницы сообщений, если ещё не задана
      if (!this.messagesPages[blogId]) this.messagesPages[blogId] = 0;
      // Обновляем номер страницы (не уходим в минус)
      this.messagesPages[blogId] = Math.max(0, this.messagesPages[blogId] + dir);
      
      // Запрос к API: shift = номер страницы сообщений
      const res = await this.request(`${this.API}/get_messages`, {
        blog_id: blogId,
        shift: this.messagesPages[blogId],
        limit: this.LIMIT
      });
      
      // Если успешно — находим блог в массиве и обновляем его сообщения
      if (res?.ok) {
        const data = await res.json();
        const blog = this.blogs.find(b => b.id === blogId);
        if (blog) blog.messages = data.messages || [];
      }
    },
    
    // === ДОБАВЛЕНИЕ СООБЩЕНИЯ К БЛОГУ ===
    async addMessage(blogId) {
      // Получаем и обрезаем текст сообщения
      const text = this.msgForm[blogId]?.trim();
      if (!text) return alert('Введите текст');
      
      // Отправка запроса на добавление сообщения
      const res = await this.request(`${this.API}/add_message`, {
        blog_id: blogId, 
        text
      });
      
      // Если успешно — очищаем поле и перезагружаем список сообщений
      if (res?.ok) { 
        this.msgForm[blogId] = ''; 
        this.loadMessages(blogId, 0); 
      }
    },
    
    // === ВСПОМОГАТЕЛЬНЫЙ МЕТОД: безопасное получение страницы сообщений ===
    getMessagePage(blogId) { 
      return this.messagesPages[blogId] || 0; 
    }
  }
}
</script>

<style scoped>
/* === БАЗОВЫЕ СТИЛИ КОНТЕЙНЕРА === */
.home { padding: 10px; max-width: 100%; }

/* === ШАПКА: приветствие + кнопка выхода === */
.header { display: flex; gap: 10px; margin-bottom: 10px; align-items: center; }

/* === ПОЛЯ ВВОДА: на всю ширину, с отступами === */
input, textarea { width: 100%; padding: 8px; margin: 4px 0 12px; box-sizing: border-box; }

/* === КНОПКИ: базовые отступы === */
button { padding: 8px 16px; margin: 4px 2px; cursor: pointer; }

/* === БЛОКИ: блог и сообщение с рамкой === */
.blog, .message { border: 1px solid #ccc; padding: 10px; margin: 10px 0; }

/* === ПАГИНАЦИЯ: кнопки в ряд, с выравниванием === */
.pagination { display: flex; gap: 8px; align-items: center; margin: 10px 0; }
.pagination button { min-width: 40px; }
.pagination button:disabled { opacity: 0.5; cursor: not-allowed; }
.pagination span { font-weight: bold; min-width: 50px; text-align: center; }

/* === АДАПТИВ ПОД ЭКРАНЫ ≤ 640px (требование 640x480–1920x1080) === */
@media (max-width: 640px) { 
  button { display: block; width: 100%; margin: 4px 0; } 
  .header { flex-direction: column; align-items: flex-start; }
  .pagination { justify-content: center; }
}
</style>