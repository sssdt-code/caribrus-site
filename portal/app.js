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
set('#note',t('Email sign-in is not available yet. You can use the checklist without signing in.','El acceso por correo aún no está disponible. Puedes usar la lista sin iniciar sesión.','Вход по почте пока недоступен. Списком можно пользоваться без регистрации.'))
const mailReady=false
if(mailReady) start().catch(()=>set('#status',failure()))
function failure(){return t('Please try again later. Open the latest link in this browser.','Inténtalo más tarde. Abre el último enlace en este navegador.','Попробуйте ещё раз позже. Откройте последнюю ссылку в этом браузере.')}
async function start(){
 const {createClient}=await import('./client.js')
 const db=createClient('https://kclhfsifeaaglvnmypsf.supabase.co','sb_publishable_lpcVLSGbNniQdrkiiFoClQ_HIKGPD7f',{auth:{flowType:'pkce',detectSessionInUrl:false,storage:localStorage,storageKey:"caribrus-portal-auth"}})
 const code=new URL(location.href).searchParams.get('code')
 if(code){history.replaceState(null,'','/portal/');if((await db.auth.exchangeCodeForSession(code)).error)set('#status',failure())}
 const {data:{session}}=await db.auth.getSession()
 const f=$('form'),x=$('form input'),button=$('form button')
 if(session){
 $('#logout').hidden=false
 set('#logout',t('Sign out','Salir','Выйти'))
 $('#logout').onclick=async()=>{await db.auth.signOut({scope:'local'});localStorage.removeItem("caribrus-portal-auth");location.replace('/portal/')}
 set('#title',t('My profile','Mi perfil','Мой профиль'))
 set('#note',session.user.email)
 key+='-'+session.user.id;load()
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
 if(r.error)throw r.error
 set('#status',session?t('Saved','Guardado','Сохранено'):t('Open the link from your email in this browser.','Abre el enlace del correo en este navegador.','Откройте ссылку из письма в этом браузере.'))
 }catch{set('#status',failure())}finally{button.disabled=false}
 }
}
