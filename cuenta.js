// Entrar con Google. Usa el proyecto de Firebase de Guionero (mismo dueño, misma dirección web).
// Cada cuenta solo puede leer y cambiar su propio espacio: users/{uid}/onenglish/…, aparte de los guiones.
// Estos datos no son secretos: lo que protege la información son las reglas de Realtime Database.
const C={apiKey:'AIzaSyCgKOtveftoNG_6om7rKi5WeutCddiCQ4s',authDomain:'guionero-208be.firebaseapp.com',databaseURL:'https://guionero-208be-default-rtdb.firebaseio.com',projectId:'guionero-208be',appId:'1:556958952257:web:f22958e253ab2704684fc0'};
export async function abrir(lista,alCambiar){
  const b='https://www.gstatic.com/firebasejs/13.5.1/';
  const[A,H,D]=await Promise.all([import(b+'firebase-app.js'),import(b+'firebase-auth.js'),import(b+'firebase-database.js')]);
  const app=A.initializeApp(C,'onenglish'),au=H.getAuth(app),db=D.getDatabase(app),g=new H.GoogleAuthProvider();
  au.languageCode='es';g.setCustomParameters({prompt:'select_account'});
  H.getRedirectResult(au).catch(()=>{});
  lista({
    entrar:async()=>{try{await H.signInWithPopup(au,g)}catch(e){if(['auth/popup-blocked','auth/operation-not-supported-in-this-environment','auth/web-storage-unsupported'].includes(e?.code))return H.signInWithRedirect(au,g);throw e}},
    salir:()=>H.signOut(au),
    leer:async p=>(await D.get(D.ref(db,p))).val(),
    escribir:(p,v)=>D.set(D.ref(db,p),v),
    borrar:p=>D.remove(D.ref(db,p))});
  H.onAuthStateChanged(au,u=>alCambiar(u?{uid:u.uid,name:u.displayName||'',email:u.email||''}:null))}
