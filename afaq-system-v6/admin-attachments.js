'use strict';

const attachmentBucket = 'v6-admin-attachments';
const attachmentObject = '/storage/v1/object/';
const attachmentTypes = '.jpg,.jpeg,.png,.webp,.gif,.pdf,.txt,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx';

function attachmentName(key) {
 const encoded = key.slice(37).replace(/-/g, '+').replace(/_/g, '/');
 try {
  return new TextDecoder().decode(Uint8Array.from(atob(encoded), c => c.charCodeAt(0)));
 } catch {
  return 'مرفق';
 }
}

function attachmentKey(name) {
 const bytes = new TextEncoder().encode(name);
 const encoded = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
 return crypto.randomUUID() + '-' + encoded;
}

function adminLinkAddress(value) {
 try {
  const url = new URL(value);
  if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) return url.href;
 } catch {}
 return null;
}

function attachAdminPanel() {
 const panel = document.createElement('section');
 panel.innerHTML = '<h2>الروابط والمرفقات</h2>'
  + '<form id="admin-link-form">' + input('عنوان الرابط', 'title', 'text', 'maxlength="160"')
  + input('عنوان الويب', 'url', 'url', 'maxlength="2048"') + '<button>حفظ الرابط</button></form>'
  + '<form id="admin-file-form"><label>اختر صورًا أو مستندات<input name="files" type="file" required multiple accept="' + attachmentTypes + '"></label>'
  + '<p class="muted">المرفقات خاصة بمشرفي المدرسة. الحد الأقصى 20 ميغابايت لكل ملف.</p><button>رفع الملفات</button></form>'
  + '<p role="status" class="muted"></p><div id="admin-link-list"></div><div id="admin-file-list"></div>';
 $('#view').appendChild(panel);
 const scope = school;
 const session = token;
 const message = panel.querySelector('[role=status]');
 const linkList = panel.querySelector('#admin-link-list');
 const fileList = panel.querySelector('#admin-file-list');
 const active = () => panel.isConnected && school === scope && token === session;
 const objectPath = name => attachmentBucket + '/' + encodeURIComponent(scope) + '/' + encodeURIComponent(name);
 const apiHeaders = {apikey: KEY, Authorization: 'Bearer ' + session};

 async function refresh() {
  const links = await http('/rest/v1/v6_admin_links?select=title,url&school_id=eq.' + scope + '&order=created_at.desc,id.asc');
  const files = [];
  for (let offset = 0; ; offset += 100) {
   if (!active()) return;
   const batch = await http(attachmentObject + 'list/' + attachmentBucket, {
    method: 'POST',
    body: JSON.stringify({prefix: scope, limit: 100, offset, sortBy: {column: 'name', order: 'asc'}})
   });
   files.push(...batch.filter(file => file.id && typeof file.name === 'string'));
   if (batch.length < 100) break;
  }
  if (!active()) return;
  linkList.innerHTML = '<h3>الروابط المحفوظة</h3>' + list(links, link => {
   const url = adminLinkAddress(link.url);
   return url ? '<p><a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(link.title) + '</a></p>' : '';
  });
  fileList.innerHTML = '<h3>الملفات المرفقة</h3>' + list(files, (file) =>
   '<p><button class="alt" type="button" data-file="' + esc(file.name) + '">تنزيل ' + esc(attachmentName(file.name)) + '</button></p>');
 }

 function handleForm(selector, save) {
  panel.querySelector(selector).addEventListener('submit', async event => {
   event.preventDefault();
   const form = event.currentTarget;
   const button = form.querySelector('button');
   if (button.disabled || !active()) return;
   button.disabled = true;
   message.textContent = 'جارٍ الحفظ…';
   try {
    await save(new FormData(form));
    form.reset();
    message.textContent = 'تم الحفظ.';
    await refresh();
   } catch (error) {
    message.textContent = error.message;
   } finally {
    button.disabled = false;
   }
  });
 }

 handleForm('#admin-link-form', async data => {
  const title = data.get('title').trim();
  const url = adminLinkAddress(data.get('url'));
  if (!url || !title) throw Error('أدخل عنوانًا ورابط ويب صالحًا.');
  try {
   await http('/rest/v1/v6_admin_links', {method: 'POST', body: JSON.stringify({school_id: scope, title, url})});
  } catch {
   throw Error('تعذر حفظ الرابط.');
  }
 });

 handleForm('#admin-file-form', async data => {
  const files = data.getAll('files');
  let saved = 0;
  for (const file of files) {
   if (!active()) return;
   if (!file.size || file.size > 20 * 1024 * 1024) {
    throw Error('الملف «' + file.name + '» فارغ أو يتجاوز الحد المسموح. تم رفع ' + saved + ' من ' + files.length + '.');
   }
   const result = await fetch(BASE + attachmentObject + objectPath(attachmentKey(file.name)), {
    method: 'POST',
    headers: {...apiHeaders, 'Content-Type': file.type || 'application/octet-stream'},
    body: file
   }).catch(() => null);
   if (!result?.ok) {
    await refresh().catch(() => {});
    throw Error('تعذر رفع «' + file.name + '». تم تأكيد رفع ' + saved + ' من ' + files.length + '.');
   }
   saved++;
  }
 });

 fileList.addEventListener('click', async event => {
  const button = event.target.closest('button[data-file]');
  if (!button || button.disabled || !active()) return;
  button.disabled = true;
  try {
   const result = await fetch(BASE + attachmentObject + 'authenticated/' + objectPath(button.dataset.file), {
    headers: apiHeaders, cache: 'no-store'
   });
   if (!result.ok) throw Error();
   const contents = await result.blob();
   if (!active()) return;
   const url = URL.createObjectURL(contents);
   const link = document.createElement('a');
   link.href = url;
   link.download = attachmentName(button.dataset.file);
   link.click();
   setTimeout(() => URL.revokeObjectURL(url), 30000);
  } catch {
   message.textContent = 'تعذر تنزيل المرفق.';
  } finally {
   button.disabled = false;
  }
 });

 refresh().catch(() => { if (active()) message.textContent = 'تعذر تحميل الروابط والمرفقات.'; });
}

const renderWithoutAttachments = render;
render = function () {
 renderWithoutAttachments();
 if (page === 'settings' && supervisor()) attachAdminPanel();
};
