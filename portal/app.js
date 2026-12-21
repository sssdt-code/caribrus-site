const $=s=>document.querySelector(s)
const langs=['en','es','ru']
let lang='en'
try{lang=localStorage.getItem('caribrus-lang')||navigator.language.slice(0,2)}catch{}
const i=Math.max(0,langs.indexOf(lang))
document.documentElement.lang=langs[i]
document.querySelectorAll('nav button').forEach((b,j)=>{
 b.setAttribute('aria-pressed',i===j)
 b.onclick=()=>{localStorage.setItem('caribrus-lang',langs[j]);location.reload()}
})
const t=(...a)=>a[i]
const set=(s,v)=>$(s).textContent=v
document.title=set('h1',t('Client Cabinet','Portal del cliente','Личный кабинет'))+' · CaribRus'
set('#back',t('← Home','← Inicio','← На главную'))
set('#plan',t('Before your consultation','Antes de la consulta','Перед консультацией'))
set('#clear',t('Reset checklist','Borrar marcas','Снять отметки'))
set('#calc',t('Open calculator','Abrir calculadora','Открыть калькулятор'))
set('#contact',t('Book a call','Solicitar una llamada','Записаться на звонок'))
const tasks=[
 t('Compare residency options','Comparar opciones de residencia','Сравнить программы резиденции'),
 t('Estimate fees in the calculator','Estimar costes en la calculadora','Рассчитать расходы в калькуляторе'),
 t('Check passport expiry dates','Revisar la vigencia de los pasaportes','Проверить сроки действия паспортов'),
 t('Prepare questions for the advisor','Preparar preguntas para el asesor','Подготовить вопросы консультанту')]
let key='caribrus-prep-v1',bits=0
const local=t('Marks stay in this browser only. Anyone using it can see them.','Las marcas se guardan solo en este navegador y son visibles para quienes lo usen.','Отметки сохраняются только в этом браузере и видны всем, кто им пользуется.')
const warn=()=>set('#storage',t('Browser storage unavailable.','No se puede guardar en este navegador.','Браузер не позволяет сохранять отметки.'))
function paint(){
 $('#score').textContent=($('#tasks').querySelectorAll(':checked').length)+' / 4'
 $('progress').value=$('#tasks').querySelectorAll(':checked').length
}
function save(){try{localStorage.setItem(key,String(bits))}catch{warn()}paint()}
function load(){
 set('#storage',local)
 try{bits=Number(localStorage.getItem(key))&15}catch{warn()}
 $('#tasks').replaceChildren()
 tasks.forEach((v,n)=>{let l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=!!(bits&(1<<n));c.onchange=()=>{bits^=1<<n;save()};l.append(c,v);$('#tasks').append(l)})
 paint()
}
load()
$('#clear').onclick=()=>{bits=0;$('#tasks').querySelectorAll('input').forEach(c=>c.checked=false);save()}
set('#title',t('Email sign-in','Acceso por correo','Вход по почте'))
set('#note',t('Loading…','Cargando…','Загрузка…'))
start().catch(()=>{set('#note','');set('#status',failure())})
function failure(){return t('Please try again later. Open the latest link in this browser.','Inténtalo más tarde. Abre el último enlace en este navegador.','Попробуйте ещё раз позже. Откройте последнюю ссылку в этом браузере.')}
async function start(){
 const {createClient}=await import('./client.js')
 const db=createClient('https://kclhfsifeaaglvnmypsf.supabase.co','sb_publishable_lpcVLSGbNniQdrkiiFoClQ_HIKGPD7f',{auth:{flowType:'pkce',detectSessionInUrl:false,storage:localStorage,storageKey:"caribrus-portal-auth"}})
 const params=new URL(location.href).searchParams
 const code=params.get('code')
 if(params.has('error')||location.hash.includes('error=')){history.replaceState(null,'','/portal/');set('#status',failure())}
 db.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'&& !$('#logout').hidden) location.replace('/portal/')})
 if(code){history.replaceState(null,'','/portal/');if((await db.auth.exchangeCodeForSession(code)).error)set('#status',failure())}
 const {data:{session}}=await db.auth.getSession()
 const f=$('form'),x=$('form input'),button=$('form button')
 if(session){
 $('#logout').hidden=false
 set('#logout',t('Sign out','Salir','Выйти'))
 $('#logout').onclick=async()=>{await db.auth.signOut({scope:'local'});localStorage.removeItem("caribrus-portal-auth");location.replace('/portal/')}
 set('#title',t('My profile','Mi perfil','Мой профиль'))
 set('#note',session.user.email)
 const guest=bits
 key+='-'+session.user.id
 load()
 if(guest && localStorage.getItem(key)===null){bits=guest;save();load()}
 const {data,error}=await db.from('profiles').select('display_name').eq('id',session.user.id).single()
 if(error)throw error
 x.value=data.display_name||'';x.maxLength=100;x.placeholder=t('Display name','Nombre','Имя')
 set('form button',t('Save name','Guardar nombre','Сохранить имя'))
 }else{
 set('#note',t('Enter your email to register or sign in.','Introduce tu correo para registrarte o entrar.','Укажите почту для регистрации или входа.'))
 x.type='email';x.placeholder='Email';set('form button',t('Send link','Enviar enlace','Получить ссылку'))
 }
 x.setAttribute('aria-label',x.placeholder);f.hidden=false
 f.onsubmit=async e=>{
 e.preventDefault();button.disabled=true
 try{
 const r=session?await db.from('profiles').update({display_name:x.value.trim()}).eq('id',session.user.id).select('display_name').single():await db.auth.signInWithOtp({email:x.value.trim(),options:{emailRedirectTo:'https://caribrus.com/portal/'}})
 if(r.error){if(r.error.status===429){set('#status',t('Too many requests. Please wait before trying again.','Demasiadas solicitudes. Inténtalo más tarde.','Слишком много запросов. Попробуйте позже.'));return}throw r.error}
 if(!session){button.hidden=true;setTimeout(()=>button.hidden=false,60000)}
 set('#status',session?t('Saved','Guardado','Сохранено'):t('Open the latest email link in this browser on this device. Check spam too.','Abre el último enlace en este mismo navegador y dispositivo. Revisa también el spam.','Откройте последнюю ссылку из письма в этом же браузере на этом устройстве. Проверьте также папку «Спам».'))
 }catch{set('#status',failure())}finally{button.disabled=false}
 }
}
function documentList(){
 const tr=s=>s.split('|')[i]
 const paths=[
 'Family reunification|Reagrupación familiar|Воссоединение семьи',
 'Pension|Pensión|Пенсионер',
 'Rental or investment income|Rentista|Рантье',
 'Investment|Inversión|Инвестор',
 'Temporary residence|Residencia temporal|Временная резиденция',
 'Ordinary naturalization|Naturalización ordinaria|Обычная натурализация']
 const root=document.createElement('article')
 root.id='documents'
 root.innerHTML=`<style>
 #documents{margin:0 0 22px;overflow-wrap:anywhere}
 #documents select{font:inherit;background:white;color:#103640;border:1px solid #88a6aa;border-radius:8px;max-width:100%;padding:10px}
 #documents h3{margin:22px 0 6px;color:#087782;font-size:18px}
 #documents .docrow{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:13px 0;border-top:1px solid #dae7e6}
 #documents .docrow span{max-width:70%}
 #documents .docrow select{flex:none;font-size:14px}
 #documents .done select{background:#e2f5ee;color:#165542}
 #documents .skip{color:#597076}
 #documents summary{cursor:pointer;font-weight:650}
 #documents .hint{font-size:14px;padding:12px;background:#eff7f7;border-radius:10px}
 #documents a{display:inline-block;margin:4px 16px 4px 0}
 #documents small{display:block;margin:10px 0}
 @media(max-width:680px){#documents .docrow{align-items:flex-start;flex-direction:column;gap:8px}#documents .docrow span{max-width:100%}#documents select{width:100%}}
 </style><h2></h2><p></p><select id="route"></select><p class="hint"></p><div class="line"><strong></strong><output aria-live="polite"></output></div><progress></progress><div id="rows"></div><footer></footer><small></small>`
 $('main').append(root)
 const get=q=>root.querySelector(q), route=get('#route')
 const title=tr('Document checklist|Lista de documentos|Список документов')
 get('h2').textContent=title
 const jump=document.createElement('a');jump.href='#documents';jump.textContent=title
 $('h1').after(jump);jump.style.cssText='display:inline-block;margin-bottom:20px'
 get('p').textContent=tr('Choose your procedure. Each list has its own progress.|Elige el trámite. Cada lista guarda su propio avance.|Выберите процедуру. Для каждой сохраняется отдельный список.')
 route.setAttribute('aria-label',tr('Procedure|Trámite|Процедура'))
 paths.forEach((v,n)=>route.add(new Option((n<4?'MIREX · RS':n===4?'DGM · RT-9':'MIP · S17')+' — '+tr(v),n)))
 const memo={};let active
 function restore(k){try{return localStorage.getItem(k)??memo[k]}catch{return memo[k]}}
 function keep(k,v){memo[k]=v;try{localStorage.setItem(k,v)}catch{get('small').textContent=tr('Changes are temporary.|Cambios temporales.|Отметки сохраняются только до перезагрузки.')}}
 const prefix=()=>key+'-docs-v1-'
 const labels=['To prepare|Pendiente|Подготовить','Ready|Listo|Готово','Does not apply|No aplica|Не относится'].map(tr)
 function show(){
 const n=+route.value,rs=n<4,rt=n===4,base=prefix()+n+'-',box=get('#rows')
 box.replaceChildren()
 get('.hint').textContent=tr('Planning only. Confirm your route and deadlines with the authority before ordering documents. No files or personal details are needed here.|Guía de preparación. Confirma la vía y los plazos con la autoridad antes de pedir documentos. No adjuntes archivos ni datos personales.|Перед заказом документов уточните основание и сроки в ведомстве. Это список для подготовки. Вводить личные данные и отправлять файлы здесь не нужно.')
 get('small').textContent=tr('Only status marks are saved in this browser. Anyone using it may see them. Checked 21 Dec 2026.|Las marcas se guardan en este navegador y pueden ser visibles para otros usuarios. Revisión del 21 dic 2026.|Отметки хранятся в этом браузере и могут быть видны другим пользователям устройства. Сверено 21 декабря 2026 г.')
 get('strong').textContent=tr('Documents ready|Documentos listos|Подготовлено документов')
 const choices=[]
 function progress(){
 const total=choices.filter(x=>x.value!=='2').length,done=choices.filter(x=>x.value==='1').length
 get('output').textContent=done+' / '+total
 get('progress').max=total||1;get('progress').value=done;get('progress').setAttribute('aria-label',get('strong').textContent)
 }
 function add(tag,txt){let e=document.createElement(tag);e.textContent=tr(txt);box.append(e);return e}
 function group(txt){add('h3',txt)}
 function item(id,txt,optional=false){
 const el=add('div',''),name=document.createElement('span'),sel=document.createElement('select')
 name.textContent=tr(txt);sel.setAttribute('aria-label',name.textContent)
 labels.slice(0,optional?3:2).forEach((v,j)=>sel.add(new Option(v,j)))
 choices.push(sel);el.append(name,sel)
 const paint=()=>el.className='docrow '+['','done','skip'][sel.selectedIndex]
 let v=restore(base+id);if(v==='1'||(optional&&v==='2'))sel.value=v
 sel.onchange=()=>{keep(base+id,sel.value);paint();progress()};paint()
 }
 group('Identity and civil records|Identidad y estado civil|Личность и акты гражданского состояния')
 item('passport',rs?'Original passport valid for at least 6 months. For your own file, copy every page including blanks.|Pasaporte original vigente al menos 6 meses. Para tu archivo, copia todas las páginas, incluso las vacías.|Оригинал паспорта со сроком действия от 6 месяцев. Для своего досье сделайте копию всех страниц, включая пустые.':rt?'Passport valid for at least 6 months. Copy all pages and add two copies each of the identity page and last entry stamp.|Pasaporte vigente al menos 6 meses. Copia completa y dos copias adicionales de la página principal y del último sello de entrada.|Паспорт со сроком действия от 6 месяцев. Копия всех страниц, дополнительно по две копии разворота с данными и последнего штампа въезда.':'Colour copy of every passport page. At least 6 months of validity.|Copia a color de todo el pasaporte. Vigencia mínima de 6 meses.|Цветная копия всех страниц паспорта, включая пустые. Срок действия от 6 месяцев.')
 item('birth',rs?'Birth certificate with apostille or legalization.|Acta de nacimiento apostillada o legalizada.|Свидетельство о рождении с апостилем или легализацией.':rt?'Full birth record including both parents’ details, apostilled or legalized.|Acta inextensa con datos completos de los padres, apostillada o legalizada.|Полное свидетельство о рождении с данными родителей, апостилем или легализацией.':'Original full birth record issued within 5 years. Apostille within 6 months, Spanish translation by a Dominican interpreter and PGR legalization.|Acta inextensa original de hasta 5 años. Apostilla de hasta 6 meses, traducción por intérprete dominicano y legalización en PGR.|Оригинал полной выписки о рождении, выданной не более 5 лет назад. Апостиль не старше 6 месяцев, перевод доминиканским переводчиком и заверение в PGR.')
 add('p','CaribRus check · Compare names, patronymic if present, spelling, dates and parents’ details across records. Ask how to document any differences before translation.|Revisión CaribRus · Compara nombres, patronímico si consta, grafías, fechas y datos de los padres. Consulta las discrepancias antes de traducir.|Проверка CaribRus · Сверьте имя, фамилию, отчество при наличии, транслитерацию, даты и данные родителей. Если отчества нет в паспорте, уточните, как оформить расхождение до перевода.')
 item('change',rt?'Name change or mismatch. Apostilled legal evidence linking each name, such as a marriage or adoption record.|Cambio o diferencia de nombre. Acredita cada cambio con documento legal apostillado, por ejemplo matrimonio o adopción.|При смене или несовпадении ФИО подтвердите каждое изменение документом с апостилем, например актом о браке или усыновлении.':'If names differ, check which records are needed to link them, including marriage, divorce or official name change.|Si los nombres difieren, consulta qué actas de matrimonio, divorcio o cambio legal debes aportar.|При расхождениях уточните, какие акты о браке, разводе или перемене ФИО нужны для подтверждения всей цепочки фамилий.',true)
 if(rt){
 item('civil','Apostilled or legalized proof of marriage, single status or cohabitation, as appropriate.|Acta de matrimonio, declaración de soltería o prueba de convivencia apostillada o legalizada, según tu situación.|По ситуации представьте свидетельство о браке, заявление об отсутствии брака или подтверждение совместного проживания с апостилем либо легализацией.')
 item('national','Applying under acquired citizenship. Certified naturalization record with required authentication.|Si usas una nacionalidad adquirida, copia certificada de naturalización con las legalizaciones exigidas.|Если подаёте по приобретённому гражданству, подготовьте заверенную копию документа о натурализации с требуемым удостоверением.',true)
 }else item('marriage',rs?'If married, current marriage certificate, apostilled or legalized.|Si estás casado, acta de matrimonio actual, apostillada o legalizada.|Если состоите в браке, актуальное свидетельство о браке с апостилем или легализацией.':'If married, original full marriage record issued within 6 months.|Si estás casado, acta de matrimonio inextensa original de hasta 6 meses.|При наличии брака оригинал полной выписки о браке не старше 6 месяцев.',true)
 if(rs)item('union','If relying on a de facto union, notarized proof of at least two years, legalized or apostilled. Evidence of children or shared property.|Para unión libre, declaración notarial de al menos dos años, legalizada o apostillada. Pruebas de hijos o bienes comunes.|При незарегистрированном союзе от двух лет подготовьте нотариальное заявление с легализацией или апостилем и доказательства общих детей или имущества.',true)
 group('Police clearances|Antecedentes penales|Справки о несудимости')
 if(rs||rt){
 add('p',rs?'Adults only. Obtain a federal certificate for each country of residence in the last 5 years. MIREX specifies one year of validity. Apostille or legalize each one.|Solo mayores de edad. Certificado federal de cada país de residencia de los últimos 5 años. MIREX indica un año de vigencia. Apostilla o legaliza cada documento.|Для взрослых нужна федеральная справка из каждой страны проживания за последние 5 лет. MIREX указывает срок действия один год. На каждую справку нужен апостиль или легализация.':'Check countries of residence over the last 5 years with DGM. Obtain federal clearances with apostille or legalization. If you lived in the DR for those years and returned home for the visa, obtain a home-country certificate.|Confirma con DGM los países de residencia de los últimos 5 años. Certificados federales apostillados o legalizados. Si residiste en RD ese período y regresaste al país de origen por la visa, pide allí el certificado.|Согласуйте с DGM страны проживания за последние 5 лет. Нужны справки компетентного федерального органа с апостилем или легализацией. Если жили в ДР все 5 лет и вернулись за визой на родину, получите справку на родине.')
 let count=Math.max(1,Math.min(50,parseInt(restore(base+'count'))||1))
 for(let j=1;j<=count;j++)item('police'+j,'Police certificate · country '+j+'|Certificado penal · país '+j+'|Справка о несудимости · страна '+j,rs)
 function adjust(delta,txt){let b=add('button',txt);b.style.cssText='margin:5px 8px 8px 0;font-size:14px';b.onclick=()=>{if(delta<0)keep(base+'police'+count,'0');keep(base+'count',String(count+delta));show();get('#rows h3:nth-of-type(2)').scrollIntoView()}}
 if(count<50)adjust(1,'+ Add country|+ Añadir país|+ Добавить страну')
 if(count>1)adjust(-1,'Remove last|Quitar último|Убрать последнюю')
 if(rt)item('foreignID','If resident outside your home country, copy the official ID of that country.|Si residiste fuera de tu país de origen, copia del documento oficial de identidad del país de residencia.|Если жили за пределами страны происхождения, приложите копию местного удостоверения личности.',true)
 }else{
 item('dr','Dominican PGR clearance issued within 3 months.|Certificado de la PGR dominicana de hasta 3 meses.|Справка из прокуратуры Доминиканской Республики (PGR) не старше 3 месяцев.')
 item('origin','Country of origin, issued within 6 months. Apostille, Spanish translation and PGR legalization.|País de origen, hasta 6 meses. Apostilla, traducción al español y legalización en PGR.|Страна происхождения, справка не старше 6 месяцев. Апостиль, перевод на испанский и заверение в PGR.')
 item('last','Last country of residence where you stayed over 5 years. Issued within 6 months. Confirm if it overlaps with another certificate.|Último país de residencia donde permaneciste más de 5 años. Hasta 6 meses de emisión. Consulta si coincide con otro país ya cubierto.|Последняя страна проживания, где вы жили более 5 лет. Справка не старше 6 месяцев. Если страна совпадает с уже указанной, уточните необходимость второй справки.',true)
 }
 if(rs){
 group('Finances and visa category|Finanzas y categoría de visa|Финансы и основание для визы')
 item('bank','Proof of funds and bank statements showing transactions for the last 3 months.|Prueba de solvencia y movimientos bancarios de los últimos 3 meses.|Подтверждение платёжеспособности и банковские выписки с движением средств за последние 3 месяца.')
 if(n===0)item('guarantor','Spouse or parent in the DR. Notarized guarantee legalized by PGR, valid for 6 months, plus signer ID. A consular interview may be requested.|Garantía del cónyuge o progenitor en RD, notariada y legalizada por PGR, vigente 6 meses. Adjunta identificación del firmante. Posible entrevista.|Гарантийное письмо супруга или родителя в ДР с нотариальным оформлением и заверением PGR, срок действия 6 месяцев. Приложите удостоверение личности подписанта. Возможно собеседование.')
 if(n===1)item('pension','Official pension or former employer letter with personal details, service dates, position and pension amount. Judicial translation, apostille or consular legalization.|Certificado del organismo o empleador con datos personales, antigüedad, cargo y pensión. Traducción judicial, apostilla o legalización consular.|Справка от пенсионного органа или бывшего работодателя с данными заявителя, стажем, должностью и размером пенсии. Судебный перевод, апостиль или консульская легализация.')
 if(n===2)item('income','Original proof of passive income, such as a bank letter, lease, title, broker statement or company ownership records. Salary does not qualify.|Originales que acrediten rentas, por ejemplo carta bancaria, contrato de alquiler, título, certificación bursátil o societaria. No se admite salario.|Оригиналы документов о пассивном доходе, например банковская справка, договор аренды, титул, справка брокера или подтверждение доли в компании. Зарплата не учитывается.')
 if(n===1||n===2)add('p','Monthly minimum USD '+(n===1?'1,500':'2,000')+' plus USD 250 per eligible accompanying dependent.|Mínimo mensual USD '+(n===1?'1.500':'2.000')+' más USD 250 por dependiente elegible incluido.|Минимум в месяц '+(n===1?'1 500':'2 000')+' долларов США и ещё 250 на каждого подходящего иждивенца, включённого в заявление.')
 if(n===3){
 item('letter','Bank certification for the investment file.|Certificación bancaria para la inversión.|Банковская справка для инвестиционного досье.')
 item('investment','Investment certification by category. Direct investment requires CEI-RD and commercial registration. Free zones and border projects require their respective council. Tourism requires CEI-RD or Tourism Ministry and title.|Certificación según categoría. Directa con CEI-RD y registro mercantil. Zonas francas o frontera con su consejo. Turismo con CEI-RD o Ministerio de Turismo y título.|Подтверждение инвестиций по категории. Для прямых инвестиций нужны CEI-RD и торговая регистрация, для свободной или приграничной зоны — профильный совет, для туризма — CEI-RD или Минтуризма и титул.')
 }
 group('Consulate|Consulado|Подача в консульство')
 item('form','Visa form and one frontal 2×2 inch photo on white.|Formulario de visa y una foto frontal 2×2 pulgadas en fondo blanco.|Анкета на визу и одно фото анфас 2×2 дюйма на белом фоне.')
 item('resident','Copy of current residence card, if applicable.|Copia de tarjeta de residencia vigente, si corresponde.|Если применимо, копия действующей карты резидента.',true)
 if(n!==3)item('visas','Current or expired Dominican and foreign visas, if any.|Visas dominicanas y extranjeras vigentes o vencidas, si existen.|Действующие и истёкшие визы ДР и других стран при наличии.',true)
 add('p','After entering the DR, contact DGM within 30 days to continue the relevant procedure.|Tras entrar en RD, acude a DGM dentro de 30 días para el trámite correspondiente.|После въезда в ДР обратитесь в DGM в течение 30 дней по своей категории.')
 }else if(rt){
 group('DGM application|Solicitud ante DGM|Подача в DGM')
 item('stamp','RS visa and latest entry stamp after issuance. Handwritten visa requires MIREX certification.|Visa RS y último sello de entrada posterior. Visa manuscrita requiere certificación MIREX.|Виза RS и последний штамп въезда после её выдачи. Для рукописной визы нужно подтверждение MIREX.')
 item('ties','If not married to a Dominican citizen, document your ties to the DR.|Si no estás casado con un nacional dominicano, acredita tu vínculo con RD.|Если супруг не гражданин ДР или вы не в браке, подтвердите связь с ДР.',true)
 item('pics','Four matching recent 2×2 inch photos, two frontal and two right profile. White background, ears visible, no accessories.|Cuatro fotos recientes 2×2 del mismo juego, dos frontales y dos de perfil derecho. Fondo blanco, orejas visibles y sin accesorios.|Четыре свежих фото 2×2 дюйма из одной серии, два анфас и два в правый профиль. Белый фон, открытые уши, без украшений.')
 item('policy','Guarantee policy from Seguros Reservas.|Póliza de garantía de Seguros Reservas.|Гарантийный страховой полис Seguros Reservas.')
 item('medical','Medical examination at a DGM-approved facility within 3 days of payment.|Examen médico en centro autorizado por DGM dentro de los 3 días del pago.|Медосмотр в уполномоченном DGM центре в течение 3 дней после оплаты.')
 }else{
 group('Residence and migration|Residencia y migración|Резиденция и миграция')
 item('cedula','Colour copy of valid Dominican ID.|Copia a color de la cédula vigente.|Цветная копия действующей седулы.')
 item('card','Colour copy of permanent residence permit with at least one year of validity. Confirm timing with MIP.|Copia a color de residencia permanente con vigencia mínima de un año. Confirma el cómputo con MIP.|Цветная копия карты постоянной резиденции. MIP указывает минимум год действия, уточните порядок исчисления.')
 item('dgm','DGM naturalization certificate confirming over two years of permanent residence and guarantee letter on file.|Certificación de DGM para naturalización que acredite más de dos años de residencia permanente y carta de garantía depositada.|Справка DGM для натурализации о постоянной резиденции более двух лет и подаче гарантийного письма.')
 item('travel','DGM travel history from the year of first residence issuance.|Movimientos migratorios de DGM desde el año de la primera residencia.|Справка DGM о въездах и выездах с года первой выдачи резиденции.')
 group('Address and funds|Domicilio y solvencia|Адрес и финансы')
 item('home','Local notarized address declaration with two resident Dominican witnesses, colour ID copies and PGR legalization.|Declaración de domicilio ante notario local con dos testigos dominicanos residentes, copias a color de cédulas y legalización PGR.|Заявление об адресе у местного нотариуса, два свидетеля — граждане ДР, живущие в стране, цветные копии их седул и заверение PGR.')
 item('job','Employer letter to MIP with name, ID, role, pay, tenure, stamp, RNC and contacts, or notarized income declaration legalized by PGR.|Carta laboral al MIP con nombre, cédula, puesto, sueldo, antigüedad, sello, RNC y contactos, o declaración notarial de ingresos legalizada por PGR.|Письмо работодателя в MIP с ФИО, седулой, должностью, зарплатой, стажем, печатью, RNC и контактами либо нотариальная декларация доходов с заверением PGR.')
 item('assets','Notarized solvency declaration legalized by PGR. Identify property, vehicle and bank account. Confirm guarantee alternatives with MIP.|Declaración notarial de solvencia legalizada por PGR. Identifica inmueble, vehículo y cuenta. Consulta alternativas de garantía con MIP.|Нотариальная декларация о платёжеспособности с заверением PGR. Укажите недвижимость, автомобиль и счёт. Альтернативу с поручителем согласуйте с MIP.')
 item('bank','For a bank guarantee, original bank letter showing bank, account type and number, amount and average balance.|Para garantía bancaria, carta original con banco, tipo y número de cuenta, monto y saldo promedio.|Для подтверждения счёта нужна оригинальная справка банка с названием банка, типом и номером счёта, суммой и средним остатком.',true)
 item('spouse','Spouse consent in the same declaration if married. Attach colour IDs of spouse and witnesses as applicable.|Si hay matrimonio, autorización del cónyuge en el mismo acto. Adjunta copias a color de cédulas de cónyuge y testigos según corresponda.|При браке согласие супруга в самой декларации. Приложите цветные копии седул супруга и свидетелей по ситуации.',true)
 group('Filing and follow-up|Solicitud y seguimiento|Заявление и дальнейшие этапы')
 item('request','Signed request to the Executive via the Interior Minister specifying the route, plus CV of up to two pages.|Solicitud firmada al Poder Ejecutivo vía ministro de Interior indicando modalidad y CV de hasta dos páginas.|Подписанное заявление исполнительной власти через министра внутренних дел с указанием вида натурализации и резюме до двух страниц.')
 item('photos','Two recent colour photos 2×2, frontal and profile, white background, no headwear or accessories.|Dos fotos recientes a color 2×2, frente y perfil, fondo blanco, sin accesorios ni sombrero.|Два свежих цветных фото 2×2 дюйма, анфас и профиль, на белом фоне без головного убора и украшений.')
 item('paper','National newspaper invoice for publication of the nationality notice.|Factura de periódico nacional por publicación del aviso de nacionalidad.|Счёт общенациональной газеты за публикацию объявления о гражданстве.')
 item('proxy','If represented, original notarized power of attorney legalized by PGR.|Si hay representante, poder original notariado y legalizado por PGR.|При подаче через представителя оригинал нотариальной доверенности, заверенной в PGR.',true)
 add('p','Check with MIP when to submit publication receipts and complete screening and the exam.|Consulta con MIP cuándo entregar acuses y completar la depuración y el examen.|Уточните в MIP сроки передачи подтверждений публикации, прохождения проверки и экзамена.')
 }
 if(rs||rt)item('translation','For non-Spanish civil and police records, check judicial translations, legalization and apostilles with the receiving authority.|Para actas y certificados en otro idioma, confirma traducciones judiciales, legalizaciones y apostillas con la autoridad.|Для актов и справок не на испанском языке уточните у ведомства требования к судебному переводу, легализации и апостилю.',true)
 const footer=get('footer');footer.replaceChildren()
 const links=rs?[['MIREX · RS','https://servicios360.mirex.gob.do/visas/']]:rt?[['DGM · RT-9','https://migracion.gob.do/servicio/residencia-temporal/'],['DGM · PDF','https://migracion.gob.do/wp-content/uploads/2019/08/5.-INFORMACION-ADJUNTA-DE-RESIDENCIA-TEMPORAL-ORDINARIA-RT-9.pdf']]:[['MIP · S17','https://www.mipenlinea.gob.do/portal/wfp/create/S17'],['Gob.do','https://www.gob.do/servicios/nacionalidad-dominicana-por-naturalizacion-ordinaria']]
 for(const [name,url] of links){let a=document.createElement('a');a.textContent=name+' ↗';a.href=url;a.target='_blank';a.rel='noopener noreferrer';footer.append(a)}
 progress()
 }
 function refresh(){if(active===key)return;active=key;route.value=restore(prefix()+'route')||'4';if(route.selectedIndex<0)route.value='4';show()}
 route.onchange=()=>{keep(prefix()+'route',route.value);show()}
 refresh()
 if(location.hash==="#documents")root.scrollIntoView()
 new MutationObserver(refresh).observe($('#tasks'),{childList:true})
}
documentList()
