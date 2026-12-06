import {refreshMembership,membershipMessage} from './membership.mjs';
const get=id=>document.getElementById(id);
async function check(){
 get('membership-check').disabled=true;
 const state=await refreshMembership();get('membership-state').textContent=membershipMessage(state);
 get('membership-signin').hidden=!!state?.user||!state;
 get('membership-signin').href='/signin-with-chatgpt?return_to='+encodeURIComponent('/membership.html');get('membership-signin').target='_top';
 get('membership-account').hidden=!state?.user;get('membership-user').value=state?.user??'';
 get('membership-check').disabled=false;
}
get('membership-check').addEventListener('click',check);
get('membership-copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(get('membership-user').value);get('membership-state').textContent='شناسه کپی شد.';}catch{get('membership-user').select();}});
window.addEventListener('pageshow',check);
check();
