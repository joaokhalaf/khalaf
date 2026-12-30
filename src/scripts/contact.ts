import { find } from './dom';

const MESSAGE_MS = 2200;

export function setupCopyEmail() {
  const button = find('[data-copy]');
  const value = find('[data-copy-value]', button);
  const status = find('[data-status]');
  let timer = 0;

  const confirm = () => {
    button.dataset['done'] = '';
    status.textContent = button.dataset['copied'] ?? '';
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      delete button.dataset['done'];
      status.textContent = '';
    }, MESSAGE_MS);
  };

  button.addEventListener('click', () => {
    navigator.clipboard.writeText(button.dataset['copy'] ?? '').then(confirm, () => getSelection()?.selectAllChildren(value));
  });
}
