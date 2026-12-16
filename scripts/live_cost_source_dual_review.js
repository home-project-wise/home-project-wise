'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {validateSourceEntry}=require('./live_cost_validation');

function loadConfiguredReviewerIds(){
 try{
  const config=JSON.parse(fs.readFileSync(path.join(__dirname,'../config/live_cost_reviewers.json'),'utf8'));
  return config&&config.schema_version==='1.0.0'&&Array.isArray(config.allowedReviewerIds)?config.allowedReviewerIds:[];
 }catch(_error){return [];}
}

function isObject(value){return value!==null&&typeof value==='object'&&!Array.isArray(value);}
function nonEmpty(value){return typeof value==='string'&&value.trim().length>0;}
function dateOnly(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const date=new Date(value+'T00:00:00.000Z');
 return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;
}
function exactKeys(value,keys){
 return isObject(value)&&Object.keys(value).length===keys.length&&keys.every(key=>Object.prototype.hasOwnProperty.call(value,key));
}
function scopeTokens(value){
 if(!nonEmpty(value))return [];
 return value.split(';').map(token=>token.trim()).filter(Boolean);
}
function sameSet(a,b){
 return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&new Set(a).size===a.length&&a.every(value=>b.includes(value));
}
function validHumanReviewerLogin(value){
 if(!nonEmpty(value)||value.trim()!==value)return false;
 const id=value.toLowerCase();
 if(!/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/.test(id))return false;
 if(/(^|[-_])(synthetic|test|fake|dummy|example|chatgpt|claude|openai|anthropic|composio|copilot|gemini|bot)([-_]|$)/i.test(id)||id.endsWith('[bot]'))return false;
 return true;
}
const REVIEW_KEYS=['reviewer_id','decision','reviewed_at','scope_tokens','checks'];
const CHECK_KEYS=['source_identity','terms_and_reuse','series_and_retrieval','geography_and_comparability','attribution_and_display'];
const REQUIRED_SCOPE_TOKENS=['store_derived_facts','display_values','redistribute','commercial_use','fact_type=price_index','fact_type=material_price'];

function validateDualReviewRecord(sourceEntry,reviewRecord,options={}){
 const errors=[];
 const now=options.now===undefined?new Date().toISOString().slice(0,10):options.now;
 if(!dateOnly(now))errors.push('options.now must be a strict YYYY-MM-DD date');
 if(!isObject(sourceEntry))errors.push('sourceEntry must be an object');
 if(!isObject(reviewRecord))errors.push('reviewRecord must be an object');
 if(errors.length)return {valid:false,errors};
 const sourceResult=validateSourceEntry(sourceEntry);
 if(!sourceResult.valid)errors.push(...sourceResult.errors.map(error=>'sourceEntry: '+error));
 const recordKeys=['schema_version','source_id','decision','terms_version_or_date','conditions_checked_at','approval_scope','review_expires_at','series','reviewers'];
 const expectedSeries=[{series_id:'WPU13210120',item_code:'210120',title:'Construction sand and gravel (run of pit/bank, washed, screened, etc)'},{series_id:'WPU13220161',item_code:'220161',title:'Cement, hydraulic'}];
 if(!exactKeys(reviewRecord,recordKeys))errors.push('reviewRecord must contain exactly the nine required fields');
 if(reviewRecord.schema_version!=='1.0.0')errors.push('reviewRecord.schema_version must equal 1.0.0');
 if(!nonEmpty(reviewRecord.source_id)||reviewRecord.source_id!==sourceEntry.source_id)errors.push('reviewRecord.source_id must match sourceEntry.source_id');
 if(sourceEntry.source_id!=='US-BLS-PPI-CONSTRUCTION-MATERIALS'||sourceEntry.publisher!=='U.S. Bureau of Labor Statistics'||!String(sourceEntry.source_url||'').includes('bls.gov'))errors.push('sourceEntry must identify the official US BLS construction-material candidate');
 if(sourceEntry.geography?.country_code!=='US'||sourceEntry.geography?.geographic_resolution!=='country')errors.push('BLS candidate geography must remain United States national only');
 if(!Array.isArray(reviewRecord.series)||reviewRecord.series.length!==2)errors.push('reviewRecord.series must contain the two exact candidate series');
 else{
  const actual=reviewRecord.series.map(item=>({series_id:item?.series_id,item_code:item?.item_code,title:item?.title}));
  const exact=actual.every((item,index)=>item.series_id===expectedSeries[index].series_id&&item.item_code===expectedSeries[index].item_code&&item.title===expectedSeries[index].title)&&actual.length===expectedSeries.length;
  if(!exact)errors.push('reviewRecord.series must exactly match WPU13210120/210120 and WPU13220161/220161');
 }
 if(reviewRecord.decision!=='approved')errors.push('reviewRecord.decision must be approved');
 if(!nonEmpty(reviewRecord.terms_version_or_date)||reviewRecord.terms_version_or_date!==sourceEntry.permissions?.terms_version_or_date)errors.push('reviewRecord terms_version_or_date must exactly match the source register');
 const inspectedDate=typeof reviewRecord.terms_version_or_date==='string'?reviewRecord.terms_version_or_date.match(/\binspected (\d{4}-\d{2}-\d{2})\b/):null;
 if(!inspectedDate)errors.push('reviewRecord.terms_version_or_date must include its explicit inspected YYYY-MM-DD date');
 if(!dateOnly(reviewRecord.conditions_checked_at))errors.push('reviewRecord.conditions_checked_at must be a strict YYYY-MM-DD date for the reviewed source terms and conditions');
 else{
  if(dateOnly(now)&&reviewRecord.conditions_checked_at>now)errors.push('reviewRecord.conditions_checked_at cannot be in the future');
  if(inspectedDate&&reviewRecord.conditions_checked_at!==inspectedDate[1])errors.push('reviewRecord.conditions_checked_at must match the inspected date recorded in terms_version_or_date');
 }
 if(!nonEmpty(reviewRecord.approval_scope))errors.push('reviewRecord.approval_scope must be a non-empty scoped approval, not a pending placeholder');
 const tokens=scopeTokens(reviewRecord.approval_scope);
 if(tokens.length!==new Set(tokens).size)errors.push('reviewRecord.approval_scope must not contain duplicate scope tokens');
 const required=[...REQUIRED_SCOPE_TOKENS,'country_code='+String(sourceEntry.geography?.country_code||''),...expectedSeries.flatMap(item=>['series_id='+item.series_id,'item_code='+item.item_code])];
 if(nonEmpty(sourceEntry.geography?.region_or_jurisdiction)&&sourceEntry.geography.region_or_jurisdiction!=='United States; national producer series'&&sourceEntry.geography.region_or_jurisdiction!=='')required.push('jurisdiction='+sourceEntry.geography.region_or_jurisdiction);
 for(const token of required)if(!tokens.includes(token))errors.push('reviewRecord.approval_scope is missing required token '+token);
 if(!Array.isArray(reviewRecord.reviewers)||reviewRecord.reviewers.length!==2)errors.push('reviewRecord.reviewers must contain exactly two independent reviewer records');
 const reviewers=Array.isArray(reviewRecord.reviewers)?reviewRecord.reviewers:[];
 const reviewerIds=[];
 const reviewedDates=[];
 const allowlist=options.allowedReviewerIds===undefined?loadConfiguredReviewerIds():options.allowedReviewerIds;
 if(!Array.isArray(allowlist)||allowlist.length!==2||!allowlist.every(validHumanReviewerLogin)||new Set(allowlist.map(id=>id.toLowerCase())).size!==2){
  errors.push('options.allowedReviewerIds must contain exactly two distinct, explicitly configured human GitHub logins; synthetic, bot and AI identities are forbidden');
 }
 const allowedIds=new Set(Array.isArray(allowlist)?allowlist.filter(validHumanReviewerLogin).map(id=>id.toLowerCase()):[]);
 for(let i=0;i<reviewers.length;i++){
  const reviewer=reviewers[i],at='reviewRecord.reviewers['+i+']';
  if(!exactKeys(reviewer,REVIEW_KEYS)){errors.push(at+' must contain exactly reviewer_id, decision, reviewed_at, scope_tokens and checks');continue;}
  if(!validHumanReviewerLogin(reviewer.reviewer_id))errors.push(at+'.reviewer_id must be a real human GitHub login; synthetic, bot and AI identities are forbidden');
  else{
   const normalizedId=reviewer.reviewer_id.toLowerCase();
   reviewerIds.push(normalizedId);
   if(!allowedIds.has(normalizedId))errors.push(at+'.reviewer_id is not in the explicitly configured human reviewer allowlist');
  }
  if(reviewer.decision!=='approve')errors.push(at+'.decision must be approve; one rejection or abstention blocks approval');
  if(!dateOnly(reviewer.reviewed_at))errors.push(at+'.reviewed_at must be a strict YYYY-MM-DD date');
  else{
   reviewedDates.push(reviewer.reviewed_at);
   if(dateOnly(now)&&reviewer.reviewed_at>now)errors.push(at+'.reviewed_at cannot be in the future');
   if(dateOnly(reviewRecord.conditions_checked_at)&&reviewer.reviewed_at<reviewRecord.conditions_checked_at)errors.push(at+'.reviewed_at cannot predate conditions_checked_at');
   if(dateOnly(reviewRecord.conditions_checked_at)){
    const latestReviewDate=new Date(Date.parse(reviewRecord.conditions_checked_at+'T00:00:00.000Z')+45*24*60*60*1000).toISOString().slice(0,10);
    if(reviewer.reviewed_at>latestReviewDate)errors.push(at+'.reviewed_at must be within 45 days of conditions_checked_at');
   }
  }
  if(!sameSet(reviewer.scope_tokens,tokens))errors.push(at+'.scope_tokens must exactly match the shared approval_scope tokens');
  if(!exactKeys(reviewer.checks,CHECK_KEYS))errors.push(at+'.checks must contain exactly the five independent-review checklist fields');
  else for(const key of CHECK_KEYS)if(reviewer.checks[key]!==true)errors.push(at+'.checks.'+key+' must be explicitly true');
 }
 if(reviewerIds.length!==new Set(reviewerIds).size)errors.push('reviewRecord must name two distinct reviewers; the same person cannot review twice');
 if(reviewers.length===2&&reviewers.every(isObject)&&reviewers.every(r=>r.decision==='approve')&&reviewerIds.length===2&&new Set(reviewerIds).size===2&&reviewedDates.length===2){
  const latest=reviewedDates.sort().at(-1);
  if(sourceEntry.review?.reviewed_at!==latest)errors.push('sourceEntry.review.reviewed_at must equal the later of the two independent review dates');
  if(sourceEntry.review?.reviewer!==reviewers.map(r=>r.reviewer_id).join('; '))errors.push('sourceEntry.review.reviewer must preserve both reviewer identities in review-record order');
 }
 if(!dateOnly(reviewRecord.review_expires_at))errors.push('reviewRecord.review_expires_at must be a strict YYYY-MM-DD date');
 else{
  if(dateOnly(now)&&reviewRecord.review_expires_at<now)errors.push('reviewRecord approval is expired at options.now');
  if(reviewedDates.length&&reviewRecord.review_expires_at<reviewedDates.sort().at(-1))errors.push('reviewRecord.review_expires_at cannot precede either reviewer decision');
  if(reviewedDates.length){
   const latestDate=reviewedDates.slice().sort().at(-1);
   const maxExpiry=new Date(Date.parse(latestDate+'T00:00:00.000Z')+366*24*60*60*1000).toISOString().slice(0,10);
   if(reviewRecord.review_expires_at>maxExpiry)errors.push('reviewRecord.review_expires_at cannot exceed 366 days after the latest human review');
  }
 }
 if(sourceEntry.review?.status!=='approved')errors.push('sourceEntry.review.status must be approved only after both reviewers approve');
 if(sourceEntry.review?.approval_scope!==reviewRecord.approval_scope)errors.push('sourceEntry.review.approval_scope must exactly match the dual-review record');
 if(sourceEntry.review?.review_expires_at!==reviewRecord.review_expires_at)errors.push('sourceEntry.review.review_expires_at must exactly match the dual-review record');
 if(!Array.isArray(sourceEntry.review?.unresolved_questions)||sourceEntry.review.unresolved_questions.length!==0)errors.push('sourceEntry.review.unresolved_questions must be empty before approval');
 if(!nonEmpty(sourceEntry.review?.next_review_trigger))errors.push('sourceEntry.review.next_review_trigger must remain explicit');
 const permissions=sourceEntry.permissions||{},intended=sourceEntry.intended_use||{};
 for(const key of ['fetch_permission','store_raw_content','store_derived_facts','cache_content_or_facts','display_values','redistribution','commercial_use'])if(permissions[key]!=='allowed')errors.push('sourceEntry.permissions.'+key+' must be allowed; unknown or denied permission blocks approval');
 if(permissions.attribution_required!=='yes'||!nonEmpty(permissions.attribution_text))errors.push('sourceEntry must require and provide explicit source attribution');
 if(!String(permissions.attribution_text||'').includes('U.S. Bureau of Labor Statistics'))errors.push('sourceEntry attribution must identify the U.S. Bureau of Labor Statistics');
 for(const key of ['store_raw','store_derived_facts','cache','display_values','redistribute'])if(intended[key]!=='yes')errors.push('sourceEntry.intended_use.'+key+' must be yes for the approved storage/display workflow');
 return {valid:errors.length===0,errors};
}
module.exports={validateDualReviewRecord};
