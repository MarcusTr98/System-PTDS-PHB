import { createApp } from 'vue';
import AppLayout from './layouts/AppLayout.vue';
import './utilities.css';
import './interface.css';

createApp(AppLayout).mount(document.body);
await import('../bootstrap.js');
