import { find } from './dom';

const MESSAGE_MS = 2200;

export function setupCopyEmail() {
  const button = find('[data-copy]');
  const value = find('[data-copy-value]', button);
  const status = find('[data-status]');
  const { copy: email = '', copied = '' } = button.dataset;
  let timer = 0;

  const confirm = () => {
    button.dataset['done'] = '';
    status.textContent = copied;
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      delete button.dataset['done'];
      status.textContent = '';
    }, MESSAGE_MS);
  };

  button.addEventListener('click', () => {
    navigator.clipboard.writeText(email).then(confirm, () => getSelection()?.selectAllChildren(value));
  });
}
