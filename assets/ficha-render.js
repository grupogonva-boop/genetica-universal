// Lógica de armado de la ficha 360°, compartida entre el sitio público
// (assets/app.js) y la vista previa en vivo del panel de administración
// (admin/vendor/ficha-render.js, copia idéntica de este archivo).
(function(global){
  const isQ=(t)=>t.beta==="A2/A2"&&t.kappa==="BB";
  const AVAILABILITY={sex:{label:'Sexado',short:'SEX'},conv:{label:'Convencional',short:'CONV'},'conv-sex':{label:'Sexado + Convencional',short:'SEX + CONV'},'s-conv':{label:'Súper convencional',short:'S-CONV'},prox:{label:'Próximamente',short:'PRÓXIMAMENTE'}};
  const availability=(key)=>AVAILABILITY[key]||{label:'Consultar',short:'CONSULTAR'};
  // Fecha de la evaluación (MM/AAAA) tomada de la columna Fuente, ej. "Catálogo oficial 12/2026".
  const evalDate=t=>{const m=String(t.source||'').match(/(\d{1,2})\/(\d{4})/);return m?`${m[1].padStart(2,'0')}/${m[2]}`:'';};
  const signed=n=>`${Number(n)>0?'+':''}${n}`;
  function fichaDerived(t,linearTraits){
    // Los rasgos cargados desde el admin mandan; el archivo estático solo
    // cubre a los sementales que todavía no tienen rasgos capturados.
    const own=Array.isArray(t.traits)&&t.traits.some(item=>Number(item?.[1])!==0)?t.traits:null;
    const source=own||(linearTraits&&linearTraits[t.codigo])||t.traits||[];
    return{tpi:t.tpi,protein:t.protein,reliability:t.milkR,pl:t.pl,dpr:t.dpr,scs:t.scs,fatPct:Number(t.fatPct).toFixed(2),proteinPct:Number(t.proteinPct).toFixed(2),cfp:t.cfp,mastitis:t.mastitis,fertIndex:t.fertIndex,livability:t.livability,feedSaved:t.feedSaved,ptat:Number(t.ptat).toFixed(2),udc:Number(t.udc).toFixed(2),flc:Number(t.flc).toFixed(2),hcc:Number(t.hcc).toFixed(2),signed,traits:source.map(([label,value,left,right,descriptor])=>({label,value,left,right,descriptor,size:Math.min(Math.abs(Number(value))/2*50,50),direction:Number(value)>=0?'positive':'negative'}))};
  }
  // El PDF se reemplaza con el mismo nombre; la fecha de edición en el enlace
  // evita que el navegador o la caché sigan entregando la versión anterior.
  function fichaPdfHref(t){const url=t.fichaPdfUrl||`assets/media/fichas/${t.codigo}.pdf`;return t.updated_at?`${url}${url.includes("?")?"&":"?"}v=${encodeURIComponent(t.updated_at)}`:url;}
  function metricRow(label,value,highlight=''){return `<div class="bull-metric-row"><span>${label}</span><b class="${highlight}">${value}</b></div>`;}
  function ancestorsBlock(t){
    const list=Array.isArray(t.ancestors)&&t.ancestors.length?t.ancestors:(t.ancestorPhoto?[t.ancestorPhoto]:[]);
    if(!list.length)return '';
    return list.map((a,i)=>`<div class="catalog-ancestor"><button class="catalog-ancestor-photo" type="button" data-ancestor-index="${i}" aria-label="Ampliar fotografía de ${a.name}" title="Ver fotografía ampliada"><img src="${a.foto}" alt="${a.name}"></button><div><small>${a.label||a.relation}</small><b>${a.name}</b></div></div>`).join('');
  }
  function renderFichaHTML(t,linearTraits,isSelected){
    isSelected=Boolean(isSelected);
    const d=fichaDerived(t,linearTraits);
    const indexBandHTML=`<section class="bull-index-band catalog-index" aria-label="Índices principales"><div><small>GTPI</small><strong>${d.tpi}</strong></div><div><small>NM$</small><strong>+${t.nm}</strong></div><div><small>Leche</small><strong>+${t.milk}</strong><em>lb</em></div></section>`;
    const lineageItems=[['SIRE',t.sireName],['DAM',t.damName],['MGS',t.mgs],['MGD',t.mgd],['MGGS',t.mggs],['MGGD',t.mggd]].filter(([,value])=>value);
    const lineageHTML=lineageItems.length?`<section class="catalog-lineage">${lineageItems.map(([label,value])=>`<div><small>${label}</small><b>${value}</b></div>`).join('')}</section>`:'';
    return `<div class="ficha-shell bull-sheet catalog-sheet">
    <div class="bull-sheet-scroll catalog-sheet-scroll">
      <div class="ficha-print-header"><img src="assets/media/asset-01-a51888de9c.png" alt=""><span>Genética Universal</span></div>
      <header class="catalog-titlebar"><div><small>FICHA 360° · HOLSTEIN${evalDate(t)?` · ${evalDate(t)}`:''}</small><h2 id="fichaTitle">${t.nombre}</h2>${t.nombreRegistrado?`<p class="catalog-registered-name">${t.nombreRegistrado}</p>`:''}</div><div class="catalog-title-id"><img class="catalog-title-logo" src="assets/media/logo-lockup-horizontal.png" alt="Genética Universal" width="613" height="90" onerror="this.remove()"><span>${t.codigo}</span><small>${availability(t.disponibilidad).label}</small>${t.limitado?'<small class="catalog-limited-tag">Limitado</small>':''}</div></header>
      <div class="catalog-overview">
        <div class="catalog-facts">
          ${indexBandHTML}
          <div class="catalog-data-grid">
            <article class="bull-data-card"><h4>Producción</h4>${metricRow('Leche PTA',`+${t.milk} lb`,'hot')}${metricRow('Grasa',`+${t.fat} lb`)}${metricRow('Grasa %',`${d.signed(d.fatPct)}%`)}${metricRow('Proteína',`+${d.protein} lb`)}${metricRow('Proteína %',`${d.signed(d.proteinPct)}%`)}${metricRow('CFP',`+${d.cfp} lb`)}</article>
            <article class="bull-data-card"><h4>Economía</h4>${metricRow('NM$',`+${t.nm}`,'hot')}${metricRow('CM$',`+${t.cm}`)}${metricRow('Confiabilidad',`${d.reliability}%`)}${t.daughters>0?metricRow('Hijas',Number(t.daughters).toLocaleString('es-MX')):''}${t.herds>0?metricRow('Establos',Number(t.herds).toLocaleString('es-MX')):''}${metricRow('Feed Saved',d.signed(d.feedSaved))}${t.rfi!=null?metricRow('RFI',d.signed(t.rfi)):''}${t.msp!=null?metricRow('MSP',d.signed(t.msp)):''}${t.efi!=null?metricRow('EFI',`${d.signed(t.efi)}%`):''}${t.gefi!=null?metricRow('gEFI',`${d.signed(t.gefi)}%`):''}</article>
            <article class="bull-data-card"><h4>Salud y fertilidad</h4>${metricRow('Vida productiva',`${d.signed(d.pl)} meses`,'hot')}${metricRow('Viabilidad',d.signed(d.livability))}${metricRow('SCS',d.scs)}${metricRow('Índice de fertilidad',d.signed(d.fertIndex))}${metricRow('Mastitis',d.signed(d.mastitis))}${metricRow('DPR',d.signed(d.dpr))}${metricRow('SCE',d.signed(t.sce))}</article>
          </div>
        </div>
        <aside class="catalog-identity">
          <button class="ficha-photo bull-profile-photo" type="button" aria-label="Ampliar fotografía de ${t.nombre}" title="Ver fotografía ampliada"><img class="ficha-head-img" src="${t.foto}" alt="${t.nombre}"><span aria-hidden="true"><svg viewBox="0 0 24 24" width="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4M8 10.5h5M10.5 8v5"/></svg></span></button>
          <div class="catalog-pedigree"><small>PEDIGRÍ</small><strong>${t.ped}</strong></div>
          <div class="ficha-highlights"><span class="gbadge ${t.beta==='A2/A2'?'on':''}">Beta ${t.beta}</span><span class="gbadge ${t.kappa==='BB'?'on':''}">Kappa ${t.kappa}</span>${isQ(t)?'<span class="gbadge premium">★ Quesero</span>':''}</div>
          <div class="mobile-index-dup">${indexBandHTML}</div>
          ${ancestorsBlock(t)}
        </aside>
      </div>
      <section class="catalog-type-zone full-linear-zone">
        <div class="catalog-section-title"><div><small>MORFOLOGÍA COMPLETA · 18 RASGOS</small><h3>Conformación funcional</h3></div><div class="catalog-type-summary"><span>PTAT <b>${d.signed(d.ptat)}</b></span><span>UDC <b>${d.signed(d.udc)}</b></span><span>FLC <b>${d.signed(d.flc)}</b></span><span>HCC <b>${d.signed(d.hcc)}</b></span></div></div>
        <div class="linear-axis" aria-hidden="true"><span>-2</span><span>-1</span><span>0</span><span>1</span><span>2</span></div>
        <div class="full-linear-list">${d.traits.map(trait=>`<div class="linear-catalog-row"><strong>${trait.label}</strong><div class="linear-catalog-chart" title="${trait.left} a ${trait.right}"><i class="${trait.direction}" style="--size:${trait.size}%"></i></div><b>${d.signed(trait.value)}</b><span>${trait.descriptor}</span></div>`).join('')}</div>
      </section>
      <section class="catalog-record"><div><small>REGISTRO</small><b>${t.reg}</b></div><div><small>NACIMIENTO</small><b>${t.dob}</b></div><div><small>RAZA</small><b>Holstein</b></div><div><small>PRESENTACIÓN</small><b>${availability(t.disponibilidad).label}</b></div><p>${evalDate(t)?`Evaluación oficial ${evalDate(t)} · `:""}Confirma existencias con un asesor.</p></section>
      ${lineageHTML}
    </div>
    <footer class="bull-sheet-actions"><div class="ficha-nav-btns"><button class="ficha-nav-prev" type="button" aria-label="Toro anterior" title="Toro anterior"><svg viewBox="0 0 24 24" width="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button><button class="ficha-nav-next" type="button" aria-label="Siguiente toro" title="Siguiente toro"><svg viewBox="0 0 24 24" width="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button></div><span><b>${t.nombre}</b><small>${t.codigo}</small></span><div class="bull-sheet-actions-btns"><button class="ficha-select-compare${isSelected?' active':''}" type="button" aria-pressed="${isSelected}" title="${isSelected?'Quitar de comparar':'Seleccionar para comparar'}"><svg viewBox="0 0 24 24" width="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg><span class="ficha-select-label">Seleccionar</span></button><button class="ficha-share" type="button" title="Copiar enlace de esta ficha para compartir"><svg viewBox="0 0 24 24" width="17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-1 1"/><path d="M14 10a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l1-1"/></svg><span class="ficha-share-label">Compartir</span></button><a class="ficha-download" href="${fichaPdfHref(t)}" download="Ficha-${t.nombre}-${t.codigo}.pdf"><svg viewBox="0 0 24 24" width="17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg><span class="ficha-download-label">Imprimir o PDF</span></a><button class="ficha-quote" type="button"><svg class="whatsapp-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#whatsappIcon"/></svg>Solicitar información por WhatsApp</button></div></footer>
  </div>`;
  }
  function buildGallery(t){
    const gallery=[{foto:t.foto,label:`${t.nombre} · ${t.codigo}`}];
    const extra=Array.isArray(t.fotosExtra)&&t.fotosExtra.length?t.fotosExtra:(t.fotoAlt?[t.fotoAlt]:[]);
    extra.forEach(foto=>gallery.push({foto,label:t.nombre}));
    const ancestors=Array.isArray(t.ancestors)&&t.ancestors.length?t.ancestors:(t.ancestorPhoto?[t.ancestorPhoto]:[]);
    ancestors.forEach(a=>gallery.push({foto:a.foto,label:`${a.label||a.relation} · ${a.name}`}));
    return gallery;
  }
  global.FichaRender={isQ,AVAILABILITY,availability,evalDate,signed,fichaDerived,metricRow,renderFichaHTML,buildGallery};
})(window);
