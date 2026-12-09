// Firebase Authentication adapter for a dedicated project. Never trust client-asserted verification.
export const firebaseReady=env=>typeof env.WAMDAH_FIREBASE_API_KEY==='string'&&env.WAMDAH_FIREBASE_API_KEY.length>=20;
export async function firebaseAuth(env,operation,data){
 if(!firebaseReady(env))return {ok:false,error:'email_unavailable',status:503};
 try{
  const url=new URL('https://identitytoolkit.googleapis.com/v1/accounts:'+operation);url.searchParams.set('key',env.WAMDAH_FIREBASE_API_KEY);
  const r=await (env.WAMDAH_FIREBASE_FETCH||fetch)(url.href,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(10000)});
  const body=await r.json();if(r.ok)return {ok:true,body};
  const code=String(body.error?.message||'').split(' : ')[0];
  const errors={EMAIL_EXISTS:'account_unavailable',INVALID_EMAIL:'invalid_email',WEAK_PASSWORD:'invalid_password',INVALID_LOGIN_CREDENTIALS:'invalid_login',EMAIL_NOT_FOUND:'invalid_login',INVALID_PASSWORD:'invalid_login',USER_DISABLED:'invalid_login',TOO_MANY_ATTEMPTS_TRY_LATER:'try_later',INVALID_OOB_CODE:'invalid_activation',EXPIRED_OOB_CODE:'invalid_activation'};
  return {ok:false,error:errors[code]||'email_unavailable',status:errors[code]==='try_later'?429:errors[code]?400:503};
 }catch{return {ok:false,error:'email_unavailable',status:503}}
}
export async function firebaseSignup(env,{email,password,firstName,lastName}){
 const created=await firebaseAuth(env,'signUp',{email,password,returnSecureToken:true});if(!created.ok)return created;
 const {idToken,localId}=created.body;if(!idToken||!localId)return {ok:false,error:'email_unavailable',status:503};
 const profile=await firebaseAuth(env,'update',{idToken,displayName:firstName+' '+lastName,returnSecureToken:true});
 if(!profile.ok)return profile;
 const sent=await firebaseAuth(env,'sendOobCode',{requestType:'VERIFY_EMAIL',idToken:profile.body.idToken||idToken,continueUrl:'https://wamdah.ca/meet/account'});
 return sent.ok?{ok:true,uid:localId}:sent;
}
export async function firebaseLogin(env,email,password){
 const login=await firebaseAuth(env,'signInWithPassword',{email,password,returnSecureToken:true});if(!login.ok)return login;
 const {idToken,localId}=login.body;if(!idToken||!localId)return {ok:false,error:'invalid_login',status:401};
 const looked=await firebaseAuth(env,'lookup',{idToken});if(!looked.ok)return looked;
 const user=looked.body.users?.[0];
 if(!user||user.localId!==localId||String(user.email||'').toLowerCase()!==email||user.disabled)return {ok:false,error:'invalid_login',status:401};
 if(user.emailVerified!==true)return {ok:false,error:'email_not_verified',status:403,idToken};
 return {ok:true,uid:localId,name:typeof user.displayName==='string'?user.displayName.slice(0,60):''};
}
