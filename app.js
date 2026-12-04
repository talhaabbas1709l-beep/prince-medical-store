const STORE_NAME = "Prince Medical Store";
const STORE_AUTHOR = "Talha Abbas";
const STORE_PHONE = "0326-1530170";

const firebaseConfig = {
  apiKey: "AIzaSyBcADbwF-8l-_t9mhyP3FbHvTEKBljQg7Q",
  authDomain: "prince-ms-app.firebaseapp.com",
  projectId: "prince-ms-app",
  storageBucket: "prince-ms-app.firebasestorage.app",
  messagingSenderId: "241798740354",
  appId: "1:241798740354:web:60800f36d4e53d02fa779b"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
// Enable Firestore's encrypted-by-browser local persistence and queued offline writes.
// If another tab already owns persistence, Firebase will continue with in-memory cache.
db.enablePersistence({ synchronizeTabs: true }).catch(err => {
  console.warn('Offline persistence unavailable:', err.code || err);
});

let medicines = [], sales = [], cart = [], lang = 'en', currentUser = null, stockFilter = 'all';
let unsubMed = null, unsubSales = null;
const $ = id => document.getElementById(id);

document.addEventListener('click', e => {
  const target = e.target.closest('button, .stat, .m-card, .pos-match');
  if (!target) return;
  target.classList.remove('click-animate');
  void target.offsetWidth;
  target.classList.add('click-animate');
  const rect = target.getBoundingClientRect();
  const circle = document.createElement('span');
  const diameter = Math.max(rect.width, rect.height);
  circle.style.width = circle.style.height = `${diameter}px`;
  const point = e.changedTouches?.[0] || e;
  circle.style.left = `${point.clientX - rect.left - diameter / 2}px`;
  circle.style.top = `${point.clientY - rect.top - diameter / 2}px`;
  circle.classList.add('ripple-wave');
  const old = target.querySelector('.ripple-wave');
  if (old) old.remove();
  target.appendChild(circle);
});

function toggleDarkMode() {
  const isDark = document.body.classList.toggle('dark-mode');
  localStorage.setItem('pms_dark', isDark ? '1' : '0');
  if ($('darkBtn')) $('darkBtn').textContent = isDark ? '☀️ Light' : '🌙 Dark';
}

function exportToExcel() {
  if (!medicines.length) { showToast('No data to export.'); return; }
  const headers = ['Medicine Name', 'Formula / Salt', 'Shelf / Rack', 'Batch', 'Box Purchase', 'Box Sale', 'Tabs in Box', 'Single Tab Rate', 'Stock (Tabs)', 'Expiry Date', 'Barcode'];
  const rows = medicines.map(m => {
    const pack = Math.max(1, Number(m.packSize || 1));
    const unitRate = (Number(m.sale || 0) / pack).toFixed(2);
    return [`"${(m.name || '').replace(/"/g, '""')}"`, `"${(m.company || '').replace(/"/g, '""')}"`, `"${(m.shelf || '').replace(/"/g, '""')}"`, `"${(m.batch || '').replace(/"/g, '""')}"`, m.purchase || 0, m.sale || 0, pack, unitRate, m.qty || 0, `"${m.expiry || ''}"`, `"${m.barcode || ''}"`].join(',');
  });
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `Prince_Medical_Store_Backup_${new Date().toLocaleDateString('en-CA')}.csv`;
  link.click();
  showToast('Excel backup downloaded!');
}

function setupBiometricButton() {
  // Passwords are never stored in localStorage. Use the normal Firebase sign-in form.
}

const translations = {
  en: {
    loginSub: 'Sign in to manage your store', username: 'Email', password: 'Password', signIn: 'Sign in',
    dashboard: 'Dashboard', medicines: 'Medicines', stock: 'Stock', offlineReady: 'Cloud Synced',
    workspace: 'WORKSPACE', logout: 'Log out', welcome: 'Good day, Talha!', overviewSub: 'Here is your store overview.',
    medicineCount: 'Medicine items', uniqueProducts: 'Unique products', unitsInStock: 'Tabs / Units in stock',
    allBatches: 'Single tabs/caps count', stockValue: 'Stock purchase value', estimatedValue: 'Estimated from box price',
    lowStock: 'Low stock items', needAttention: 'Click to view list', recentMedicines: 'Recently added medicines',
    recentSub: 'Your latest inventory entries', addMedicine: '+ Add medicine', medicine: 'Medicine',
    company: 'Formula / Salt', shelfLocation: 'Shelf / Rack', quantity: 'Stock (Tabs)', expiry: 'Expiry',
    medicineInventory: 'Medicine inventory', inventorySub: 'Stock is counted in single tabs/caps; rate is per full box.',
    searchPlaceholder: 'Search medicine, salt, shelf or barcode...', batch: 'Batch', purchase: 'Box Purchase',
    sale: 'Box Sale', actions: 'Actions', stockOverview: 'Stock & Expiry List', stockSub: 'Click any box above to filter medicines.',
    expiringSoon: 'Expiring in 90 days', expired: 'Expired', status: 'Status', medicineName: 'Medicine name *',
    batchNumber: 'Batch number', purchasePrice: 'Full Box Purchase Price (Rs.) *', salePrice: 'Full Box Sale Price (Rs.) *',
    minimumStock: 'Low stock threshold (Tabs)', expiryDate: 'Expiry date', barcode: 'Barcode',
    batchNote: 'Tip: Enter full box price and total single tablets available; POS will automatically calculate per-tablet price.', cancel: 'Cancel',
    saveMedicine: 'Save medicine', editMedicine: 'Edit medicine', noMedicines: 'Your medicine list is empty.',
    inStock: 'In stock', low: 'Low stock', expiredStatus: 'Expired', expiring: 'Expiring soon',
    deleteConfirm: 'Delete this medicine record?', saved: 'Medicine saved & synced.', deleted: 'Medicine deleted.',
    loginError: 'Incorrect email or password.', welcomeBack: 'Welcome back, Talha!', noResults: 'No matching medicines found.',
    fillRequired: 'Please complete all required fields.'
  },
  ur: {
    loginSub: 'اپنا اسٹور منیج کرنے کے لیے لاگ ان کریں', username: 'ای میل', password: 'پاس ورڈ', signIn: 'لاگ ان کریں',
    dashboard: 'ڈیش بورڈ', medicines: 'دوائیاں', stock: 'اسٹاک', offlineReady: 'کلاؤڈ سنک آن ہے',
    workspace: 'ورک اسپیس', logout: 'لاگ آؤٹ', welcome: 'خوش آمدید، طلحہ عباس!', overviewSub: 'آپ کے میڈیکل اسٹور کا مختصر جائزہ',
    medicineCount: 'کل دوائیاں', uniqueProducts: 'مختلف پراڈکٹس', unitsInStock: 'کل گولیاں / کیپسول',
    allBatches: 'سنگل گولیوں کی تعداد', stockValue: 'اسٹاک کی مالیت', estimatedValue: 'ڈبی کے ریٹ کے مطابق',
    lowStock: 'کم اسٹاک والی دوائیاں', needAttention: 'فہرست دیکھنے کے لیے کلک کریں', recentMedicines: 'حال ہی میں شامل کی گئی دوائیاں',
    recentSub: 'آپ کی تازہ ترین انٹریز', addMedicine: '+ نئی دوا شامل کریں', medicine: 'دوا کا نام',
    company: 'فارمولا / سالٹ', shelfLocation: 'شیلف / ریک', quantity: 'اسٹاک (گولیاں)', expiry: 'ایکسپائری',
    medicineInventory: 'ادویات کی فہرست', inventorySub: 'اسٹاک سنگل گولیوں میں اور ریٹ پوری ڈبی کا درج کریں',
    searchPlaceholder: 'دوا، سالٹ، شیلف یا بارکوڈ تلاش کریں...', batch: 'بیچ نمبر', purchase: 'ڈبی خرید',
    sale: 'ڈبی فروخت', actions: 'عمل', stockOverview: 'اسٹاک اور ایکسپائری فہرست', stockSub: 'اوپر کسی بھی باکس پر کلک کر کے دوائیاں دیکھیں',
    expiringSoon: '90 دن میں ایکسپائر', expired: 'ایکسپائر ہو چکی', status: 'اسٹیٹس', medicineName: 'دوا کا نام *',
    batchNumber: 'بیچ نمبر', purchasePrice: 'پوری ڈبی کی قیمتِ خرید *', salePrice: 'پوری ڈبی کی قیمتِ فروخت *',
    minimumStock: 'کم اسٹاک کی حد (گولیاں)', expiryDate: 'ایکسپائری تاریخ', barcode: 'بارکوڈ',
    batchNote: 'نوٹ: پوری ڈبی کا ریٹ لکھیں، بل بناتے وقت فی گولی ریٹ خود لگ جائے گا۔', cancel: 'منسوخ کریں',
    saveMedicine: 'دوا محفوظ کریں', editMedicine: 'ترمیم کریں', noMedicines: 'ابھی کوئی دوا شامل نہیں کی گئی۔',
    inStock: 'اسٹاک موجود', low: 'اسٹاک کم ہے', expiredStatus: 'ایکسپائر', expiring: 'جلد ایکسپائر',
    deleteConfirm: 'کیا آپ واقعی یہ ریکارڈ حذف کرنا چاہتے ہیں؟', saved: 'دوا محفوظ اور سنک ہو گئی۔', deleted: 'ریکارڈ حذف ہو گیا۔',
    loginError: 'ای میل یا پاس ورڈ غلط ہے۔', welcomeBack: 'خوش آمدید!', noResults: 'کوئی متعلقہ دوا نہیں ملی۔',
    fillRequired: 'براہِ کرم تمام ضروری خانے پُر کریں۔'
  }
};

function t(k) { return translations[lang][k] || k; }

async function syncInitialPDF() {
  const flagRef = db.collection('settings').doc('pdf_import');
  const flagDoc = await flagRef.get();
  if (!flagDoc.exists && typeof PDF_MEDICINES !== 'undefined' && PDF_MEDICINES.length > 0) {
    showToast('Uploading 1,795 medicines to cloud...');
    const chunkSize = 400;
    for (let i = 0; i < PDF_MEDICINES.length; i += chunkSize) {
      const batch = db.batch();
      const chunk = PDF_MEDICINES.slice(i, i + chunkSize);
      chunk.forEach(m => {
        const ref = db.collection('medicines').doc(String(m.id));
        batch.set(ref, { ...m, packSize: 1 });
      });
      await batch.commit();
    }
    await flagRef.set({ imported: true, date: new Date().toISOString() });
    showToast('All 1,795 medicines synced!');
  }
}

function startRealtimeSync() {
  syncInitialPDF().catch(err => console.warn('Medicine import skipped (check owner permissions):', err));
  unsubMed = db.collection('medicines').onSnapshot(snap => {
    medicines = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    render();
  });
  unsubSales = db.collection('sales').orderBy('createdAt', 'desc').onSnapshot(snap => {
    sales = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    if (!$('billingPage').classList.contains('hidden')) renderPOS();
    window.renderPMSReports?.();
  });
}

function stopRealtimeSync() {
  if (unsubMed) unsubMed();
  if (unsubSales) unsubSales();
}

function getUnitSalePrice(m) { return Number(m.sale || 0) / Math.max(1, Number(m.packSize || 1)); }
function getUnitPurchasePrice(m) { return Number(m.purchase || 0) / Math.max(1, Number(m.packSize || 1)); }

function cartTotals() {
  let subtotal = cart.reduce((s, x) => s + x.price * x.qty, 0);
  let discount = Math.min(Math.max(0, Number($('discountAmount')?.value || 0)), subtotal);
  return { subtotal, discount, total: subtotal - discount };
}

function renderPOS() {
  const today = new Date().toLocaleDateString('en-CA');
  const todaySales = sales.filter(s => new Date(s.createdAt).toLocaleDateString('en-CA') === today);
  $('salesToday').textContent = money(todaySales.reduce((n, s) => n + s.total, 0));
  $('invoiceCount').textContent = todaySales.length;
  $('cartCount').textContent = cart.reduce((n, x) => n + x.qty, 0);
  $('cartRows').innerHTML = cart.map(x => `<tr><td><b>${esc(x.name)}</b><span class="subline">1 Tab/Unit: ${money(x.price)}</span></td><td>${money(x.price)}</td><td><input class="qty-input" type="number" min="1" max="${x.stock}" value="${x.qty}" data-cartqty="${x.id}"></td><td>${money(x.price * x.qty)}</td><td><button class="tiny delete" data-cartdel="${x.id}">×</button></td></tr>`).join('');
  $('cartEmpty').classList.toggle('hidden', cart.length > 0);
  const totals = cartTotals();
  $('billSubtotal').textContent = money(totals.subtotal);
  $('billDiscount').textContent = money(totals.discount);
  $('billTotal').textContent = money(totals.total);
  const paid = Number($('paidAmount').value || 0);
  $('billChange').textContent = money(Math.max(0, paid - totals.total));
  $('salesRows').innerHTML = sales.slice(0, 8).map(s => `<tr><td><b>${esc(s.invoice)}</b></td><td>${new Date(s.createdAt).toLocaleString()}</td><td>${esc(s.customer || 'Walk-in')}</td><td>${s.items.reduce((n, x) => n + x.qty, 0)}</td><td>${money(s.total)}</td><td><button class="tiny" data-print="${s.id}">Print</button></td></tr>`).join('');
  $('salesEmpty').classList.toggle('hidden', sales.length > 0);
}

function addToCart(m) {
  if (!m) { showToast('Medicine not found.'); return; }
  if (expiryState(m.expiry) === 'expired') { showToast('Expired stock cannot be sold.'); return; }
  const unitPrice = getUnitSalePrice(m);
  let found = cart.find(x => x.id === m.id);
  if (found) {
    if (found.qty + 1 > Number(m.qty)) { showToast('Not enough tabs/units in stock.'); return; }
    found.qty++;
  } else {
    if (Number(m.qty) < 1) { showToast('Out of stock.'); return; }
    cart.push({ id: m.id, name: m.name, batch: m.batch, price: unitPrice, qty: 1, stock: Number(m.qty) });
  }
  $('posSearch').value = ''; $('posMatches').innerHTML = ''; renderPOS();
}

function searchPOS() {
  const q = $('posSearch').value.trim().toLowerCase();
  if (!q) { $('posMatches').innerHTML = ''; return; }
  const matches = medicines.filter(m => [m.name, m.company, m.shelf, m.batch, m.barcode].join(' ').toLowerCase().includes(q)).slice(0, 8);
  $('posMatches').innerHTML = matches.map(m => {
    const unitRate = getUnitSalePrice(m), pack = Math.max(1, Number(m.packSize || 1));
    return `<button class="pos-match" data-posadd="${m.id}"><span><b>${esc(m.name)}</b><small>Salt: ${esc(m.company || '—')} · Shelf: ${esc(m.shelf || '—')} · Box: ${money(m.sale)} (${pack} Tabs)</small></span><b>1 Tab: ${money(unitRate)} · Stock ${m.qty}</b></button>`;
  }).join('') || '<div class="empty">No matching medicine found.</div>';
}
async function completeCheckout() {
  if (!cart.length) { showToast('Cart is empty.'); return; }
  const totals = cartTotals(), paid = Number($('paidAmount').value || 0);
  if (paid < totals.total) { showToast('Cash received is less than bill total.'); return; }
  for (const item of cart) {
    const m = medicines.find(x => x.id === item.id);
    if (!m || Number(m.qty) < item.qty) { showToast('Stock changed. Please review cart.'); return; }
  }
  const batch = db.batch();
  for (const item of cart) {
    const m = medicines.find(x => x.id === item.id);
    batch.update(db.collection('medicines').doc(String(m.id)), { qty: Number(m.qty) - item.qty });
  }
  const saleId = String(Date.now());
  const sale = { id: saleId, invoice: 'PMS-' + saleId.slice(-7), createdAt: new Date().toISOString(), customer: $('customerName').value.trim(), items: cart.map(x => ({ ...x })), subtotal: totals.subtotal, discount: totals.discount, total: totals.total, paid, change: paid - totals.total };
  batch.set(db.collection('sales').doc(saleId), sale);
  try {
    await batch.commit();
  } catch (err) {
    console.error('Sale save failed:', err);
    showToast('Sale could not be saved. Check connection and try again.');
    return;
  }

  cart = []; $('customerName').value = ''; $('discountAmount').value = '0'; $('paidAmount').value = '0';
  renderPOS(); printSale(sale); showToast('Sale completed and stock deducted!');
}

function amountInWords(num) {
  num = Math.round(Number(num || 0));
  if (num === 0) return 'ZERO ONLY';
  const a = ['', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN', 'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN'];
  const b = ['', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY'];
  const inWords = n => {
    if (n < 20) return a[n];
    if (n < 100) return b[Math.floor(n / 10)] + (n % 10 ? ' ' + a[n % 10] : '');
    if (n < 1000) return a[Math.floor(n / 100)] + ' HUNDRED' + (n % 100 ? ' ' + inWords(n % 100) : '');
    if (n < 100000) return inWords(Math.floor(n / 1000)) + ' THOUSAND' + (n % 1000 ? ' ' + inWords(n % 1000) : '');
    if (n < 10000000) return inWords(Math.floor(n / 100000)) + ' LAC' + (n % 100000 ? ' ' + inWords(n % 100000) : '');
    return inWords(Math.floor(n / 10000000)) + ' CRORE' + (n % 10000000 ? ' ' + inWords(n % 10000000) : '');
  };
  return inWords(num) + ' ONLY';
}

function printSale(s) {
  const w = window.open('', '_blank', 'width=520,height=820');
  if (!w) { showToast('Allow pop-ups to print receipt.'); return; }
  const dt = new Date(s.createdAt);
  const dateStr = dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const timeStr = dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  const totalItems = s.items.reduce((sum, x) => sum + Number(x.qty), 0);
  const logoUrl = new URL('./logo-original.webp', window.location.href).href;
  const doc = w.document;
  doc.open();
  doc.write('<title>' + esc(s.invoice) + '</title>');
  doc.write(`<style>
    @page{size:80mm auto;margin:2mm}
    *{box-sizing:border-box}
    body{font-family:Arial,sans-serif;width:100%;max-width:280px;margin:0 auto;padding:3px;color:#102f55;background:#fff;font-size:10px}
    .receipt{position:relative;border:2px solid #103a79;outline:1px solid #13834b;outline-offset:-6px;padding:10px 8px 9px;border-radius:3px;background:#fff}
    .receipt:before,.receipt:after{content:"";position:absolute;left:7px;right:7px;height:9px;border-top:1px solid #13834b;border-bottom:1px solid #103a79}
    .receipt:before{top:7px}.receipt:after{bottom:7px}
    .corner{position:absolute;width:19px;height:19px;border:2px solid #103a79;border-radius:0 12px 0 12px}
    .tl{top:2px;left:2px;border-right:0;border-bottom:0}.tr{top:2px;right:2px;transform:scaleX(-1);border-right:0;border-bottom:0}
    .bl{bottom:2px;left:2px;transform:scaleY(-1);border-right:0;border-bottom:0}.br{bottom:2px;right:2px;transform:scale(-1);border-right:0;border-bottom:0}
    .header{text-align:center;padding:9px 4px 6px;border-bottom:2px solid #103a79;margin-bottom:6px}
    .logo{display:block;width:112px;height:112px;object-fit:contain;margin:0 auto 2px}
    .store-name{font-size:15px;font-weight:900;letter-spacing:.15px;margin:0;color:#103a79}
    .phone{font-size:11px;font-weight:800;margin:3px 0 0;color:#13834b}
    .meta{font-size:10px;font-weight:700;line-height:1.65;margin:7px 0 8px;border-bottom:1px solid #103a79;padding-bottom:7px}
    .meta-line{display:flex;justify-content:space-between;gap:5px}.meta-line span:last-child{text-align:right}
    table.items{width:100%;border-collapse:collapse;margin-top:5px;color:#111}table.items th{background:#103a79;color:#fff;padding:4px 2px;font-size:8px;text-align:left}
    table.items th.num,table.items td.num{text-align:right}table.items td{padding:4px 2px;font-size:8px;border-bottom:1px solid #cbd5e1;vertical-align:top}
    table.items td.desc{font-weight:700;max-width:112px;overflow-wrap:anywhere}
    .summary{margin-top:8px;border-top:1px solid #103a79;padding-top:5px}.tot-row{display:flex;justify-content:space-between;padding:3px 2px;font-size:10px;font-weight:700}
    .tot-row.grand{margin-top:4px;background:#103a79;color:#fff;border-radius:5px;padding:6px 6px;font-size:11px;font-weight:900}
    .words{text-align:center;font-size:9px;font-weight:800;margin:8px 0 5px;text-transform:uppercase;line-height:1.4}
    .cashier{text-align:center;font-size:9px;margin:7px 0 4px;color:#344b68;font-weight:700}
    .thanks{text-align:center;border-top:1px solid #13834b;padding-top:6px;margin-top:6px;font-size:12px;font-weight:900;color:#103a79;font-family:Georgia,serif;font-style:italic;white-space:nowrap}
    .thanks .visit{font-size:10px;font-weight:700;font-style:normal;color:#13834b;letter-spacing:0}
    .footer{text-align:center;font-size:9px;padding-top:8px;margin-top:7px;font-weight:800;color:#fff;background:#103a79;border-radius:5px;padding:8px 4px}
    @media print{body{print-color-adjust:exact;-webkit-print-color-adjust:exact}}
  </style>`);
  doc.write('<div class="receipt"><i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i>');
  doc.write('<div class="header"><img class="logo" src="' + logoUrl + '" alt="Prince Medical Store"><p class="store-name">' + STORE_NAME + '</p><p class="phone">☎ ' + STORE_PHONE + '</p></div>');
  doc.write('<div class="meta"><div class="meta-line"><span>Bill No: ' + esc(s.invoice) + '</span><span>' + dateStr + '</span></div><div class="meta-line"><span>Customer: ' + esc(s.customer || 'Walk-in Customer') + '</span><span>' + timeStr + '</span></div></div>');
  doc.write('<table class="items"><thead><tr><th># / Medicine</th><th class="num">Rate</th><th class="num">Qty</th><th class="num">Total</th></tr></thead><tbody>');
  s.items.forEach((x, i) => { doc.write('<tr><td class="desc">' + (i+1) + '. ' + esc(x.name) + '</td><td class="num">' + Number(x.price).toFixed(2) + '</td><td class="num">' + Number(x.qty) + '</td><td class="num">' + (Number(x.price) * Number(x.qty)).toFixed(2) + '</td></tr>'); });
  doc.write('</tbody></table><div class="summary"><div class="tot-row"><span>Total Items</span><span>' + totalItems + '</span></div><div class="tot-row"><span>Sub Total</span><span>' + Number(s.subtotal).toFixed(2) + '</span></div><div class="tot-row"><span>Discount</span><span>' + Number(s.discount).toFixed(2) + '</span></div><div class="tot-row grand"><span>Grand Total</span><span>Rs. ' + Number(s.total).toFixed(2) + '</span></div><div class="tot-row"><span>Paid</span><span>' + Number(s.paid).toFixed(2) + '</span></div><div class="tot-row"><span>Change</span><span>' + Number(s.change).toFixed(2) + '</span></div></div>');
  const amountWords = amountInWords(s.total).replace(/\s+ONLY$/, ' RUPEES ONLY').toLowerCase().replace(/\b\w/g, ch => ch.toUpperCase());
  doc.write('<div class="words">' + amountWords + '</div><div class="cashier">Served by: ' + esc(s.cashier || s.cashierName || STORE_AUTHOR) + '</div><div class="thanks">Thank You ❤️ <span class="visit">(Visit Again)</span></div><div class="footer">' + STORE_NAME + ' &nbsp; | &nbsp; ☎ ' + STORE_PHONE + '</div></div>');
  doc.close();
  w.focus();
  setTimeout(() => w.print(), 650);
}
function money(n) { return 'Rs. ' + Number(n || 0).toLocaleString('en-PK', { maximumFractionDigits: 2 }); }
function dateLabel(d) { if (!d) return '—'; return new Date(d + 'T00:00:00').toLocaleDateString('en-GB'); }
function expiryState(d) { if (!d) return 'none'; let today = new Date(); today.setHours(0, 0, 0, 0); let exp = new Date(d + 'T00:00:00'); let days = Math.ceil((exp - today) / 86400000); return days < 0 ? 'expired' : days <= 90 ? 'expiring' : 'ok'; }
function stockState(m) { return Number(m.qty || 0) <= Number(m.minQty ?? 10) ? 'low' : 'good'; }

function setStockFilter(type) {
  stockFilter = type;
  ['boxLow', 'boxExpiring', 'boxExpired'].forEach(id => $(id)?.classList.remove('active-filter'));
  if (type === 'low') $('boxLow')?.classList.add('active-filter');
  if (type === 'expiring') $('boxExpiring')?.classList.add('active-filter');
  if (type === 'expired') $('boxExpired')?.classList.add('active-filter');
  const titles = { all: 'All Alerts (Low & Expiry)', low: 'Low Stock Medicines', expiring: 'Medicines Expiring in 90 Days', expired: 'Expired Medicines' };
  if ($('stockFilterTitle')) $('stockFilterTitle').textContent = titles[type] || 'Stock & Expiry List';
  render();
}

function openStockFilter(type) { setPage('stock'); setStockFilter(type); }

function applyLanguage() {
  document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
  document.documentElement.lang = lang === 'ur' ? 'ur' : 'en';
  document.querySelectorAll('[data-i18n]').forEach(el => { let k = el.dataset.i18n; if (translations[lang][k]) el.textContent = t(k); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => el.placeholder = t(el.dataset.i18nPlaceholder));
  $('langBtn').textContent = lang === 'en' ? 'اردو' : 'English';
  window.refreshProfileGreeting?.();
  render();
}

function showToast(msg) {
  let el = $('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; document.body.appendChild(el); }
  el.textContent = msg; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 2600);
}

let appPageHistory = [];
let currentAppPage = 'dashboard';
let restoringAppPage = false;
function setPage(page, options = {}) {
  if (!$(page + 'Page')) return;
  try { localStorage.setItem('pms_last_page', page); } catch (_) {}
  if (!appPageHistory.length) {
    appPageHistory = [page];
    currentAppPage = page;
    try { history.replaceState({ pmsPage: page }, '', location.href); } catch (_) {}
  } else if (options.fromHistory) {
    currentAppPage = page;
  } else if (page !== currentAppPage) {
    appPageHistory.push(page);
    currentAppPage = page;
    try { history.pushState({ pmsPage: page }, '', location.href); } catch (_) {}
  }
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  $(page + 'Page').classList.remove('hidden');
  document.querySelectorAll('.nav').forEach(b => b.classList.toggle('active', b.dataset.page === page));
  $('pageTitle').textContent = page === 'billing' ? 'Billing / POS' : t(page === 'stock' ? 'stock' : page);
  if (page === 'billing') renderPOS();
  closeMobileMenu();
}
function render() {
  const totalUnits = medicines.reduce((s, m) => s + Number(m.qty), 0), low = medicines.filter(m => stockState(m) === 'low').length;
  $('statItems').textContent = medicines.length; $('statUnits').textContent = totalUnits.toLocaleString();
  $('statValue').textContent = money(medicines.reduce((s, m) => s + Number(m.qty) * getUnitPurchasePrice(m), 0));
  $('statLow').textContent = low; $('stockLow').textContent = low;
  $('stockExpiry').textContent = medicines.filter(m => expiryState(m.expiry) === 'expiring').length;
  $('stockExpired').textContent = medicines.filter(m => expiryState(m.expiry) === 'expired').length;
  $('today').textContent = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  const recent = [...medicines].slice(-5).reverse();
  $('recentRows').innerHTML = recent.map(m => `<tr><td><b>${esc(m.name)}</b><span class="subline">${esc(m.batch || '')}</span></td><td>${esc(m.company || '—')}</td><td><span class="shelf-tag">${esc(m.shelf || '—')}</span></td><td>${Math.floor(Number(m.qty||0)/Math.max(1,Number(m.packSize||1)))} Boxes + ${Number(m.qty||0)%Math.max(1,Number(m.packSize||1))} Loose</td><td>${dateLabel(m.expiry)}</td></tr>`).join('');
  $('emptyDash').classList.toggle('hidden', medicines.length > 0);

  const q = ($('searchMedicine').value || '').toLowerCase();
  const filtered = medicines.filter(m => [m.name, m.company, m.shelf, m.batch, m.barcode].join(' ').toLowerCase().includes(q));
  $('medicineTotal').textContent = filtered.length + ' / ' + medicines.length;

  let medMobileBox = $('medicineMobileCards');
  if (medMobileBox && !medMobileBox.dataset.bound) { medMobileBox.addEventListener('click', handleMedicineAction); medMobileBox.dataset.bound = '1'; }

  $('medicineRows').innerHTML = filtered.slice(0, 150).map(m => {
    const pack = Math.max(1, Number(m.packSize || 1)), unitRate = getUnitSalePrice(m);
    return `<tr><td><span class="medicine-title">${esc(m.name)}</span><span class="subline">1 Tab: ${money(unitRate)} (${pack}/Box)</span></td><td>${esc(m.company || '—')}</td><td><span class="shelf-tag">${esc(m.shelf || '—')}</span></td><td>${esc(m.batch || '—')}</td><td>${money(m.purchase)}</td><td>${money(m.sale)}</td><td><span class="tag ${stockState(m)}">${Math.floor(Number(m.qty||0)/Math.max(1,Number(m.packSize||1)))} Boxes + ${Number(m.qty||0)%Math.max(1,Number(m.packSize||1))} Loose</span></td><td>${dateLabel(m.expiry)}</td><td><div class="row-actions"><button class="tiny" data-edit="${m.id}">Edit</button><button class="tiny delete" data-delete="${m.id}">Delete</button></div></td></tr>`;
  }).join('');

  if (medMobileBox) {
    medMobileBox.innerHTML = filtered.slice(0, 100).map(m => {
      const pack = Math.max(1, Number(m.packSize || 1)), unitRate = getUnitSalePrice(m);
      return `<div class="m-card"><div class="m-card-top"><div class="m-card-title">${esc(m.name)}</div><span class="tag ${stockState(m)}">${Math.floor(Number(m.qty||0)/pack)} Boxes + ${Number(m.qty||0)%pack} Loose</span></div><div class="m-card-salt">🧪 ${esc(m.company || 'No Salt Listed')}</div><div class="m-card-grid"><div>Shelf: <b>${esc(m.shelf || '—')}</b></div><div>Box Rate: <b>${money(m.sale)}</b></div><div>1 Tab: <b>${money(unitRate)} (${pack}/Box)</b></div><div>Exp: <b>${dateLabel(m.expiry)}</b></div></div><div class="m-card-actions"><button class="tiny" data-edit="${m.id}">✏️ Edit</button><button class="tiny delete" data-delete="${m.id}">🗑️ Delete</button></div></div>`;
    }).join('');
  }

  $('emptyMedicines').classList.toggle('hidden', filtered.length > 0);
  const stockList = medicines.filter(m => {
    const es = expiryState(m.expiry), ss = stockState(m);
    if (stockFilter === 'low') return ss === 'low';
    if (stockFilter === 'expiring') return es === 'expiring';
    if (stockFilter === 'expired') return es === 'expired';
    return es !== 'ok' || ss === 'low';
  });
  $('stockRows').innerHTML = stockList.slice(0, 150).map(m => {
    const pack = Math.max(1, Number(m.packSize || 1));
    let es = expiryState(m.expiry), ss = stockState(m);
    let status = es === 'expired' ? t('expiredStatus') : es === 'expiring' ? t('expiring') : ss === 'low' ? t('low') : t('inStock');
    let cls = es === 'expired' ? 'expired' : es === 'expiring' || ss === 'low' ? 'low' : 'good';
    return `<tr><td><b>${esc(m.name)}</b><span class="subline">${esc(m.company || '')}</span></td><td><span class="shelf-tag">${esc(m.shelf || '—')}</span></td><td>${esc(m.batch || '—')}</td><td>${Math.floor(Number(m.qty||0)/pack)} Boxes + ${Number(m.qty||0)%pack} Loose</td><td>${dateLabel(m.expiry)}</td><td><span class="tag ${cls}">${status}</span></td></tr>`;
  }).join('') || '<tr><td colspan="6" class="empty">No medicines found in this category.</td></tr>';
}

async function handleMedicineAction(e) {
  let edit = e.target.closest('[data-edit]')?.dataset.edit, del = e.target.closest('[data-delete]')?.dataset.delete;
  if (edit) openModal(medicines.find(x => x.id === edit));
  if (del && confirm(t('deleteConfirm'))) { await db.collection('medicines').doc(del).delete(); showToast(t('deleted')); }
}

function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function openModal(m = null) { $('medicineForm').reset(); $('medicineId').value = m?.id || ''; $('modalTitle').textContent = m ? t('editMedicine') : t('addMedicine'); $('medName').value = m?.name || ''; $('medCompany').value = m?.company || ''; $('medShelf').value = m?.shelf || ''; $('medBatch').value = m?.batch || ''; $('medPurchase').value = m?.purchase ?? ''; $('medSale').value = m?.sale ?? ''; if ($('medPackSize')) $('medPackSize').value = m?.packSize ?? 1; $('medQty').value = m?.qty ?? 0; $('medMin').value = m?.minQty ?? 10; $('medExpiry').value = m?.expiry || ''; $('medBarcode').value = m?.barcode || ''; $('medicineModal').classList.remove('hidden'); }
function closeModal() { $('medicineModal').classList.add('hidden'); }

// PINs are device-local PBKDF2 hashes. Firebase remains the real account/session provider.
window.pmsPinUnlocked = false;
let pmsPinGateUser = null;
const pmsPinKey = uid => `pms_offline_pin_v1_${uid}`;
const pmsPinSessionKey = 'pms_pin_session_uid';
const pmsB64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const pmsUnB64 = value => Uint8Array.from(atob(value), c => c.charCodeAt(0));
async function pmsPinHash(pin, salt) {
  if (!window.crypto?.subtle) throw new Error('Secure PIN storage is not supported by this browser. Open the app using its HTTPS address.');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  return pmsB64(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, key, 256));
}
function pmsPinUI(title, message, fields, status='') {
  $('pmsPinTitle').textContent = title; $('pmsPinMessage').textContent = message;
  $('pmsPinFields').innerHTML = fields; $('pmsPinStatus').textContent = status;
  $('pmsPinGate').classList.remove('hidden'); $('loginView').classList.add('hidden'); $('appView').classList.add('hidden');
}
function pmsPinSetup(user, status='') {
  pmsPinUI('Create your offline PIN', `Set a 4-digit PIN for ${user.email || 'your account'}. It will work on this device after your first online login.`,
    `<div class="pms-pin-fields"><label for="pmsPinNew">New 4-digit PIN</label><input id="pmsPinNew" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" placeholder="••••"><label for="pmsPinConfirm">Confirm PIN</label><input id="pmsPinConfirm" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" placeholder="••••"><button id="pmsPinSave" type="button">Save PIN</button></div>`, status);
  $('pmsPinSave').onclick = async () => {
    const a=$('pmsPinNew').value, b=$('pmsPinConfirm').value;
    if(!/^\d{4}$/.test(a)){ $('pmsPinStatus').textContent='PIN exactly 4 digits ka hona chahiye.'; return; }
    if(a!==b){ $('pmsPinStatus').textContent='Dono PIN match nahi karte.'; return; }
    if(!navigator.onLine){ $('pmsPinStatus').textContent='PIN pehli dafa save karne ke liye internet zaroori hai.'; return; }
    $('pmsPinSave').disabled=true; $('pmsPinStatus').textContent='Saving securely…';
    try { const salt=crypto.getRandomValues(new Uint8Array(16)); const hash=await pmsPinHash(a,salt); localStorage.setItem(pmsPinKey(user.uid),JSON.stringify({salt:pmsB64(salt),hash,version:1,createdAt:new Date().toISOString()})); pmsPinUnlock(user); }
    catch(e){ $('pmsPinStatus').textContent=e.message||'PIN save nahi ho saka.'; $('pmsPinSave').disabled=false; }
  };
}
function pmsPinUnlock(user) {
  try { sessionStorage.setItem(pmsPinSessionKey, user.uid); } catch (_) {}
  window.pmsPinUnlocked=true; $('pmsPinGate').classList.add('hidden'); $('loginView').classList.add('hidden'); $('appView').classList.remove('hidden');
  const savedPage=localStorage.getItem('pms_last_page')||'dashboard'; setPage($(savedPage+'Page')?savedPage:'dashboard');
  startRealtimeSync(); window.pmsInitV2ForUser?.(user);
}
function pmsPinPrompt(user, status='') {
  pmsPinUI('Welcome back', `Enter your 4-digit device PIN for ${user.email || 'your account'}.`,
    `<div class="pms-pin-fields"><label for="pmsPinEnter">4-digit PIN</label><input id="pmsPinEnter" type="password" inputmode="numeric" maxlength="4" autocomplete="current-password" placeholder="••••"><button id="pmsPinUnlock" type="button">Unlock</button><button id="pmsPinForgot" class="secondary" type="button">Forgot PIN? Reset with password</button><button id="pmsPinSwitch" class="secondary" type="button">Log out / switch account</button></div>`, status);
  $('pmsPinUnlock').onclick=async()=>{
    const pin=$('pmsPinEnter').value;
    if(!/^\d{4}$/.test(pin)){ $('pmsPinStatus').textContent='4-digit PIN enter karein.'; return; }
    try { const rec=JSON.parse(localStorage.getItem(pmsPinKey(user.uid))||'null'); if(!rec) throw new Error('PIN record nahi mila.'); const hash=await pmsPinHash(pin,pmsUnB64(rec.salt)); const a=pmsUnB64(hash),b=pmsUnB64(rec.hash); let diff=a.length^b.length; for(let i=0;i<Math.min(a.length,b.length);i++)diff|=a[i]^b[i]; if(diff) throw new Error('PIN ghalat hai.'); pmsPinUnlock(user); }
    catch(e){ $('pmsPinStatus').textContent=e.message==='PIN ghalat hai.'?'PIN ghalat hai. Dobara koshish karein.':(e.message||'PIN verify nahi ho saka.'); }
  };
  $('pmsPinSwitch').onclick=async()=>{try{sessionStorage.removeItem(pmsPinSessionKey);}catch(_){} await auth.signOut();};
  $('pmsPinForgot').onclick=()=>{
    if(!navigator.onLine){$('pmsPinStatus').textContent='PIN reset karne ke liye internet zaroori hai.';return;}
    pmsPinUI('Reset offline PIN','Apne Firebase account ka password enter karke naya PIN banayein.',
      `<div class="pms-pin-fields"><label for="pmsPinPassword">Account password</label><input id="pmsPinPassword" type="password" autocomplete="current-password" placeholder="Your account password"><button id="pmsPinVerify" type="button">Verify & reset PIN</button><button id="pmsPinBack" class="secondary" type="button">Back</button></div>`);
    $('pmsPinBack').onclick=()=>pmsPinPrompt(user);
    $('pmsPinVerify').onclick=async()=>{const password=$('pmsPinPassword').value;if(!password){$('pmsPinStatus').textContent='Password enter karein.';return;}try{$('pmsPinVerify').disabled=true;const credential=firebase.auth.EmailAuthProvider.credential(user.email,password);await user.reauthenticateWithCredential(credential);localStorage.removeItem(pmsPinKey(user.uid));pmsPinSetup(user,'Password verified. Ab naya 4-digit PIN banayein.');}catch(e){$('pmsPinStatus').textContent='Password verify nahi hua. Internet aur password check karein.';$('pmsPinVerify').disabled=false;}};
  };
}
function pmsRequirePin(user) {
  if(window.pmsPinUnlocked && pmsPinGateUser?.uid===user.uid)return;
  pmsPinGateUser=user; window.pmsPinUnlocked=false; stopRealtimeSync();
  let record=null; try{record=localStorage.getItem(pmsPinKey(user.uid));}catch(e){}
  if(record) pmsPinPrompt(user);
  else if(navigator.onLine) pmsPinSetup(user);
  else pmsPinUI('Internet required once','Is account par is device mein abhi PIN set nahi hua. Pehli dafa online login karke 4-digit PIN banayein.',`<div class="pms-pin-fields"><button id="pmsPinRetry" type="button">Try again</button><button id="pmsPinLogout" class="secondary" type="button">Back to login</button></div>`);
  $('pmsPinRetry')?.addEventListener('click',()=>pmsRequirePin(user));
  $('pmsPinLogout')?.addEventListener('click',async()=>{await auth.signOut();});
}
window.addEventListener('online',()=>{if(pmsPinGateUser&&!window.pmsPinUnlocked)pmsRequirePin(pmsPinGateUser);});

auth.onAuthStateChanged(user => {
  document.body.classList.remove('auth-pending');
  if (user) { currentUser = user; let sameTabUnlocked=false; try { sameTabUnlocked=sessionStorage.getItem(pmsPinSessionKey)===user.uid; } catch (_) {} if(sameTabUnlocked) pmsPinUnlock(user); else pmsRequirePin(user); }
  else { try { sessionStorage.removeItem(pmsPinSessionKey); } catch (_) {} window.pmsPinUnlocked=false; pmsPinGateUser=null; currentUser = null; appPageHistory = []; currentAppPage = 'dashboard'; try { localStorage.removeItem('pms_last_page'); } catch (_) {} stopRealtimeSync(); $('pmsPinGate').classList.add('hidden'); $('appView').classList.add('hidden'); $('loginView').classList.remove('hidden'); }
});

$('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const form = $('loginForm');
  const button = form.querySelector('button[type="submit"]');
  const status = $('loginStatus');
  const email = $('username').value.trim();
  const pass = $('password').value;
  if (button) { button.disabled = true; button.textContent = 'Signing in…'; }
  if (status) status.textContent = 'Connecting securely…';
  try {
    await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
    await auth.signInWithEmailAndPassword(email, pass);
    if (status) status.textContent = 'Login successful.';
    showToast(t('welcomeBack'));
  } catch (err) {
    console.error('Prince Medical Store login error:', err);
    const messages = {
      'auth/invalid-email': 'Email address sahi nahi hai.',
      'auth/user-not-found': 'Is email ka account nahi mila.',
      'auth/wrong-password': 'Password ghalat hai.',
      'auth/invalid-credential': 'Email ya password ghalat hai.',
      'auth/network-request-failed': 'Internet connection check karein, phir dobara try karein.',
      'auth/too-many-requests': 'Bohat zyada attempts hue. Kuch dair baad try karein.',
      'auth/operation-not-allowed': 'Firebase mein Email/Password sign-in enable nahi hai.',
      'auth/unauthorized-domain': 'Firebase Authentication mein is website ka domain add nahi hai.'
    };
    const message = messages[err.code] || ('Login nahi ho saka: ' + (err.message || err.code || 'Unknown error'));
    if (status) status.textContent = message;
    showToast(message);
  } finally {
    if (button) { button.disabled = false; button.textContent = t('signIn'); }
  }
});
$('forgotPasswordBtn')?.addEventListener('click', async () => {
  const email = $('username')?.value.trim();
  const status = $('loginStatus');
  if (!email) { if (status) status.textContent = 'Pehle apna registered email likhein, phir Forgot Password dabayein.'; showToast('Enter your registered email first.'); return; }
  try {
    await auth.sendPasswordResetEmail(email);
    if (status) status.textContent = 'Password reset link email par bhej diya gaya hai. Inbox aur Spam check karein.';
    showToast('Password reset email sent.');
  } catch (err) {
    console.error('Password reset error:', err);
    const msg = err.code === 'auth/user-not-found' ? 'Is email ka account nahi mila.' : err.code === 'auth/invalid-email' ? 'Email address sahi nahi hai.' : 'Reset email nahi bheji ja saki. Internet aur email check karein.';
    if (status) status.textContent = msg; showToast(msg);
  }
});

function closeMobileMenu() {
  const app = $('appView'), btn = $('mobileMenuBtn');
  if (app) app.classList.remove('menu-open');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}
function toggleMobileMenu() {
  const app = $('appView'), btn = $('mobileMenuBtn');
  if (!app || !btn) return;
  const opened = app.classList.toggle('menu-open');
  btn.setAttribute('aria-expanded', String(opened));
}
// Place mobile dashboard controls below the greeting; keep desktop toolbar unchanged.
(function setupMobileDashboardHeader(){
  const actions = document.querySelector('.top-actions');
  const target = $('mobileDashboardActions');
  if (!actions || !target) return;
  const moveControls = () => {
    const destination = window.matchMedia('(max-width: 680px)').matches ? target : actions;
    ['exportBtn','darkBtn','langBtn'].forEach(id => { const el = $(id); if (el && el.parentElement !== destination) destination.appendChild(el); });
  };
  moveControls();
  window.addEventListener('resize', moveControls);
})();
$('mobileMenuBtn')?.addEventListener('click', toggleMobileMenu);
$('sidebarOverlay')?.addEventListener('click', closeMobileMenu);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMobileMenu(); });

// Android/browser Back and mobile edge-swipe navigation.
window.addEventListener('popstate', event => {
  const app = $('appView');
  if (!app || app.classList.contains('hidden')) return;
  if (app.classList.contains('menu-open')) { closeMobileMenu(); return; }
  if (appPageHistory.length > 1) {
    appPageHistory.pop();
    const previous = appPageHistory[appPageHistory.length - 1];
    setPage(previous, { fromHistory: true });
  }
});
let edgeTouchStart = null;
document.addEventListener('touchstart', event => {
  if (event.touches.length !== 1) { edgeTouchStart = null; return; }
  const touch = event.touches[0];
  const edge = 28;
  if (touch.clientX <= edge || touch.clientX >= window.innerWidth - edge) {
    edgeTouchStart = { x: touch.clientX, y: touch.clientY, time: Date.now() };
  } else edgeTouchStart = null;
}, { passive: true });
document.addEventListener('touchend', event => {
  if (!edgeTouchStart || !event.changedTouches.length) return;
  const start = edgeTouchStart; edgeTouchStart = null;
  const touch = event.changedTouches[0];
  const dx = touch.clientX - start.x, dy = touch.clientY - start.y;
  if (Date.now() - start.time > 700 || Math.abs(dx) < 85 || Math.abs(dy) > 90) return;
  const app = $('appView');
  if (!app || app.classList.contains('hidden')) return;
  if (app.classList.contains('menu-open')) { closeMobileMenu(); return; }
  if (appPageHistory.length > 1) history.back();
}, { passive: true });
document.querySelector('.sidebar nav')?.addEventListener('click', e => {
  if (e.target.closest('.nav')) closeMobileMenu();
});
document.querySelectorAll('.nav').forEach(b => b.onclick = () => setPage(b.dataset.page));
const performLogout = async () => { try { localStorage.removeItem('pms_last_page'); sessionStorage.removeItem('pms_pin_session_uid'); } catch (_) {} await auth.signOut(); };
$('logoutBtn').onclick = performLogout; $('topLogoutBtn')?.addEventListener('click', performLogout); $('darkBtn').onclick = toggleDarkMode; $('exportBtn').onclick = exportToExcel;
$('userPill')?.addEventListener('click', () => { const menu=$('userMenu'); if(menu){menu.classList.toggle('hidden'); $('userPill').setAttribute('aria-expanded', String(!menu.classList.contains('hidden')));} });
document.addEventListener('click', e => { if(!e.target.closest('.user-menu-wrap')) { $('userMenu')?.classList.add('hidden'); $('userPill')?.setAttribute('aria-expanded','false'); } });
$('langBtn').onclick = () => { lang = lang === 'en' ? 'ur' : 'en'; applyLanguage(); };
$('addMedicineBtn').onclick = () => openModal(); $('addFromDash').onclick = () => { setPage('medicines'); openModal(); };
$('closeModal').onclick = closeModal; $('cancelModal').onclick = closeModal;

let medScanStream = null, medScanTimer = null;
function stopMedicineScanner(){ if(medScanTimer) clearTimeout(medScanTimer); medScanTimer=null; if(medScanStream){medScanStream.getTracks().forEach(t=>t.stop());medScanStream=null;} const v=$('medBarcodeVideo'); if(v){v.pause();v.srcObject=null;v.hidden=true;} if($('stopMedBarcode'))$('stopMedBarcode').hidden=true; }
$('scanMedBarcode')?.addEventListener('click', async () => {
  const status=$('medScanStatus');
  if(!('BarcodeDetector' in window)){ if(status)status.textContent='Camera scanner is not supported in this browser. Please use a USB/Bluetooth barcode scanner or type the barcode.'; return; }
  try{ const detector=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e','code_128','code_39','itf']}); medScanStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}}); const video=$('medBarcodeVideo'); video.srcObject=medScanStream; video.hidden=false; await video.play(); $('stopMedBarcode').hidden=false; if(status)status.textContent='Barcode ko camera ke samne rakhein…';
    const scan=async()=>{ if(!medScanStream)return; try{const codes=await detector.detect(video); if(codes.length){$('medBarcode').value=codes[0].rawValue; if(status)status.textContent='Barcode scan ho gaya. Ab baqi details bhar kar Save karein.'; stopMedicineScanner(); return;}}catch(err){} medScanTimer=setTimeout(scan,250); }; scan();
  }catch(err){stopMedicineScanner(); if(status)status.textContent='Camera permission dein ya camera check karein.';}
});
$('stopMedBarcode')?.addEventListener('click', stopMedicineScanner);
$('closeModal')?.addEventListener('click', stopMedicineScanner); $('cancelModal')?.addEventListener('click', stopMedicineScanner);

$('medicineForm').onsubmit = async e => {
  e.preventDefault();
  let id = $('medicineId').value || String(Date.now());
  let item = { id, name: $('medName').value.trim(), company: $('medCompany').value.trim(), shelf: $('medShelf').value.trim(), batch: $('medBatch').value.trim(), purchase: Number($('medPurchase').value), sale: Number($('medSale').value), packSize: Math.max(1, Number($('medPackSize')?.value || 1)), qty: Number($('medQty').value), minQty: Number($('medMin').value || 0), expiry: $('medExpiry').value, barcode: $('medBarcode').value.trim() };
  if (!item.name || $('medPurchase').value === '' || $('medSale').value === '' || $('medQty').value === '') { showToast(t('fillRequired')); return; }
  await db.collection('medicines').doc(id).set(item); closeModal(); showToast(t('saved'));
};

$('medicineRows').addEventListener('click', handleMedicineAction); $('searchMedicine').addEventListener('input', render);
if (localStorage.getItem('pms_dark') === '1') { document.body.classList.add('dark-mode'); $('darkBtn').textContent = '☀️ Light'; }
applyLanguage();

$('posSearch').addEventListener('input', searchPOS);
$('posSearch').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); let q = $('posSearch').value.trim().toLowerCase(); let m = medicines.find(x => String(x.barcode || '').toLowerCase() === q) || medicines.find(x => x.name.toLowerCase() === q); if (m) addToCart(m); else searchPOS(); } });
$('posAdd').onclick = () => { let q = $('posSearch').value.trim().toLowerCase(); let m = medicines.find(x => String(x.barcode || '').toLowerCase() === q) || medicines.find(x => x.name.toLowerCase() === q); if (m) addToCart(m); else searchPOS(); };
$('posMatches').addEventListener('click', e => { let id = e.target.closest('[data-posadd]')?.dataset.posadd; if (id) addToCart(medicines.find(x => x.id === id)); });
$('cartRows').addEventListener('change', e => { let id = e.target.dataset.cartqty; if (!id) return; let item = cart.find(x => x.id === id), qty = Math.floor(Number(e.target.value)); if (!item) return; if (qty < 1 || qty > item.stock) { showToast('Quantity is outside available stock.'); renderPOS(); return; } item.qty = qty; renderPOS(); });
$('cartRows').addEventListener('click', e => { let id = e.target.dataset.cartdel; if (id) { cart = cart.filter(x => x.id !== id); renderPOS(); } });
$('discountAmount').addEventListener('input', renderPOS); $('paidAmount').addEventListener('input', renderPOS);
$('completeSale').onclick = completeCheckout;
$('salesRows').addEventListener('click', e => { let id = e.target.dataset.print; if (id) { let s = sales.find(x => x.id === id); if (s) printSale(s); } });

// Install the app shell for offline opening (requires HTTPS or localhost).
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(err => console.warn('Service worker:', err));
  });
}
