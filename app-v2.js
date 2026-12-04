/* Prince Medical Store V2 modules. Requires Firebase compat SDK and app.js. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const money2 = n => 'Rs. ' + Number(n || 0).toLocaleString('en-PK', {maximumFractionDigits:2});
  const esc2 = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let purchases = [], customers = [], suppliers = [], profiles = [], profile = null;
  let unsubs = [];
  const role = () => profile?.role || 'unassigned';
  const addPage = (id, label, icon) => {
    const nav = document.querySelector('.sidebar nav');
    const b = document.createElement('button'); b.className='nav'; b.dataset.page=id; b.innerHTML=`<span>${icon}</span><span>${label}</span>`; b.onclick=()=>window.setPage(id); nav.appendChild(b);
    const sec=document.createElement('section'); sec.id=id+'Page'; sec.className='page hidden'; $('appView').querySelector('main').appendChild(sec); return sec;
  };
  const card = (title, body) => `<div class="panel"><div class="panel-head"><div><h3>${title}</h3></div></div>${body}</div>`;
  const field = (label,id,type='text',attrs='') => `<label>${label}</label><input id="${id}" type="${type}" ${attrs}>`;
  const btn = (id,label) => `<button id="${id}" class="primary">${label}</button>`;

  const purchasePage=addPage('purchases','Purchases','🛒');
  purchasePage.innerHTML=card('New Stock Purchase',`<form id="purchaseForm" class="form-grid">
    <div class="field wide"><label>Medicine</label><select id="pMed" required></select></div>
    <div class="field"><label>Supplier</label><select id="pSupplier"><option value="">Select supplier (optional)</option></select></div>
    <div class="field"><label>Boxes purchased</label><input id="pBoxes" type="number" min="0" step="1" value="1" required></div>
    <div class="field"><label>Loose units (optional)</label><input id="pLoose" type="number" min="0" step="1" value="0"></div>
    <div class="field"><label>Purchase price per box (Rs.)</label><input id="pCost" type="number" min="0" step="0.01" required></div>
    <div class="field"><label>Invoice / Reference</label><input id="pRef"></div>
    <div class="field wide">${btn('savePurchase','Save Purchase')}</div></form>`)+card('Purchase History','<div class="table-wrap"><table><thead><tr><th>Date</th><th>Medicine</th><th>Supplier</th><th>Boxes</th><th>Units</th><th>Total</th></tr></thead><tbody id="purchaseRows"></tbody></table></div>');

  const customerPage=addPage('customers','Customers','👥');
  customerPage.innerHTML=card('Add Customer / Udhaar',`<form id="customerForm" class="form-grid"><div class="field">${field('Customer name','cName','text','required')}</div><div class="field">${field('Phone','cPhone','tel')}</div><div class="field wide">${field('Address','cAddress')}</div><div class="field">${field('New udhaar amount (Rs.)','cDebt','number','min="0" step="0.01" value="0"')}</div><div class="field wide">${btn('saveCustomer','Save Customer / Add Udhaar')}</div></form><p class="form-note">Same customer dobara aaye to usi naam ke account mein naya udhaar add hoga. Payment receive karne par balance kam hoga; zero balance par record archive kar sakte hain.</p>`)+card('Customer Udhaar & Payment History','<div class="table-wrap"><table><thead><tr><th>Name / Phone</th><th>Current Balance</th><th>Last Activity</th><th>Actions</th></tr></thead><tbody id="customerRows"></tbody></table></div>');

  const supplierPage=addPage('suppliers','Suppliers','🚚');
  supplierPage.innerHTML=card('Add Supplier',`<form id="supplierForm" class="form-grid"><div class="field">${field('Supplier / Company','sName')}</div><div class="field">${field('Phone','sPhone','tel')}</div><div class="field wide">${field('Address','sAddress')}</div><div class="field wide">${btn('saveSupplier','Save Supplier')}</div></form>`)+card('Supplier List','<div class="table-wrap"><table><thead><tr><th>Name</th><th>Phone</th><th>Address</th></tr></thead><tbody id="supplierRows"></tbody></table></div>');

  const reportsPage=addPage('reports','Reports','📈');
  reportsPage.innerHTML=card('Business Reports',`<div class="toolbar"><label>Period</label><select id="reportPeriod"><option value="today">Daily (Today)</option><option value="week">Weekly (Last 7 days)</option><option value="month">Monthly (This month)</option><option value="all">All loaded sales</option></select><button id="refreshReports" class="primary">Refresh</button></div><div class="stats compact"><div class="stat"><span>Sales</span><strong id="rSales">Rs. 0</strong></div><div class="stat"><span>Cost of Goods</span><strong id="rCost">Rs. 0</strong></div><div class="stat"><span>Gross Profit</span><strong id="rProfit">Rs. 0</strong></div></div><p class="form-note">Profit is calculated only for sales that contain saved item cost snapshots. Older sales without cost data are excluded from cost/profit totals.</p><div class="table-wrap"><table><thead><tr><th>Invoice</th><th>Date</th><th>Sales</th><th>Cost</th><th>Gross Profit</th></tr></thead><tbody id="reportRows"></tbody></table></div>`);

  const staffPage=addPage('staff','Staff Accounts','🔐');
  staffPage.innerHTML=card('Create Staff Login (Owner only)',`<form id="staffForm" class="form-grid"><div class="field">${field('Staff name','staffName')}</div><div class="field">${field('Staff email','staffEmail','email')}</div><div class="field">${field('Temporary password (min 6 chars)','staffPassword','password','minlength="6"')}</div><div class="field"> <label>Role</label><select id="staffRole"><option value="staff">Staff</option><option value="cashier">Cashier</option></select></div><div class="field wide">${btn('createStaff','Create staff account')}</div></form><p class="form-note">Staff accounts are created in Firebase Authentication. Give credentials privately and ask staff to change their password after first login.</p>`)+card('Staff List','<div class="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>UID</th><th>Status</th><th>Actions</th></tr></thead><tbody id="staffRows"></tbody></table></div>');

  const barcodePage=addPage('barcode','Barcode Scanner','▦');
  barcodePage.innerHTML=card('Scan Medicine Barcode',`<div class="toolbar"><button id="startScan" class="primary">Start camera</button><button id="stopScan" class="secondary">Stop</button></div><video id="barcodeVideo" playsinline style="width:100%;max-height:320px;background:#111;border-radius:12px" hidden></video><p id="scanResult" class="empty">Use camera scan or type barcode in the medicine / POS search box.</p><div class="toolbar"><input id="manualBarcode" placeholder="Enter barcode"/><button id="findBarcode" class="primary">Find & Add to Bill</button></div><button id="addScannedMedicine" class="secondary" hidden>Add this barcode as a new medicine</button>`);

  const backupPage=addPage('backup','Backup','💾');
  backupPage.innerHTML=card('Automatic Backup',`<p>Automatic local backup runs on this device after login and when data changes. Use the download button to keep an additional copy outside this browser.</p><p id="backupStatus" class="form-note">Backup status: waiting for data…</p><div class="toolbar"><button id="downloadBackup" class="primary">Download full JSON backup</button><label class="secondary" style="padding:10px;border-radius:10px">Restore JSON <input id="restoreBackup" type="file" accept="application/json" hidden></label></div><p class="form-note">A browser backup is device-specific. Cloud data sync and regular downloaded backups are both recommended.</p>`);

  const originalSetPage=window.setPage;
  window.setPage=function(page){
    if(['purchases','customers','suppliers','reports','staff','barcode','backup'].includes(page) && !profile){ if(window.showToast) showToast('User profile not loaded.'); return; }
    if(['staff'].includes(page) && role()!=='owner'){ showToast('Only owner can manage staff.'); return; }
    originalSetPage(page);
    if(page==='purchases') refreshPurchaseSelects(); if(page==='reports') renderReports(); if(page==='staff') renderStaff(); if(page==='customers') renderTables();
  };

  function listen(collection, setter){ const u=db.collection(collection).onSnapshot(s=>{setter(s.docs.map(d=>({id:d.id,...d.data()}))); renderTables(); if(collection==='medicines')refreshPurchaseSelects(); if(collection==='sales')renderReports(); if(collection==='users')renderStaff();}); unsubs.push(u); }
  function renderTables(){
    if($('purchaseRows')) $('purchaseRows').innerHTML=purchases.slice(0,100).map(p=>`<tr><td>${new Date(p.createdAt).toLocaleDateString()}</td><td>${esc2(p.medicineName)}</td><td>${esc2(p.supplierName||'—')}</td><td>${p.boxes}</td><td>${p.units}</td><td>${money2(p.total)}</td></tr>`).join('');
    if($('customerRows')) $('customerRows').innerHTML=customers.filter(c=>!c.archived).map(c=>{const balance=Number(c.balance||0),last=(c.ledger||[]).slice(-1)[0];return `<tr><td><b>${esc2(c.name)}</b><span class="subline">${esc2(c.phone||'')}</span></td><td><b>${money2(balance)}</b></td><td>${last?new Date(last.date).toLocaleString():'—'}</td><td><div class="row-actions"><button class="tiny" data-customer-ledger="${esc2(c.id)}">History</button>${balance>0?`<button class="tiny" data-customer-pay="${esc2(c.id)}">Receive Payment</button>`:''}<button class="tiny delete" data-customer-archive="${esc2(c.id)}" ${balance>0?'disabled title="Clear balance first"':''}>Remove</button></div></td></tr>`;}).join('')||'<tr><td colspan="4">No active customers.</td></tr>';
    if($('supplierRows')) $('supplierRows').innerHTML=suppliers.map(s=>`<tr><td>${esc2(s.name)}</td><td>${esc2(s.phone)}</td><td>${esc2(s.address)}</td></tr>`).join('');
  }
  function refreshPurchaseSelects(){
    if(!$('pMed'))return;
    $('pMed').innerHTML='<option value="">Choose medicine</option>'+medicines.map(m=>`<option value="${esc2(m.id)}">${esc2(m.name)} · ${esc2(m.batch||'No batch')}</option>`).join('');
    $('pSupplier').innerHTML='<option value="">Select supplier (optional)</option>'+suppliers.map(s=>`<option value="${esc2(s.id)}">${esc2(s.name)}</option>`).join('');
  }
  function getCost(s){const items=s.items||[];if(!items.length||items.some(x=>x.costPrice===undefined&&x.unitCost===undefined))return null;return items.reduce((sum,x)=>sum+Number(x.costPrice??x.unitCost??0)*Number(x.unitsSold??x.qty??0),0);}
  function renderReports(){
    if(!$('reportPeriod'))return;
    const p=$('reportPeriod').value, now=new Date();
    const startOfToday=new Date(now.getFullYear(),now.getMonth(),now.getDate());
    const list=sales.filter(s=>{const d=new Date(s.createdAt);if(Number.isNaN(d.getTime()))return false;if(p==='all')return true;if(p==='today')return d>=startOfToday;if(p==='week'){const weekStart=new Date(startOfToday);weekStart.setDate(weekStart.getDate()-6);return d>=weekStart&&d<=now;}return d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear();}).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
    const total=list.reduce((n,s)=>n+Number(s.total||0),0), known=list.filter(s=>getCost(s)!==null), cost=known.reduce((n,s)=>n+getCost(s),0), profit=known.reduce((n,s)=>n+Number(s.total||0)-getCost(s),0);
    $('rSales').textContent=money2(total);$('rCost').textContent=money2(cost);$('rProfit').textContent=money2(profit);
    $('reportRows').innerHTML=list.slice(0,500).map(s=>{const c=getCost(s);return `<tr><td>${esc2(s.invoice||s.id)}</td><td>${new Date(s.createdAt).toLocaleString()}</td><td>${money2(s.total)}</td><td>${c===null?'—':money2(c)}</td><td>${c===null?'—':money2(Number(s.total||0)-c)}</td></tr>`;}).join('')||'<tr><td colspan="5">No sales found for this period.</td></tr>';
  }
  window.renderPMSReports=renderReports;

  function renderStaff(){if($('staffRows'))$('staffRows').innerHTML=profiles.filter(p=>p.role!=='owner').map(p=>{const active=p.active!==false;return `<tr><td>${esc2(p.name)}</td><td>${esc2(p.email)}</td><td>${esc2(p.role)}</td><td><span class="tag ${active?'good':'expired'}">${active?'Active':'Deactivated'}</span></td><td><div class="row-actions"><button class="tiny" data-resetstaff="${esc2(p.email)}">Reset link</button><button class="tiny ${active?'delete':'secondary'}" data-staff-toggle="${esc2(p.id)}" data-active="${active?'1':'0'}">${active?'Deactivate':'Activate'}</button></div></td></tr>`;}).join('')||'<tr><td colspan="5">No staff accounts yet.</td></tr>'; }
  $('staffRows')?.addEventListener('click',async e=>{
    const reset=e.target.closest('[data-resetstaff]')?.dataset.resetstaff;
    const toggle=e.target.closest('[data-staff-toggle]');
    if(reset){if(!confirm('Send a password reset link to '+reset+'?'))return;try{await auth.sendPasswordResetEmail(reset);showToast('Password reset link sent to '+reset);}catch(err){console.error(err);showToast('Could not send reset link. Check staff email and Firebase settings.');}return;}
    if(toggle){const uid=toggle.dataset.staffToggle,wasActive=toggle.dataset.active==='1';if(!confirm((wasActive?'Deactivate':'Activate')+' this staff account? Old sales and purchase history will remain safe.'))return;try{await db.collection('users').doc(uid).update({active:!wasActive,updatedAt:new Date().toISOString(),updatedBy:currentUser.uid});showToast(wasActive?'Staff access deactivated.':'Staff access activated.');}catch(err){console.error(err);showToast('Could not update staff status. Check Firestore rules.');}}
  });
  async function cloudBackupDaily(){
    if(!currentUser||role()!=='owner')return;
    const day=new Date().toISOString().slice(0,10);if(localStorage.getItem('pms_cloud_backup_day')===day)return;
    try{
      const collections=['medicines','sales','purchases','customers','suppliers'];
      const snap={};for(const name of collections){const q=await db.collection(name).get();snap[name]=q.docs.map(d=>({id:d.id,...d.data()}));}
      const root=db.collection('backups').doc(day);await root.set({date:day,createdAt:new Date().toISOString(),createdBy:currentUser.uid,counts:Object.fromEntries(collections.map(k=>[k,snap[k].length]))});
      for(const name of collections){for(let i=0;i<snap[name].length;i+=300){const batch=db.batch();snap[name].slice(i,i+300).forEach((item,j)=>batch.set(root.collection(name).doc(String(i+j).padStart(6,'0')),item));await batch.commit();}}
      localStorage.setItem('pms_cloud_backup_day',day);if($('backupStatus'))$('backupStatus').textContent='Automatic local backup active. Cloud backup completed: '+day;
    }catch(err){console.warn('Cloud backup deferred:',err);if($('backupStatus'))$('backupStatus').textContent='Local backup active. Cloud backup could not complete; check internet / Firestore rules.';}
  }
  function autoBackup(){
    try{const data={app:'Prince Medical Store',version:2,createdAt:new Date().toISOString(),medicines,sales,purchases,customers,suppliers};localStorage.setItem('pms_auto_backup_v2',JSON.stringify(data));if($('backupStatus'))$('backupStatus').textContent='Last local backup: '+new Date().toLocaleString()+' · '+medicines.length+' medicines, '+sales.length+' sales';}catch(e){console.warn('Auto backup failed',e);}
  }
  function downloadBackup(){const data={app:'Prince Medical Store',version:2,createdAt:new Date().toISOString(),medicines,sales,purchases,customers,suppliers};const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='Prince_Medical_Store_Backup_'+new Date().toISOString().slice(0,10)+'.json';a.click();URL.revokeObjectURL(a.href);}
  function bindForms(){
    $('purchaseForm').onsubmit=async e=>{e.preventDefault();const m=medicines.find(x=>x.id===$('pMed').value);if(!m)return showToast('Select medicine');const boxes=Number($('pBoxes').value),loose=Number($('pLoose').value||0),pack=Math.max(1,Number(m.packSize||1)),units=boxes*pack+loose,cost=Number($('pCost').value);if(units<=0||cost<0)return showToast('Enter valid purchase quantity and price');const supplier=suppliers.find(x=>x.id===$('pSupplier').value);const batch=db.batch();batch.update(db.collection('medicines').doc(String(m.id)),{qty:Number(m.qty||0)+units,purchase:cost});const id='PUR-'+Date.now();batch.set(db.collection('purchases').doc(id),{id,medicineId:m.id,medicineName:m.name,supplierId:supplier?.id||'',supplierName:supplier?.name||'',boxes,loose,units,packSize:pack,costPerBox:cost,total:(boxes+loose/pack)*cost,reference:$('pRef').value,createdAt:new Date().toISOString(),createdBy:currentUser?.uid||''});try{await batch.commit();$('purchaseForm').reset();$('pBoxes').value=1;$('pLoose').value=0;showToast('Purchase saved and stock updated');}catch(err){console.error(err);showToast('Purchase failed. Check connection.');}};
    $('customerForm').onsubmit=async e=>{e.preventDefault();const name=$('cName').value.trim();if(!name)return;const amount=Math.max(0,Number($('cDebt').value||0)),phone=$('cPhone').value.trim(),address=$('cAddress').value.trim(),now=new Date().toISOString();const existing=customers.find(c=>!c.archived&&String(c.name||'').trim().toLowerCase()===name.toLowerCase());try{if(existing){const update={phone:phone||existing.phone||'',address:address||existing.address||'',updatedAt:now};if(amount>0){update.balance=Number(existing.balance||0)+amount;update.ledger=firebase.firestore.FieldValue.arrayUnion({type:'udhaar',amount,date:now,note:'New credit added'});}await db.collection('customers').doc(existing.id).update(update);showToast(amount>0?'Udhaar added to existing customer.':'Customer details updated.');}else{await db.collection('customers').add({name,phone,address,balance:amount,ledger:amount>0?[{type:'udhaar',amount,date:now,note:'Opening udhaar'}]:[],archived:false,createdAt:now});showToast('Customer saved.');}e.target.reset();}catch(err){console.error(err);showToast('Customer could not be saved. Check connection.');}};
    $('customerRows')?.addEventListener('click',async e=>{const pay=e.target.closest('[data-customer-pay]')?.dataset.customerPay,ledgerId=e.target.closest('[data-customer-ledger]')?.dataset.customerLedger,archive=e.target.closest('[data-customer-archive]')?.dataset.customerArchive;if(ledgerId){const c=customers.find(x=>x.id===ledgerId);const lines=(c?.ledger||[]).map(x=>`${new Date(x.date).toLocaleString()} — ${x.type==='payment'?'Payment received':'Udhaar added'}: ${money2(x.amount)}${x.note?' ('+x.note+')':''}`).join('\n');alert(`${c?.name||'Customer'}\nCurrent balance: ${money2(c?.balance)}\n\n${lines||'No transactions yet.'}`);return;}if(pay){const c=customers.find(x=>x.id===pay);if(!c)return;const raw=prompt(`Current balance ${money2(c.balance)}. Enter payment received (Rs.):`);if(raw===null)return;const amount=Number(raw);if(!Number.isFinite(amount)||amount<=0||amount>Number(c.balance||0)){showToast('Enter a valid amount not greater than the balance.');return;}try{await db.collection('customers').doc(pay).update({balance:Number(c.balance||0)-amount,ledger:firebase.firestore.FieldValue.arrayUnion({type:'payment',amount,date:new Date().toISOString(),note:'Payment received'})});showToast('Payment recorded.');}catch(err){console.error(err);showToast('Payment could not be saved.');}return;}if(archive){const c=customers.find(x=>x.id===archive);if(!c)return;if(Number(c.balance||0)>0){showToast('First receive the full outstanding payment.');return;}if(!confirm('Remove this customer from the active list? Their history will be preserved.'))return;try{await db.collection('customers').doc(archive).update({archived:true,archivedAt:new Date().toISOString()});showToast('Customer removed from active list. History preserved.');}catch(err){console.error(err);showToast('Could not remove customer.');}}});
    $('supplierForm').onsubmit=async e=>{e.preventDefault();const name=$('sName').value.trim();if(!name)return;await db.collection('suppliers').add({name,phone:$('sPhone').value.trim(),address:$('sAddress').value.trim(),createdAt:new Date().toISOString()});e.target.reset();showToast('Supplier saved');};
    $('refreshReports').onclick=renderReports;$('reportPeriod').onchange=renderReports;
    $('downloadBackup').onclick=downloadBackup;
    $('restoreBackup').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(!confirm('Restore backup? Existing records with matching IDs will be overwritten.'))return;for(const key of ['medicines','sales','purchases','customers','suppliers']){if(!Array.isArray(data[key]))continue;for(let i=0;i<data[key].length;i+=400){const batch=db.batch();data[key].slice(i,i+400).forEach(item=>{const id=item.id||db.collection(key).doc().id;batch.set(db.collection(key).doc(String(id)),item);});await batch.commit();}}showToast('Backup restore submitted');}catch(err){console.error(err);showToast('Invalid backup file');}e.target.value='';};
    $('findBarcode').onclick=()=>{const q=$('manualBarcode').value.trim();if(!q){showToast('Scan or enter a barcode first.');return;}const m=medicines.find(x=>String(x.barcode||'').trim()===q);$('addScannedMedicine').hidden=!!m;$('scanResult').textContent=m?`${m.name} · Shelf ${m.shelf||'—'} · Stock ${m.qty} · Adding to bill…`:'No medicine found. You can add this barcode as a new medicine.';if(m){setPage('billing');$('posSearch').value=m.name;window.addToCart(m);showToast(m.name+' added to bill.');}};
    $('addScannedMedicine').onclick=()=>{const q=$('manualBarcode').value.trim();setPage('medicines');openModal();$('medBarcode').value=q;$('medScanStatus').textContent='Barcode filled. Enter medicine details and save.';};
    let stream=null,scanTimer=null;
    $('startScan').onclick=async()=>{if(!('BarcodeDetector'in window)){showToast('Barcode camera scanning is not supported in this browser. Use manual barcode entry.');return;}try{const detector=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e','code_128','code_39','qr_code']});stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});const video=$('barcodeVideo');video.srcObject=stream;video.hidden=false;await video.play();const tick=async()=>{if(!stream)return;try{const codes=await detector.detect(video);if(codes.length){const value=codes[0].rawValue;$('manualBarcode').value=value;$('scanResult').textContent='Scanned: '+value;$('findBarcode').click();$('stopScan').click();return;}}catch(e){}scanTimer=setTimeout(tick,300);};tick();}catch(err){showToast('Camera permission denied or camera unavailable');}};
    $('stopScan').onclick=()=>{if(scanTimer)clearTimeout(scanTimer);if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}$('barcodeVideo').hidden=true;};
    $('completeSale').onclick=window.completeCheckout;
    $('staffForm').onsubmit=async e=>{e.preventDefault();if(role()!=='owner')return showToast('Owner permission required');const name=$('staffName').value.trim(),email=$('staffEmail').value.trim(),password=$('staffPassword').value,staffRole=$('staffRole').value;if(password.length<6)return showToast('Password must be at least 6 characters');let secondary;try{secondary=firebase.apps.find(a=>a.name==='PMS_STAFF')||firebase.initializeApp(firebaseConfig,'PMS_STAFF');const cred=await secondary.auth().createUserWithEmailAndPassword(email,password);await db.collection('users').doc(cred.user.uid).set({name,email,role:staffRole,active:true,createdAt:new Date().toISOString(),createdBy:currentUser.uid});await secondary.auth().signOut();e.target.reset();showToast('Staff account created');}catch(err){console.error(err);showToast(err.message||'Could not create staff account');}};
  }
  // POS supports either loose units or complete boxes. Internally stock is always stored in loose units.
  const baseAddToCart=window.addToCart;
  window.addToCart=function(m){
    if(!m)return baseAddToCart(m);
    const mode=$('posUnitMode')?.value||'unit';
    const existing=cart.find(x=>x.id===m.id);if(existing&&existing.saleMode!==(mode==='box'?'box':'unit'))return showToast('Remove this item before switching between box and unit billing.');
    if(mode==='box'){
      const pack=Math.max(1,Number(m.packSize||1)), boxes=Math.floor(Number(m.qty||0)/pack);
      if(boxes<1)return showToast('No complete box available in stock.');
      const fake={...m,qty:boxes,packSize:1,sale:Number(m.sale||0)};
      baseAddToCart(fake);
      const item=cart.find(x=>x.id===m.id);
      if(item){item.packSize=pack;item.unitsPerSale=pack;item.saleMode='box';item.costPrice=Number(m.purchase||0)/pack;item.originalStock=Number(m.qty||0);}
    }else{
      baseAddToCart(m);
      const item=cart.find(x=>x.id===m.id);
      if(item){item.packSize=1;item.unitsPerSale=1;item.saleMode='unit';item.costPrice=Number(m.purchase||0)/Math.max(1,Number(m.packSize||1));item.originalStock=Number(m.qty||0);}
    }
    renderPOS();
  };
  window.completeCheckout=async function(){
    if(!cart.length)return showToast('Cart is empty.');
    const totals=cartTotals(),paid=Number($('paidAmount').value||0);
    if(paid<totals.total)return showToast('Cash received is less than bill total.');
    for(const item of cart){const m=medicines.find(x=>x.id===item.id);const units=Number(item.qty)*Number(item.unitsPerSale||1);if(!m||Number(m.qty)<units)return showToast('Stock changed. Please review cart.');}
    const batch=db.batch();
    for(const item of cart){const m=medicines.find(x=>x.id===item.id);const units=Number(item.qty)*Number(item.unitsPerSale||1);batch.update(db.collection('medicines').doc(String(m.id)),{qty:Number(m.qty)-units});}
    const saleId=String(Date.now());
    const items=cart.map(x=>({...x,unitsSold:Number(x.qty)*Number(x.unitsPerSale||1),costPrice:Number(x.costPrice||0)}));
    const sale={id:saleId,invoice:'PMS-'+saleId.slice(-7),createdAt:new Date().toISOString(),customer:$('customerName').value.trim(),items,subtotal:totals.subtotal,discount:totals.discount,total:totals.total,paid,change:paid-totals.total,cashier:profile?.name||currentUser?.email||'Staff',cashierUid:currentUser?.uid||'',cashierEmail:currentUser?.email||''};
    batch.set(db.collection('sales').doc(saleId),sale);
    try{await batch.commit();cart=[];$('customerName').value='';$('discountAmount').value='0';$('paidAmount').value='0';renderPOS();printSale(sale);showToast('Sale completed; stock updated.');}
    catch(err){console.error(err);showToast('Sale could not be saved. Check connection and try again.');}
  };
  const baseRenderPOS=window.renderPOS;
  window.renderPOS=function(){baseRenderPOS();if($('cartRows'))$('cartRows').innerHTML=cart.map(x=>{const pack=Number(x.unitsPerSale||1),label=x.saleMode==='box'?'Box':'Unit';return `<tr><td><b>${esc2(x.name)}</b><span class="subline">${label} rate: ${money2(x.price)} · ${pack} units</span></td><td>${money2(x.price)}</td><td><input class="qty-input" type="number" min="1" max="${x.stock}" value="${x.qty}" data-cartqty="${esc2(x.id)}"></td><td>${money2(x.price*x.qty)}</td><td><button class="tiny delete" data-cartdel="${esc2(x.id)}">×</button></td></tr>`;}).join('');};

  async function init(){
    try{
      profile=null;
      const ref=db.collection('users').doc(currentUser.uid);const snap=await ref.get();
      if(snap.exists)profile={id:snap.id,...snap.data()};
      else {profile={id:currentUser.uid,name:currentUser.email,email:currentUser.email,role:'unassigned'};}
      if(profile.active===false){showToast('This staff account has been deactivated by the owner.');await auth.signOut();return; }
      const ownProfileUnsub=ref.onSnapshot(doc=>{if(doc.exists&&doc.data().active===false){showToast('Your staff access has been deactivated by the owner.');auth.signOut();}});unsubs.push(ownProfileUnsub);
      $('userPill').textContent=(profile.name||profile.email)+' · '+profile.role;
      window.refreshProfileGreeting=()=>{const greeting=$('welcomeGreeting');if(!greeting)return;const person=profile?.name||profile?.email||'User';greeting.textContent=(lang==='ur'?'خوش آمدید، ':'Good day, ')+person+'!';};
      window.refreshProfileGreeting();
      const savedPage=localStorage.getItem('pms_last_page'); if(savedPage && $(savedPage+'Page')) window.setPage(savedPage);
      listen('purchases',x=>purchases=x);listen('customers',x=>customers=x);listen('suppliers',x=>suppliers=x);if(profile.role==='owner')listen('users',x=>profiles=x);else profiles=[];
      bindForms();setTimeout(autoBackup,1200);setInterval(autoBackup,5*60*1000);setTimeout(cloudBackupDaily,5000);
      if(profile.role==='unassigned')showToast('Owner profile setup required in Firestore users collection.');
    }catch(e){console.error('V2 init',e);showToast('V2 modules could not load. Check Firestore permissions.');}
  }
  let initializedUid=null;
  window.pmsInitV2ForUser=user=>{if(!user||!window.pmsPinUnlocked||initializedUid===user.uid)return;initializedUid=user.uid;currentUser=user;init();};
  auth.onAuthStateChanged(user=>{if(user){if(window.pmsPinUnlocked)window.pmsInitV2ForUser(user);}else{initializedUid=null;profile=null;unsubs.forEach(u=>u());unsubs=[];}});
  window.addEventListener('online',()=>{if(currentUser)autoBackup();});
})();
