import { initialize } from './i18n/index.ts';
import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';
initialize().then(
  () => mount(App, { target: document.body }),
  (error) => {
    console.error(error);
    const retry = document.createElement('button');
    retry.textContent = 'Réessayer / Retry';
    retry.onclick = () => location.reload();
    document.body.append(retry);
  },
);
