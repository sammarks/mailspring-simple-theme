'use strict';

// Single-account Mailspring omits the native user-category collapse control.
// Add only that missing control; multi-account sections retain native behavior.
let observer;
let pending;
let emailStyles;
const states = new Map();
const prefix = 'chatgpt-theme:category-collapse:';

// Resolve React from the host so external themes share Mailspring's React instance.
const hostRequire = require('module').createRequire(require.resolve('mailspring-exports'));
const React = hostRequire('react');
const { createPortal } = hostRequire('react-dom');
const { ComponentRegistry } = require('mailspring-exports');
const personalMailHosts = new Set([
  'gmail.com', 'googlemail.com', 'hotmail.com', 'live.com', 'outlook.com',
  'yahoo.com', 'icloud.com', 'me.com', 'aol.com', 'proton.me', 'protonmail.com',
]);

// Cached chase.com website icon for offline use.
const chaseIcon = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAAAXNSR0IArs4c6QAAAERlWElmTU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAA6ABAAMAAAABAAEAAKACAAQAAAABAAAAMKADAAQAAAABAAAAMAAAAADbN2wMAAAFy0lEQVRoBe1ab2xTVRT/vfb1tcOObci6CQzYpm7i2OKfhamLHxjJBmRASEiMMZnGRCIGJiohQo0fSBgaXVjgg1/EmKAYlAUIDGeYKEE2YIqy4jL+hWniWBkItKxbX9vnOa9sbqPbe29b2y3hJk3fn3vO+f3Ovffcc+99gtPpRHNzMwyVoB8wW0hECItNnZWIZ9/cAkHIgaLoVyWYgJB8GadqKuHtDMIk6pelmhkZGRAbGxvR0NBgSBBTZjyM7us+QO5WBQvfWQurt7Lv1pAykwTcemoKjn2wGopPNiKblZUFk8XCnjRQ0goyUfbJPiTY7f1Sqdn5MNOdSB41+jMFgLlFr2FJ9TewJdn6deq4kCQJZNFAceSlY9G2Q7AmFiIU6OmXDAUIxRiK/y6QNn8lFn38HaY9+r9jdKjUT8CRNx0lVQch2ech2HuHdN8bADqs6KnCJFLnLUXp9gNw5CXrEeE6+gg45icT+P2QyPM8gKNVeEhJ9oVk6zAc8x16zGgTSJ5jR8nWfQT+BfK8Hp1jq8M2pMTnyWYdtcRMLWUjE7AlJaB4014aXAtjAr4PbZjEM9QS3xOJzL7Hkf6HJ2BLllCy7WukPrkYMkXMWJcwiTwiUU8kcoYzH5mALdmMRVVfIi1/BWQaXPEqYRKPEYkfkF2aHwnG/QRsFABKqj6nQfQS/N5IMrF9xiQsD83Gi84jeGJl4VDjgwnYkhj8ZxSTK8BhbaKUEE3Qgd4ZKHq7jkgUD4RFyce9cB72fA2BX20YvGAW1TzGYC4zEIj2NeVYoeB0PPdePdlahfN761hGVKOLycqe30Z9ft2ouo3f0wXfTTfpCmkDGUMNzhNN5KWCip24434Fwb9OiuCMsOB1J9ILNqLXMzrtx7dsIK84YSgVHZ0pMAnBZKHMN4C56dQCReuduCRtGTV4xiF3c5yNQ6xNp1RiakYJ9S2GMfkKpTUiLSgoq1TbJb4ECtdsgCOfZ3xtbwrU7wPBTih/VBtbAkWTYkp2ER55ugwBnT0xQPFi5oKciUMg6O8BLzEGLDNG9BcTgJQ6eCIbUWICvlSUwOQmQD59QCDeHetBC0yEFuBZbNIW7kJj29OJM3UmMKnHgQiztVtdjOjdpuL0m9PZCVJEXDhQBe+cWbCnZEMJaY8HkyjQdN9J+LXrxoCkiCtHz+Ln5mJYElJoPaINSqA1qKKEaOU2ytXPOLISBIm7EOD3ECDPjXFUHX1VvP5WlLbwABYEvSMg+sD0WGCn99w6Qwcjr4YX9VOzZqPorWoEZRuUIIXVKPPhBUnQ34GTn65F721jG67hHuPCMedyTOt2UxeiE5LbV9rR8VstFlTuVnefo73ENFHDyxQIzDvXk8P1EwiDv4iG98vxb1sH0nJpSal6m8buud1f0eK8izaPviUSidQSehpzdHU4FAd6aOdMR9Dos8CRW/a2q+Ddrqv9j/su1P/W2no0bV8GUbqpbrcMehnHGyZslq7h1I5lcLvaBiIJD+KBT1prf0JTTTlEqxsCH3zFuTAG0XoDTdXLcbn+3FA09xPgGq37TlJLLCHBf+gYcKhM7O5V8JKHsKxEa+3pSIYjE+CarbW/4pePeJegXR3okaSj+SwM3kfgVxGW48OZGp4AS1w41IKjG0tp1r2kTnjDaRnv5zwtmUWZwL9M4OtHUj8yAZbkQdOwiUh4/owZCWtSCC17Kgj8/pHA8zttAlzL3XKFwlcZkfg96iSsiUDbwTdwdtceNq1V9BFgLW7X30RiMZE4HSUSZjpAp257eB1O0AkRH2roKPoJsDK36xqRWEokToyZBKcTtEfej1GyW3GxbiuB30Fpff9jrQtTwOhXAm5XF468Ww7P9aNQaCLnLT6jP57ke3x34fP2nZoLOL9/K37cvNkIeFmWIWZmZiI3N1eL6OD3IfkWOr5YgcI1uzBlej59NzH4vdadaPOi7cSHyJkd7ieCoCB49QxyHqdG0d8p+GuV/wBpmOr/d63RRwAAAABJRU5ErkJggg==';

function SenderIcon({ thread }) {
  const messages = thread.__messages || [];
  const newestFirst = messages.filter(message => !message.draft && message.from?.length).reverse();
  const incoming = newestFirst.find(message => !message.isFromMe());
  const contact = incoming?.from[0] || newestFirst[0]?.to?.find(person => !person.isMe())
    || thread.participants?.find(person => !person.isMe()) || newestFirst[0]?.from[0];
  return renderSenderIcon(contact);
}

function renderSenderIcon(contact) {
  if (!contact) return null;

  const address = (contact.email || '').trim();
  let domain = address.split('@').length === 2 ? address.split('@')[1].toLowerCase() : '';
  // Chase sends mail from several subdomains of its main website.
  if (domain.endsWith('.chase.com')) domain = 'chase.com';
  const publicHost = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain);
  const words = (contact.name || address.split('@')[0]).match(/[\p{L}\p{N}]+/gu) || [];
  const initials = [words[0], words.length > 1 && words[words.length - 1]]
    .filter(Boolean).map(word => Array.from(word)[0]).join('').toLocaleUpperCase();

  const image = publicHost && !personalMailHosts.has(domain) && React.createElement('img', {
    key: domain,
    src: domain === 'chase.com' ? chaseIcon : 'https://icons.duckduckgo.com/ip3/' + domain + '.ico',
    alt: '',
    referrerPolicy: 'no-referrer',
    onError: event => { event.currentTarget.hidden = true; },
  });
  return React.createElement('span', { className: 'chatgpt-sender-icon', 'aria-hidden': true }, initials, image);
}
SenderIcon.displayName = 'ChatGPTThemeSenderIcon';

function MessageSenderAvatar({ message }) {
  const [senderRow, setSenderRow] = React.useState(null);
  const attach = React.useCallback(node => {
    if (node) setSenderRow(node.closest('.message-header')?.querySelector('.message-participants'));
  }, []);
  // Mailspring exposes the message in its status slot, beside the timestamp.
  // Portal into the sender row so the avatar follows the participant layout.
  return React.createElement(React.Fragment, null,
    React.createElement('span', { hidden: true, ref: attach }),
    senderRow && createPortal(renderSenderIcon(message.from?.[0]), senderRow));
}
MessageSenderAvatar.displayName = 'ChatGPTThemeMessageSenderAvatar';

const accountBar = '.participants > span[style*="border-left"]';
function updateAccountTimestamps() {
  for (const row of document.querySelectorAll('.thread-list .list-item')) {
    const color = row.querySelector(accountBar)?.style.borderLeftColor || '';
    const timestamp = row.querySelector('.timestamp');
    if (!timestamp || timestamp.style.getPropertyValue('--chatgpt-account') === color) continue;
    timestamp.style.setProperty('--chatgpt-account', color);
  }
}

function enhance() {
  pending = undefined;
  updateAccountTimestamps();
  document.querySelectorAll('.account-sidebar-sections > .outline-view:not(:first-child)').forEach(section => {
    const heading = section.querySelector('.heading');
    if (!heading) return;
    if (heading.querySelector('.collapse-button:not(.chatgpt-label-toggle)')) {
      const fallback = heading.querySelector('.chatgpt-label-toggle');
      if (fallback) fallback.remove();
      section.removeAttribute('data-chatgpt-collapsed');
      return;
    }
    if (heading.querySelector('.chatgpt-label-toggle')) return;
    const title = heading.querySelector('.text');
    const key = prefix + (title ? title.textContent.trim() + ':' + title.style.borderLeftColor : 'categories');
    if (!states.has(key)) {
      let collapsed = false;
      try { collapsed = localStorage.getItem(key) === 'true'; } catch (_) { /* Session-only if storage is unavailable. */ }
      states.set(key, collapsed);
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'collapse-button chatgpt-label-toggle';
    const update = () => {
      const collapsed = states.get(key);
      section.setAttribute('data-chatgpt-collapsed', String(collapsed));
      button.textContent = collapsed ? 'Show' : 'Hide';
      button.setAttribute('aria-expanded', String(!collapsed));
      button.setAttribute('aria-label', `${collapsed ? 'Show' : 'Hide'} ${title ? title.textContent.trim() : 'labels'}`);
    };
    button.addEventListener('click', event => {
      event.stopPropagation();
      states.set(key, !states.get(key));
      try { localStorage.setItem(key, String(states.get(key))); } catch (_) { /* Keep the in-memory state. */ }
      update();
    });
    update();
    heading.appendChild(button);
  });
}

exports.activate = function () {
  if (observer) return;
  // index.less is the only stylesheet loaded automatically for this package.
  // Register the frame stylesheet separately so EmailFrameStylesStore finds it.
  if (typeof AppEnv !== 'undefined') {
    const sourcePath = `${__dirname}/styles/email-frame.less`;
    emailStyles = AppEnv.styles.addStyleSheet(AppEnv.themes.cssContentsOfStylesheet(sourcePath), {
      sourcePath, priority: 1,
    });
  }
  ComponentRegistry.register(MessageSenderAvatar, { role: 'MessageHeaderStatus' });
  ComponentRegistry.register(SenderIcon, { role: 'ThreadListIcon' });
  enhance();
  observer = new MutationObserver(records => {
    if (!records.some(record => record.type === 'childList' ||
      record.target.matches('.thread-list .participants > span'))) return;
    if (pending === undefined) pending = requestAnimationFrame(enhance);
  });
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
};

exports.deactivate = function () {
  if (emailStyles) emailStyles.dispose();
  emailStyles = undefined;
  if (observer) observer.disconnect();
  observer = undefined;
  if (pending !== undefined) cancelAnimationFrame(pending);
  pending = undefined;
  document.querySelectorAll('.chatgpt-label-toggle').forEach(button => button.remove());
  document.querySelectorAll('[data-chatgpt-collapsed]').forEach(section => section.removeAttribute('data-chatgpt-collapsed'));
  ComponentRegistry.unregister(MessageSenderAvatar);
  ComponentRegistry.unregister(SenderIcon);
  document.querySelectorAll('.timestamp[style*="--chatgpt-account"]').forEach(node =>
    node.style.removeProperty('--chatgpt-account'));
  states.clear();
};
