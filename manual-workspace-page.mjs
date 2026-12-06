import {mountManualTripEditor} from './manual-editor.mjs';
import {installMobileWorkspace} from './mobile-workspace.mjs';
import {mountChatNotifications} from './chat-notifications.mjs';
import {installWorkspaceMenu,makeAccountMenu,makeWorkspaceBrand,makeWorkspaceFooter,makeWorkspaceNavigation} from './workspace-navigation.mjs';
import {readPlannerSessions} from './planner-sessions.mjs';
export function mountManualWorkspace(options={}){
const header=document.querySelector('body>header');
const actions=document.createElement('div');
actions.className='workspace-header-actions';
const trips=document.createElement('a');
trips.className='workspace-saved-link';
trips.href='./group-trip.html#group-planner-sessions';
trips.textContent='سفرهای من';
const crumb=document.createElement('div');
crumb.className='workspace-crumb';
crumb.textContent=options.title||'ساخت برنامه سفر درون‌شهری';
const create=document.createElement('a');
create.className='workspace-primary workspace-create-link';
create.href=options.createURL||'./';
create.textContent='＋ برنامهٔ سفر';
actions.append(trips,create,makeAccountMenu());
header.replaceChildren(makeWorkspaceBrand(),crumb,actions);
const rail=document.getElementById('manual-rail');
rail.append(makeWorkspaceNavigation(),makeWorkspaceFooter());
const menu=installWorkspaceMenu(header,rail);
mountChatNotifications(actions);

const params=new URLSearchParams(location.search);
let initialDraft;
try{initialDraft=readPlannerSessions().plans.find(item=>item.id===params.get('edit'))?.manualDraft;}catch{}
const editor=mountManualTripEditor({...options.editor,title:options.title||'ساخت برنامه سفر درون‌شهری',root:document.getElementById('manual-editor-host'),initialDraft,newDraft:params.has('new')});
const manualHost=document.getElementById('manual-editor-host');
new MutationObserver(()=>document.body.classList.toggle('workspace-map-open',manualHost.classList.contains('manual-editor-map-open'))).observe(manualHost,{attributes:true,attributeFilter:['class']});
installMobileWorkspace({openMap:editor.openMap,closeMap:editor.closeMap,menu,isPlanner:false});
const previousBack=window.hamsafarGoBack;
window.hamsafarGoBack=()=>editor.isMapOpen()?(editor.closeMap(),true):previousBack?.()??false;

return editor;
}
