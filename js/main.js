// Практическая работа: типы данных, операторы и функции.
function formatPrice(price) {
  return price.toLocaleString('ru-RU') + ' ₽';
}
function calculateDiscount(price, discount) {
  return Math.round(price * (100 - discount) / 100 * 100) / 100;
}
function getProductStatus(product) {
  if (!product.inStock) return 'Нет в наличии';
  if (product.inStock && product.discount > 0) return 'В наличии, со скидкой';
  return 'В наличии';
}
function getProductDescription(product) {
  return `${product.name} — ${formatPrice(product.price)}. ${getProductStatus(product)}.`;
}
// Демонстрация функций в консоли без изменения цен в интерфейсе.
const exampleProduct = products[0];
console.group('Практическая работа — JavaScript');
console.log('Объект товара:', exampleProduct);
console.log('Цена:', formatPrice(exampleProduct.price));
console.log('Цена со скидкой:', formatPrice(calculateDiscount(exampleProduct.price, exampleProduct.discount)));
console.log('Статус:', getProductStatus(exampleProduct));
console.log('Описание:', getProductDescription(exampleProduct));
console.groupEnd();

document.addEventListener('DOMContentLoaded', () => {
  const toast = document.createElement('div');
  toast.className = 'site-toast'; toast.setAttribute('role', 'status');
  document.body.append(toast);
  let toastTimer;
  function notify(message) {
    toast.textContent = message; toast.classList.add('is-visible');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 3500);
  }
  document.addEventListener('cart:notice', e => notify(e.detail));
  const themeButton = document.querySelector('.theme-toggle');
  function applyTheme(dark) {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    themeButton?.setAttribute('aria-pressed', String(dark));
    if (themeButton) themeButton.textContent = dark ? '☀' : '☾';
  }
  try { applyTheme(localStorage.getItem('uyuthouse-theme') === 'dark'); } catch { applyTheme(false); }
  themeButton?.addEventListener('click', () => {
    const dark = document.documentElement.dataset.theme !== 'dark';
    document.documentElement.classList.add('theme-animate'); applyTheme(dark);
    try { localStorage.setItem('uyuthouse-theme', dark ? 'dark' : 'light'); } catch {}
    notify(dark ? 'Включена тёмная тема' : 'Включена светлая тема');
  });
  const dataEl = document.getElementById('product-data');
  let currentProduct = null;
  if (dataEl) {
    const items = products;
    currentProduct = items.find(x => x.id === new URLSearchParams(location.search).get('id'));
    if (currentProduct) {
      const set = (id, value) => { const el = document.getElementById(id); if(el) el.textContent = value; };
      document.getElementById('product-detail').hidden = false;
      document.getElementById('product-reviews').hidden = false;
      set('detail-crumb',currentProduct.name);
      set('detail-title',currentProduct.name);
      set('detail-description',currentProduct.description);
      set('detail-price',formatPrice(currentProduct.price));
      set('detail-category',({textile:'Текстиль',kitchen:'Кухня',decor:'Декор'})[currentProduct.category]);
      set('detail-table-price',formatPrice(currentProduct.price));
      const img = document.getElementById('detail-image'); img.src=currentProduct.image; img.srcset=currentProduct.image.replace(".webp", "-240.webp") + " 240w, " + currentProduct.image + " 418w"; img.sizes="(max-width: 899px) 85vw, 540px"; img.alt=currentProduct.alt;
      document.getElementById('detail-order').dataset.product=currentProduct.name;
    } else document.getElementById('detail-not-found').hidden = false;
  }
  const dialog=document.getElementById('order-dialog');
  const form=document.getElementById('order-form');
  const selected=document.getElementById('order-product');
  document.querySelectorAll('.product-card__button').forEach(btn=>btn.addEventListener('click',()=>{
    if (!dialog) return;
    if(selected) selected.value=btn.dataset.product||currentProduct?.name||'';
    const sizeField=document.getElementById('order-size-field');
    const size=document.getElementById('order-size');
    if(sizeField&&size){ const needs=(selected?.value||'').includes('тапочки'); sizeField.hidden=!needs; size.required=needs; size.value=''; }
    dialog.showModal();
  }));
  document.getElementById('favorites-grid')?.addEventListener('click',e=>{const btn=e.target.closest('.product-card__button');if(!btn||!dialog)return;if(selected)selected.value=btn.dataset.product||'';dialog.showModal();});
  document.getElementById('close-order-dialog')?.addEventListener('click',()=>dialog?.close());
  const delivery=document.getElementById('order-delivery'), address=document.getElementById('order-address');
  delivery?.addEventListener('change',()=>{
    const pickup=delivery.value==='pickup';
    const label=document.getElementById('order-address-label'); if(label) label.textContent=pickup?'Пункт самовывоза':'Адрес доставки';
    if(address){address.placeholder=pickup?'Укажите удобный пункт выдачи':'Укажите адрес доставки';address.value='';}
  });
  form?.addEventListener('submit',event=>{
    event.preventDefault();
    if(!form.checkValidity()){form.reportValidity();return;}
    dialog?.close(); form.reset(); notify('Заявка оформлена');
    const status=document.getElementById('success-message'); if(status){status.hidden=false;status.scrollIntoView({block:'center',behavior:'smooth'});}
  });
  const cards=[...document.querySelectorAll('.catalog-products .product-card')];
  const categoryButtons=[...document.querySelectorAll('.catalog-filters__category')];
  let category='all';
  const filter=()=>{
    const min=document.getElementById('price-from')?.value;
    const max=document.getElementById('price-to')?.value;
    let count=0;
    cards.forEach(card=>{
      const price=Number(card.dataset.price);
      const show=(category==='all'||card.dataset.category===category)&&(!min||price>=Number(min))&&(!max||price<=Number(max));
      card.hidden=!show;if(show)count++;
    });
    const empty=document.querySelector('.catalog-products__empty');if(empty)empty.hidden=count>0;
  };
  categoryButtons.forEach(btn=>btn.addEventListener('click',()=>{
    category=btn.dataset.category;
    categoryButtons.forEach(b=>{const active=b===btn;b.classList.toggle('catalog-filters__category--active',active);b.setAttribute('aria-pressed',String(active));});
    filter();
  }));
  document.querySelector('.catalog-filters__form')?.addEventListener('submit',e=>{e.preventDefault();filter();});
  if(currentProduct){
    const key='uyuthouse-reviews-'+currentProduct.id;
    const list=document.getElementById('review-list');
    const read=()=>{try {const x=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(x)?x:[];}catch{return [];}};
    const render=()=>{
      list.replaceChildren();const reviews=read();
      if(!reviews.length){const p=document.createElement('p');p.textContent='Пока нет отзывов. Будьте первым!';list.append(p);return;}
      reviews.forEach(r=>{
        const article=document.createElement('article');article.className='reviews__card';
        const name=document.createElement('h3');name.textContent=r.name;
        const rating=document.createElement('p');rating.className='reviews__rating';rating.textContent='★'.repeat(r.rating)+'☆'.repeat(5-r.rating);
        const body=document.createElement('p');body.textContent=r.message;
        article.append(name,rating,body);list.append(article);
      });
    };render();
    document.getElementById('review-form')?.addEventListener('submit',e=>{
      e.preventDefault();const f=e.currentTarget;if(!f.reportValidity())return;
      const reviews=read();reviews.unshift({name:f.elements.name.value.trim(),rating:Number(f.elements.rating.value),message:f.elements.message.value.trim()});
      try{localStorage.setItem(key,JSON.stringify(reviews));f.reset();render();notify('Отзыв добавлен');}catch{alert('Не удалось сохранить отзыв в этом браузере.');}
    });
  }
  // Один обработчик для всех кнопок избранного, включая страницу товара.
  const favoritesKey = 'uyuthouse-favorites';
  const getFavorites = () => { try { const data = JSON.parse(localStorage.getItem(favoritesKey) || '[]'); return Array.isArray(data) ? data : []; } catch { return []; } };
  const detailFavorite = document.getElementById('detail-favorite');
  if (detailFavorite && currentProduct) detailFavorite.dataset.favoriteId = currentProduct.id;
  const updateFavoriteButtons = () => {
    const saved = getFavorites();
    document.querySelectorAll('[data-favorite-id]').forEach(button => {
      const active = saved.includes(button.dataset.favoriteId);
      button.textContent = button === detailFavorite ? (active ? '♥ В избранном' : '♡ В избранное') : (active ? '♥' : '♡');
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute('aria-label', 'Избранное: ' + (button.closest('.product-card')?.querySelector('.product-card__title')?.textContent.trim() || currentProduct?.name || 'товар'));
      button.classList.toggle('is-favorite', active);
    });
  };
  const renderFavorites = () => {
    const grid = document.getElementById('favorites-grid');
    if (grid) {
      const saved = getFavorites();
      const template = document.getElementById('favorite-card-template');
      grid.replaceChildren();
      template?.content.querySelectorAll('.product-card').forEach(card => {
        if (saved.includes(card.querySelector('[data-favorite-id]')?.dataset.favoriteId)) grid.append(card.cloneNode(true));
      });
      const empty = document.getElementById('favorites-empty');
      if (empty) empty.hidden = grid.children.length > 0;
    }
    updateFavoriteButtons();
  };
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-favorite-id]');
    if (!button) return;
    event.preventDefault();
    const id = button.dataset.favoriteId, saved = getFavorites(), active = saved.includes(id);
    try { localStorage.setItem(favoritesKey, JSON.stringify(active ? saved.filter(x => x !== id) : [...saved, id])); }
    catch { notify('Не удалось сохранить избранное'); return; }
    renderFavorites();
    if (!button.isConnected) (document.querySelector('#favorites-grid [data-favorite-id]') || document.querySelector('#favorites-empty a'))?.focus();
    notify(active ? 'Товар удалён из избранного' : 'Товар добавлен в избранное');
  });
  window.addEventListener('storage', event => { if (event.key === favoritesKey || event.key === null) renderFavorites(); });
  renderFavorites();
  document.getElementById('feedback-form')?.addEventListener('submit',e=>{e.preventDefault();if(e.currentTarget.reportValidity()){document.getElementById('feedback-result').hidden=false;e.currentTarget.reset();notify('Сообщение принято');}});
});
