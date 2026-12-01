document.addEventListener('DOMContentLoaded', () => {
  const key = 'uyuthouse-cart';
  const byId = id => document.getElementById(id);
  const product = id => products.find(p => p.id === id);
  const money = n => n.toLocaleString('ru-RU') + ' ₽';
  const notice = detail => document.dispatchEvent(new CustomEvent('cart:notice', {detail}));
  function read() { try { const raw = JSON.parse(localStorage.getItem(key) || '{}'); return Object.fromEntries(products.filter(p => Number.isInteger(raw?.[p.id]) && raw[p.id] > 0).map(p => [p.id, Math.min(99,raw[p.id])])); } catch { return {}; } }
  let cart = read(), selected = new Set(Object.keys(cart)), pending = [];
  function save() { try { localStorage.setItem(key, JSON.stringify(cart)); return true; } catch { cart = read(); notice('Не удалось сохранить корзину'); return false; } }
  function buttonProduct(b) {
    return b.id === 'detail-cart' ? product(new URLSearchParams(location.search).get('id')) : products.find(p => p.name === b.dataset.cartName);
  }
  function syncButtons() {
    document.querySelectorAll('button[data-cart-name], #detail-cart').forEach(b => {
      const p = buttonProduct(b); if (!p) return;
      const qty = cart[p.id] || 0;
      b.textContent = qty ? 'В корзине · ' + qty + ' шт.' : 'В корзину';
      b.classList.toggle('is-in-cart', !!qty);
      let controls = b.closest('.cart-add-controls');
      if (!controls) {
        controls = document.createElement('span');
        controls.className = 'cart-add-controls';
        b.before(controls);
        controls.append(b);

        for (const [step, symbol, label] of [
          [-1, '−', 'Уменьшить количество'],
          [1, '+', 'Увеличить количество']
        ]) {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'button button--secondary cart-add-step';
          button.dataset.cartAdjust = p.id;
          button.dataset.adjustStep = String(step);
          button.textContent = symbol;
          button.setAttribute('aria-label', label + ': ' + p.name);
          if (step === -1) controls.prepend(button);
          else controls.append(button);
        }
      }
      controls.classList.toggle('has-quantity', !!qty);
      controls.querySelectorAll('.cart-add-step').forEach(button => {
        button.hidden = !qty;
      });
      controls.querySelector('[data-adjust-step="1"]').disabled = qty >= 99;
    });
  }
  function count() { const el = byId('cart-count'); if (el) el.textContent = 'Товаров в корзине: ' + Object.values(cart).reduce((a,b)=>a+b,0) + ' шт.'; }
  function total(ids) { return ids.reduce((sum,id)=>sum+product(id).price*cart[id],0); }
  function summary() { const ids=Object.keys(cart).filter(id=>selected.has(id)); const all=byId('cart-all'); all.checked=ids.length===Object.keys(cart).length && ids.length>0; all.indeterminate=ids.length>0&&!all.checked; byId('cart-total').textContent='Выбрано: '+ids.reduce((n,id)=>n+cart[id],0)+' шт. · '+money(total(ids)); byId('cart-checkout').disabled=!ids.length; }
  function render() { syncButtons(); count(); const list=byId('cart-list'); if(!list)return; const ids=Object.keys(cart); byId('cart-empty').hidden=!!ids.length; byId('cart-layout').hidden=!ids.length; list.innerHTML=ids.map(id=>{const p=product(id);return `<article class="cart-item"><input type="checkbox" data-select="${id}" aria-label="Выбрать: ${p.name}" ${selected.has(id)?'checked':''}><a href="product.html?id=${id}"><img src="${p.image}" alt="${p.alt}" width="100" height="100"></a><div class="cart-item-info"><a href="product.html?id=${id}"><strong>${p.name}</strong></a><p>${money(p.price)} за шт.</p><div class="cart-quantity"><button type="button" data-step="-1" data-id="${id}" aria-label="Уменьшить количество: ${p.name}" >−</button><span>${cart[id]}</span><button type="button" data-step="1" data-id="${id}" aria-label="Увеличить количество: ${p.name}" ${cart[id]===99?'disabled':''}>+</button></div><strong>${money(p.price*cart[id])}</strong><div class="cart-actions"><button class="button button--secondary" type="button" data-single="${id}">Заказать</button><button class="button button--secondary" type="button" data-remove="${id}">Удалить</button></div></div></article>`}).join(''); summary(); }
  function add(p) { if(!p)return; cart=read(); if((cart[p.id]||0)>=99){notice('Максимум 99 единиц товара');return;} cart[p.id]=(cart[p.id]||0)+1; selected.add(p.id); if(save())notice('Товар добавлен в корзину'); render(); }
  // Уменьшение количества: при нуле товар удаляется полностью.
  function decrease(id) {
    cart = read();
    if (!cart[id]) return;

    if (cart[id] === 1) {
      delete cart[id];
      selected.delete(id);
    } else {
      cart[id] -= 1;
    }

    if (save()) {
      notice(cart[id] ? 'Количество товара уменьшено' : 'Товар удалён из корзины');
    }
    render();
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-cart-adjust]');
    if (!button) return;

    const id = button.dataset.cartAdjust;
    if (button.dataset.adjustStep === '1') {
      add(product(id));
    } else {
      const mainButton = button.parentElement.querySelector('[data-cart-name], #detail-cart');
      decrease(id);
      if (!cart[id]) mainButton?.focus();
    }
  });

  function checkout(ids) { pending=ids.filter(id=>cart[id]); if(!pending.length)return; byId('cart-form').reset(); byId('cart-order-lines').replaceChildren(); pending.forEach(id=>{const line=document.createElement('p');line.textContent=product(id).name+' × '+cart[id]+' — '+money(product(id).price*cart[id]);byId('cart-order-lines').append(line);}); const sum=document.createElement('strong');sum.textContent='Итого: '+money(total(pending));byId('cart-order-lines').append(sum); const size=pending.includes('item-1');byId('cart-size-field').hidden=!size;byId('cart-size').required=size;byId('cart-dialog').showModal(); }
  document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return; if(b.dataset.cartPlus){add(product(b.dataset.cartPlus));return;} if(b.dataset.cartName||b.id==='detail-cart'){const p=buttonProduct(b);if(p){if(cart[p.id])location.href='cart.html';else add(p);}return;} if(b.dataset.single)checkout([b.dataset.single]); if(b.dataset.remove){delete cart[b.dataset.remove];selected.delete(b.dataset.remove);if(save())notice('Товар удалён из корзины');render();(byId('cart-list').querySelector('button')||byId('cart-empty').querySelector('a'))?.focus();} if(b.dataset.step){const id=b.dataset.id;if(b.dataset.step==='-1'){decrease(id);}else{add(product(id));}const next=byId('cart-list').querySelector(`[data-id="${id}"][data-step="${b.dataset.step}"]`);if(next?.disabled)byId('cart-list').querySelector(`[data-id="${id}"]:not(:disabled)`)?.focus();else if(next)next.focus();else (byId('cart-list').querySelector('button')||byId('cart-empty').querySelector('a'))?.focus();}});
  byId('cart-list')?.addEventListener('change',e=>{const id=e.target.dataset.select;if(!id)return;if(e.target.checked)selected.add(id);else selected.delete(id);summary();});
  byId('cart-all')?.addEventListener('change',e=>{selected=new Set(e.target.checked?Object.keys(cart):[]);render();});
  byId('cart-checkout')?.addEventListener('click',()=>checkout(Object.keys(cart).filter(id=>selected.has(id))));
  byId('cart-checkout-all')?.addEventListener('click',()=>checkout(Object.keys(cart)));
  byId('cart-cancel')?.addEventListener('click',()=>byId('cart-dialog').close());
  byId('cart-form')?.addEventListener('submit',e=>{e.preventDefault();pending.forEach(id=>{delete cart[id];selected.delete(id);});if(!save()){render();return;}byId('cart-dialog').close();render();byId('cart-result').hidden=false;notice('Заявка оформлена');});
  window.addEventListener('storage',e=>{if(e.key===key||e.key===null){byId('cart-dialog')?.close();cart=read();selected=new Set(Object.keys(cart));render();}});
  const favoritesGrid = byId('favorites-grid');
  if (favoritesGrid) new MutationObserver(records => { if(records.some(r => [...r.addedNodes].some(n => n.nodeType === 1 && n.matches('.product-card')))) syncButtons(); }).observe(favoritesGrid,{childList:true});
  window.addEventListener('pageshow',()=>{cart=read();render();});
  render();
});
