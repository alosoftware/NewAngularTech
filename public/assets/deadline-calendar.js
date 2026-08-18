(() => {
    const element=document.querySelector('#deadlineCalendar');
    if(!element||typeof FullCalendar==='undefined')return;
    const events=JSON.parse(document.querySelector('#deadlineCalendarData')?.textContent||'[]');
    const italianLocale={
        code:'it',
        week:{dow:1,doy:4},
        prevText:'Precedente',
        nextText:'Successivo',
        todayText:'Oggi',
        yearText:'Anno',
        monthText:'Mese',
        weekTextLong:'Settimana',
        weekTextShort:'Sett.',
        dayText:'Giorno',
        listText:'Elenco',
        allDayText:'Tutto il giorno',
        moreLinkText:(count)=>`+ altri ${count}`,
        noEventsText:'Nessun evento da visualizzare'
    };
    const format=(date)=>new Intl.DateTimeFormat('it-IT',{day:'2-digit',month:'2-digit',year:'numeric'}).format(date);
    const typeLabels={DOCUMENT:'Documento',CONTRACT:'Contratto',PROBATION:'Periodo di prova',CUSTOM:'Evento generico'};
    const dateKey=(date)=>[
        date.getFullYear(),
        String(date.getMonth()+1).padStart(2,'0'),
        String(date.getDate()).padStart(2,'0')
    ].join('-');
    const easterDate=(year)=>{
        const a=year%19,b=Math.floor(year/100),c=year%100,d=Math.floor(b/4),e=b%4;
        const f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3);
        const h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4;
        const l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451);
        const month=Math.floor((h+l-7*m+114)/31)-1;
        const day=((h+l-7*m+114)%31)+1;
        return new Date(year,month,day);
    };
    const italianHoliday=(date)=>{
        const year=date.getFullYear();
        const fixed={
            [`${year}-01-01`]:'Capodanno',
            [`${year}-01-06`]:'Epifania',
            [`${year}-04-25`]:'Festa della Liberazione',
            [`${year}-05-01`]:'Festa dei lavoratori',
            [`${year}-06-02`]:'Festa della Repubblica',
            [`${year}-08-15`]:'Ferragosto',
            [`${year}-11-01`]:'Ognissanti',
            [`${year}-12-08`]:'Immacolata Concezione',
            [`${year}-12-25`]:'Natale',
            [`${year}-12-26`]:'Santo Stefano'
        };
        const key=dateKey(date);
        if(fixed[key])return fixed[key];
        const easter=easterDate(year);
        if(key===dateKey(easter))return 'Pasqua';
        const monday=new Date(easter);monday.setDate(easter.getDate()+1);
        return key===dateKey(monday)?'Lunedì dell’Angelo':'';
    };
    const calendarBackgroundEvents=(range)=>{
        const result=[];
        for(let year=range.start.getFullYear();year<=range.end.getFullYear();year++){
            const cursor=new Date(year,0,1);
            const end=new Date(year+1,0,1);
            while(cursor<end){
                const name=italianHoliday(cursor);
                if(cursor>=range.start && cursor<range.end && name){
                    result.push({
                        id:`BACKGROUND:holiday:${dateKey(cursor)}`,
                        start:dateKey(cursor),
                        allDay:true,
                        display:'background',
                        editable:false,
                        color:'var(--deadline-holiday-bg)',
                        className:'fc-holiday-background',
                        extendedProps:{holidayName:name,backgroundType:'holiday'}
                    });
                }
                cursor.setDate(cursor.getDate()+1);
            }
        }
        return result;
    };
    const calendarHeight=()=>{
        if(fullscreenEnabled){
            return window.innerHeight-70;
        }
        const footer=document.querySelector('.portal-footer')?.getBoundingClientRect().height||0;
        const layout=document.querySelector('.deadline-calendar-layout');
        const main=document.querySelector('main');
        const mainStyle=main?getComputedStyle(main):null;
        const bottomPadding=mainStyle?parseFloat(mainStyle.paddingBottom):0;
        const layoutTop=layout?.getBoundingClientRect().top||0;
        const shellHeight=Math.max(560,Math.floor(window.innerHeight-layoutTop-footer-bottomPadding));
        if(layout)layout.style.height=`${shellHeight}px`;
        return shellHeight-42;
    };
    const calendarCard=document.querySelector('#deadlineCalendarCard');
    let fullscreenEnabled=false;
    let calendar;
    const syncFullscreen=(enabled)=>{
        fullscreenEnabled=enabled;
        calendarCard?.classList.toggle('is-fullscreen',enabled);
        document.body.classList.toggle('deadline-calendar-fullscreen',enabled);
        const fullscreenButton=element.querySelector('.cedolix-fullscreen-button');
        if(fullscreenButton){
            fullscreenButton.textContent=enabled?'Riduci':'Ingrandisci';
            fullscreenButton.setAttribute('aria-label',enabled?'Riduci calendario':'Ingrandisci calendario');
            fullscreenButton.title=enabled?'Torna alla pagina':'Visualizza il calendario a schermo intero';
        }
        const layout=document.querySelector('.deadline-calendar-layout');
        if(layout){
            if(enabled)layout.style.height='100vh';
            else layout.style.height='';
        }
        requestAnimationFrame(()=>{
            calendar?.setOption('height',calendarHeight());
        });
    };
    const toggleFullscreen=()=>{
        syncFullscreen(!fullscreenEnabled);
    };
    const confirmDeadlineMove=(info)=>new Promise((resolve)=>{
        const modalElement=document.querySelector('#deadlineMoveConfirmModal');
        if(!modalElement||typeof bootstrap==='undefined'){resolve(false);return;}
        modalElement.querySelector('#deadlineMoveTitle').textContent=info.event.title;
        modalElement.querySelector('#deadlineMoveOldDate').textContent=format(info.oldEvent.start);
        modalElement.querySelector('#deadlineMoveNewDate').textContent=format(info.event.start);
        const modal=bootstrap.Modal.getOrCreateInstance(modalElement);
        const confirmButton=modalElement.querySelector('#deadlineMoveConfirm');
        const cancelButton=modalElement.querySelector('#deadlineMoveCancel');
        let decided=false;
        const finish=(result)=>{
            if(decided)return;
            decided=true;
            modal.hide();
            resolve(result);
        };
        confirmButton.onclick=()=>finish(true);
        cancelButton.onclick=()=>finish(false);
        modalElement.addEventListener('hidden.bs.modal',()=>finish(false),{once:true});
        modal.show();
    });
    const openDeadlineDetail=(event)=>{
        const modalElement=document.querySelector('#deadlineDetailModal');
        if(!modalElement||typeof bootstrap==='undefined')return;
        const props=event.extendedProps;
        modalElement.querySelector('#deadlineDetailType').textContent=typeLabels[props.type]||'Dettaglio scadenza';
        modalElement.querySelector('#deadlineDetailTitle').textContent=event.title;
        modalElement.querySelector('#deadlineDetailSubtitle').textContent='Informazioni registrate nel calendario scadenze.';
        modalElement.querySelector('#deadlineDetailDate').textContent=format(event.start);
        modalElement.querySelector('#deadlineDetailEmployee').textContent=props.employee||'Evento generale';
        modalElement.querySelector('#deadlineDetailDescription').textContent=props.description||'Nessuna descrizione disponibile.';
        bootstrap.Modal.getOrCreateInstance(modalElement).show();
    };
    calendar=new FullCalendar.Calendar(element,{
        initialView:'dayGridMonth',locale:italianLocale,firstDay:1,editable:true,
        height:calendarHeight(),eventSources:[
            events,
            (info,success)=>success(calendarBackgroundEvents(info))
        ],dayMaxEvents:true,nowIndicator:true,
        buttons:{
            today:{text:'Oggi'},
            dayGridMonth:{text:'Mese'},
            listMonth:{text:'Elenco'},
            fullscreen:{
                text:'Ingrandisci',
                hint:'Visualizza il calendario a schermo intero',
                className:'cedolix-fullscreen-button',
                click:toggleFullscreen
            }
        },
        views:{
            listMonth:{
                displayEventTime:false
            }
        },
        headerToolbar:{left:'prev,next today fullscreen',center:'title',right:'dayGridMonth,listMonth'},
        allDayText:'Tutto il giorno',
        noEventsText:'Nessuna scadenza da visualizzare',
        moreLinkText:(count)=>`altri ${count}`,
        titleFormat:{year:'numeric',month:'long'},
        dayHeaderFormat:{weekday:'short'},
        listDayFormat:{day:'2-digit',month:'2-digit',year:'numeric'},
        listDayAltFormat:{weekday:'long'},
        listDayHeaderClass:'cedolix-list-date',
        listDayHeaderInnerClass:'cedolix-list-date-inner',
        listDayBodyClass:'cedolix-list-events',
        dayHeaderDidMount:(info)=>{
            const day=info.date.getDay();
            if(day===0)info.el.classList.add('fc-sunday-header');
            if(day===6)info.el.classList.add('fc-saturday-header');
        },
        dayCellDidMount:(info)=>{
            const day=info.date.getDay();
            const holiday=italianHoliday(info.date);
            const color=holiday
                ? 'var(--deadline-holiday-bg)'
                : (day===6?'var(--deadline-saturday-bg)':(day===0?'var(--deadline-sunday-bg)':''));
            if(color){
                info.el.style.setProperty('background-color',color,'important');
                info.el.style.setProperty('background-image','none','important');
                info.el.style.setProperty('box-shadow',`inset 0 0 0 9999px ${color}`,'important');
            }
            if(day===0)info.el.classList.add('fc-sunday');
            if(day===6)info.el.classList.add('fc-saturday');
            info.el.classList.add('cedolix-deadline-cell');
            info.el.title=holiday
                ? `${holiday} · Doppio clic per inserire una scadenza`
                : 'Doppio clic per inserire una scadenza';
            info.el.addEventListener('dblclick',(event)=>{
                if(event.target.closest('button,a,[role="listitem"]'))return;
                const modalElement=document.querySelector('#customDeadlineModal');
                if(!modalElement||typeof bootstrap==='undefined')return;
                const dateInput=modalElement.querySelector('input[name="due_date"]');
                const titleInput=modalElement.querySelector('input[name="title"]');
                if(dateInput)dateInput.value=dateKey(info.date);
                bootstrap.Modal.getOrCreateInstance(modalElement).show();
                modalElement.addEventListener('shown.bs.modal',()=>titleInput?.focus(),{once:true});
            });
            if(holiday){
                info.el.classList.add('fc-national-holiday');
                const frame=info.el.querySelector('.fc-daygrid-day-top');
                if(frame){
                    const label=document.createElement('span');
                    label.className='fc-holiday-label';
                    label.textContent=holiday;
                    frame.appendChild(label);
                }
            }
        },
        eventDrop:async(info)=>{
            const oldDate=info.oldEvent.start;const newDate=info.event.start;
            if(!await confirmDeadlineMove(info)){info.revert();return;}
            try{
                const response=await fetch('deadline-move.php',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':window.cedolixDeadlineCsrf||''},
                    body:JSON.stringify({type:info.event.extendedProps.type,id:info.event.extendedProps.entityId,date:info.event.startStr.slice(0,10)})});
                const result=await response.json();if(!response.ok||!result.success)throw new Error(result.message||'Aggiornamento non riuscito.');
                iziToast.success({title:'Scadenza',message:result.message,position:'topRight'});
            }catch(error){info.revert();iziToast.error({title:'Scadenza',message:error.message,position:'topRight'});}
        },
        eventDidMount:(info)=>{
            if(!info.event.extendedProps.entityId)return;
            info.el.title=`${info.event.extendedProps.employee} — ${info.event.extendedProps.description} · Doppio clic per aprire`;
            info.el.addEventListener('dblclick',(event)=>{
                event.preventDefault();
                event.stopPropagation();
                openDeadlineDetail(info.event);
            });
        }
    });
    calendar.render();
    document.addEventListener('keydown',(event)=>{
        if(event.key==='Escape'&&fullscreenEnabled)syncFullscreen(false);
    });
    let resizeTimer;
    window.addEventListener('resize',()=>{
        clearTimeout(resizeTimer);
        resizeTimer=setTimeout(()=>{
            calendar.setOption('height',calendarHeight());
        },120);
    });
})();
