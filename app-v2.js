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
  customerPage.innerHTML=card('Add Customer',`<form id="customerForm" class="form-grid"><div class="field">${field('Customer name','cName')}</div><div class="field">${field('Phone','cPhone','tel')}</div><div class="field wide">${field('Address','cAddress')}</div><div class="field wide">${btn('saveCustomer','Save Customer')}</div></form>`)+card('Customer List','<div class="table-wrap"><table><thead><tr><th>Name</th><th>Phone</th><th>Address</th></tr></thead><tbody id="customerRows"></tbody></table></div>');

  const supplierPage=addPage('suppliers','Suppliers','🚚');
  supplierPage.innerHTML=card('Add Supplier',`<form id="supplierForm" class="form-grid"><div class="field">${field('Supplier / Company','sName')}</div><div class="field">${field('Phone','sPhone','tel')}</div><div class="field wide">${field('Address','sAddress')}</div><div class="field wide">${btn('saveSupplier','Save Supplier')}</div></form>`)+card('Supplier List','<div class="table-wrap"><table><thead><tr><th>Name</th><th>Phone</th><th>Address</th></tr></thead><tbody id="supplierRows"></tbody></table></div>');

  const reportsPage=addPage('reports','Reports','📈');
  reportsPage.innerHTML=card('Business Reports',`<div class="toolbar"><label>Period</label><select id="reportPeriod"><option value="today">Today</option><option value="month">This month</option><option value="all">All loaded sales</option></select><button id="refreshReports" class="primary">Refresh</button></div><div class="stats compact"><div class="stat"><span>Sales</span><strong id="rSales">Rs. 0</strong></div><div class="stat"><span>Cost of Goods</span><strong id="rCost">Rs. 0</strong></div><div class="stat"><span>Gross Profit</span><strong id="rProfit">Rs. 0</strong></div></div><p class="form-note">Profit is calculated only for sales that contain saved item cost snapshots. Older sales without cost data are excluded from cost/profit totals.</p><div class="table-wrap"><table><thead><tr><th>Invoice</th><th>Date</th><th>Sales</th><th>Cost</th><th>Gross Profit</th></tr></thead><tbody id="reportRows"></tbody></table></div>`);

  const staffPage=addPage('staff','Staff Accounts','🔐');
  staffPage.innerHTML=card('Create Staff Login (Owner only)',`<form id="staffForm" class="form-grid"><div class="field">${field('Staff name','staffName')}</div><div class="field">${field('Staff email','staffEmail','email')}</div><div class="field">${field('Temporary password (min 6 chars)','staffPassword','password','minlength="6"')}</div><div class="field"> <label>Role</label><select id="staffRole"><option value="staff">Staff</option><option value="cashier">Cashier</option></select></div><div class="field wide">${btn('createStaff','Create staff account')}</div></form><p class="form-note">Staff accounts are created in Firebase Authentication. Give credentials privately and ask staff to change their password after first login.</p>`)+card('Staff List','<div class="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>UID</th></tr></thead><tbody id="staffRows"></tbody></table></div>');

  const barcodePage=addPage('barcode','Barcode Scanner','▦');
  barcodePage.innerHTML=card('Scan Medicine Barcode',`<div class="toolbar"><button id="startScan" class="primary">Start camera</button><button id="stopScan" class="secondary">Stop</button></div><video id="barcodeVideo" playsinline style="width:100%;max-height:320px;background:#111;border-radius:12px" hidden></video><p id="scanResult" class="empty">Use camera scan or type barcode in the medicine / POS search box.</p><div class="toolbar"><input id="manualBarcode" placeholder="Enter barcode"/><button id="findBarcode" class="primary">Find</button></div>`);

  const backupPage=addPage('backup','Backup','💾');
  backupPage.innerHTML=card('Automatic Backup',`<p>Automatic local backup runs on this device after login and when data changes. Use the download button to keep an additional copy outside this browser.</p><p id="backupStatus" class="form-note">Backup status: waiting for data…</p><div class="toolbar"><button id="downloadBackup" class="primary">Download full JSON backup</button><label class="secondary" style="padding:10px;border-radius:10px">Restore JSON <input id="restoreBackup" type="file" accept="application/json" hidden></label></div><p class="form-note">A browser backup is device-specific. Cloud data sync and regular downloaded backups are both recommended.</p>`);

  const originalSetPage=window.setPage;
  window.setPage=function(page){
    if(['purchases','customers','suppliers','reports','staff','barcode','backup'].includes(page) && !profile){ if(window.showToast) showToast('User profile not loaded.'); return; }
    if(['staff'].includes(page) && role()!=='owner'){ showToast('Only owner can manage staff.'); return; }
    originalSetPage(page);
    if(page==='purchases') refreshPurchaseSelects(); if(page==='reports') renderReports(); if(page==='staff') renderStaff();
  };

  function listen(collection, setter){ const u=db.collection(collection).onSnapshot(s=>{setter(s.docs.map(d=>({id:d.id,...d.data()}))); renderTables(); if(collection==='medicines')refreshPurchaseSelects(); if(collection==='sales')renderReports();}); unsubs.push(u); }
  function renderTables(){
    if($('purchaseRows')) $('purchaseRows').innerHTML=purchases.slice(0,100).map(p=>`<tr><td>${new Date(p.createdAt).toLocaleDateString()}</td><td>${esc2(p.medicineName)}</td><td>${esc2(p.supplierName||'—')}</td><td>${p.boxes}</td><td>${p.units}</td><td>${money2(p.total)}</td></tr>`).join('');
    if($('customerRows')) $('customerRows').innerHTML=customers.map(c=>`<tr><td>${esc2(c.name)}</td><td>${esc2(c.phone)}</td><td>${esc2(c.address)}</td></tr>`).join('');
    if($('supplierRows')) $('supplierRows').innerHTML=suppliers.map(s=>`<tr><td>${esc2(s.name)}</td><td>${esc2(s.phone)}</td><td>${esc2(s.address)}</td></tr>`).join('');
  }
  function refreshPurchaseSelects(){
    if(!$('pMed'))return;
    $('pMed').innerHTML='<option value="">Choose medicine</option>'+medicines.map(m=>`<option value="${esc2(m.id)}">${esc2(m.name)} · ${esc2(m.batch||'No batch')}</option>`).join('');
    $('pSupplier').innerHTML='<option value="">Select supplier (optional)</option>'+suppliers.map(s=>`<option value="${esc2(s.id)}">${esc2(s.name)}</option>`).join('');
  }
  function getCost(s){const items=s.items||[];if(!items.length||items.some(x=>x.costPrice===undefined&&x.unitCost===undefined))return null;return items.reduce((sum,x)=>sum+Number(x.costPrice??x.unitCost??0)*Number(x.unitsSold??x.qty??0),0);}
  function renderReports(){
    if(!$('reportPeriod')||!window.sales)return;
    const p=$('reportPeriod').value, now=new Date();
    const list=sales.filter(s=>{const d=new Date(s.createdAt);return p==='all'||(p==='today'&&d.toDateString()===now.toDateString())||(p==='month'&&d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear());});
    const total=list.reduce((n,s)=>n+Number(s.total||0),0), known=list.filter(s=>getCost(s)!==null), cost=known.reduce((n,s)=>n+getCost(s),0), profit=known.reduce((n,s)=>n+Number(s.total||0)-getCost(s),0);
    $('rSales').textContent=money2(total);$('rCost').textContent=money2(cost);$('rProfit').textContent=money2(profit);
    $('reportRows').innerHTML=list.slice(0,200).map(s=>{const c=getCost(s);return `<tr><td>${esc2(s.invoice)}</td><td>${new Date(s.createdAt).toLocaleDateString()}</td><td>${money2(s.total)}</td><td>${c===null?'—':money2(c)}</td><td>${c===null?'—':money2(Number(s.total||0)-c)}</td></tr>`;}).join('');
  }
  function renderStaff(){if($('staffRows'))$('staffRows').innerHTML=profiles.map(p=>`<tr><td>${esc2(p.name)}</td><td>${esc2(p.email)}</td><td>${esc2(p.role)}</td><td>${esc2(p.id)}</td></tr>`).join('');}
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
    $('customerForm').onsubmit=async e=>{e.preventDefault();const name=$('cName').value.trim();if(!name)return;await db.collection('customers').add({name,phone:$('cPhone').value.trim(),address:$('cAddress').value.trim(),createdAt:new Date().toISOString()});e.target.reset();showToast('Customer saved');};
    $('supplierForm').onsubmit=async e=>{e.preventDefault();const name=$('sName').value.trim();if(!name)return;await db.collection('suppliers').add({name,phone:$('sPhone').value.trim(),address:$('sAddress').value.trim(),createdAt:new Date().toISOString()});e.target.reset();showToast('Supplier saved');};
    $('refreshReports').onclick=renderReports;$('reportPeriod').onchange=renderReports;
    $('downloadBackup').onclick=downloadBackup;
    $('restoreBackup').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(!confirm('Restore backup? Existing records with matching IDs will be overwritten.'))return;for(const key of ['medicines','sales','purchases','customers','suppliers']){if(!Array.isArray(data[key]))continue;for(let i=0;i<data[key].length;i+=400){const batch=db.batch();data[key].slice(i,i+400).forEach(item=>{const id=item.id||db.collection(key).doc().id;batch.set(db.collection(key).doc(String(id)),item);});await batch.commit();}}showToast('Backup restore submitted');}catch(err){console.error(err);showToast('Invalid backup file');}e.target.value='';};
    $('findBarcode').onclick=()=>{const q=$('manualBarcode').value.trim();const m=medicines.find(x=>String(x.barcode||'')===q);$('scanResult').textContent=m?`${m.name} · Shelf ${m.shelf||'—'} · Stock ${m.qty}`:'No medicine found for this barcode';if(m){setPage('medicines');$('searchMedicine').value=q;render();}};
    let stream=null,scanTimer=null;
    $('startScan').onclick=async()=>{if(!('BarcodeDetector'in window)){showToast('Barcode camera scanning is not supported in this browser. Use manual barcode entry.');return;}try{const detector=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e','code_128','code_39','qr_code']});stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});const video=$('barcodeVideo');video.srcObject=stream;video.hidden=false;await video.play();const tick=async()=>{if(!stream)return;try{const codes=await detector.detect(video);if(codes.length){const value=codes[0].rawValue;$('manualBarcode').value=value;$('scanResult').textContent='Scanned: '+value;$('findBarcode').click();$('stopScan').click();return;}}catch(e){}scanTimer=setTimeout(tick,300);};tick();}catch(err){showToast('Camera permission denied or camera unavailable');}};
    $('stopScan').onclick=()=>{if(scanTimer)clearTimeout(scanTimer);if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}$('barcodeVideo').hidden=true;};
    // Add/Edit Medicine form scanner: uses the same browser camera barcode API as the Barcode menu.
    let medicineStream=null, medicineScanTimer=null, medicineScanActive=false;
    const stopMedicineScan=()=>{medicineScanActive=false;if(medicineScanTimer)clearTimeout(medicineScanTimer);medicineScanTimer=null;if(medicineStream){medicineStream.getTracks().forEach(t=>t.stop());medicineStream=null;}const video=$('medBarcodeVideo');if(video){video.pause();video.srcObject=null;video.hidden=true;}const panel=$('medicineScanPanel');if(panel)panel.classList.add('hidden');};
    $('scanMedicineBarcode').onclick=async()=>{
      if(!window.isSecureContext){showToast('Camera scan ke liye app HTTPS par kholain.');return;}
      if(!navigator.mediaDevices?.getUserMedia){showToast('Is browser mein camera access available nahi.');return;}
      if(!('BarcodeDetector'in window)){showToast('Is browser mein camera barcode scan supported nahi. Menu scanner ki tarah manual barcode input use karein.');return;}
      try{
        const detector=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e','code_128','code_39','itf']});
        const panel=$('medicineScanPanel'),video=$('medBarcodeVideo'),status=$('medBarcodeScanStatus');panel.classList.remove('hidden');status.textContent='Camera khul raha hai…';
        medicineStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
        video.srcObject=medicineStream;video.hidden=false;await video.play();medicineScanActive=true;status.textContent='Barcode ko camera ke samne rakhein…';
        const scan=async()=>{if(!medicineScanActive||!medicineStream)return;try{const found=await detector.detect(video);if(found.length){$('medBarcode').value=found[0].rawValue;$('medBarcode').dispatchEvent(new Event('input',{bubbles:true}));status.textContent='Barcode mil gaya: '+found[0].rawValue;stopMedicineScan();showToast('Barcode field mein add ho gaya');return;}}catch(err){console.warn('Medicine barcode scan:',err);}medicineScanTimer=setTimeout(scan,250);};scan();
      }catch(err){console.error(err);stopMedicineScan();showToast('Camera permission dein ya browser camera check karein.');}
    };
    $('stopMedicineBarcodeScan').onclick=stopMedicineScan;
    $('closeModal').addEventListener('click',stopMedicineScan);$('cancelModal').addEventListener('click',stopMedicineScan);
    $('medicineForm').addEventListener('submit',stopMedicineScan);
    $('completeSale').onclick=window.completeCheckout;
    $('staffForm').onsubmit=async e=>{e.preventDefault();if(role()!=='owner')return showToast('Owner permission required');const name=$('staffName').value.trim(),email=$('staffEmail').value.trim(),password=$('staffPassword').value,staffRole=$('staffRole').value;if(password.length<6)return showToast('Password must be at least 6 characters');let secondary;try{secondary=firebase.apps.find(a=>a.name==='PMS_STAFF')||firebase.initializeApp(firebaseConfig,'PMS_STAFF');const cred=await secondary.auth().createUserWithEmailAndPassword(email,password);await db.collection('users').doc(cred.user.uid).set({name,email,role:staffRole,createdAt:new Date().toISOString(),createdBy:currentUser.uid});await secondary.auth().signOut();e.target.reset();showToast('Staff account created');}catch(err){console.error(err);showToast(err.message||'Could not create staff account');}};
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
      $('userPill').textContent=(profile.name||profile.email)+' · '+profile.role; window.pmsProfile=profile; const greeting=document.querySelector('[data-i18n="welcome"]'); if(greeting) greeting.textContent='Good day, '+(profile.name||profile.email||'User')+'!';
      listen('purchases',x=>purchases=x);listen('customers',x=>customers=x);listen('suppliers',x=>suppliers=x);if(profile.role==='owner')listen('users',x=>profiles=x);else profiles=[];
      bindForms();setTimeout(autoBackup,1200);setInterval(autoBackup,5*60*1000);setTimeout(cloudBackupDaily,5000);
      if(profile.role==='unassigned')showToast('Owner profile setup required in Firestore users collection.');
    }catch(e){console.error('V2 init',e);showToast('V2 modules could not load. Check Firestore permissions.');}
  }
  auth.onAuthStateChanged(user=>{if(user){currentUser=user;init();}else{profile=null;unsubs.forEach(u=>u());unsubs=[];}});
  window.addEventListener('online',()=>{if(currentUser)autoBackup();});
})();
