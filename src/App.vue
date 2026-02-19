<template>
  <router-view></router-view>
</template>

<script>
export default {
  name: 'App'
}
</script>

<style>
/* Глобальные сбросы и базовые стили */
* { box-sizing: border-box; margin: 0; padding: 0; }
body { 
  font-family: sans-serif; 
  line-height: 1.4; 
  background: #fff; 
  color: #333; 
}
a { color: #6666cc; text-decoration: none; }
a:hover { text-decoration: underline; }
</style>