const CONFIG={whatsapp:"524491793772",catalogApi:"https://admin.geneticauniversal.com/api/public/sires",promotionsApi:"https://admin.geneticauniversal.com/api/public/promotions",partnersApi:"https://admin.geneticauniversal.com/api/public/partners",msgGeneral:"Hola Genética Universal, me interesa recibir asesoría sobre sus sementales.",msgToro:(t)=>`Hola, me interesa el toro ${t.nombre} (${t.codigo}). ¿Me pueden cotizar?`};
let TOROS=Array.isArray(window.SIRE_CATALOG)?window.SIRE_CATALOG:[];
let searchTerm="",sortKey="tpi",sortDir=-1,columnFilters={},fichaStep=0,imageViewerTrigger=null;
const waLink=(m)=>`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(m)}`;
const {isQ,availability,signed,buildGallery}=window.FichaRender;
const NUMERIC_COLS=['tpi','nm','milk','cfp','fat','fatPct','protein','proteinPct','sce','scs','pl','dpr','ccr','ptat','udc','flc','hcc'];
let showSelectedOnly=false,selectedOnlySnapshot=[];
function pass(t){
  if(showSelectedOnly&&!selectedOnlySnapshot.includes(t.codigo))return false;
  if(searchTerm&&!(t.nombre+" "+t.codigo+" "+t.ped+" "+t.sireName+" "+t.damName+" "+availability(t.disponibilidad).label).toLowerCase().includes(searchTerm.toLowerCase()))return false;
  for(const [key,value] of Object.entries(columnFilters)){
    if(key==='evaluacion'){if(value&&(value==='probado')!==isProbado(t))return false;continue;}
    if(NUMERIC_COLS.includes(key)){
      const range=value||{},hasMin=range.min!==undefined&&range.min!=='',hasMax=range.max!==undefined&&range.max!=='';
      if(!hasMin&&!hasMax)continue;
      const metric=Number(t[key]);
      if(hasMin&&metric<Number(range.min))return false;
      if(hasMax&&metric>Number(range.max))return false;
    }else if(value&&!String(t[key]).toLowerCase().includes(String(value).toLowerCase()))return false;
  }
  return true;
}
// Probado = tiene hijas registradas; genómico = sin hijas. El respaldo estático
// no trae el campo, así que ahí se usa la confiabilidad como antes.
function isProbado(t){return t.daughters===undefined?Number(t.milkR)>90:Number(t.daughters)>0;}
function sortedFilteredList(){return TOROS.filter(pass).sort((a,b)=>{if(!sortKey)return 0;const av=sortKey==='evaluacion'?Number(isProbado(a)):a[sortKey],bv=sortKey==='evaluacion'?Number(isProbado(b)):b[sortKey];return (typeof av==='number'?av-bv:String(av).localeCompare(String(bv),'es'))*sortDir;});}
function renderTable(){
  const tbody=document.getElementById('sireRows');
  const list=sortedFilteredList();
  document.getElementById('tableCount').textContent=`${list.length} ${list.length===1?'semental':'sementales'}`;
  document.querySelectorAll('.sort-btn').forEach(btn=>{const active=btn.dataset.sort===sortKey;btn.classList.toggle('active',active);btn.querySelector('span').textContent=active?(sortDir===1?'↑':'↓'):'↕';});
  if(!list.length){tbody.innerHTML='<tr class="empty-row"><td colspan="26">No hay sementales que coincidan con estos filtros.</td></tr>';return;}
  tbody.innerHTML=list.map(t=>`<tr data-i="${TOROS.indexOf(t)}" tabindex="0" aria-label="Abrir ficha 360 de ${t.nombre}" class="${compareSelection.includes(t.codigo)?'row-selected':''}">
    <td class="sire-primary-cell"><div class="sire-id"><input type="checkbox" class="compare-check" data-codigo="${t.codigo}" aria-label="Seleccionar ${t.nombre} para comparar" ${compareSelection.includes(t.codigo)?'checked':''}><button class="sire-thumb-button" type="button" aria-label="Ampliar fotografía de ${t.nombre}" title="Ver fotografía ampliada"><img class="sire-thumb" src="${t.foto}" alt="" loading="lazy"></button><div><b>${t.nombre}</b></div></div></td>
    <td class="metric">${t.codigo}</td>
    <td><span class="availability-tag availability-${t.disponibilidad}">${availability(t.disponibilidad).short}</span></td>
    <td><span class="table-pill ${isProbado(t)?'hot':''}">${isProbado(t)?'Probado':'Genómico'}</span></td>
    <td class="metric">${t.tpi}</td>
    <td class="metric-hi">+${t.nm}</td>
    <td class="metric">+${t.milk} lb</td>
    <td class="metric">+${t.cfp}</td>
    <td class="metric">+${t.fat}</td>
    <td class="metric">${signed(Number(t.fatPct).toFixed(2))}%</td>
    <td class="metric">+${t.protein}</td>
    <td class="metric">${signed(Number(t.proteinPct).toFixed(2))}%</td>
    <td class="metric">${signed(t.sce)}</td>
    <td class="metric">${t.scs}</td>
    <td class="metric">${signed(t.pl)}</td>
    <td class="metric">${signed(t.dpr)}</td>
    <td class="metric">${signed(t.ccr)}</td>
    <td class="metric">${signed(Number(t.ptat).toFixed(2))}</td>
    <td class="metric">${signed(Number(t.udc).toFixed(2))}</td>
    <td class="metric">${signed(Number(t.flc).toFixed(2))}</td>
    <td class="metric">${signed(Number(t.hcc).toFixed(2))}</td>
    <td><span class="table-pill ${t.beta==='A2/A2'?'hot':''}">${t.beta}</span></td>
    <td><span class="table-pill ${t.kappa==='BB'?'hot':''}">${t.kappa}</span></td>
    <td class="table-name-cell" title="${t.sireName}"><span class="table-name-text">${t.sireName}</span></td>
    <td class="table-name-cell" title="${t.damName}"><span class="table-name-text">${t.damName}</span></td>
    <td><span class="row-open">›</span></td>
  </tr>`).join('');
  tbody.querySelectorAll('tr[data-i]').forEach(row=>{const toro=TOROS[row.dataset.i],open=()=>openModal(toro);row.addEventListener('click',e=>{if(e.target.closest('.compare-check'))return;const photo=e.target.closest('.sire-thumb-button');if(photo){e.stopPropagation();openBullImage(toro,photo);return;}if(document.querySelector('.sire-table').classList.contains('name-collapsed')&&e.target.closest('.sire-primary-cell')){toggleCompare(toro.codigo,!compareSelection.includes(toro.codigo));return;}open();});row.addEventListener('keydown',e=>{if(e.target.closest('.sire-thumb-button')||e.target.closest('.compare-check'))return;if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}});});
  tbody.querySelectorAll('.compare-check').forEach(cb=>cb.addEventListener('change',()=>toggleCompare(cb.dataset.codigo,cb.checked)));
}
let fichaHistoryActive=false;
// La ficha guarda el código (no la posición): TOROS se reemplaza y reordena
// cuando llega el catálogo del admin, y una posición vieja apuntaría a otro toro.
function currentToro(){const codigo=document.getElementById('fichaContent').dataset.toro;return TOROS.find(t=>t.codigo===codigo);}
function openModal(t){
  document.getElementById('fichaContent').innerHTML=window.FichaRender.renderFichaHTML(t,window.LINEAR_TRAITS,compareSelection.includes(t.codigo));
  document.getElementById('fichaContent').dataset.toro=t.codigo;document.getElementById('modalBack').classList.add('open');document.body.style.overflow='hidden';document.getElementById('modalClose').focus();
  if(!fichaHistoryActive){history.pushState({ficha:true},'');fichaHistoryActive=true;}
}
function navFicha(delta){const list=sortedFilteredList();if(list.length<2)return;const current=currentToro();let i=list.indexOf(current);if(i===-1)i=0;const next=list[(i+delta+list.length)%list.length];openModal(next);}
function handleFichaClick(e){const photo=e.target.closest('.ficha-photo');if(photo){openBullImage(currentToro(),photo);return;}const ancestorPhoto=e.target.closest('.catalog-ancestor-photo');if(ancestorPhoto){const t=currentToro(),ancestors=Array.isArray(t.ancestors)&&t.ancestors.length?t.ancestors:(t.ancestorPhoto?[t.ancestorPhoto]:[]),target=ancestors[Number(ancestorPhoto.dataset.ancestorIndex||0)],offset=buildGallery(t).findIndex(item=>item.foto===target?.foto);openBullImage(t,ancestorPhoto,offset<0?0:offset);return;}if(e.target.closest('.ficha-nav-prev')){navFicha(-1);return;}if(e.target.closest('.ficha-nav-next')){navFicha(1);return;}if(e.target.closest('.ficha-quote')){const t=currentToro();window.open(waLink(CONFIG.msgToro(t)),'_blank','noopener');return;}
  const shareBtn=e.target.closest('.ficha-share');
  if(shareBtn){const t=currentToro();shareBullLink(t,shareBtn);return;}
  const selectBtn=e.target.closest('.ficha-select-compare');
  if(selectBtn){
    const t=currentToro();
    const nowSelected=!compareSelection.includes(t.codigo);
    toggleCompare(t.codigo,nowSelected);
    selectBtn.classList.toggle('active',nowSelected);
    selectBtn.setAttribute('aria-pressed',String(nowSelected));
    selectBtn.title=nowSelected?'Quitar de comparar':'Seleccionar para comparar';
  }
}
async function shareLink(url,title,text,label){
  if(navigator.share){try{await navigator.share({title,text,url});return;}catch{return;}}
  try{
    await navigator.clipboard.writeText(url);
    if(label){const original=label.textContent;label.textContent='¡Enlace copiado!';setTimeout(()=>{label.textContent=original;},2000);}
  }catch{prompt('Copia este enlace:',url);}
}
function shareBullLink(t,button){
  const label=button?.querySelector('.ficha-share-label');
  shareLink(`https://geneticauniversal.com/toro/${encodeURIComponent(t.codigo)}`,`${t.nombre} · ${t.codigo}`,`Mira la ficha de ${t.nombre} en Genética Universal`,label);
}
document.getElementById('fichaContent').addEventListener('click',handleFichaClick);
document.getElementById('shareCatalogBtn')?.addEventListener('click',()=>{
  shareLink('https://geneticauniversal.com/catalogo','Catálogo completo · Genética Universal','Mira el catálogo completo de sementales en Genética Universal',document.getElementById('shareCatalogLabel'));
});
let galleryImages=[],galleryIndex=0;
function renderGalleryImage(){const item=galleryImages[galleryIndex],img=document.getElementById('imageViewerImg');img.src=item.foto;img.alt=`Fotografía ampliada de ${item.label}`;document.getElementById('imageViewerTitle').textContent=item.label;const multi=galleryImages.length>1;document.getElementById('imageViewerPrev').hidden=!multi;document.getElementById('imageViewerNext').hidden=!multi;}
function navGallery(delta){galleryIndex=(galleryIndex+delta+galleryImages.length)%galleryImages.length;renderGalleryImage();}
function openBullImage(t,trigger,startIndex=0){const viewer=document.getElementById('imageViewer');imageViewerTrigger=trigger||document.activeElement;galleryImages=buildGallery(t);galleryIndex=startIndex;renderGalleryImage();viewer.classList.add('open');viewer.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';document.getElementById('imageViewerClose').focus();}
function closeBullImage(){const viewer=document.getElementById('imageViewer');if(!viewer.classList.contains('open'))return false;viewer.classList.remove('open');viewer.setAttribute('aria-hidden','true');if(!document.getElementById('modalBack').classList.contains('open'))document.body.style.overflow='';imageViewerTrigger?.focus();imageViewerTrigger=null;return true;}
function closeModal(){
  closeBullImage();document.getElementById('modalBack').classList.remove('open');document.body.style.overflow='';
  if(fichaHistoryActive){fichaHistoryActive=false;history.back();}
}
window.addEventListener('popstate',()=>{
  if(document.getElementById('modalBack').classList.contains('open')){
    fichaHistoryActive=false;
    closeBullImage();document.getElementById('modalBack').classList.remove('open');document.body.style.overflow='';
  }
});
document.getElementById('modalClose').addEventListener('click',closeModal);
document.getElementById('modalBack').addEventListener('click',e=>{if(e.target.id==='modalBack')closeModal();});
document.getElementById('imageViewerClose').addEventListener('click',closeBullImage);
document.getElementById('imageViewer').addEventListener('click',e=>{if(e.target.id==='imageViewer')closeBullImage();});
document.getElementById('imageViewerPrev').addEventListener('click',()=>navGallery(-1));
document.getElementById('imageViewerNext').addEventListener('click',()=>navGallery(1));
document.addEventListener('keydown',e=>{if(!document.getElementById('imageViewer').classList.contains('open'))return;if(e.key==='ArrowLeft')navGallery(-1);else if(e.key==='ArrowRight')navGallery(1);});
function openCatalogModal(){document.getElementById('catalogModalSlot').appendChild(document.getElementById('catalogInteractive'));document.getElementById('catalogModalBack').classList.add('open');document.body.style.overflow='hidden';document.getElementById('catalogModalClose').focus();}
function closeCatalogModal(){const back=document.getElementById('catalogModalBack');if(!back.classList.contains('open'))return false;const anchor=document.getElementById('catalogHomeAnchor');anchor.parentNode.insertBefore(document.getElementById('catalogInteractive'),anchor);back.classList.remove('open');if(!document.getElementById('modalBack').classList.contains('open')&&!document.getElementById('imageViewer').classList.contains('open'))document.body.style.overflow='';return true;}
document.getElementById('openCatalogModal').addEventListener('click',openCatalogModal);
document.getElementById('openCatalogModalTop')?.addEventListener('click',openCatalogModal);
document.getElementById('heroCatalogBtn')?.addEventListener('click',()=>{document.getElementById('catalogo').scrollIntoView({behavior:'smooth'});openCatalogModal();});
document.getElementById('catalogModalClose').addEventListener('click',closeCatalogModal);
document.getElementById('catalogModalBack').addEventListener('click',e=>{if(e.target.id==='catalogModalBack')closeCatalogModal();});

/* Comparador de sementales: hasta 5 seleccionados desde la tabla. */
let compareSelection=[];
const COMPARE_MAX=5;
const COMPARE_INFO_FIELDS=[
  {label:'Nombre registrado',get:t=>t.nombreRegistrado},
  {label:'Código NAAB',get:t=>t.codigo},
  {label:'Presentación',get:t=>availability(t.disponibilidad).label},
  {label:'Beta caseína',get:t=>t.beta},
  {label:'Kappa caseína',get:t=>t.kappa},
  {label:'Pedigrí',get:t=>t.ped},
  {label:'Sire',get:t=>t.sireName},
  {label:'Dam',get:t=>t.damName},
  {label:'Registro',get:t=>t.reg},
  {label:'Nacimiento',get:t=>t.dob},
];
const COMPARE_PERF_FIELDS=[
  {key:'tpi',label:'GTPI',dir:'high',dec:0},
  {key:'nm',label:'NM$',dir:'high',dec:0},
  {key:'cm',label:'CM$',dir:'high',dec:0},
  {key:'milk',label:'Leche',dir:'high',dec:0,unit:' lb'},
  {key:'fat',label:'Grasa',dir:'high',dec:0,unit:' lb'},
  {key:'fatPct',label:'Grasa %',dir:'high',dec:2,unit:'%'},
  {key:'protein',label:'Proteína',dir:'high',dec:0,unit:' lb'},
  {key:'proteinPct',label:'Proteína %',dir:'high',dec:2,unit:'%'},
  {key:'cfp',label:'CFP',dir:'high',dec:0},
  {key:'milkR',label:'Confiabilidad',dir:'high',dec:0,unit:'%'},
  {key:'feedSaved',label:'Feed Saved',dir:'high',dec:0},
  {key:'pl',label:'Vida productiva',dir:'high',dec:1,unit:' meses'},
  {key:'dpr',label:'DPR',dir:'high',dec:1},
  {key:'ccr',label:'CCR',dir:'high',dec:1},
  {key:'sce',label:'SCE',dir:'low',dec:1},
  {key:'scs',label:'SCS',dir:'low',dec:2},
  {key:'mastitis',label:'Mastitis',dir:'high',dec:1},
  {key:'fertIndex',label:'Índice de fertilidad',dir:'high',dec:1},
  {key:'livability',label:'Viabilidad',dir:'high',dec:1},
  {key:'ptat',label:'PTAT',dir:'high',dec:2},
  {key:'udc',label:'UDC',dir:'high',dec:2},
  {key:'flc',label:'FLC',dir:'high',dec:2},
  {key:'hcc',label:'HCC',dir:'high',dec:2},
];
function syncCompareCheckboxes(){
  document.querySelectorAll('.compare-check').forEach(cb=>{cb.checked=compareSelection.includes(cb.dataset.codigo);});
  document.querySelectorAll('#sireRows tr[data-i]').forEach(row=>{const codigo=TOROS[row.dataset.i]?.codigo;row.classList.toggle('row-selected',compareSelection.includes(codigo));});
}
function renderCompareTray(){
  const tray=document.getElementById('compareTray');
  if(!compareSelection.length){showSelectedOnly=false;selectedOnlySnapshot=[];tray.hidden=true;tray.innerHTML='';return;}
  const bulls=compareSelection.map(codigo=>TOROS.find(t=>t.codigo===codigo)).filter(Boolean);
  tray.hidden=false;
  let compareAction;
  if(bulls.length>COMPARE_MAX)compareAction=`<small class="compare-hint">Máximo ${COMPARE_MAX} para comparar · quita alguno (${bulls.length} seleccionados)</small>`;
  else if(bulls.length>=2)compareAction=`<button type="button" id="openCompare" class="btn btn-primary btn-sm">Comparar (${bulls.length})</button>`;
  else compareAction=`<small class="compare-hint">Selecciona al menos 2 para comparar</small>`;
  tray.innerHTML=`<div class="compare-chips">${bulls.map(t=>`<span class="compare-chip">${t.nombre}<button type="button" data-remove-compare="${t.codigo}" aria-label="Quitar ${t.nombre} de la comparación">×</button></span>`).join('')}</div>
  <div class="compare-tray-actions">${compareAction}<button type="button" id="filterSelected" class="btn btn-ghost btn-sm${showSelectedOnly?' active':''}">${showSelectedOnly?'Ver todos':'Filtrar seleccionados'}</button><button type="button" id="clearCompare" class="text-btn">Quitar seleccionados</button></div>`;
}
function toggleCompare(codigo,checked){
  if(checked)compareSelection.push(codigo);
  else compareSelection=compareSelection.filter(c=>c!==codigo);
  renderCompareTray();syncCompareCheckboxes();
}
document.getElementById('compareTray').addEventListener('click',e=>{
  const remove=e.target.closest('[data-remove-compare]');
  if(remove){toggleCompare(remove.dataset.removeCompare,false);return;}
  if(e.target.closest('#clearCompare')){compareSelection=[];renderCompareTray();syncCompareCheckboxes();renderTable();return;}
  if(e.target.closest('#filterSelected')){showSelectedOnly=!showSelectedOnly;selectedOnlySnapshot=showSelectedOnly?[...compareSelection]:[];renderCompareTray();renderTable();return;}
  if(e.target.closest('#openCompare'))openCompareModal();
});
function fmtCompare(n,dec,unit){return Number.isFinite(n)?`${signed(n.toFixed(dec))}${unit||''}`:'—';}
function computeCompareStars(bulls){
  const wins=bulls.map(()=>0);
  COMPARE_PERF_FIELDS.forEach(f=>{
    const values=bulls.map(t=>Number(t[f.key]));
    const valid=values.filter(Number.isFinite);
    if(valid.length<2)return;
    const best=f.dir==='high'?Math.max(...valid):Math.min(...valid);
    values.forEach((v,i)=>{if(Number.isFinite(v)&&v===best)wins[i]++;});
  });
  const stars=bulls.map(()=>0);
  // El mejor (más índices ganados) recibe 5 estrellas y cada lugar siguiente
  // una menos; los empates comparten lugar.
  const uniqueWins=[...new Set(wins)].sort((a,b)=>b-a);
  wins.forEach((w,i)=>{stars[i]=Math.max(5-uniqueWins.indexOf(w),1);});
  return stars;
}
function renderComparisonHTML(bulls){
  const stars=computeCompareStars(bulls);
  const head=`<tr><th></th>${bulls.map((t,i)=>`<th><div class="compare-head">${stars[i]?`<div class="cmp-stars" title="${stars[i]} de 5 estrellas">${'★'.repeat(stars[i])}</div>`:''}<img src="${t.foto}" alt=""><b>${t.nombre}</b><small>${t.codigo}</small></div></th>`).join('')}</tr>`;
  const infoRows=COMPARE_INFO_FIELDS.map(f=>`<tr><th>${f.label}</th>${bulls.map(t=>`<td>${f.get(t)||'—'}</td>`).join('')}</tr>`).join('');
  const perfRows=COMPARE_PERF_FIELDS.map(f=>{
    const values=bulls.map(t=>Number(t[f.key]));
    const valid=values.filter(Number.isFinite);
    const best=valid.length?(f.dir==='high'?Math.max(...valid):Math.min(...valid)):null;
    const tie=valid.length>1&&valid.every(n=>n===best);
    return `<tr><th>${f.label}</th>${values.map(n=>{
      const cls=!Number.isFinite(n)||tie?'':(n===best?'cmp-best':'cmp-worse');
      return `<td class="${cls}">${fmtCompare(n,f.dec,f.unit)}</td>`;
    }).join('')}</tr>`;
  }).join('');
  const ds=bulls.map(t=>window.FichaRender.fichaDerived(t,window.LINEAR_TRAITS));
  const traitRows=(ds[0]?.traits||[]).map((trait,i)=>`<tr><th>${trait.label}</th>${ds.map(d=>{const tr=d.traits[i];return `<td><div class="cmp-trait-cell"><div class="linear-catalog-chart" title="${tr.left} a ${tr.right} · ${tr.descriptor}"><i class="${tr.direction}" style="--size:${tr.size}%"></i></div><b>${signed(tr.value)}</b></div></td>`;}).join('')}</tr>`).join('');
  return `<div class="compare-table-wrap"><table class="compare-table">
    <thead>${head}</thead>
    <tbody>
      <tr class="compare-group-row"><th colspan="${bulls.length+1}">Identidad</th></tr>${infoRows}
      <tr class="compare-group-row"><th colspan="${bulls.length+1}">Índices de desempeño</th></tr>${perfRows}
      <tr class="compare-group-row"><th colspan="${bulls.length+1}">Conformación · 18 rasgos (referencia)</th></tr>${traitRows}
    </tbody>
  </table></div>`;
}
function openCompareModal(){
  const bulls=compareSelection.map(codigo=>TOROS.find(t=>t.codigo===codigo)).filter(Boolean);
  if(bulls.length<2||bulls.length>COMPARE_MAX)return;
  document.getElementById('compareContent').innerHTML=renderComparisonHTML(bulls);
  document.getElementById('compareModalBack').classList.add('open');document.body.style.overflow='hidden';document.getElementById('compareModalClose').focus();
}
function closeCompareModal(){const back=document.getElementById('compareModalBack');if(!back.classList.contains('open'))return false;back.classList.remove('open');document.body.style.overflow='';return true;}
document.getElementById('compareModalClose').addEventListener('click',closeCompareModal);
document.getElementById('compareModalBack').addEventListener('click',e=>{if(e.target.id==='compareModalBack')closeCompareModal();});

document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(closeBullImage())return;if(closeCompareModal())return;if(closeCatalogModal())return;closeModal();}});
document.getElementById('chips').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;document.querySelectorAll('.chip').forEach(c=>c.classList.remove('active'));b.classList.add('active');const mode=b.dataset.f;if(mode==='tpi'||mode==='nm'){sortKey=mode;sortDir=-1;}else{sortKey=null;sortDir=1;}renderTable();});
let filterRenderTimer;
function debouncedRenderTable(){clearTimeout(filterRenderTimer);filterRenderTimer=setTimeout(renderTable,200);}
document.getElementById('searchInput').addEventListener('input',e=>{searchTerm=e.target.value;debouncedRenderTable();});
document.querySelectorAll('.sort-btn').forEach(btn=>btn.addEventListener('click',()=>{const key=btn.dataset.sort;if(sortKey===key)sortDir*=-1;else{sortKey=key;sortDir=['nombre','codigo','beta','kappa','disponibilidad','sireName','damName'].includes(key)?1:-1;}renderTable();}));
document.querySelectorAll('.column-filters input,.column-filters select').forEach(input=>input.addEventListener('input',()=>{
  const col=input.dataset.col,bound=input.dataset.bound;
  if(bound){columnFilters[col]=(columnFilters[col]&&typeof columnFilters[col]==='object')?columnFilters[col]:{};columnFilters[col][bound]=input.value.trim();}
  else columnFilters[col]=input.value.trim();
  debouncedRenderTable();
}));
document.getElementById('toggleFilters').addEventListener('click',e=>{const open=document.getElementById('catalogInteractive').classList.toggle('filters-open');e.currentTarget.setAttribute('aria-expanded',open);e.currentTarget.textContent=open?'Ocultar filtros':'Filtrar';});
document.getElementById('clearFilters').addEventListener('click',()=>{searchTerm='';sortKey='tpi';sortDir=-1;columnFilters={};document.getElementById('searchInput').value='';document.querySelectorAll('.column-filters input,.column-filters select').forEach(el=>el.value='');document.querySelectorAll('.chip').forEach(chip=>chip.classList.toggle('active',chip.dataset.f==='tpi'));renderTable();});
const nameColumnToggle=document.getElementById('toggleNameColumn');
nameColumnToggle?.addEventListener('click',()=>{const table=document.querySelector('.sire-table'),collapsed=table.classList.toggle('name-collapsed');nameColumnToggle.setAttribute('aria-expanded',String(!collapsed));nameColumnToggle.setAttribute('aria-label',collapsed?'Expandir la columna del nombre':'Contraer la columna del nombre');nameColumnToggle.title=collapsed?'Expandir nombre del toro':'Contraer nombre del toro';nameColumnToggle.querySelector('span').textContent=collapsed?'›':'‹';});
document.getElementById('navToggle').addEventListener('click',()=>document.getElementById('navLinks').classList.toggle('show'));
function syncDarkHero(){const picture=document.getElementById('heroPictureDark');if(!picture||document.documentElement.getAttribute('data-theme')!=='dark'||picture.dataset.loaded)return;picture.querySelectorAll('[data-theme-srcset]').forEach(source=>source.srcset=source.dataset.themeSrcset);const image=picture.querySelector('[data-theme-src]');if(image)image.src=image.dataset.themeSrc;picture.dataset.loaded='true';}
syncDarkHero();
document.getElementById('themeToggle').addEventListener('click',()=>{const r=document.documentElement;const dark=r.getAttribute('data-theme')==='dark';if(dark){r.removeAttribute('data-theme');}else{r.setAttribute('data-theme','dark');syncDarkHero();}try{localStorage.setItem('gu-theme',dark?'light':'dark');}catch(e){}});
document.querySelectorAll('#navLinks a').forEach(a=>a.addEventListener('click',()=>document.getElementById('navLinks').classList.remove('show')));
document.querySelectorAll('.wa-link').forEach(a=>{a.href=waLink(CONFIG.msgGeneral);a.target="_blank";a.rel="noopener noreferrer";});
document.querySelectorAll('.wa-genomic').forEach(a=>{a.href=waLink('Hola Genética Universal, me interesa conocer el mapeo genómico por pruebas de ADN para mi establo.');a.target='_blank';a.rel='noopener noreferrer';});
document.documentElement.classList.remove('no-js');document.documentElement.classList.add('js');
const io=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target);}}),{threshold:.12});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
renderTable();

/* Enlaces compartidos de un toro (?toro=CODIGO): abre su ficha automáticamente. */
let sharedFichaOpened=false;
function tryOpenSharedFicha(){
  if(sharedFichaOpened)return;
  const codigo=new URLSearchParams(location.search).get('toro');
  if(!codigo)return;
  const target=TOROS.find(t=>t.codigo===codigo.toUpperCase());
  if(!target)return;
  sharedFichaOpened=true;
  document.getElementById('catalogo')?.scrollIntoView({block:'start'});
  openModal(target);
}
tryOpenSharedFicha();

/* Enlace compartido del catálogo completo (?catalogo=1): abre el catálogo. */
if(new URLSearchParams(location.search).has('catalogo')){
  document.getElementById('catalogo')?.scrollIntoView({block:'start'});
  openCatalogModal();
}

/* La simulación del laboratorio sólo se anima al entrar en pantalla. */
(function(){
  const consoleEl=document.getElementById('labConsole');if(!consoleEl)return;
  function animateLab(){consoleEl.classList.remove('play');consoleEl.querySelectorAll('[data-lab-count]').forEach(el=>el.textContent='0');void consoleEl.offsetWidth;consoleEl.classList.add('play');const start=performance.now(),duration=1300;function frame(now){const progress=Math.min((now-start)/duration,1),ease=1-Math.pow(1-progress,3);consoleEl.querySelectorAll('[data-lab-count]').forEach(el=>el.textContent=Math.round(Number(el.dataset.labCount)*ease));if(progress<1)requestAnimationFrame(frame);}requestAnimationFrame(frame);}
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){animateLab();observer.disconnect();}}),{threshold:.35});observer.observe(consoleEl);
  document.getElementById('replayLab').addEventListener('click',animateLab);
})();

/* Hero carousel of elite bulls */
let heroTimer;
const HERO_CAROUSEL=[
  {foto:'assets/media/hero/dominance.jpg',nombre:'DOMINANCE'},
  {foto:'assets/media/hero/mountie-red.jpg',nombre:'MOUNTIE-RED'},
  {foto:'assets/media/hero/quality.jpg',nombre:'QUALITY'},
  {foto:'assets/media/hero/sweet-dreams.jpg',nombre:'SWEET DREAMS'},
  {foto:'assets/media/hero/brevin.jpg',nombre:'BREVIN'},
];
function renderHero(){
  const HERO=HERO_CAROUSEL;
  const car=document.getElementById('heroCarousel');
  const dots=document.getElementById('heroDots');
  const back=document.getElementById('heroBack');
  if(!car) return;
  car.innerHTML=HERO.map((t,i)=>`<div class="hslide${i===0?' active':''}"><img src="${t.foto}" alt="${t.nombre}"></div>`).join('');
  dots.innerHTML=HERO.map((_,i)=>`<i data-i="${i}" class="${i===0?'on':''}"></i>`).join('');
  if(back) back.innerHTML=`<img src="${HERO[2].foto}" alt="">`;
  const slides=[...car.children], dd=[...dots.children]; let hi=0;
  function go(n){slides[hi].classList.remove('active');dd[hi].classList.remove('on');hi=(n+HERO.length)%HERO.length;slides[hi].classList.add('active');dd[hi].classList.add('on');}
  function play(){clearInterval(heroTimer);heroTimer=setInterval(()=>go(hi+1),3800);}
  dots.onclick=e=>{const b=e.target.closest('i');if(!b)return;clearInterval(heroTimer);go(+b.dataset.i);play();};
  play();
}
renderHero();

/* Carrusel de promociones — solo se muestra si el cliente cargó imágenes. */
let promoTimer;
async function loadPromotions(){
  if(!CONFIG.promotionsApi)return;
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),3500);
  try{
    const response=await fetch(CONFIG.promotionsApi,{signal:controller.signal,mode:'cors'});
    if(!response.ok)throw new Error('Promociones no disponibles');
    const data=await response.json();
    const items=Array.isArray(data.promotions)?data.promotions:[];
    const section=document.getElementById('promociones'),navNoticias=document.getElementById('navNoticias');
    if(!items.length){section.hidden=true;if(navNoticias)navNoticias.hidden=true;return;}
    const car=document.getElementById('promoCarousel'),dots=document.getElementById('promoDots'),prevBtn=document.getElementById('promoPrev'),nextBtn=document.getElementById('promoNext');
    car.innerHTML=items.map((p,i)=>`<div class="promo-slide${i===0?' active':''}"><img src="${p.url}" alt="Promoción" loading="lazy"></div>`).join('');
    dots.innerHTML=items.length>1?items.map((_,i)=>`<i data-i="${i}" class="${i===0?'on':''}"></i>`).join(''):'';
    prevBtn.hidden=nextBtn.hidden=items.length<2;
    section.hidden=false;if(navNoticias)navNoticias.hidden=false;
    const slides=[...car.children],dd=[...dots.children];let pi=0;
    function go(n){slides[pi].classList.remove('active');dd[pi]?.classList.remove('on');pi=(n+items.length)%items.length;slides[pi].classList.add('active');dd[pi]?.classList.add('on');}
    function play(){if(items.length<2)return;clearInterval(promoTimer);promoTimer=setInterval(()=>go(pi+1),4500);}
    dots.onclick=e=>{const b=e.target.closest('i');if(!b)return;clearInterval(promoTimer);go(+b.dataset.i);play();};
    prevBtn.onclick=()=>{clearInterval(promoTimer);go(pi-1);play();};
    nextBtn.onclick=()=>{clearInterval(promoTimer);go(pi+1);play();};
    car.addEventListener('mouseenter',()=>clearInterval(promoTimer));
    car.addEventListener('mouseleave',play);
    car.addEventListener('click',e=>{const slide=e.target.closest('.promo-slide');if(!slide)return;const item=items[slides.indexOf(slide)];if(item?.link_url){window.open(item.link_url,'_blank','noopener');return;}openPromoImage(items,slides.indexOf(slide));});
    play();
  }catch{/* Si falla, la sección se queda oculta sin interrumpir el resto del sitio. */}finally{clearTimeout(timeout);}
}
function openPromoImage(items,startIndex){
  const viewer=document.getElementById('imageViewer');
  imageViewerTrigger=document.activeElement;
  galleryImages=items.map((p,i)=>({foto:p.url,label:`Promoción ${i+1}`}));
  galleryIndex=startIndex;
  renderGalleryImage();
  viewer.classList.add('open');viewer.setAttribute('aria-hidden','false');
  document.body.style.overflow='hidden';
  document.getElementById('imageViewerClose').focus();
}
loadPromotions();

/* Logos de "Partners y proveedores" del pie de página — editables desde admin. */
async function loadPartners(){
  if(!CONFIG.partnersApi)return;
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),3500);
  try{
    const response=await fetch(CONFIG.partnersApi,{signal:controller.signal,mode:'cors'});
    if(!response.ok)throw new Error('Partners no disponibles');
    const data=await response.json();
    const items=Array.isArray(data.partners)?data.partners:[];
    const section=document.getElementById('partners');
    if(!items.length){section.hidden=true;return;}
    document.getElementById('partnerGrid').innerHTML=items.map(p=>{
      const inner=`${p.badge?`<i class="partner-a2">${p.badge}</i>`:''}<img src="${p.image_url}" alt="${p.name}"><span>Visitar sitio ↗</span>`;
      const cls=`partner${p.featured?' partner-featured':''}`;
      return p.link_url
        ?`<a class="${cls}" href="${p.link_url}" target="_blank" rel="noopener noreferrer" aria-label="Visitar ${p.name}">${inner}</a>`
        :`<div class="${cls}" aria-label="${p.name}">${inner}</div>`;
    }).join('');
    section.hidden=false;
  }catch{/* Si falla, la sección se queda oculta sin interrumpir el resto del sitio. */}finally{clearTimeout(timeout);}
}
loadPartners();

/* Profundidad sutil del hero para punteros precisos; sin movimiento en touch o accesibilidad reducida. */
(function initHeroDepth(){
  const hero=document.querySelector('.hero-cinematic'),media=document.getElementById('heroMedia');
  if(!hero||!media||matchMedia('(prefers-reduced-motion: reduce)').matches||!matchMedia('(hover: hover) and (pointer: fine)').matches)return;
  let frame;
  hero.addEventListener('pointermove',event=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{const rect=hero.getBoundingClientRect(),x=(event.clientX-rect.left)/rect.width-.5,y=(event.clientY-rect.top)/rect.height-.5;media.style.setProperty('--hero-shift-x',`${x*-14}px`);media.style.setProperty('--hero-shift-y',`${y*-9}px`);});});
  hero.addEventListener('pointerleave',()=>{cancelAnimationFrame(frame);media.style.setProperty('--hero-shift-x','0px');media.style.setProperty('--hero-shift-y','0px');});
})();

/* Cuando el administrador esté publicado, D1 sustituye al catálogo local. */
async function syncRemoteCatalog(){
  if(!CONFIG.catalogApi||!['geneticauniversal.com','www.geneticauniversal.com'].includes(location.hostname))return;
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),3500);
  try{
    const response=await fetch(CONFIG.catalogApi,{signal:controller.signal,mode:'cors'});if(!response.ok)throw new Error('Catálogo remoto no disponible');const data=await response.json();if(!Array.isArray(data.sires)||!data.sires.length)return;
    const remote=new Map(data.sires.map(row=>[String(row.codigo||'').toUpperCase(),row]));
    // Una vez que el catálogo remoto responde, es la fuente de verdad: un
    // semental del respaldo estático que ya no exista ahí (borrado/dado de
    // baja desde el admin) se descarta en vez de quedarse pegado para siempre.
    const merged=TOROS.map(base=>{const row=remote.get(base.codigo);if(!row)return null;remote.delete(base.codigo);return{...base,...row,codigo:base.codigo,foto:row.foto||base.foto};}).filter(Boolean);
    remote.forEach(row=>{if(row.activo!==false)merged.push(row);});
    TOROS=merged.filter(t=>t.activo!==false);
    // El aviso del catálogo muestra la evaluación más reciente cargada.
    const latest=TOROS.map(t=>window.FichaRender.evalDate(t)).filter(Boolean).sort((a,b)=>a.slice(3)+a.slice(0,2)<b.slice(3)+b.slice(0,2)?1:-1)[0];
    const evalLabel=document.getElementById('catalogEvalDate');if(latest&&evalLabel)evalLabel.textContent=latest;
    renderTable();renderHero();
    if(document.getElementById('modalBack').classList.contains('open')){const t=currentToro();if(t)document.getElementById('fichaContent').innerHTML=window.FichaRender.renderFichaHTML(t,window.LINEAR_TRAITS,compareSelection.includes(t.codigo));}
    tryOpenSharedFicha();
  }catch{/* El catálogo incluido sigue siendo el respaldo sin interrumpir la web. */}finally{clearTimeout(timeout);}
}
syncRemoteCatalog();
