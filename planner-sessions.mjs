const key='hamsafar-planner-sessions-v1';

export function readPlannerSessions(){
 try{
  const value=JSON.parse(localStorage.getItem(key));
  if(value&&Array.isArray(value.plans))return value;
 }catch{}
 return {active:null,plans:[]};
}

export function savePlannerSession(plan){
 const state=readPlannerSessions();
 const index=state.plans.findIndex(item=>item.id===plan.id);
 if(index<0)state.plans.unshift(plan);else state.plans[index]=plan;
 state.active=plan.id;
 localStorage.setItem(key,JSON.stringify(state));
 globalThis.document?.dispatchEvent(new Event('hamsafar-planner-sessions-changed'));
}

export function selectPlannerSession(id){
 const state=readPlannerSessions();
 state.active=id;
 localStorage.setItem(key,JSON.stringify(state));
}

export function canResume(plan,today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())){
 return /^\d{4}-\d{2}-\d{2}$/.test(plan?.input?.end??'')&&plan.input.end>=today;
}

export function plannerListURL(){
 return './group-trip.html'+(location.hostname==='appassets.androidplatform.net'?'?local=1':'')+'#group-planner-sessions';
}

export function linkPlannerGroup(id,groupId){
 const state=readPlannerSessions();
 const plan=state.plans.find(item=>item.id===id);
 if(!plan||plan.groupId===groupId)return;
 plan.groupId=groupId;
 localStorage.setItem(key,JSON.stringify(state));
}

export function sharedPlanEnd(trip){
 return trip.plan.map(stop=>stop.date).filter(date=>/^\d{4}-\d{2}-\d{2}$/.test(date)).sort().at(-1);
}

export function canResumeSharedTrip(trip){
 return !!trip.invite&&!trip.closed&&canResume({input:{end:sharedPlanEnd(trip)}});
}


export function removePlannerSessions({planId,groupId}){
 const state=readPlannerSessions();
 state.plans=state.plans.filter(plan=>plan.id!==planId&&(!groupId||plan.groupId!==groupId));
 if(!state.plans.some(plan=>plan.id===state.active))state.active=null;
 localStorage.setItem(key,JSON.stringify(state));
 globalThis.document?.dispatchEvent(new Event('hamsafar-planner-sessions-changed'));
}
