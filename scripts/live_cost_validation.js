'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = path.resolve(__dirname, '..');
const LEGACY_REFERENCE_PRICES_BLOB = 'fc0bcf0d5f4fb5309a23b371c06ba19ed5547fcb';
const MONETARY_FACT_TYPES = new Set(['material_price','labour_rate','delivery_fee','waste_allowance','tax_or_fee','energy_tariff','service_rate']);
const SOURCE_ACTIONS = {
  fetch: 'fetch_permission',
  store_raw: 'store_raw_content',
  store_derived_facts: 'store_derived_facts',
  cache: 'cache_content_or_facts',
  display_values: 'display_values',
  display_excerpts: 'display_excerpts',
  redistribute: 'redistribution'
};
const PERMISSION_VALUES = new Set(['allowed','denied','unknown','not_applicable']);
const REVIEW_STATES = new Set(['pending','approved','rejected','suspended','expired']);
const FACT_LIFECYCLES = new Set(['proposed','in_review','approved','suspended','expired','rejected','retired']);
const TIERS = new Set(['A','B']);
// P1 launch markets currently map only to these ISO 4217 currencies.
const LAUNCH_CURRENCY_CODES = new Set(['USD','CAD','GBP','EUR']);
const { validateAnchoredIndexContract, selectEligibleMaterialPrices } = require('./live_cost_anchored_index');

function isObject(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function sourceRegisterContentHash(register) {
  if (!isObject(register)) return null;
  const payload = {};
  for (const key of Object.keys(register).sort()) if (key !== 'content_sha256') payload[key] = register[key];
  const canonical = value => Array.isArray(value) ? value.map(canonical) : isObject(value) ? Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])])) : value;
  return crypto.createHash('sha256').update(JSON.stringify(canonical(payload)), 'utf8').digest('hex');
}
function nonEmpty(v) { return typeof v === 'string' && v.trim().length > 0; }
function finiteNonNegative(v) { return typeof v === 'number' && Number.isFinite(v) && v >= 0; }
function dateOnly(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(v + 'T00:00:00.000Z');
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === v;
}
function utcDateTime(v) {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(v) && Number.isFinite(Date.parse(v));
}
function httpsUrl(v) { try { return typeof v === 'string' && new URL(v).protocol === 'https:'; } catch { return false; } }
function keysOnly(obj, required, optional, at, errors) {
  if (!isObject(obj)) { errors.push(at + ' must be an object'); return false; }
  for (const k of required) if (!(k in obj)) errors.push(at + '.' + k + ' is required');
  const allowed = new Set([...required, ...optional]);
  for (const k of Object.keys(obj)) if (!allowed.has(k)) errors.push(at + '.' + k + ' is not allowed; use extensions for additive metadata');
  return true;
}
function stringField(obj, key, at, errors, nullable=false) {
  const v = obj?.[key];
  if (nullable && v === null) return;
  if (!nonEmpty(v)) errors.push(at + '.' + key + ' must be a non-empty string');
}
function enumField(value, allowed, at, errors) { if (!allowed.has(value)) errors.push(at + ' has unsupported value ' + String(value)); }
function dateField(value, at, errors, nullable=false) {
  if (nullable && value === null) return;
  if (!dateOnly(value)) errors.push(at + ' must be a strict YYYY-MM-DD date');
}
function dateTimeField(value, at, errors) { if (!utcDateTime(value)) errors.push(at + ' must be a UTC ISO date-time ending in Z'); }

function validateSourceEntry(source, at='source', errors=[]) {
  const top=['source_id','publisher','title_or_dataset','source_type','acquisition','source_url','terms_url','geography','content_review','update_policy','permissions','intended_use','review','maintenance'];
  if (!keysOnly(source,top,[],at,errors)) return {valid:false,errors};
  for (const k of ['source_id','publisher','title_or_dataset']) stringField(source,k,at,errors);
  if (!['official_statistics','retailer_listing','manufacturer_specification','labour_or_service_dataset','other'].includes(source.source_type)) errors.push(at+'.source_type is invalid');
  enumField(source.acquisition,new Set(['manual','automated']),at+'.acquisition',errors);
  for (const k of ['source_url','terms_url']) if (!httpsUrl(source[k])) errors.push(at+'.'+k+' must be an absolute HTTPS URL');
  const g=source.geography;
  if(keysOnly(g,['country_code','region_or_jurisdiction','geographic_resolution','stated_coverage'],[],at+'.geography',errors)){
    if(!/^[A-Z]{2}$/.test(g.country_code||'')) errors.push(at+'.geography.country_code must be ISO alpha-2 uppercase');
    if(g.region_or_jurisdiction!==null && !nonEmpty(g.region_or_jurisdiction)) errors.push(at+'.geography.region_or_jurisdiction must be null or non-empty');
    enumField(g.geographic_resolution,new Set(['country','state_province','region','utility_area','municipality','postal_area','other']),at+'.geography.geographic_resolution',errors);
    stringField(g,'stated_coverage',at+'.geography',errors);
  }
  const cr=source.content_review;
  if(keysOnly(cr,['inspected_status','inspected_at','inspected_parts','source_publication_or_version_date','evidence_note'],[],at+'.content_review',errors)){
    enumField(cr.inspected_status,new Set(['OPENED-FULL','EXTRACT-ONLY']),at+'.content_review.inspected_status',errors);
    dateField(cr.inspected_at,at+'.content_review.inspected_at',errors);
    if(cr.source_publication_or_version_date!==null) dateField(cr.source_publication_or_version_date,at+'.content_review.source_publication_or_version_date',errors);
    stringField(cr,'inspected_parts',at+'.content_review',errors); stringField(cr,'evidence_note',at+'.content_review',errors);
  }
  const up=source.update_policy;
  if(keysOnly(up,['stated_update_cadence','expected_refresh_days','stale_after_days','late_or_stale_action'],[],at+'.update_policy',errors)){
    stringField(up,'stated_update_cadence',at+'.update_policy',errors);
    for(const k of ['expected_refresh_days','stale_after_days']) if(up[k]!==null && (!Number.isInteger(up[k]) || up[k]<0)) errors.push(at+'.update_policy.'+k+' must be null or a non-negative integer');
    if(up.late_or_stale_action!=='mark_stale_and_block_current_use') errors.push(at+'.update_policy.late_or_stale_action is unsupported');
  }
  const p=source.permissions;
  const permissionKeys=['terms_version_or_date','fetch_permission','store_raw_content','store_derived_facts','cache_content_or_facts','display_values','display_excerpts','attribution_required','attribution_text','redistribution','commercial_use','retention_or_deletion_terms','rate_limits_or_access_conditions','restrictions'];
  if(keysOnly(p,permissionKeys,[],at+'.permissions',errors)){
    stringField(p,'terms_version_or_date',at+'.permissions',errors);
    if(source.acquisition==='automated' && p.fetch_permission!=='allowed') errors.push(at+'.acquisition=automated requires permissions.fetch_permission=allowed');
    for(const k of ['fetch_permission','store_raw_content','store_derived_facts','cache_content_or_facts','display_values','display_excerpts','redistribution','commercial_use']) enumField(p[k],PERMISSION_VALUES,at+'.permissions.'+k,errors);
    enumField(p.attribution_required,new Set(['yes','no','unknown']),at+'.permissions.attribution_required',errors);
    if(p.attribution_text!==null && typeof p.attribution_text!=='string') errors.push(at+'.permissions.attribution_text must be string or null');
    if(p.attribution_required==='yes' && !nonEmpty(p.attribution_text)) errors.push(at+'.permissions.attribution_text is required when attribution is required');
    for(const k of ['retention_or_deletion_terms','rate_limits_or_access_conditions','restrictions']) stringField(p,k,at+'.permissions',errors);
  }
  const use=source.intended_use;
  const useKeys=['fetch','store_raw','store_derived_facts','cache','display_values','display_excerpts','redistribute','justification'];
  if(keysOnly(use,useKeys,[],at+'.intended_use',errors)){
    for(const k of useKeys.slice(0,-1)) enumField(use[k],new Set(['yes','no']),at+'.intended_use.'+k,errors);
    stringField(use,'justification',at+'.intended_use',errors);
    for(const [action,permission] of Object.entries(SOURCE_ACTIONS)) if(use[action]==='yes' && p?.[permission]!=='allowed') errors.push(at+'.intended_use.'+action+' requests use without '+permission+'=allowed');
  }
  const r=source.review;
  if(keysOnly(r,['status','reviewer','reviewed_at','review_expires_at','next_review_trigger','approval_scope','unresolved_questions'],[],at+'.review',errors)){
    enumField(r.status,REVIEW_STATES,at+'.review.status',errors);
    stringField(r,'reviewer',at+'.review',errors); stringField(r,'next_review_trigger',at+'.review',errors); stringField(r,'approval_scope',at+'.review',errors);
    if(r.reviewed_at!==null) dateField(r.reviewed_at,at+'.review.reviewed_at',errors);
    dateField(r.review_expires_at,at+'.review.review_expires_at',errors,true);
    if(dateOnly(r.reviewed_at) && dateOnly(r.review_expires_at) && r.review_expires_at<r.reviewed_at) errors.push(at+'.review.review_expires_at cannot precede reviewed_at');
    if(!Array.isArray(r.unresolved_questions) || r.unresolved_questions.some(x=>!nonEmpty(x))) errors.push(at+'.review.unresolved_questions must be an array of non-empty strings');
    if(r.status==='approved' && (!dateOnly(r.reviewed_at) || !dateOnly(r.review_expires_at) || !Array.isArray(r.unresolved_questions) || r.unresolved_questions.length!==0)) errors.push(at+'.review approved status requires reviewed_at, review_expires_at and zero unresolved questions');
  }
  const m=source.maintenance;
  if(keysOnly(m,['owner','failure_contact_or_process','notes'],[],at+'.maintenance',errors)){
    stringField(m,'owner',at+'.maintenance',errors); stringField(m,'failure_contact_or_process',at+'.maintenance',errors);
    if(m.notes!==null && typeof m.notes!=='string') errors.push(at+'.maintenance.notes must be string or null');
  }
  return {valid:errors.length===0,errors};
}

function validateSourceRegister(register, options={}) {
  const errors=[];
  if(!keysOnly(register,['schema_version','template_status','generated_at','instructions','sources','content_sha256'],['source_entry_template'], 'source_register',errors)) return {valid:false,errors};
  if(typeof register.content_sha256!=='string' || !/^[a-f0-9]{64}$/.test(register.content_sha256)) errors.push('source_register.content_sha256 must be a lowercase SHA-256 hex digest');
  else if(sourceRegisterContentHash(register)!==register.content_sha256) errors.push('source_register.content_sha256 does not match the canonical register content');
  if(!/^\d+\.\d+\.\d+$/.test(register.schema_version||'')) errors.push('source_register.schema_version must be semver-like');
  if(register.template_status!=='EMPTY_TEMPLATE_NOT_APPROVED_SOURCES' && register.template_status!=='POPULATED_REGISTER') errors.push('source_register.template_status is unsupported');
  if(register.generated_at!==null && !utcDateTime(register.generated_at)) errors.push('source_register.generated_at must be null or UTC ISO date-time');
  stringField(register,'instructions','source_register',errors);
  if(!Array.isArray(register.sources)) { errors.push('source_register.sources must be an array'); return {valid:false,errors}; }
  const ids=new Set();
  for(let i=0;i<(Array.isArray(register.sources)?register.sources.length:0);i++){
    const s=register.sources[i]; validateSourceEntry(s,'source_register.sources['+i+']',errors);
    if(s?.source_id){if(ids.has(s.source_id)) errors.push('duplicate source_id: '+s.source_id); ids.add(s.source_id);}
  }
  const template=register.source_entry_template;
  const templateKeys=['source_id','publisher','title_or_dataset','source_type','source_url','terms_url','geography','content_review','update_policy','permissions','intended_use','review','maintenance'];
  if(template!==undefined){
    if(!isObject(template)) errors.push('source_register.source_entry_template must be a placeholder object');
    else for(const k of templateKeys) if(!(k in template)) errors.push('source_register.source_entry_template.'+k+' placeholder is missing');
  }
  if(register.sources.length===0 && register.template_status!=='EMPTY_TEMPLATE_NOT_APPROVED_SOURCES') errors.push('an empty register must retain EMPTY_TEMPLATE_NOT_APPROVED_SOURCES status');
  if(register.sources.length>0 && register.template_status!=='POPULATED_REGISTER') errors.push('a populated register must use POPULATED_REGISTER status');
  if(options.requireEmptyTemplate && register.sources.length!==0) errors.push('the authoring template must keep sources empty');
  return {valid:errors.length===0,errors,sourceIds:ids};
}

function checkFactRecord(record, at, sourceMap, now, errors, knownRecordIds=new Set()) {
  const required=['record_id','fact_type','subject','value','basis','geography','evidence','comparability','licence_ref','quality','lifecycle','auto_eligible','created_at','updated_at'];
  if(!keysOnly(record,required,['supersedes_record_id','extensions'],at,errors)) return null;
  stringField(record,'record_id',at,errors);
  if(!['material_price','price_index','product_specification','labour_rate','delivery_fee','waste_allowance','tax_or_fee','energy_tariff','service_rate','other'].includes(record.fact_type)) errors.push(at+'.fact_type is unsupported');
  if(record.lifecycle && !FACT_LIFECYCLES.has(record.lifecycle)) errors.push(at+'.lifecycle is unsupported');
  if(typeof record.auto_eligible!=='boolean') errors.push(at+'.auto_eligible must be boolean');
  dateTimeField(record.created_at,at+'.created_at',errors); dateTimeField(record.updated_at,at+'.updated_at',errors);
  if(record.created_at && record.updated_at && utcDateTime(record.created_at) && utcDateTime(record.updated_at) && Date.parse(record.updated_at)<Date.parse(record.created_at)) errors.push(at+'.updated_at cannot precede created_at');
  if(record.supersedes_record_id!==undefined){
    if(!nonEmpty(record.supersedes_record_id)) errors.push(at+'.supersedes_record_id must be non-empty');
    if(record.supersedes_record_id===record.record_id) errors.push(at+'.supersedes_record_id cannot reference itself');
    if(!knownRecordIds.has(record.supersedes_record_id)) errors.push(at+'.supersedes_record_id must resolve to a known stable record ID in this snapshot or options.knownRecordIds');
  }
  if(record.extensions!==undefined && !isObject(record.extensions)) errors.push(at+'.extensions must be an object');
  const s=record.subject;
  if(keysOnly(s,['category','description','specification'],['subtype','brand','model'],at+'.subject',errors)){
    stringField(s,'category',at+'.subject',errors); stringField(s,'description',at+'.subject',errors);
    if(!isObject(s.specification)||Object.keys(s.specification).length===0) errors.push(at+'.subject.specification must be a non-empty structured object');
    for(const k of ['subtype','brand','model']) if(s[k]!==undefined && s[k]!==null && !nonEmpty(s[k])) errors.push(at+'.subject.'+k+' must be null or non-empty');
  }
  const v=record.value;
  let unit=null, currency=null, amountOk=false;
  if(isObject(v) && v.kind==='scalar'){
    if(!keysOnly(v,['kind','amount','unit'],['currency'],at+'.value',errors)){}
    if(!finiteNonNegative(v.amount)) errors.push(at+'.value.amount must be a finite non-negative number'); else amountOk=true;
    unit=v.unit; currency=v.currency;
  } else if(isObject(v) && v.kind==='range'){
    if(!keysOnly(v,['kind','low','high','unit'],['currency'],at+'.value',errors)){}
    if(!finiteNonNegative(v.low)) errors.push(at+'.value.low must be finite and non-negative');
    if(!finiteNonNegative(v.high)) errors.push(at+'.value.high must be finite and non-negative');
    if(finiteNonNegative(v.low)&&finiteNonNegative(v.high)&&v.low>v.high) errors.push(at+'.value.low cannot exceed high');
    amountOk=finiteNonNegative(v.low)&&finiteNonNegative(v.high)&&v.low<=v.high;
    unit=v.unit; currency=v.currency;
  } else errors.push(at+'.value must be a scalar or low/high range object; missing is not zero');
  if(!nonEmpty(unit)) errors.push(at+'.value.unit is required');
  if(currency!==undefined && !LAUNCH_CURRENCY_CODES.has(currency)) errors.push(at+'.value.currency must be one of the supported launch ISO 4217 codes (USD, CAD, GBP, EUR)');
  const monetary=MONETARY_FACT_TYPES.has(record.fact_type);
  if(monetary && !currency) errors.push(at+'.value.currency is required for monetary fact types');
  if(!monetary && currency!==undefined) errors.push(at+'.value.currency is not allowed for non-monetary product specifications');
  const b=record.basis;
  if(keysOnly(b,['quantity','unit','pricing_basis','tax_treatment','included_components','excluded_components'],[],at+'.basis',errors)){
    if(typeof b.quantity!=='number'||!Number.isFinite(b.quantity)||b.quantity<=0) errors.push(at+'.basis.quantity must be finite and greater than zero');
    stringField(b,'unit',at+'.basis',errors); stringField(b,'pricing_basis',at+'.basis',errors);
    enumField(b.tax_treatment,new Set(['included','excluded','mixed','not_verified','not_applicable']),at+'.basis.tax_treatment',errors);
    for(const k of ['included_components','excluded_components']) if(!Array.isArray(b[k])||b[k].some(x=>!nonEmpty(x))) errors.push(at+'.basis.'+k+' must be an array of non-empty strings');
  }
  if(unit && b?.unit && unit!==b.unit) errors.push(at+'.value.unit must match basis.unit; no implicit unit conversion is permitted');
  const g=record.geography;
  if(keysOnly(g,['country_code','jurisdiction','geographic_resolution','stated_coverage'],[],at+'.geography',errors)){
    if(!/^[A-Z]{2}$/.test(g.country_code||'')) errors.push(at+'.geography.country_code must be ISO alpha-2 uppercase');
    if(g.jurisdiction!==null&&!nonEmpty(g.jurisdiction)) errors.push(at+'.geography.jurisdiction must be null or non-empty');
    enumField(g.geographic_resolution,new Set(['country','state_province','region','utility_area','municipality','postal_area','other']),at+'.geography.geographic_resolution',errors);
    stringField(g,'stated_coverage',at+'.geography',errors);
  }
  const e=record.evidence;
  if(keysOnly(e,['tier','source_id','source_location','observed_at','retrieved_at','effective_period','method'],[],at+'.evidence',errors)){
    enumField(e.tier,TIERS,at+'.evidence.tier',errors);
    stringField(e,'source_id',at+'.evidence',errors);
    if(!httpsUrl(e.source_location)) errors.push(at+'.evidence.source_location must be an absolute HTTPS URL');
    if(e.observed_at!==null) dateField(e.observed_at,at+'.evidence.observed_at',errors);
    dateTimeField(e.retrieved_at,at+'.evidence.retrieved_at',errors);
    if(e.tier==='A'){
      if(!dateOnly(e.observed_at)) errors.push(at+'.evidence Tier A requires date-only observed_at');
      if(e.effective_period!==null||e.method!==null) errors.push(at+'.evidence Tier A must not contain Tier B effective_period or method');
    }
    if(e.tier==='B'){
      if(e.observed_at!==null) errors.push(at+'.evidence Tier B must not coerce its effective period into observed_at');
      if(!isObject(e.effective_period)||!dateOnly(e.effective_period.from)||!dateOnly(e.effective_period.to)||e.effective_period.from>e.effective_period.to) errors.push(at+'.evidence Tier B requires a valid date-only effective_period');
      if(!isObject(e.method)) errors.push(at+'.evidence Tier B requires a reproducible method');
      else for(const k of ['description','transformation','input_dataset','input_version','method_version']) stringField(e.method,k,at+'.evidence.method',errors);
    }
  }
  const c=record.comparability;
  if(keysOnly(c,['comparable_group_key','dimensions','sale_basis'],[],at+'.comparability',errors)){
    stringField(c,'comparable_group_key',at+'.comparability',errors); stringField(c,'sale_basis',at+'.comparability',errors);
    if(!isObject(c.dimensions)||Object.keys(c.dimensions).length===0) errors.push(at+'.comparability.dimensions must be a non-empty structured object');
  }
  const l=record.licence_ref;
  if(keysOnly(l,['source_id','terms_version_or_date','approval_scope'],[],at+'.licence_ref',errors)){
    stringField(l,'source_id',at+'.licence_ref',errors); stringField(l,'terms_version_or_date',at+'.licence_ref',errors); stringField(l,'approval_scope',at+'.licence_ref',errors);
  }
  const q=record.quality;
  if(keysOnly(q,['confidence_rationale','limitations','review_notes'],[],at+'.quality',errors)){
    stringField(q,'confidence_rationale',at+'.quality',errors); stringField(q,'review_notes',at+'.quality',errors);
    if(!Array.isArray(q.limitations)||q.limitations.some(x=>!nonEmpty(x))) errors.push(at+'.quality.limitations must be an array of non-empty strings');
  }
  const source=sourceMap.get(e?.source_id);
  if(!source) errors.push(at+'.evidence.source_id does not resolve to exactly one source-register entry');
  if(l?.source_id!==e?.source_id) errors.push(at+'.licence_ref.source_id must match evidence.source_id');
  let fresh=false, freshnessReason='unknown';
  if(source && e && record.geography){
    if(source.geography.country_code!==record.geography.country_code) errors.push(at+'.geography.country_code does not match source scope');
    if(source.geography.region_or_jurisdiction!==null && source.geography.region_or_jurisdiction!==record.geography.jurisdiction) errors.push(at+'.geography.jurisdiction does not match source scope');
    if(source.permissions.terms_version_or_date!==l?.terms_version_or_date) errors.push(at+'.licence_ref terms version does not match source register');
    if(source.review.approval_scope!==l?.approval_scope) errors.push(at+'.licence_ref approval_scope does not match the reviewed source scope');
    const date=e.tier==='A'?e.observed_at:e.effective_period?.to;
    const staleDays=source.update_policy?.stale_after_days;
    if(dateOnly(date)&&Number.isInteger(staleDays)){
      const nowDate=new Date(now).toISOString().slice(0,10);
      const age=Math.floor((Date.parse(nowDate+'T00:00:00Z')-Date.parse(date+'T00:00:00Z'))/86400000);
      fresh=age>=0 && age<=staleDays;
      freshnessReason=age<0?'future-dated':fresh?'fresh':'stale';
    } else freshnessReason='unknown-policy-or-date';
  }
  if(record.auto_eligible===true){
    if(record.fact_type==='other') errors.push(at+'.auto_eligible=true is blocked for unclassified fact_type=other');
    if(record.lifecycle!=='approved') errors.push(at+'.auto_eligible=true requires lifecycle=approved');
    const reviewCurrent=!!source && dateOnly(source.review?.review_expires_at) && source.review.review_expires_at>=new Date(now).toISOString().slice(0,10);
    if(!source || source.review.status!=='approved' || !dateOnly(source.review.reviewed_at) || !reviewCurrent || (!Array.isArray(source.review.unresolved_questions) || source.review.unresolved_questions.length!==0)) errors.push(at+'.auto_eligible=true requires an approved, unexpired source review with no unresolved questions');
    if(source?.acquisition==='automated' && source.permissions?.fetch_permission!=='allowed') errors.push(at+'.auto_eligible=true with automated acquisition requires fetch_permission=allowed');
    if(!source || source.permissions.store_derived_facts!=='allowed' || source.permissions.display_values!=='allowed' || source.permissions.redistribution!=='allowed' || source.permissions.commercial_use!=='allowed') errors.push(at+'.auto_eligible=true requires independently allowed storage, value display, redistribution and commercial-use permissions');
    if(!source || source.intended_use.store_derived_facts!=='yes' || source.intended_use.display_values!=='yes' || source.intended_use.redistribute!=='yes') errors.push(at+'.auto_eligible=true requires matching intended-use declarations');
    if(!source || source.permissions.attribution_required==='unknown' || (source.permissions.attribution_required==='yes'&&!nonEmpty(source.permissions.attribution_text))) errors.push(at+'.auto_eligible=true requires resolved attribution');
    if(!source || source.update_policy.stale_after_days===null || !fresh) errors.push(at+'.auto_eligible=true requires computably fresh source-specific evidence ('+freshnessReason+')');
    if(!TIERS.has(e?.tier)) errors.push(at+'.auto_eligible=true requires Tier A or B evidence');
    if(!amountOk) errors.push(at+'.auto_eligible=true requires a valid numeric fact value');
    const scope=source?.review?.approval_scope||'';
    const scopeTokens=new Set(scope.split(';').map(token=>token.trim()).filter(Boolean));
    const requiredScopeTokens=['store_derived_facts','display_values','redistribute','commercial_use','fact_type='+record.fact_type,'country_code='+record.geography?.country_code];
    if(record.geography?.jurisdiction) requiredScopeTokens.push('jurisdiction='+record.geography.jurisdiction);
    for(const token of requiredScopeTokens) if(!scopeTokens.has(token)) errors.push(at+'.auto_eligible=true is outside explicit approval_scope (missing exact token '+token+')');
  }
  return {fresh,freshnessReason,sourceId:e?.source_id};
}

function validateSnapshot(snapshot, sourceRegister, options={}) {
  const errors=[];
  const now=options.now || new Date().toISOString();
  if(!utcDateTime(now)) return {valid:false,errors:['validator now must be a UTC ISO date-time'],freshnessByRecord:{}};
  const sourceResult=validateSourceRegister(sourceRegister);
  errors.push(...sourceResult.errors);
  if(!sourceResult.valid) return {valid:false,errors,freshnessByRecord:{}};
  const sourceMap=new Map((sourceRegister?.sources||[]).map(s=>[s.source_id,s]));
  const required=['schema_version','snapshot_id','generated_at','source_register_version','source_register_sha256','records','coverage_assessments'];
  if(!keysOnly(snapshot,required,[],'snapshot',errors)) return {valid:false,errors,freshnessByRecord:{}};
  if(!/^\d+\.\d+\.\d+$/.test(snapshot.schema_version||'')) errors.push('snapshot.schema_version must be semver-like');
  stringField(snapshot,'snapshot_id','snapshot',errors); stringField(snapshot,'source_register_version','snapshot',errors);
  if(typeof snapshot.source_register_sha256!=='string' || !/^[a-f0-9]{64}$/.test(snapshot.source_register_sha256)) errors.push('snapshot.source_register_sha256 must be a lowercase SHA-256 hex digest');
  else if(snapshot.source_register_sha256!==sourceRegister.content_sha256) errors.push('snapshot.source_register_sha256 does not match the validated source register content hash');
  dateTimeField(snapshot.generated_at,'snapshot.generated_at',errors);
  if(utcDateTime(snapshot.generated_at) && utcDateTime(now) && Date.parse(snapshot.generated_at)>Date.parse(now)) errors.push('snapshot.generated_at cannot be after validator now');
  if(!Array.isArray(snapshot.records)) errors.push('snapshot.records must be an array');
  const allRecordIds=new Set((Array.isArray(snapshot.records)?snapshot.records:[]).map(r=>r?.record_id).filter(nonEmpty));
  for(const id of (options.knownRecordIds||[])) if(nonEmpty(id)) allRecordIds.add(id);
  const seenRecordIds=new Set(), freshnessByRecord={};
  for(let i=0;i<(Array.isArray(snapshot.records)?snapshot.records.length:0);i++){
    const record=snapshot.records[i];
    const result=checkFactRecord(record,'snapshot.records['+i+']',sourceMap,now,errors,allRecordIds);
    const at='snapshot.records['+i+']';
    if(utcDateTime(snapshot.generated_at) && utcDateTime(now)){
      if(utcDateTime(record?.created_at) && Date.parse(record.created_at)>Date.parse(snapshot.generated_at)) errors.push(at+'.created_at cannot be after snapshot.generated_at');
      if(utcDateTime(record?.evidence?.retrieved_at)){
        if(Date.parse(record.evidence.retrieved_at)>Date.parse(snapshot.generated_at)) errors.push(at+'.evidence.retrieved_at cannot be after snapshot.generated_at');
        if(Date.parse(snapshot.generated_at)>Date.parse(now)) errors.push('snapshot.generated_at cannot be after validator now');
        const retrievedDate=record.evidence.retrieved_at.slice(0,10);
        if(record.evidence.tier==='A' && dateOnly(record.evidence.observed_at) && record.evidence.observed_at>retrievedDate) errors.push(at+'.evidence.observed_at cannot be after the retrieval date');
        if(record.evidence.tier==='B' && dateOnly(record.evidence.effective_period?.to) && record.evidence.effective_period.to>retrievedDate) errors.push(at+'.evidence.effective_period.to cannot be after the retrieval date');
      }
    }
    if(record?.record_id){if(seenRecordIds.has(record.record_id)) errors.push('duplicate record_id: '+record.record_id);seenRecordIds.add(record.record_id);}
    if(result){freshnessByRecord[record.record_id]={fresh:result.fresh,reason:result.freshnessReason};}
    if(record?.auto_eligible!==true || record?.lifecycle!=='approved') errors.push('snapshot.records['+i+'] must be an approved auto_eligible shared fact; visitor Tier D values do not belong in snapshots');
  }
  if(!Array.isArray(snapshot.coverage_assessments)) errors.push('snapshot.coverage_assessments must be an array');
  const coverageIds=new Set();
  const coverageAssessmentKeys=new Set();
  for(let i=0;i<(Array.isArray(snapshot.coverage_assessments)?snapshot.coverage_assessments.length:0);i++){
    const c=snapshot.coverage_assessments[i], at='snapshot.coverage_assessments['+i+']';
    const req=['coverage_id','state','geography','fact_type','evidence_tier','as_of','record_ids','freshness_result','comparability_result','licence_result','missing_dimensions_or_components','reason'];
    if(!keysOnly(c,req,[],at,errors)) continue;
    stringField(c,'coverage_id',at,errors); if(coverageIds.has(c.coverage_id)) errors.push(at+'.coverage_id must be unique'); coverageIds.add(c.coverage_id);
    const cg=c.geography;
    if(keysOnly(cg,['country_code','jurisdiction','geographic_resolution'],[],at+'.geography',errors)){
      if(!/^[A-Z]{2}$/.test(cg.country_code||'')) errors.push(at+'.geography.country_code must be ISO alpha-2 uppercase');
      if(cg.jurisdiction!==null&&!nonEmpty(cg.jurisdiction)) errors.push(at+'.geography.jurisdiction must be null or non-empty');
      enumField(cg.geographic_resolution,new Set(['country','state_province','region','utility_area','municipality','postal_area','other']),at+'.geography.geographic_resolution',errors);
    }
    const assessmentKey=JSON.stringify([cg?.country_code,cg?.jurisdiction,cg?.geographic_resolution,c.fact_type,c.evidence_tier]);
    if(coverageAssessmentKeys.has(assessmentKey)) errors.push(at+'.geography/fact_type/evidence_tier duplicates an existing coverage assessment');
    else coverageAssessmentKeys.add(assessmentKey);
    enumField(c.state,new Set(['strong','limited','none']),at+'.state',errors); enumField(c.evidence_tier,TIERS,at+'.evidence_tier',errors);
    dateField(c.as_of,at+'.as_of',errors); stringField(c,'fact_type',at,errors); stringField(c,'reason',at,errors);
    enumField(c.freshness_result,new Set(['pass','limited','fail','unknown']),at+'.freshness_result',errors);
    enumField(c.comparability_result,new Set(['pass','limited','fail','unknown']),at+'.comparability_result',errors);
    enumField(c.licence_result,new Set(['pass','limited','fail','unknown']),at+'.licence_result',errors);
    if(!Array.isArray(c.record_ids)||c.record_ids.some(x=>!nonEmpty(x))) errors.push(at+'.record_ids must be an array of record IDs');
    else {
      if(new Set(c.record_ids).size!==c.record_ids.length) errors.push(at+'.record_ids must not contain duplicates');
      for(const id of c.record_ids){
        if(!seenRecordIds.has(id)) errors.push(at+'.record_ids references unknown record '+id);
        const matching=(snapshot.records||[]).find(r=>r?.record_id===id);
        if(matching && (matching.fact_type!==c.fact_type || matching.evidence?.tier!==c.evidence_tier || matching.geography?.country_code!==cg?.country_code)) errors.push(at+'.record_ids must match the assessment fact type, evidence tier and geography');
        if(matching && (matching.geography?.jurisdiction!==cg?.jurisdiction || matching.geography?.geographic_resolution!==cg?.geographic_resolution)) errors.push(at+'.record_ids cannot support a more specific or different jurisdiction/geographic_resolution than the cited record');
      }
    }
    const cited=(Array.isArray(c.record_ids)?c.record_ids:[]).map(id=>(snapshot.records||[]).find(r=>r?.record_id===id)).filter(Boolean);
    if(['strong','limited'].includes(c.state) && cited.length===0) errors.push(at+'.state='+c.state+' requires at least one cited record');
    if(dateOnly(c.as_of)){
      const nowDate=now.slice(0,10);
      if(c.as_of>nowDate) errors.push(at+'.as_of cannot be in the future');
      const evidenceDates=cited.map(r=>r.evidence?.tier==='A'?r.evidence?.observed_at:r.evidence?.effective_period?.to).filter(dateOnly);
      if(evidenceDates.length && c.as_of<evidenceDates.sort().at(-1)) errors.push(at+'.as_of cannot predate the newest cited evidence');
    }
    if(cited.length){
      const allFresh=c.record_ids.every(id=>freshnessByRecord[id]?.fresh===true);
      const expectedFreshness=allFresh?'pass':'fail';
      if(c.freshness_result!==expectedFreshness) errors.push(at+'.freshness_result must be derived from cited-record freshness ('+expectedFreshness+')');
      const first=cited[0]?.comparability;
      const comparable=cited.every(r=>r?.comparability?.comparable_group_key===first?.comparable_group_key && r?.comparability?.sale_basis===first?.sale_basis && JSON.stringify(r?.comparability?.dimensions)===JSON.stringify(first?.dimensions));
      const expectedComparability=comparable?'pass':'fail';
      if(c.comparability_result!==expectedComparability) errors.push(at+'.comparability_result must be derived from cited-record comparability ('+expectedComparability+')');
      const licensed=cited.every(r=>{
        const s=sourceMap.get(r?.evidence?.source_id);
        return !!s && s.review?.status==='approved' && dateOnly(s.review?.reviewed_at) && dateOnly(s.review?.review_expires_at) && s.review.review_expires_at>=new Date(now).toISOString().slice(0,10) && Array.isArray(s.review?.unresolved_questions) && s.review.unresolved_questions.length===0 && s.permissions?.store_derived_facts==='allowed' && s.permissions?.display_values==='allowed' && s.permissions?.redistribution==='allowed' && s.permissions?.commercial_use==='allowed' && s.intended_use?.store_derived_facts==='yes' && s.intended_use?.display_values==='yes' && s.intended_use?.redistribute==='yes' && s.permissions?.attribution_required!=='unknown' && (s.permissions?.attribution_required!=='yes' || nonEmpty(s.permissions?.attribution_text));
      });
      const expectedLicence=licensed?'pass':'fail';
      if(c.licence_result!==expectedLicence) errors.push(at+'.licence_result must agree with cited-record source permission/review gates ('+expectedLicence+')');
    }
    if(!Array.isArray(c.missing_dimensions_or_components)||c.missing_dimensions_or_components.some(x=>!nonEmpty(x))) errors.push(at+'.missing_dimensions_or_components must be an array of non-empty strings');
    if(c.state==='none' && c.record_ids?.length) errors.push(at+'.state=none cannot cite eligible records');
    if(c.state==='strong' && (c.freshness_result!=='pass'||c.comparability_result!=='pass'||c.licence_result!=='pass')) errors.push(at+'.state=strong requires freshness, comparability and licence pass');
  }
  errors.push(...validateAnchoredIndexContract(snapshot,sourceRegister,options).errors);
  return {valid:errors.length===0,errors,freshnessByRecord};
}

function gitBlobSha(buffer) {
  const header=Buffer.from('blob '+buffer.length+'\0');
  return crypto.createHash('sha1').update(Buffer.concat([header,buffer])).digest('hex');
}
function validateLegacyReferencePrices(filePath=path.join(ROOT,'data/reference_prices.json')) {
  const errors=[];
  const bytes=fs.readFileSync(filePath);
  const actualBlob=gitBlobSha(bytes);
  if(actualBlob!==LEGACY_REFERENCE_PRICES_BLOB) errors.push('legacy reference_prices.json byte identity changed: expected Git blob '+LEGACY_REFERENCE_PRICES_BLOB+', got '+actualBlob);
  let rows;
  try { rows=JSON.parse(bytes.toString('utf8')); } catch(e) { return {valid:false,errors:['legacy reference_prices.json is not valid JSON: '+e.message],blobSha:actualBlob}; }
  if(!Array.isArray(rows)||rows.length!==197) errors.push('legacy catalogue must remain exactly 197 records in this P1-A slice');
  const counts={eligible:0,ineligible:0,categories:{}};
  for(let i=0;i<(Array.isArray(rows)?rows.length:0);i++){
    const r=rows[i], at='legacy['+i+']';
    for(const k of ['id','audience','category','item','unit','currency','low','high','kind','reviewStatus','autoEligible','source']) if(!(k in r)) errors.push(at+'.'+k+' is required');
    if(!nonEmpty(r.id)||!nonEmpty(r.audience)||!nonEmpty(r.category)||!nonEmpty(r.unit)||!nonEmpty(r.currency)) errors.push(at+' has blank identity/unit fields');
    if(!['US','UK','Canada','Germany','France','Spain','Italy','Netherlands'].includes(r.audience)) errors.push(at+'.audience is outside the audited legacy market set');
    if(!['electricity','flooring','paint','wallpaper'].includes(r.category)) errors.push(at+'.category is outside the audited legacy category set');
    if(!['government-benchmark','retailer-listing','editorial-range'].includes(r.kind)) errors.push(at+'.kind is outside the audited legacy kind set');
    if(!['USD','CAD','GBP','EUR'].includes(r.currency)) errors.push(at+'.currency is outside the audited legacy currency set');
    if(!['kWh','sq ft','m²','L','gallon','roll','sq ft covered'].includes(r.unit)) errors.push(at+'.unit is outside the audited legacy unit set');
    if(r.subtype!==undefined && r.subtype!==null && !['laminate','lvp-spc','engineered-hardwood','solid-hardwood','porcelain-tile','ceramic-tile','broadloom-carpet','sheet-vinyl','carpet-tile'].includes(r.subtype)) errors.push(at+'.subtype is outside the audited legacy subtype set');
    if(!finiteNonNegative(r.low)||!finiteNonNegative(r.high)||r.low>r.high) errors.push(at+' has invalid low/high numeric values');
    if(r.reviewStatus!=='researched') errors.push(at+'.reviewStatus changed; researched must never be interpreted as approved');
    if(typeof r.autoEligible!=='boolean') errors.push(at+'.autoEligible must remain boolean');
    if(r.autoEligible) counts.eligible++; else counts.ineligible++;
    counts.categories[r.category]=(counts.categories[r.category]||0)+1;
    if(r.autoEligible===false&&!nonEmpty(r.autoEligibleReason)) errors.push(at+' ineligible record requires autoEligibleReason');
    if((r.displayOnly===true||nonEmpty(r.quarantineReason))&&r.autoEligible===true) errors.push(at+' display-only/quarantined record cannot be eligible');
    if(['paint','wallpaper'].includes(r.category)&&r.autoEligible===true) errors.push(at+' paint/wallpaper eligibility cannot be expanded in P1-A');
    const s=r.source;
    if(!isObject(s)) errors.push(at+'.source must be an object');
    else {
      for(const k of ['id','name','publisher','url','geography','geographyResolution','observedAt','retrievedAt']) if(!(k in s)) errors.push(at+'.source.'+k+' is required');
      if(!httpsUrl(s.url)) errors.push(at+'.source.url must remain HTTPS');
      if(!['state','regional','provincial','territorial','community','national'].includes(s.geographyResolution)) errors.push(at+'.source.geographyResolution is outside the audited legacy enum');
      if(!nonEmpty(s.geography)) errors.push(at+'.source.geography must remain non-empty');
      if(!dateOnly(s.observedAt)||!dateOnly(s.retrievedAt)) errors.push(at+'.source dates must remain date-only YYYY-MM-DD');
      if(dateOnly(s.observedAt)&&dateOnly(s.retrievedAt)&&s.observedAt>s.retrievedAt) errors.push(at+'.source.observedAt cannot be after retrievedAt');
    }
    if(r.productOrSku!==undefined&&!nonEmpty(r.productOrSku)) errors.push(at+'.productOrSku must remain a non-empty string when present');
    if(r.displayOnly!==undefined&&typeof r.displayOnly!=='boolean') errors.push(at+'.displayOnly must remain boolean');
    if(r.quarantineReason!==undefined&&!nonEmpty(r.quarantineReason)) errors.push(at+'.quarantineReason must remain a non-empty string');
    if(r.sample!==undefined){
      if(!isObject(r.sample)) errors.push(at+'.sample must remain an object');
      else {
        const sampleKeys=['count','description','method','representative','statistic'];
        if(Object.keys(r.sample).length!==sampleKeys.length || sampleKeys.some(k=>!(k in r.sample))) errors.push(at+'.sample must retain exactly count, description, method, representative and statistic');
        if(!Number.isInteger(r.sample.count)||r.sample.count<=0) errors.push(at+'.sample.count must remain a positive integer');
        for(const k of ['description','method','statistic']) if(!nonEmpty(r.sample[k])) errors.push(at+'.sample.'+k+' must remain a non-empty string');
        if(typeof r.sample.representative!=='boolean') errors.push(at+'.sample.representative must remain boolean');
      }
    }
  }
  if(counts.eligible!==96||counts.ineligible!==101) errors.push('legacy eligibility baseline changed: expected 96 true / 101 false');
  if(counts.categories.electricity!==72||counts.categories.flooring!==103||counts.categories.paint!==10||counts.categories.wallpaper!==12) errors.push('legacy category counts changed');
  return {valid:errors.length===0,errors,blobSha:actualBlob,recordCount:rows.length,eligible:counts.eligible,ineligible:counts.ineligible,categories:counts.categories};
}

function loadJson(relativePath) { return JSON.parse(fs.readFileSync(path.join(ROOT,relativePath),'utf8')); }
module.exports={validateSourceEntry,validateSourceRegister,validateSnapshot,validateLegacyReferencePrices,loadJson,sourceRegisterContentHash,selectEligibleMaterialPrices,LEGACY_REFERENCE_PRICES_BLOB};
