const format=new Intl.NumberFormat('fa-IR',{maximumFractionDigits:2});
const maxAmount=999999999999;
const digit=value=>value.replace(/[۰-۹٠-٩]/gu,char=>String(char.codePointAt(0)&15));
export function parseBudgetAmount(value){
 const normalized=digit(value.trim()).replace(/[٬,\s]/gu,'').replace('٫','.');
 if(!/^\d+(\.\d{1,2})?$/u.test(normalized))return null;
 const [whole,fraction='']=normalized.split('.');
 const minor=Number(whole)*100+Number(fraction.padEnd(2,'0'));
 return Number.isSafeInteger(minor)&&minor<=maxAmount*100?minor:null;
}

export function mountTripBudget(tripId,root=document){
 const get=id=>root.querySelector('[id="'+id+'"]');
 const settings=get('budget-settings'),form=get('expense-form'),status=get('budget-status');
 const key='hamsafar-manual-budget-v1:'+tripId;
 let budget={limit:null,currency:'IRT',expenses:[]};
 let editing=null;
 try{const stored=JSON.parse(localStorage.getItem(key));if(Array.isArray(stored?.expenses))budget=stored;}catch{}
 const currency=settings.elements.currency;
 settings.elements.limit.value=budget.limit===null?'':budget.limit/100;
 currency.value=budget.currency;
 function save(next,message){
  try{localStorage.setItem(key,JSON.stringify(next));}
  catch{status.textContent='ذخیرهٔ بودجه روی این دستگاه ممکن نشد.';return false;}
  budget=next;render();status.textContent=message;return true;
 }
 function button(label,action){
  const control=document.createElement('button');control.type='button';control.textContent=label;
  control.addEventListener('click',action);
  return control;
 }
 function resetExpense(){
  editing=null;form.reset();
  get('expense-submit').textContent='افزودن هزینه';
  get('expense-cancel').hidden=true;
 }
 function render(){
  currency.disabled=budget.expenses.length>0;
  const unit=currency.selectedOptions[0]?.textContent??'';
  const money=minor=>format.format(minor/100)+' '+unit;
  const total=budget.expenses.reduce((sum,expense)=>sum+expense.amount,0);
  const balance=budget.limit===null?null:budget.limit-total;
  const summary=get('budget-summary');
  summary.replaceChildren();
  for(const [label,value] of [['سقف بودجه',budget.limit],['جمع هزینه‌ها',total],[balance<0?'بیشتر از بودجه':'مانده',balance]]){
   const item=document.createElement('div');
   item.textContent=label+' · '+(value===null?'—':money(Math.abs(value)));
   summary.append(item);
  }
  summary.classList.toggle('over-budget',balance<0);
  const progress=get('budget-progress');
  progress.hidden=!budget.limit;
  if(budget.limit){progress.max=budget.limit;progress.value=Math.min(total,budget.limit);}
  const list=get('expenses');
  list.replaceChildren();
  if(!budget.expenses.length){
   const empty=document.createElement('li');empty.textContent='هنوز هزینه‌ای ثبت نشده است.';list.append(empty);
  }
  for(const expense of [...budget.expenses].reverse()){
   const item=document.createElement('li');
   const label=document.createElement('span');
   label.textContent=[expense.description,expense.category,money(expense.amount),expense.date].filter(Boolean).join(' · ');
   item.append(label,button('ویرایش',()=>{
    editing=expense.id;
    for(const field of ['description','category','date'])form.elements[field].value=expense[field];
    form.elements.amount.value=expense.amount/100;
    get('expense-submit').textContent='ذخیرهٔ تغییر';
    get('expense-cancel').hidden=false;
    form.elements.description.focus();
   }),button('حذف',()=>{
    if(save({...budget,expenses:budget.expenses.filter(entry=>entry.id!==expense.id)},'هزینه حذف شد.')&&editing===expense.id)resetExpense();
   }));
   list.append(item);
  }
 }
 settings.addEventListener('submit',event=>{
  event.preventDefault();
  const value=settings.elements.limit.value;
  const limit=value.trim()?parseBudgetAmount(value):null;
  if(value.trim()&&(!limit)){status.textContent='سقف بودجه را به‌صورت مبلغ مثبت وارد کن.';return;}
  save({...budget,limit,currency:budget.expenses.length?budget.currency:currency.value},'بودجه ذخیره شد.');
 });
 form.addEventListener('submit',event=>{
  event.preventDefault();
  const {description,amount,category,date}=Object.fromEntries(new FormData(form));
  const minor=parseBudgetAmount(amount);
  if(!minor||!description.trim()){status.textContent='عنوان و مبلغ مثبت هزینه را وارد کن.';return;}
  const expense={id:editing??crypto.randomUUID(),description:description.trim(),amount:minor,category,date};
  const expenses=editing?budget.expenses.map(entry=>entry.id===editing?expense:entry):[...budget.expenses,expense];
  if(save({...budget,currency:budget.expenses.length?budget.currency:currency.value,expenses},'هزینه ذخیره شد.'))resetExpense();
 });
 get('expense-cancel').addEventListener('click',resetExpense);
 render();
}
