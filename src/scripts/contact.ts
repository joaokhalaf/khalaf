import { find } from './dom';

export function setupCopyEmail() {
  const button = find('[data-copy]');
  const label = find('[data-copy-label]', button);
  const status = find('[data-copy-status]');
  const { copy: email = '', labelCopied = '', labelFailed = '' } = button.dataset;
  const initial = label.textContent;
  let timer = 0;

  const show = (text: string, copied: boolean) => {
    label.textContent = text;
    status.textContent = text;
    button.classList.toggle('copied', copied);
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      label.textContent = initial;
      status.textContent = '';
      button.classList.remove('copied');
    }, 1800);
  };

  button.addEventListener('click', () => {
    navigator.clipboard.writeText(email).then(
      () => show(labelCopied, true),
      () => show(labelFailed, false),
    );
  });
}

export function setupDog() {
  const dog = find('[data-dog]');
  dog.addEventListener('click', () => dog.classList.add('hop'));
  dog.addEventListener('animationend', (event) => {
    if (event.animationName === 'hop') dog.classList.remove('hop');
  });
}
