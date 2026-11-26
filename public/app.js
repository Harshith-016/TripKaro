'use strict';
const view = document.getElementById('view');
let meta = null;
let draft = null; // item being booked
let prefill = {};

// Builds DOM nodes. Text is always added as text nodes, never parsed as HTML.
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'class') el.className = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

// Compact inline SVG icon set: consistent stroke weight, colour and sizing without an icon dependency.
function icon(name, size = 16) {
  const paths = {
    plane: ['M3 10.5 21 3l-7.5 18-2.2-7.3L3 10.5Z', 'M11.3 13.7 16 9'],
    hotel: ['M3 21V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v16', 'M3 11h18', 'M7 7h2', 'M15 7h2', 'M7 15h2', 'M15 15h2', 'M10 21v-4h4v4'],
    heart: ['M20.8 8.7c0 5.1-8.8 11.1-8.8 11.1S3.2 13.8 3.2 8.7A4.7 4.7 0 0 1 12 6.2a4.7 4.7 0 0 1 8.8 2.5Z'],
    bag: ['M5 8h14l1 13H4L5 8Z', 'M9 8V6a3 3 0 0 1 6 0v2'],
    user: ['M20 21a8 8 0 0 0-16 0', 'M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z'],
    help: ['M4 5h16v11H8l-4 4V5Z', 'M9.5 9a2.5 2.5 0 1 1 4.4 1.6c-1 .9-1.9 1.2-1.9 2.4', 'M12 16.5h.01'],
    shield: ['M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z', 'm9 12 2 2 4-4'],
    login: ['M10 17l5-5-5-5', 'M15 12H3', 'M12 3h6a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-6'],
    logout: ['M14 17l5-5-5-5', 'M19 12H7', 'M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5'],
    search: ['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z', 'm21 21-4.4-4.4'],
    ticket: ['M3 8a2 2 0 0 0 0 4v4h18v-4a2 2 0 0 1 0-4V4H3v4Z', 'M13 4v2', 'M13 10v2', 'M13 16v2'],
    sparkles: ['m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z', 'm19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z'],
    chart: ['M4 19V5', 'M4 19h17', 'm7 15 4-4 3 2 5-6'],
    compass: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z', 'm15.5 8.5-2.2 4.8-4.8 2.2 2.2-4.8 4.8-2.2Z'],
    calendar: ['M4 5h16v16H4z', 'M8 3v4', 'M16 3v4', 'M4 10h16'],
    users: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M22 21v-2a4 4 0 0 0-3-3.9', 'M16 3.1a4 4 0 0 1 0 7.8'],
    building: ['M3 21h18', 'M5 21V7l7-4 7 4v14', 'M9 9h.01', 'M15 9h.01', 'M9 13h.01', 'M15 13h.01', 'M10 21v-4h4v4'],
    arrow: ['M5 12h14', 'm13 6 6 6-6 6'],
    share: ['M12 16V3', 'm7 8 5-5 5 5', 'M5 13v7h14v-7'],
    check: ['m5 12 4 4L19 6'],
    wallet: ['M3 6h18v14H3z', 'M3 6V4h15', 'M16 12h5', 'M17 12h.01'],
    clock: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z', 'M12 6v6l4 2'],
  };
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('width', size); svg.setAttribute('height', size);
  svg.setAttribute('fill', 'none'); svg.setAttribute('stroke', 'currentColor'); svg.setAttribute('stroke-width', '1.75');
  svg.setAttribute('stroke-linecap', 'round'); svg.setAttribute('stroke-linejoin', 'round'); svg.setAttribute('aria-hidden', 'true');
  (paths[name] || paths.sparkles).forEach((d) => { const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('d', d); svg.append(path); });
  return svg;
}

const money = (n) => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const when = (ms) => new Date(ms).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });
const day = (offset) => new Date(Date.now() + 19800000 + offset * 86400000).toISOString().slice(0, 10);
const badge = (value) => h('span', { class: `badge ${value}` }, value.replace('_', ' '));
const actionIcon = (label) => {
  const text = String(label).toLowerCase();
  if (/book|pay|reserve/.test(text)) return 'ticket';
  if (/wish|save/.test(text)) return 'heart';
  if (/share|copy/.test(text)) return 'share';
  if (/print|voucher|e-ticket/.test(text)) return 'ticket';
  if (/sign in|login/.test(text)) return 'login';
  if (/sign out|logout/.test(text)) return 'logout';
  if (/search/.test(text)) return 'search';
  if (/update|save preference/.test(text)) return 'check';
  return null;
};
const button = (label, onclick, cls = '', props = {}) => {
  const glyph = actionIcon(label);
  return h('button', { type: 'button', class: `btn ${cls}`, onclick, ...props },
    glyph ? icon(glyph, 15) : null, h('span', {}, label));
};

let toastTimer;
function toast(message, isError) {
  const t = document.getElementById('toast');
  t.textContent = message;
  t.className = isError ? 'error' : '';
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 5000);
}

async function api(path, body) {
  const res = await fetch(`/api/${path}`, body === undefined ? {} : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'TripKaro' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({ error: 'Server unavailable' }));
  if (res.status === 401 && meta?.user && path !== 'login') {
    meta.user = null;
    go('login');
  }
  if (!res.ok) throw new Error(data.error);
  return data;
}

// Runs an action and shows any error as a message.
const run = (fn) => async (event) => {
  event?.preventDefault();
  try { await fn(event); } catch (err) { toast(err.message, true); }
};

function field(label, name, props = {}) {
  return h('label', {}, label, h('input', { name, ...props }));
}
function select(label, name, options, value) {
  const el = h('select', { name }, options.map((o) => {
    const [v, text] = Array.isArray(o) ? o : [o, o];
    return h('option', { value: v }, text);
  }));
  if (value !== undefined) el.value = value;
  return h('label', {}, label, el);
}
const values = (form) => Object.fromEntries(new FormData(form));
function form(onsubmit, submitLabel, ...children) {
  const glyph = actionIcon(submitLabel) || 'arrow';
  return h('form', { class: 'card form-card', onsubmit: run((e) => onsubmit(values(e.target), e.target)) },
    ...children, h('div', { class: 'actions' }, h('button', { type: 'submit', class: 'btn' }, icon(glyph, 15), h('span', {}, submitLabel))));
}
function page(title, ...children) {
  const searchPage = title === 'Search flights' || title === 'Search hotels';
  const copy = {
    'Search flights': ['PLAN YOUR NEXT ESCAPE', 'Compare routes, departure times and fares in one place. Your next journey starts here.'],
    'Search hotels': ['STAYS WORTH THE JOURNEY', 'Explore hand-picked demo stays and find a place that feels like part of the trip.'],
    'My Trips': ['YOUR TRAVEL SPACE', 'Every booking, ticket and journey update — organised in one calm place.'],
    'Wishlist': ['SAVED FOR LATER', 'Keep the places and flights you love close at hand.'],
    'Profile': ['YOUR ACCOUNT', 'Manage traveller details and your preferred demo payment method.'],
    'Help & Customer Care': ['WE ARE HERE TO HELP', 'Send a request and keep track of your support conversations.'],
    'Sign in or register': ['WELCOME TO TRIPKARO', 'Sign in to manage bookings, save favourites and keep your journeys together.'],
    'Checkout': ['ALMOST THERE', 'Review your traveller details and fare summary before confirming your demo booking.'],
    'Operations dashboard': ['TRIPKARO CONTROL CENTRE', 'A clear, at-a-glance view of travel inventory, customer bookings and service health.'],
    'Administration': ['TRIPKARO CONTROL CENTRE', 'Manage bookings, inventory and customer support from one workspace.'],
  };
  const [eyebrow, subtitle] = copy[title] || ['TRIPKARO · YOUR JOURNEY, SIMPLIFIED', 'Everything you need for a smoother travel experience.'];
  const heading = h('header', { class: `page-heading${searchPage ? ' search-heading' : ''}` },
    h('div', { class: 'heading-copy' }, h('div', { class: 'eyebrow' }, icon(searchPage ? (title.includes('flights') ? 'plane' : 'hotel') : 'sparkles', 14), eyebrow),
      h('h1', {}, title), h('p', { class: 'page-subtitle' }, subtitle)),
    searchPage ? h('div', { class: 'heading-aside' }, h('span', { class: 'live-dot' }), 'DEMO INVENTORY · INSTANT SEARCH') : null);
  view.replaceChildren(heading, ...children.flat().filter(Boolean));
}
const empty = (text) => h('p', { class: 'card muted' }, text);

function go(route) {
  if (location.hash === `#/${route}`) render();
  else location.hash = `#/${route}`;
}

function drawNav() {
  const current = location.hash.slice(2) || 'flights';
  const links = [['flights', 'Flights'], ['hotels', 'Hotels']];
  if (meta.user) links.push(['wishlist', 'Wishlist'], ['trips', 'My Trips'], ['profile', 'Profile']);
  links.push(['help', 'Help']);
  if (meta.user?.role === 'admin') links.push(['admin', 'Admin']);
  const glyphs = { flights: 'plane', hotels: 'hotel', wishlist: 'heart', trips: 'bag', profile: 'user', help: 'help', admin: 'shield' };
  const nodes = links.map(([r, label]) => h('a', { href: `#/${r}`, 'aria-current': r === current ? 'page' : null }, icon(glyphs[r], 16), h('span', {}, label)));
  nodes.push(meta.user
    ? h('button', { type: 'button', onclick: run(async () => { await api('logout', {}); meta.user = null; toast('Signed out'); go('flights'); }) }, icon('logout', 15), h('span', {}, `Sign out · ${meta.user.username}`))
    : h('a', { href: '#/login' }, icon('login', 15), h('span', {}, 'Sign in')));
  document.getElementById('nav').replaceChildren(...nodes);
}

// ---- Search ----
async function share(type, item) {
  const url = `${location.origin}/?${type}=${encodeURIComponent(item.id)}`;
  const summary = type === 'flight'
    ? `${item.airline} ${item.code}, ${item.from} to ${item.to}, ${item.date} ${item.time} IST, from ${money(item.fare)}`
    : `${item.name}, ${item.city}: ${item.stars}-star, ${money(item.pricePerNight)} per night`;
  try {
    await navigator.clipboard.writeText(`${summary}\n${url}`);
    toast('Summary and link copied');
  } catch {
    prompt('Copy this link', url);
  }
}

function listing(type, item, search) {
  const key = `${type}:${item.id}`;
  const saved = meta.user?.wishlist.includes(key);
  const book = () => {
    draft = { type, item, search };
    if (!meta.user) { toast('Sign in to continue booking'); go('login'); } else go('checkout');
  };
  const info = type === 'flight'
    ? [h('h3', {}, `${item.airline} ${item.code}`),
      h('p', {}, `${item.from} → ${item.to} · ${item.date} at ${item.time} IST`),
      h('p', { class: 'muted' }, `${Math.floor(item.duration / 60)}h ${item.duration % 60}m · ${item.stops ? `${item.stops} stop` : 'Non-stop'} · ${item.seatsLeft} seats left`),
      badge(item.status)]
    : [h('h3', {}, item.name),
      h('p', {}, `${item.city} · ${'★'.repeat(item.stars)} · rated ${item.rating}`),
      h('p', { class: 'muted' }, `${item.amenities.join(', ')} · ${item.roomsLeft} rooms left`)];
  return h('article', { class: `card listing-card ${type}-listing-card` },
    h('div', { class: 'row' }, h('div', { class: 'listing-info' },
      h('div', { class: 'listing-type-icon' }, icon(type === 'flight' ? 'plane' : 'hotel', 20)),
      h('div', {}, ...info)),
      h('div', { class: 'price' }, money(type === 'flight' ? item.fare : item.pricePerNight),
        h('p', { class: 'muted' }, type === 'flight' ? 'per traveller, before taxes' : 'per night, before taxes'))),
    h('div', { class: 'actions' },
      button('Book', book, '', { disabled: item.status === 'CANCELLED' }),
      button(saved ? '♥ Saved' : '♡ Wishlist', run(async (e) => {
        if (!meta.user) return go('login');
        const target = e.currentTarget || e.target;
        meta.user = await api('wishlist', { type, id: item.id });
        target.textContent = meta.user.wishlist.includes(key) ? '♥ Saved' : '♡ Wishlist';
      }), 'alt'),
      button('Share', () => share(type, item), 'alt')));
}

function flightsView() {
  const p = prefill.flight || {};
  prefill.flight = null;
  const results = h('section', { 'aria-live': 'polite', class: 'results-section listing-results' });
  const search = form(async (q) => {
    const found = await api(`flights?${new URLSearchParams(q)}`);
    results.replaceChildren(h('div', { class: 'result-heading' }, h('h2', {}, 'Available flights'), h('span', {}, `${found.length} ${found.length === 1 ? 'option' : 'options'} found`)), ...(found.length
      ? found.map((f) => listing('flight', f, { pax: Number(q.travellers) }))
      : [empty('No flights match. Try another date or filter. Routes include Bengaluru to Delhi, Mumbai, Hyderabad and Chennai, Delhi to Mumbai and Kolkata, and Mumbai to Goa.')]));
  }, 'Search flights',
  h('div', { class: 'grid' },
    select('From', 'from', meta.cities, p.from || 'Bengaluru'),
    select('To', 'to', meta.cities, p.to || 'Delhi'),
    field('Departure date', 'date', { type: 'date', min: day(0), value: p.date || day(1), required: true }),
    field('Travellers', 'travellers', { type: 'number', min: 1, max: 9, value: p.travellers || 1 })),
  h('div', { class: 'grid' },
    select('Airline', 'airline', [['', 'Any'], 'IndiGo', 'Air India', 'Akasa Air', 'SpiceJet']),
    select('Stops', 'stops', [['', 'Any'], ['0', 'Non-stop'], ['1', '1 stop']]),
    field('Min price', 'minPrice', { type: 'number', min: 0 }),
    field('Max price', 'maxPrice', { type: 'number', min: 0 }),
    select('Departs', 'window', [['', 'Any time'], ['morning', 'Before 12:00'], ['afternoon', '12:00-17:00'], ['evening', 'After 17:00']]),
    select('Sort by', 'sort', [['price', 'Price'], ['departure', 'Departure time'], ['duration', 'Duration']])));
  search.classList.add('search-panel');
  page('Search flights', search, results);
  search.requestSubmit();
}

function hotelsView() {
  const p = prefill.hotel || {};
  prefill.hotel = null;
  const results = h('section', { 'aria-live': 'polite', class: 'results-section listing-results' });
  const search = form(async (q, el) => {
    q.amenities = new FormData(el).getAll('amenity').join(',');
    delete q.amenity;
    const found = await api(`hotels?${new URLSearchParams(q)}`);
    const stay = { checkIn: q.checkIn, checkOut: q.checkOut, rooms: Number(q.rooms), guests: Number(q.guests) };
    results.replaceChildren(h('div', { class: 'result-heading' }, h('h2', {}, 'Featured stays'), h('span', {}, `${found.length} ${found.length === 1 ? 'property' : 'properties'} found`)), ...(found.length ? found.map((x) => listing('hotel', x, stay)) : [empty('No hotels match these filters.')]));
  }, 'Search hotels',
  h('div', { class: 'grid' },
    select('City', 'city', meta.cities, p.city || 'Goa'),
    field('Check-in', 'checkIn', { type: 'date', min: day(0), value: p.checkIn || day(3), required: true }),
    field('Check-out', 'checkOut', { type: 'date', min: day(1), value: p.checkOut || day(5), required: true }),
    field('Rooms', 'rooms', { type: 'number', min: 1, max: 5, value: p.rooms || 1 }),
    field('Guests', 'guests', { type: 'number', min: 1, max: 15, value: p.guests || 2 })),
  h('div', { class: 'grid' },
    field('Min nightly tariff', 'minPrice', { type: 'number', min: 0 }),
    field('Max nightly tariff', 'maxPrice', { type: 'number', min: 0 }),
    select('Stars', 'stars', [['', 'Any'], ['3', '3+'], ['4', '4+'], ['5', '5']]),
    select('Sort by', 'sort', [['rating', 'Rating'], ['price', 'Price']])),
  h('div', { class: 'checks' }, meta.amenities.map((a) => h('label', {}, h('input', { type: 'checkbox', name: 'amenity', value: a }), a))));
  search.classList.add('search-panel');
  page('Search hotels', search, results);
  search.requestSubmit();
}

// ---- Checkout ----
function billTable(bill) {
  const rows = [['Base fare', bill.base], ['Seat selection', bill.seatCharges],
    [bill.coupon ? `Discount (${bill.coupon})` : 'Discount', bill.discount, '− '],
    [`GST (${bill.gstRate * 100}%)`, bill.gst], ['Convenience fee', bill.convenienceFee], ['Total', bill.total]];
  return h('table', { class: 'bill' }, h('tbody', {}, rows.map(([k, v, sign]) => h('tr', {}, h('td', {}, k), h('td', {}, `${v && sign ? sign : ''}${money(v)}`)))));
}

async function checkoutView() {
  if (!draft) return go('flights');
  const { type, search } = draft;
  const isFlight = type === 'flight';
  const item = await api(`${type}?id=${encodeURIComponent(draft.item.id)}`);
  const pax = isFlight ? search.pax || 1 : 0;
  const seats = [];
  const fareBox = h('div', { class: 'card', 'aria-live': 'polite' }, 'Calculating fare…');
  const coupon = h('input', { name: 'coupon', placeholder: Object.keys(meta.coupons).join(', '), autocomplete: 'off' });
  const options = () => ({
    type, itemId: item.id, coupon: coupon.value,
    ...(isFlight ? { pax, seats: seats.length === pax ? seats : [] } : search),
  });
  let quoteId = 0;
  const refresh = async () => {
    const mine = ++quoteId;
    try {
      const bill = await api('quote', options());
      if (mine === quoteId) fareBox.replaceChildren(h('h3', {}, 'Fare breakdown'), billTable(bill));
    } catch (err) {
      if (mine === quoteId) fareBox.replaceChildren(h('p', {}, err.message));
    }
  };

  coupon.addEventListener('change', () => refresh());
  const seatStatus = h('p', { class: 'muted' }, `Optional: pick ${pax} seat(s). Otherwise free seats are assigned.`);
  const seatMap = isFlight && h('div', { class: 'seatmap', role: 'group', 'aria-label': 'Seat map' },
    Array.from({ length: 30 }, (_, i) => h('div', { class: 'seatrow' }, [...'ABC DEF'].map((col) => {
      if (col === ' ') return h('span');
      const seat = `${i + 1}${col}`;
      const charge = i < 2 ? meta.seatCharges.front : 'AF'.includes(col) ? meta.seatCharges.window : 0;
      return h('button', {
        type: 'button', class: `seat${charge ? ' paid' : ''}`, 'aria-pressed': 'false',
        disabled: item.taken.includes(seat), title: charge ? `${seat}: +${money(charge)}` : `${seat}: free`,
        onclick: (e) => {
          const at = seats.indexOf(seat);
          if (at >= 0) seats.splice(at, 1);
          else if (seats.length < pax) seats.push(seat);
          else return toast(`You can select ${pax} seat(s)`, true);
          e.target.setAttribute('aria-pressed', String(at < 0));
          seatStatus.textContent = seats.length
            ? `Selected ${seats.join(', ')} (${seats.length} of ${pax})${seats.length < pax ? '. Seat charges apply once all are picked.' : ''}`
            : `Optional: pick ${pax} seat(s).`;
          return refresh();
        },
      }, seat);
    }))));

  const saved = meta.user.travellers;
  const travellerBlocks = Array.from({ length: pax }, (_, i) => {
    const name = h('input', { name: `name${i}`, required: true, value: saved[i]?.name });
    const age = h('input', { name: `age${i}`, type: 'number', min: 1, max: 120, required: true, value: saved[i]?.age });
    const gender = select('Gender', `gender${i}`, ['Female', 'Male', 'Other'], saved[i]?.gender || 'Female');
    return h('div', { class: 'grid' }, h('label', {}, `Traveller ${i + 1} name`, name), h('label', {}, 'Age', age), gender);
  });

  const pref = meta.user.paymentPref || { mode: 'UPI' };
  const modes = [['UPI', 'UPI'], ['NETBANKING', 'Net Banking']];
  if (!isFlight) modes.push(['PAY_AT_HOTEL', 'Pay at Hotel (up to Rs. 20,000)']);
  const upi = field('UPI ID (use a made-up one)', 'upiId', { value: pref.upiId, placeholder: 'demo@testbank', autocomplete: 'off' });
  const bank = select('Bank', 'bank', meta.banks, pref.bank || meta.banks[0]);
  const mode = select('Payment mode (simulated)', 'mode', modes, pref.mode);
  const showPayment = () => {
    const chosen = mode.querySelector('select').value;
    upi.hidden = chosen !== 'UPI';
    bank.hidden = chosen !== 'NETBANKING';
  };
  mode.addEventListener('change', showPayment);
  showPayment();

  const checkout = form(async (v) => {
    const booking = await api('book', {
      ...options(), seats, phone: v.phone, guestName: v.guestName,
      travellers: travellerBlocks.map((_, i) => ({ name: v[`name${i}`], age: v[`age${i}`], gender: v[`gender${i}`] })),
      payment: { mode: v.mode, upiId: v.upiId, bank: v.bank },
    });
    draft = null;
    toast(`Booking ${booking.id} confirmed`);
    go(`ticket/${booking.id}`);
  }, 'Pay & Book',
  isFlight ? [h('h3', {}, 'Travellers'), ...travellerBlocks, h('h3', {}, 'Seats'), seatStatus, seatMap]
    : field('Lead guest name', 'guestName', { required: true, value: saved[0]?.name }),
  h('div', { class: 'grid' }, field('Contact number (10 digits)', 'phone', { inputmode: 'numeric', required: true }),
    h('label', {}, 'Coupon code', coupon), button('Apply coupon', refresh, 'alt')),
  h('div', { class: 'grid' }, mode, upi, bank));

  const summary = isFlight
    ? `${item.airline} ${item.code} · ${item.from} → ${item.to} · ${item.date} ${item.time} IST · ${pax} traveller(s)`
    : `${item.name}, ${item.city} · ${search.checkIn} to ${search.checkOut} · ${search.rooms} room(s), ${search.guests} guest(s)`;
  page('Checkout', h('p', {}, summary), checkout, fareBox);
  return refresh();
}

// ---- Trips ----
function bookAgain(b) {
  if (b.type === 'flight') {
    prefill.flight = { from: b.from, to: b.to, travellers: b.pax, date: day(1) };
    go('flights');
  } else {
    prefill.hotel = { city: b.city, rooms: b.rooms, guests: b.guests };
    go('hotels');
  }
}

function tripCard(b) {
  const p = b.refundPreview;
  return h('article', { class: 'card' },
    h('h3', {}, b.title),
    h('p', {}, badge(b.status), b.flightStatus && badge(b.flightStatus)),
    h('p', { class: 'muted' }, `Booking ${b.id}${b.pnr ? ` · PNR ${b.pnr} · Seats ${b.seats.join(', ')}` : ''}`),
    h('p', { class: 'muted' }, b.type === 'flight' ? `${b.date} at ${b.time} IST` : `${b.checkIn} to ${b.checkOut}`, ` · Total ${money(b.bill.total)} · Paid ${money(b.paid)}`),
    h('p', { class: 'muted' }, b.history.map((x) => `${x.status.replace('_', ' ')} ${when(x.at)}`).join(' → ')),
    b.flightStatus === 'DELAYED' && b.status !== 'CANCELLED' && h('p', {}, '⚠ This flight is delayed.'),
    p && h('p', { class: 'muted' }, `If cancelled now: charge ${money(p.charge)}, refund ${money(p.refund)} (${p.note})`),
    b.refund && h('p', {}, `Refund ${money(b.refund.refund)}: ${b.refund.note}`),
    h('div', { class: 'actions' },
      button(b.type === 'flight' ? 'E-ticket' : 'Voucher', () => go(`ticket/${b.id}`), 'alt'),
      b.canCheckIn && button('Web check-in', run(async () => { await api('checkin', { id: b.id }); toast('Checked in'); render(); })),
      p && button('Cancel booking', run(async () => {
        if (!confirm(`Cancel ${b.id}? Refund: ${money(p.refund)}`)) return;
        await api('cancel', { id: b.id });
        toast('Booking cancelled');
        render();
      }), 'danger'),
      button('Book again', () => bookAgain(b), 'alt')));
}

async function tripsView() {
  const trips = await api('trips');
  page('My Trips', trips.length ? trips.map(tripCard) : empty('No trips yet.'));
}

async function ticketView(id) {
  const b = await api(`booking?id=${encodeURIComponent(id)}`);
  page(b.type === 'flight' ? 'E-ticket' : 'Hotel voucher', h('article', { class: 'card' },
    h('h3', {}, b.title), h('p', {}, badge(b.status)),
    h('p', {}, `Booking ID ${b.id}${b.pnr ? ` · PNR ${b.pnr}` : ''}`),
    h('p', {}, b.type === 'flight' ? `Departs ${b.date} at ${b.time} IST · Seats ${b.seats.join(', ')}`
      : `Check-in ${b.checkIn}, check-out ${b.checkOut} · ${b.nights} night(s), ${b.rooms} room(s)`),
    h('p', {}, `Travellers: ${b.travellers.map((t) => t.name).join(', ')} · Contact ${b.phone}`),
    h('p', {}, `Payment: ${b.payment.mode.replaceAll('_', ' ')} ${b.payment.upiId || b.payment.bank || ''} (simulated)`),
    billTable(b.bill),
    h('p', { class: 'muted' }, 'Demo document. Not valid for travel.'),
    h('div', { class: 'actions' }, button('Print', () => window.print()), button('My Trips', () => go('trips'), 'alt'))));
}

async function wishlistView() {
  const items = await api('wishlist');
  const stay = { checkIn: day(3), checkOut: day(5), rooms: 1, guests: 2 };
  page('Wishlist', items.length
    ? [h('p', { class: 'muted' }, `Hotels book for ${stay.checkIn} to ${stay.checkOut}; use Hotels search for other dates.`),
      ...items.map(({ type, item }) => listing(type, item, type === 'flight' ? { pax: 1 } : stay))]
    : empty('Nothing saved yet.'));
}

// ---- Account ----
function loginView() {
  const done = (profile) => {
    meta.user = profile;
    toast(`Signed in as ${profile.username}`);
    go(draft ? 'checkout' : 'flights');
  };
  page('Sign in or register',
    form(async (v) => done(await api('login', v)), 'Sign in', h('div', { class: 'grid' },
      field('Username', 'username', { required: true, autocomplete: 'username' }),
      field('Password', 'password', { type: 'password', required: true, autocomplete: 'current-password' }))),
    h('h2', {}, 'Create a demo account'),
    form(async (v) => done(await api('register', v)), 'Register',
      h('p', { class: 'muted' }, 'Use made-up details and a password you do not use anywhere else.'),
      h('div', { class: 'grid' },
        field('Username', 'username', { required: true, autocomplete: 'off' }),
        field('Email', 'email', { type: 'email', required: true, autocomplete: 'off' }),
        field('Mobile (10 digits)', 'mobile', { required: true, autocomplete: 'off' }),
        field('Password (6+ characters)', 'password', { type: 'password', required: true, autocomplete: 'new-password' }))));
}

function profileView() {
  const u = meta.user;
  const update = async (path, body) => { meta.user = await api(path, body); toast('Saved'); render(); };
  const pref = u.paymentPref || {};
  page('Profile',
    h('p', { class: 'card' }, `${u.username} · ${u.email} · ${u.mobile}`),
    h('h2', {}, `Saved travellers (${u.travellers.length}/6)`),
    u.travellers.map((t) => h('div', { class: 'card row' }, h('span', {}, `${t.name}, ${t.age}, ${t.gender}`),
      button('Remove', run(() => update('travellers/remove', { name: t.name })), 'danger'))),
    form((v) => update('travellers', v), 'Add traveller', h('div', { class: 'grid' },
      field('Name', 'name', { required: true }), field('Age', 'age', { type: 'number', min: 1, max: 120, required: true }),
      select('Gender', 'gender', ['Female', 'Male', 'Other']))),
    h('h2', {}, 'Preferred payment mode'),
    form((v) => update('payment', v), 'Save preference', h('div', { class: 'grid' },
      select('Mode', 'mode', [['UPI', 'UPI'], ['NETBANKING', 'Net Banking']], pref.mode || 'UPI'),
      field('UPI ID (for UPI)', 'upiId', { value: pref.upiId, placeholder: 'demo@testbank' }),
      select('Bank (for Net Banking)', 'bank', meta.banks, pref.bank || meta.banks[0]))),
    u.role !== 'admin' && [h('h2', {}, 'Delete account'), form(async (v) => {
      if (!confirm('Permanently delete your account?')) return;
      await api('account/delete', v);
      meta.user = null;
      toast('Account deleted');
      go('flights');
    }, 'Delete my account', field('Confirm your password', 'password', { type: 'password', required: true }))]);
}

async function helpView() {
  const contact = h('p', { class: 'card' }, 'TripKaro Customer Care (simulated): 1800-102-8747 · care@tripkaro.in · 24×7');
  if (!meta.user) return page('Help & Customer Care', contact, empty('Sign in to raise a complaint and read replies.'));
  const [trips, complaints] = await Promise.all([api('trips'), api('complaints')]);
  return page('Help & Customer Care', contact,
    form(async (v) => { await api('complaints', v); toast('Complaint submitted'); render(); }, 'Submit complaint',
      h('div', { class: 'grid' }, field('Subject', 'subject', { required: true }),
        select('Related booking (optional)', 'bookingId', [['', 'None'], ...trips.map((t) => [t.id, `${t.id}: ${t.title}`])])),
      h('label', {}, 'Message', h('textarea', { name: 'message', rows: 4, required: true }))),
    h('h2', {}, 'Your complaints'),
    complaints.length ? complaints.map((c) => h('article', { class: 'card' },
      h('h3', {}, c.subject), badge(c.status), h('p', {}, c.message),
      c.bookingId && h('p', { class: 'muted' }, `Booking ${c.bookingId}`),
      c.reply && h('p', {}, h('strong', {}, 'Reply: '), c.reply))) : empty('No complaints.'));
}

// ---- Admin ----
let adminDate = null;
async function adminView(data) {
  const d = data || await api('admin');
  const act = async (body) => { const next = await api('admin', body); toast('Done'); adminView(next); };
  const dates = [...new Set(d.flights.map((f) => f.date))].sort();
  if (!dates.includes(adminDate)) adminDate = dates[0];
  const picker = select('Show flights on', 'date', dates, adminDate);
  picker.addEventListener('change', (e) => { adminDate = e.target.value; adminView(d); });
  const numberBox = (label, value) => h('input', { type: 'number', value, 'aria-label': label });

  const flights = d.flights.filter((f) => f.date === adminDate).map((f) => {
    const price = numberBox(`Fare for ${f.code}`, f.fare);
    return h('article', { class: 'card' },
      h('div', { class: 'row' }, h('div', {}, h('h3', {}, `${f.airline} ${f.code}: ${f.from} → ${f.to}`),
        h('p', { class: 'muted' }, `${f.time} IST · ${f.seatsLeft} seats left`)), badge(f.status)),
      h('div', { class: 'actions' }, h('div', {}, price),
        button('Update fare', run(() => act({ action: 'setFare', id: f.id, fare: price.value })), 'alt'),
        ['ON_TIME', 'DELAYED', 'CANCELLED'].filter((s) => s !== f.status && f.status !== 'CANCELLED').map((s) => button(
          s === 'CANCELLED' ? 'Cancel flight' : `Mark ${s.replace('_', ' ').toLowerCase()}`,
          run(async () => {
            if (s === 'CANCELLED' && !confirm(`Cancel ${f.code} and fully refund its passengers?`)) return;
            await act({ action: 'setFlightStatus', id: f.id, status: s });
          }), s === 'CANCELLED' ? 'danger' : 'alt')),
        button('Remove', run(async () => {
          if (confirm(`Remove ${f.code} on ${f.date}?`)) await act({ action: 'remove', type: 'flight', id: f.id });
        }), 'danger')));
  });

  const hotels = d.hotels.map((x) => {
    const price = numberBox(`Nightly tariff for ${x.name}`, x.pricePerNight);
    const rooms = numberBox(`Rooms at ${x.name}`, x.roomsLeft);
    return h('article', { class: 'card' }, h('h3', {}, `${x.name}, ${x.city}`),
      h('div', { class: 'grid' }, h('label', {}, 'Nightly tariff', price), h('label', {}, 'Rooms available', rooms),
        button('Update', run(() => act({ action: 'setHotel', id: x.id, pricePerNight: price.value, roomsLeft: rooms.value })), 'alt'),
        button('Remove', run(async () => {
          if (confirm(`Remove ${x.name}?`)) await act({ action: 'remove', type: 'hotel', id: x.id });
        }), 'danger')));
  });

  const openComplaints = d.complaints.filter((c) => c.status === 'OPEN').length;
  const grossValue = d.bookings.reduce((sum, b) => sum + Number(b.bill?.total || 0), 0);
  const delayed = d.flights.filter((f) => f.status === 'DELAYED').length;
  const onTime = d.flights.filter((f) => f.status === 'ON_TIME').length;
  const metrics = [
    ['Flights', d.flights.length, 'plane', 'flights'],
    ['Hotel partners', d.hotels.length, 'building', 'hotels'],
    ['Active bookings', d.bookings.length, 'ticket', 'bookings'],
    ['Open requests', openComplaints, 'help', 'support'],
  ].map(([label, value, glyph, tone]) => h('article', { class: `metric-card ${tone}` },
    h('div', { class: 'metric-icon' }, icon(glyph, 20)), h('div', {}, h('small', {}, label), h('strong', {}, value))));
  const overview = h('section', { class: 'admin-dashboard' },
    h('div', { class: 'admin-hero' },
      h('div', {}, h('div', { class: 'eyebrow' }, icon('chart', 14), 'LIVE OPERATIONS OVERVIEW'),
        h('h2', {}, 'Your travel operations, at a glance.'),
        h('p', {}, 'Monitor inventory, keep bookings moving and stay on top of customer requests — all from one workspace.')),
      h('span', { class: 'admin-hero-tag' }, h('span', { class: 'live-dot' }), 'ADMIN WORKSPACE')),
    h('div', { class: 'dashboard-metrics' }, metrics),
    h('div', { class: 'admin-activity' },
      h('article', { class: 'card activity-card' }, h('div', { class: 'row' },
        h('div', {}, h('h3', {}, 'Flight service health'), h('p', { class: 'muted' }, 'Upcoming departures by current status')),
        badge(delayed ? 'DELAYED' : 'ON_TIME')),
        h('div', { class: 'status-track' },
          h('span', { class: 'on-time' }), h('span', { class: 'delayed' }), h('span', { class: 'other' })),
        h('div', { class: 'status-legend' },
          h('span', { class: 'on-time' }, h('i'), `${onTime} on time`),
          h('span', { class: 'delayed' }, h('i'), `${delayed} delayed`),
          h('span', { class: 'other' }, h('i'), `${Math.max(0, d.flights.length - onTime - delayed)} other`))),
      h('article', { class: 'card activity-card activity-highlight' },
        h('p', { class: 'eyebrow' }, 'BOOKING VALUE · ACTIVE'), h('strong', {}, money(grossValue)),
        h('p', {}, 'Combined value of active reservations currently in the system.'))));

  page('Operations dashboard', overview,
    h('div', { class: 'admin-section-title' }, h('h2', {}, 'Active bookings'), h('p', {}, `${d.bookings.length} reservations to manage`)),
    d.bookings.length ? d.bookings.map((b) => h('div', { class: 'card row' },
      h('span', {}, `${b.id} · ${b.username} · ${b.title} `, badge(b.status)),
      button('Mark completed', run(() => act({ action: 'complete', id: b.id })), 'alt'))) : empty('No active bookings.'),
    h('div', { class: 'admin-section-title' }, h('h2', {}, 'Customer support'), h('p', {}, `${openComplaints} open · ${d.complaints.length - openComplaints} resolved`)),
    d.complaints.length ? d.complaints.map((c) => (c.status === 'OPEN'
      ? form((v) => act({ action: 'resolve', id: c.id, reply: v.reply }), 'Send reply',
        h('h3', {}, `${c.subject} (${c.username})`), h('p', {}, c.message), field('Reply', 'reply', { required: true }))
      : h('div', { class: 'card' }, h('h3', {}, c.subject), badge(c.status), h('p', {}, c.reply)))) : empty('No complaints.'),
    h('div', { class: 'admin-section-title' }, h('h2', {}, 'Inventory controls'), h('p', {}, 'Create and maintain bookable demo inventory')),
    h('h3', {}, 'Add a flight'),
    form((v) => act({ action: 'addFlight', ...v }), 'Add flight', h('div', { class: 'grid' },
      field('Flight number', 'code', { required: true }), field('Airline', 'airline', { required: true }),
      select('From', 'from', meta.cities, 'Bengaluru'), select('To', 'to', meta.cities, 'Delhi'),
      field('Date', 'date', { type: 'date', min: day(0), value: day(1), required: true }),
      field('Time (IST)', 'time', { type: 'time', required: true }),
      field('Duration (min)', 'duration', { type: 'number', value: 150, required: true }),
      field('Stops', 'stops', { type: 'number', min: 0, max: 3, value: 0 }),
      field('Fare', 'fare', { type: 'number', required: true }))),
    h('h3', {}, 'Add a hotel'),
    form((v) => act({ action: 'addHotel', ...v }), 'Add hotel', h('div', { class: 'grid' },
      field('Name', 'name', { required: true }), select('City', 'city', meta.cities),
      field('Stars', 'stars', { type: 'number', min: 1, max: 5, value: 3 }),
      field('Nightly tariff', 'pricePerNight', { type: 'number', required: true }),
      field('Rooms', 'roomsLeft', { type: 'number', required: true }),
      field('Amenities (comma separated)', 'amenities', { placeholder: meta.amenities.join(',') }))),
    h('div', { class: 'admin-section-title' }, h('h2', {}, 'Flight inventory'), h('p', {}, 'Update schedules, fares and service statuses')), picker, h('div', {}, flights),
    h('div', { class: 'admin-section-title' }, h('h2', {}, 'Hotel inventory'), h('p', {}, 'Adjust nightly tariffs and room availability')), hotels);
}

// A shared link such as /?flight=ID or /?hotel=ID shows just that listing.
async function sharedView(type, id) {
  const item = await api(`${type}?id=${encodeURIComponent(id)}`);
  const search = type === 'flight' ? { pax: 1 } : { checkIn: day(3), checkOut: day(5), rooms: 1, guests: 2 };
  page(`Shared ${type}`, listing(type, item, search),
    type === 'hotel' && h('p', { class: 'muted' }, 'Booking from here uses a sample two-night stay. Search Hotels to choose dates.'),
    button('Search more', () => { history.replaceState(null, '', '/'); go(`${type}s`); }, 'alt'));
}

const routes = {
  flights: flightsView, hotels: hotelsView, login: loginView, help: helpView, checkout: checkoutView,
  trips: tripsView, ticket: ticketView, wishlist: wishlistView, profile: profileView, admin: () => adminView(),
};
const needsUser = ['checkout', 'trips', 'ticket', 'wishlist', 'profile', 'admin'];

const render = run(async () => {
  const [name = '', arg] = location.hash.slice(2).split('/');
  drawNav();
  const query = new URLSearchParams(location.search);
  const shared = ['flight', 'hotel'].find((t) => query.has(t));
  if (!name && shared) return sharedView(shared, query.get(shared));
  const route = Object.hasOwn(routes, name) ? name : 'flights';
  if (needsUser.includes(route) && !meta.user) return go('login');
  view.replaceChildren(h('p', { class: 'muted' }, 'Loading…'));
  return routes[route](arg);
});

window.addEventListener('hashchange', () => render());
run(async () => { meta = await api('meta'); await render(); })();
