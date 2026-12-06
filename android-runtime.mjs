// Native prompts are checked against the calling origin; no Java object is exposed to iframes.
export function createAndroidDevice({userAgent='',origin='',prompt}={}){
 if(origin!=='https://hamsafar.mohsen31439.chatgpt.site'||!/(?:^|\s)HamsafarNative\/\d+(?:\.\d+)*(?:\s|$)/.test(userAgent)||typeof prompt!=='function')return null;
 const send=(command,value='')=>prompt('hamsafar-native:'+JSON.stringify({command,value:String(value)}),'');
 const device={online:true,openLink:value=>send('openLink',value),save:value=>send('save',value),saveOffline:value=>send('saveOffline',value),speak:value=>send('speak',value),stopSpeech:()=>send('stopSpeech'),listen:()=>send('listen')};
 const version=userAgent.match(/HamsafarNative\/(\d+)\.(\d+)/);
 if(version&&(Number(version[1])>3||Number(version[1])===3&&Number(version[2])>=10))for(const command of ['notificationState','configureNotifications','notificationFeed','dismissNotification','disableNotifications','enableNotifications','notificationSettings'])device[command]=value=>send(command,value??'');
 const locationVersion=userAgent.match(/HamsafarNative\/(\d+)\.(\d+)(?:\.(\d+))?/);
 if(locationVersion&&(Number(locationVersion[1])>4||Number(locationVersion[1])===4&&(Number(locationVersion[2])>1||Number(locationVersion[2])===1&&Number(locationVersion[3]??0)>=3)))for(const command of ['listenConversation','cancelConversationListen','speakConversation','conversationState','cancelDictation'])device[command]=value=>send(command,value??'');
 if(locationVersion&&(Number(locationVersion[1])>4||Number(locationVersion[1])===4&&(Number(locationVersion[2])>1||Number(locationVersion[2])===1&&Number(locationVersion[3]??0)>=1)))for(const command of ['locationState','ensureLocation','openLocationSettings','openAppLocationSettings'])device[command]=()=>send(command);
 return Object.freeze(device);
}
if(typeof window!=='undefined'){
 const device=createAndroidDevice({userAgent:navigator.userAgent,origin:location.origin,prompt:window.prompt.bind(window)});
 if(device)window.HamsafarDevice=device;
}
export const androidDevice=()=>globalThis.window?.HamsafarDevice??globalThis.window?.HamsafarAndroid;
