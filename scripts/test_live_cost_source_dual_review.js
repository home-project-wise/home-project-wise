'use strict';
const assert=require('node:assert/strict');
const {loadJson}=require('./live_cost_validation');
const {validateDualReviewRecord}=require('./live_cost_source_dual_review');
const clone=value=>JSON.parse(JSON.stringify(value));
const register=loadJson('data/live_cost_source_register.json');
const original=register.sources.find(source=>source.source_id==='US-BLS-PPI-CONSTRUCTION-MATERIALS');
assert.ok(original,'BLS PPI candidate remains present');
assert.equal(original.review.status,'pending','live BLS source remains pending');
const fixture=loadJson('scripts/fixtures/live-cost-source-dual-review.fixture.json');
const scope=fixture.approval_scope;
function approvedSource(record=fixture){
 const source=clone(original),reviewer=record.reviewers[0];
 source.review={...source.review,status:'approved',reviewer:reviewer?.reviewer_id||'',reviewed_at:reviewer?.reviewed_at||'',review_expires_at:record.review_expires_at,approval_scope:record.approval_scope,unresolved_questions:[],next_review_trigger:'Re-review on source terms, series, revisions, scope or data-access change.'};
 return source;
}
function assertError(result,expected,label){
 assert.equal(result.valid,false,label+' unexpectedly passed');
 assert.ok(result.errors.some(error=>error.includes(expected)),label+' did not report expected error "'+expected+'": '+result.errors.join('; '));
}
function reviewCase(changeRecord=()=>{},changeSource=()=>{}){
 const record=clone(fixture),source=approvedSource(record);
 changeRecord(record);changeSource(source);
 return validateDualReviewRecord(source,record,{now:'2026-12-13'});
}
const valid=validateDualReviewRecord(approvedSource(),fixture,{now:'2026-12-13'});
assert.equal(valid.valid,true,'ChatGPT implementation and distinct Claude review pass: '+valid.errors.join('; '));
assert.equal(original.review.status,'pending','synthetic review never mutates the committed BLS candidate');
assertError(reviewCase(record=>{record.implementer_id='claude';}),'implementer and reviewer identities must be different','same implementer/reviewer identity');
assertError(reviewCase(record=>{record.implementer_id='';}),'implementer_id must identify','missing implementer identity');
assertError(reviewCase(record=>{record.reviewers[0].reviewer_id='';}),'reviewer_id must be a non-empty','missing reviewer identity');
assertError(reviewCase(record=>{record.reviewers[0].reviewer_id='ChatGPT';}),'implementer and reviewer identities must be different','ChatGPT cannot review its own implementation');
assertError(reviewCase(record=>{record.reviewers[0].reviewer_id='Claude';record.implementer_id='Claude';}),'implementer and reviewer identities must be different','case-insensitive identity comparison');
assertError(reviewCase(record=>{record.reviewers.push(clone(record.reviewers[0]));}),'exactly one independent reviewer record','extra reviewer gate');
assertError(validateDualReviewRecord(null,fixture,{now:'2026-12-13'}),'sourceEntry must be an object','null source entry');
assertError(validateDualReviewRecord(approvedSource(),null,{now:'2026-12-13'}),'reviewRecord must be an object','null review record');
assertError(validateDualReviewRecord(approvedSource(),fixture,{now:'not-a-date'}),'options.now','invalid clock');
assertError(reviewCase(record=>{record.unexpected=true;}),'exactly the ten required fields','extra top-level field');
assertError(reviewCase(record=>{record.schema_version='9.9.9';}),'schema_version must equal','wrong schema version');
assertError(reviewCase(record=>{record.source_id='OTHER-SOURCE';}),'source_id must match','source ID mismatch');
assertError(reviewCase(record=>{record.decision='pending';}),'decision must be approved','non-approved decision');
assertError(reviewCase(record=>{record.reviewers[0].unexpected=true;}),'exactly reviewer_id','extra reviewer field');
assertError(reviewCase(record=>{record.reviewers[0].decision='reject';}),'decision must be approve','review rejection');
assertError(reviewCase(record=>{record.reviewers[0].reviewed_at='2026-12-14';}),'cannot be in the future','future reviewer date');
assertError(reviewCase(record=>{record.reviewers[0].checks.source_identity=false;}),'checks.source_identity must be explicitly true','failed checklist');
assertError(reviewCase(()=>{},source=>{source.review.reviewed_at='2026-12-08';}),'must equal the independent reviewer date','source review date mismatch');
assertError(reviewCase(()=>{},source=>{source.review.status='pending';}),'status must be approved','pending source status');
assertError(reviewCase(()=>{},source=>{source.review.approval_scope='different scope';}),'approval_scope must exactly match','source scope mismatch');
assertError(reviewCase(()=>{},source=>{source.review.review_expires_at='2028-01-01';}),'review_expires_at must exactly match','source expiry mismatch');
assertError(reviewCase(()=>{},source=>{source.permissions.attribution_required='no';}),'explicit source attribution','attribution not required');
assertError(reviewCase(()=>{},source=>{source.permissions.attribution_text='Official source';}),'identify the U.S. Bureau','attribution omits BLS');
const expiryBoundary=reviewCase(record=>{record.review_expires_at='2027-12-10';},source=>{source.review.review_expires_at='2027-12-10';});
assert.equal(expiryBoundary.valid,true,'366-day expiry boundary is accepted: '+expiryBoundary.errors.join('; '));
const inspectionBoundary=clone(fixture);
inspectionBoundary.conditions_checked_at='2026-12-04';
inspectionBoundary.reviewers[0].reviewed_at='2027-01-18';
inspectionBoundary.review_expires_at='2027-12-10';
const inspectionSource=approvedSource(inspectionBoundary);
inspectionSource.review.reviewed_at='2027-01-18';
const inspectionResult=validateDualReviewRecord(inspectionSource,inspectionBoundary,{now:'2027-01-18'});
assert.equal(inspectionResult.valid,true,'review exactly 45 days after inspection is accepted: '+inspectionResult.errors.join('; '));
const late=clone(inspectionBoundary);late.reviewers[0].reviewed_at='2027-01-19';
const lateSource=approvedSource(late);lateSource.review.reviewed_at='2027-01-19';
assertError(validateDualReviewRecord(lateSource,late,{now:'2027-01-19'}),'within 45 days','review 46 days after inspection');
assertError(reviewCase(record=>{record.review_expires_at='2026-12-12';}),'expired','expired approval');
assertError(reviewCase(record=>{record.review_expires_at='2099-12-31';}),'cannot exceed 366 days','excessive expiry');
assertError(reviewCase(record=>{record.reviewers[0].reviewed_at='2026-12-03';}),'cannot predate conditions_checked_at','review predates conditions inspection');
assertError(reviewCase(record=>{record.conditions_checked_at='2026-12-14';}),'cannot be in the future','future conditions inspection');
assertError(reviewCase(record=>{record.approval_scope=scope.replace('fact_type=price_index; ','');record.reviewers[0].scope_tokens=record.reviewers[0].scope_tokens.filter(token=>token!=='fact_type=price_index');},source=>{source.review.approval_scope=scope.replace('fact_type=price_index; ','');}),'missing required token fact_type=price_index','missing index scope');
assertError(reviewCase(()=>{},source=>{source.permissions.store_derived_facts='unknown';}),'permissions.store_derived_facts','unknown permission');
assertError(reviewCase(record=>{record.series[0].series_id='WPU13210121';}),'series must exactly match','wrong series ID');
assertError(reviewCase(record=>{record.series.pop();}),'two exact candidate series','missing series');
assertError(reviewCase(()=>{},source=>{source.geography.country_code='CA';}),'United States national only','wrong geography');
assertError(reviewCase(record=>{record.terms_version_or_date='different terms';}),'terms_version_or_date must exactly match','terms mismatch');
assertError(reviewCase(record=>{record.reviewers[0].scope_tokens=record.reviewers[0].scope_tokens.filter(token=>token!=='commercial_use');}),'scope_tokens must exactly match','review scope mismatch');
assertError(reviewCase(record=>{delete record.reviewers[0].checks.terms_and_reuse;}),'five independent-review checklist','missing checklist field');
assert.equal(reviewCase(()=>{},source=>{source.review.unresolved_questions=['Open question'];}).valid,false,'unresolved source questions block approval');
for(const key of ['fetch_permission','store_raw_content','store_derived_facts','cache_content_or_facts','display_values','redistribution','commercial_use']){
 assert.equal(reviewCase(()=>{},source=>{source.permissions[key]='unknown';}).valid,false,'unknown permission '+key+' blocks approval');
}
for(const token of ['store_derived_facts','display_values','redistribute','commercial_use','fact_type=price_index','fact_type=material_price','country_code=US','series_id=WPU13210120','item_code=210120','series_id=WPU13220161','item_code=220161']){
 const result=reviewCase(record=>{record.approval_scope=record.approval_scope.split('; ').filter(value=>value!==token).join('; ');record.reviewers[0].scope_tokens=record.reviewers[0].scope_tokens.filter(value=>value!==token);},source=>{source.review.approval_scope=source.review.approval_scope.split('; ').filter(value=>value!==token).join('; ');});
 assert.equal(result.valid,false,'missing required approval token '+token+' blocks approval');
}

assertError(reviewCase(record=>{record.terms_version_or_date='BLS terms inspected 2026-12-05';}),'terms_version_or_date must exactly match the source register','terms reference mismatch');
assertError(reviewCase(()=>{},source=>{source.permissions.terms_version_or_date='BLS terms inspected 2026-12-05';}),'terms_version_or_date must exactly match the source register','source-side terms reference divergence');
assertError(reviewCase(record=>{record.conditions_checked_at='not-a-date';}),'conditions_checked_at must be a strict YYYY-MM-DD date','malformed conditions inspection date');
assertError(reviewCase(record=>{record.conditions_checked_at='2026-12-05';}),'must match the inspected date','inspection date differs from terms evidence');
assertError(reviewCase(record=>{record.approval_scope='';}),'approval_scope must be a non-empty','empty approval scope');
assertError(reviewCase(record=>{record.approval_scope+='; display_values';}),'must not contain duplicate scope tokens','duplicate approval scope token');
assertError(reviewCase(record=>{record.approval_scope+='; unapproved_extra';record.reviewers[0].scope_tokens.push('unapproved_extra');},source=>{source.review.approval_scope+='; unapproved_extra';}),'unsupported scope token unapproved_extra','unapproved/malformed scope token');
assertError(reviewCase(record=>{record.reviewers[0].reviewer_id=' Claude ';}),'reviewer_id must be a non-empty','reviewer identity with surrounding whitespace');
assertError(reviewCase(record=>{record.reviewers[0].reviewed_at='2026-02-30';}),'strict YYYY-MM-DD date','impossible reviewer calendar date');
assertError(reviewCase(record=>{record.reviewers[0].reviewed_at='2026-13-01';}),'strict YYYY-MM-DD date','malformed reviewer calendar date');
assertError(reviewCase(record=>{record.review_expires_at=null;}),'strict YYYY-MM-DD date','missing approval expiry');
assertError(reviewCase(record=>{record.review_expires_at='2026-02-30';}),'strict YYYY-MM-DD date','impossible approval expiry');
assertError(reviewCase(record=>{record.review_expires_at='2026-12-08';}),'cannot precede the reviewer decision','expiry before reviewer decision');
assertError(reviewCase(record=>{record.reviewers[0].scope_tokens.push('unexpected_scope');}),'scope_tokens must exactly match','extra reviewer scope token');
assertError(reviewCase(record=>{record.reviewers[0].checks.extra=true;}),'exactly the five independent-review checklist fields','extra checklist key');
assertError(reviewCase(()=>{},source=>{source.review.reviewer='SomeoneElse';}),'must preserve the independent reviewer identity','source register reviewer mismatch');
assertError(reviewCase(()=>{},source=>{source.review.next_review_trigger='';}),'next_review_trigger must remain explicit','missing next-review trigger');
assertError(reviewCase(()=>{},source=>{source.intended_use.store_raw='no';}),'intended_use.store_raw','raw-use declaration changed');
assertError(reviewCase(()=>{},source=>{source.intended_use.store_derived_facts='no';}),'intended_use.store_derived_facts','derived-facts use declaration changed');
assertError(reviewCase(()=>{},source=>{source.intended_use.cache='no';}),'intended_use.cache','cache-use declaration changed');
assertError(reviewCase(()=>{},source=>{source.intended_use.display_values='no';}),'intended_use.display_values','display-use declaration changed');
assertError(reviewCase(()=>{},source=>{source.intended_use.redistribute='no';}),'intended_use.redistribute','redistribution-use declaration changed');
for(const key of ['store_raw','store_derived_facts','cache','display_values','redistribute']){
 assertError(reviewCase(()=>{},source=>{source.intended_use[key]='no';}),'intended_use.'+key,'intended-use '+key+' must remain explicitly approved');
}

console.log('Live Cost independent-review tests passed: implementer/reviewer separation, exact source and series scope, terms inspection, 45-day window, 366-day expiry, checklist, permissions, attribution and fail-closed approval.');
