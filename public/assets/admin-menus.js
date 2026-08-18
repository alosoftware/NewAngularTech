(() => {
 'use strict';
 const el=document.querySelector('#menusTable');if(!el||typeof Tabulator==='undefined')return;
 const data=JSON.parse(document.querySelector('#menusTableData').textContent||'[]'),modal=bootstrap.Modal.getOrCreateInstance(document.querySelector('#menuEditorModal')),form=document.querySelector('#menuEditorForm'),tree=jQuery('#menuRolesTree');
 const esc=v=>{const s=document.createElement('span');s.textContent=v??'';return s.innerHTML};
 const setPicker=(id,value)=>{
  const picker=document.querySelector(id);
  if(!picker)return;
  const input=picker.querySelector('input[type="hidden"]');
  const toggle=picker.querySelector('.resource-picker-toggle');
  const option=Array.from(picker.querySelectorAll('.resource-option')).find(item=>item.dataset.value===(value||''))||picker.querySelector('.resource-option');
  if(!input||!toggle||!option)return;
  input.value=option.dataset.value||'';
  const label=toggle.querySelector('.picker-label');
  if(label)label.textContent=option.dataset.label||option.textContent.trim();
  const currentVisual=toggle.querySelector('.picker-swatch, .picker-icon');
  const optionVisual=option.querySelector('.picker-swatch, .picker-icon');
  if(currentVisual&&optionVisual)currentVisual.replaceWith(optionVisual.cloneNode(true));
  picker.querySelectorAll('.resource-option').forEach(item=>item.classList.toggle('active',item===option));
 };
 function selectRoles(menu){
  const run=()=>{
   const instance=tree.jstree(true);
   if(!instance||typeof instance.deselect_all!=='function')return;
   instance.deselect_all(true);
   (menu?.role_ids||[]).forEach(id=>instance.select_node(`menu_role_${id}`,true));
   tree.trigger('changed.jstree',{instance});
  };
  tree.hasClass('jstree')?run():tree.one('ready.jstree',run);
 }
 function open(m=null){
  try{
   const value=(id,val)=>{const field=document.getElementById(id);if(field)field.value=val};
   const text=(id,val)=>{const field=document.getElementById(id);if(field)field.textContent=val};
   value('editorMenuId',m?.id||'');
   value('editorMenuCode',m?.code||'');
   value('editorMenuTitleValue',m?.title||'');
   value('editorMenuType',m?.menu_type||'FIRST_LEVEL');
   const parent=document.getElementById('editorMenuParent');
   if(parent){
    Array.from(parent.options||[]).forEach(option=>option.disabled=!!m&&option.value===m.id);
    parent.value=m?.parent_id||'';
   }
   value('editorMenuAccess',m?.access_level||'AUTHENTICATED');
   value('editorMenuVisual',m?.visual_style||'ICON');
   value('editorMenuOrder',m?.display_order??0);
   value('editorMenuLink',m?.link||'#');
   value('editorMenuAlt',m?.alt_text||'');
   const active=document.getElementById('editorMenuActive');
   if(active)active.checked=m?m.is_active===true||m.is_active==='t':true;
   const deleteButton=document.getElementById('deleteMenuButton');
   if(deleteButton){
    deleteButton.hidden=!m;
    deleteButton.dataset.menuTitle=m?.title||'';
   }
   text('editorMenuTitle',m?'Modifica menu':'Nuovo menu');
   text('editorMenuSubtitle',m?`Aggiorna la voce ${m.title}.`:'Configura la voce e le relative autorizzazioni.');
   modal.show();
   setTimeout(()=>{
    setPicker('#menuColorPicker',m?.color_id);
    setPicker('#menuIconPicker',m?.icon_id);
    selectRoles(m);
   },0);
  }catch(error){
   iziToast.error({title:'Apertura non riuscita',message:error.message,position:'topRight',timeout:6000});
  }
 }
 const deleteMenuButton=document.querySelector('#deleteMenuButton');
 if(deleteMenuButton){
  deleteMenuButton.dataset.confirm='La voce menu verrà eliminata definitivamente. L’operazione non può essere annullata.';
  deleteMenuButton.dataset.confirmTitle='Elimina voce menu';
  deleteMenuButton.dataset.confirmLabel='Elimina';
  deleteMenuButton.dataset.confirmVariant='danger';
 }
 document.querySelector('#addMenuButton')?.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();open()});
 const edit=()=>'<button class="user-edit-button" type="button" aria-label="Modifica menu"><img src="assets/vendor/bootstrap-icons/icons/pencil.svg" alt=""></button>';
 const status=c=>`<span class="user-status${c.getValue()?' active':''}">${c.getValue()?'Attivo':'Nascosto'}</span>`;
 const labels={MASTER:'Master',FIRST_LEVEL:'Primo livello',SECOND_LEVEL:'Secondo livello'},access={AUTHENTICATED:'Autenticati',ADMIN:'Amministratori',SUPER_ADMIN:'Super admin'};
 const lang={'it-it':{pagination:{page_size:'Righe per pagina',first:'Prima',last:'Ultima',prev:'Precedente',next:'Successiva',counter:{showing:'Visualizzati',of:'di',rows:'menu',pages:'pagine'}}}};
 const table=new Tabulator(el,{data,index:'id',height:'100%',layout:'fitColumns',pagination:true,paginationSize:15,paginationSizeSelector:[15,30,50,100],paginationCounter:'rows',locale:'it-it',langs:lang,placeholder:'Nessuna voce menu trovata',initialSort:[{column:'display_order',dir:'asc'}],columns:[
  {title:'Menu',field:'title',minWidth:190,widthGrow:1.25,formatter:c=>{const m=c.getRow().getData();return `<div class="user-cell"><span class="user-cell-avatar">${m.visual_style==='DOT'?'•':'◇'}</span><span class="user-cell-copy"><strong>${esc(m.title)}</strong><small>${esc(m.code)}</small></span></div>`}},
  {title:'Genitore',field:'parent_title',minWidth:130,formatter:c=>esc(c.getValue()||'—')},{title:'Tipo',field:'menu_type',minWidth:120,formatter:c=>labels[c.getValue()]||c.getValue()},{title:'Accesso',field:'access_level',minWidth:120,formatter:c=>access[c.getValue()]||c.getValue()},{title:'Ordine',field:'display_order',width:85,hozAlign:'center'},{title:'Stato',field:'is_active',width:110,formatter:status,hozAlign:'center'},{title:'Azioni',field:'actions',width:68,headerSort:false,formatter:edit,hozAlign:'center'}]});
 table.on('cellClick',(event,cell)=>{if(cell.getColumn().getField()==='actions'){event.preventDefault();event.stopPropagation();open(cell.getRow().getData())}});
 table.on('rowDblClick',(event,row)=>open(row.getData()));
 let timer;document.querySelector('#menusTableSearch')?.addEventListener('input',e=>{clearTimeout(timer);timer=setTimeout(()=>{const q=e.target.value.toLowerCase().trim();q?table.setFilter(r=>[r.title,r.code,r.link,r.parent_title,r.menu_type,r.access_level].some(v=>String(v||'').toLowerCase().includes(q))):table.clearFilter()},150)});
 document.querySelector('#exportMenusExcel')?.addEventListener('click',async()=>{const wb=new ExcelJS.Workbook(),ws=wb.addWorksheet('Menu',{views:[{state:'frozen',ySplit:2}]});ws.mergeCells('A1:H1');ws.getCell('A1').value='Nexora CRM — Configurazione menu';ws.getCell('A1').font={bold:true,size:16,color:{argb:'FFFFFFFF'}};ws.getCell('A1').fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF3157DC'}};const h=ws.addRow(['Codice','Titolo','Genitore','Tipo','Accesso','Ordine','Link','Stato']);h.eachCell(c=>{c.font={bold:true,color:{argb:'FFFFFFFF'}};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF3157DC'}}});table.getRows('active').forEach(r=>{const m=r.getData();ws.addRow([m.code,m.title,m.parent_title||'',labels[m.menu_type],access[m.access_level],m.display_order,m.link,m.is_active?'Attivo':'Nascosto'])});ws.columns=[{width:23},{width:28},{width:24},{width:18},{width:18},{width:10},{width:32},{width:14}];ws.autoFilter='A2:H2';const b=await wb.xlsx.writeBuffer(),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([b]));a.download=`nexora-menu-${new Date().toISOString().slice(0,10)}.xlsx`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)});
 if(window.cedolixMenuEditorState?.reopen)open(window.cedolixMenuEditorState.menu);
})();
