(function(root,factory){
  var api=factory(root);
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root&&root.document){root.HPWSmartPlugEnergyCost=api;api.init(root.document,root);}
})(typeof globalThis!=="undefined"?globalThis:this,function(root){
"use strict";
var Currency = typeof module === "object" && module.exports && typeof require === "function" ? require("./currency.js") : root.HPWCurrency;
function number(v){return String(v===undefined||v===null?"":v).trim()===""?NaN:Number(v);}
function calculate(input){
  input=input||{};
  var watts=number(input.watts),hours=number(input.hoursPerDay),days=number(input.daysPerMonth),rate=number(input.ratePerKwh),currency=Currency.normalizeCode(input.currency);
  if(!Number.isFinite(watts)||watts<0)return{ok:false,error:"Enter the device's power in watts (zero is allowed)."};
  if(!Number.isFinite(hours)||hours<0||hours>24)return{ok:false,error:"Enter hours per day from 0 to 24."};
  if(!Number.isFinite(days)||days<1||days>31)return{ok:false,error:"Enter days per month from 1 to 31."};
  if(!Number.isFinite(rate)||rate<0)return{ok:false,error:"Enter your electricity rate per kWh (zero is allowed)."};
  if(!Currency.validCode(currency))return{ok:false,error:"Enter a valid ISO 4217 currency code, such as USD or TND."};
  var daily=watts*hours/1000,monthly=daily*days,annual=monthly*12,monthlyCost=monthly*rate,annualCost=monthlyCost*12;
  if(![daily,monthly,annual,monthlyCost,annualCost].every(Number.isFinite))return{ok:false,error:"Those values are too large to calculate."};
  return{ok:true,watts:watts,hoursPerDay:hours,daysPerMonth:days,ratePerKwh:rate,currency:currency,dailyKwh:daily,monthlyKwh:monthly,annualKwh:annual,monthlyCost:monthlyCost,annualCost:annualCost};
}
function money(n,c){return Currency.format(n,c);}
function init(doc,win){
  var form=doc.getElementById("energy-cost-form"),out=doc.getElementById("energy-cost-result"),err=doc.getElementById("energy-cost-error");
  if(!form||!out||!err)return null;
  function value(id){var el=doc.getElementById(id);return el?el.value:"";}
  var rates=doc.getElementById("energy-ref-root"),currencyField=doc.getElementById("energy-currency");
  var lastCurrency=Currency.normalizeCode(currencyField&&currencyField.value);
  if(currencyField)currencyField.addEventListener("change",function(){
    var next=Currency.normalizeCode(currencyField.value);
    currencyField.value=next;
    if(next!==lastCurrency){var rate=doc.getElementById("energy-rate");if(rate)rate.value="";out.innerHTML="";err.textContent="";lastCurrency=next;}
  });
  if(win&&win.addEventListener)win.addEventListener("hpw-region",function(){
    out.innerHTML="";err.textContent="";
    lastCurrency=Currency.normalizeCode(currencyField&&currencyField.value);
  });
  if(rates)rates.addEventListener("change",function(e){
    if(e.target&&e.target.id==="energy-ref-choice"){
      var rate=doc.getElementById("energy-rate");if(rate)rate.value="";
      out.innerHTML="";err.textContent="";
    }
  });
  form.addEventListener("input",function(){out.innerHTML="";err.textContent="";});
  form.addEventListener("submit",function(e){
    e.preventDefault();out.innerHTML="";err.textContent="";
    var r=calculate({watts:value("energy-cost-watts"),hoursPerDay:value("energy-cost-hours"),daysPerMonth:value("energy-cost-days"),ratePerKwh:value("energy-rate"),currency:value("energy-currency")});
    if(!r.ok){err.textContent=r.error;return;}
    out.innerHTML='<h3>Estimated energy use and cost</h3><ul class="calc-list">'+
      '<li>Energy per day: <strong>'+r.dailyKwh.toFixed(4)+' kWh</strong></li>'+
      '<li>Energy per month ('+r.daysPerMonth+' days): <strong>'+r.monthlyKwh.toFixed(4)+' kWh</strong></li>'+
      '<li>Energy per year (12 × the monthly figure): <strong>'+r.annualKwh.toFixed(4)+' kWh</strong></li>'+
      '<li>Estimated monthly cost: <strong>'+money(r.monthlyCost,r.currency)+'</strong></li>'+
      '<li>Estimated yearly cost (12 × monthly cost): <strong>'+money(r.annualCost,r.currency)+'</strong></li></ul>'+
      '<p class="calc-note">Based on the watts and hours you entered and the '+r.currency+' rate shown above. Actual use and bills can vary.</p>';
  });
  return{calculate:calculate};
}
return{calculate:calculate,init:init,money:money};
});
