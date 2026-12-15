'use strict';
function isObject(v){return v!==null&&typeof v==='object'&&!Array.isArray(v);}
function nonEmpty(v){return typeof v==='string'&&v.trim().length>0;}
function dateOnly(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+'T00:00:00.000Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v;}
function monthParts(period){if(typeof period!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(period))return null;const [y,m]=period.split('-').map(Number);return y<1000?null:{year:y,month:m};}
function monthStart(period){return monthParts(period)?period+'-01':null;}
function monthEnd(period){const p=monthParts(period);return p?new Date(Date.UTC(p.year,p.month,0)).toISOString().slice(0,10):null;}
function canonical(v){return Array.isArray(v)?v.map(canonical):isObject(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;}
function same(a,b){return JSON.stringify(canonical(a))===JSON.stringify(canonical(b));}
function numericMatch(stored,expected){if(!Number.isFinite(stored)||!Number.isFinite(expected))return false;if(expected===0)return stored===0;return Math.abs(stored-expected)<=4*Number.EPSILON*Math.max(Math.abs(stored),Math.abs(expected));}
function valueEndpoints(v){if(v?.kind==='scalar')return [v.amount];if(v?.kind==='range')return [v.low,v.high];return null;}
function sourceIsApprovedFor(source,factType,geography){if(!source)return false;const tokens=new Set(String(source.review?.approval_scope||'').split(';').map(x=>x.trim()).filter(Boolean));return tokens.has('fact_type='+factType)&&tokens.has('country_code='+geography?.country_code)&&(!geography?.jurisdiction||tokens.has('jurisdiction='+geography.jurisdiction));}
function sourcePermitsRequiredUse(source,now){const today=typeof now==='string'?now.slice(0,10):'';return !!source&&source.review?.status==='approved'&&dateOnly(source.review?.reviewed_at)&&dateOnly(source.review?.review_expires_at)&&source.review.review_expires_at>=today&&Array.isArray(source.review?.unresolved_questions)&&source.review.unresolved_questions.length===0&&source.permissions?.store_raw_content==='allowed'&&source.permissions?.store_derived_facts==='allowed'&&source.permissions?.cache_content_or_facts==='allowed'&&source.permissions?.display_values==='allowed'&&source.permissions?.redistribution==='allowed'&&source.permissions?.commercial_use==='allowed'&&source.intended_use?.store_raw==='yes'&&source.intended_use?.store_derived_facts==='yes'&&source.intended_use?.cache==='yes'&&source.intended_use?.display_values==='yes'&&source.intended_use?.redistribute==='yes'&&source.permissions?.attribution_required!=='unknown'&&(source.permissions?.attribution_required!=='yes'||nonEmpty(source.permissions?.attribution_text));}
function isFresh(record,source,now){const date=record?.evidence?.tier==='A'?record.evidence.observed_at:record?.evidence?.effective_period?.to;const stale=source?.update_policy?.stale_after_days;if(!dateOnly(date)||!Number.isInteger(stale)||!Number.isFinite(Date.parse(now)))return false;const age=Math.floor((Date.parse(now.slice(0,10)+'T00:00:00Z')-Date.parse(date+'T00:00:00Z'))/86400000);return age>=0&&age<=stale;}

function validateAnchoredIndexContract(snapshot,sourceRegister,options={}){
 const errors=[],records=Array.isArray(snapshot?.records)?snapshot.records:[];
 const coverageAssessments=Array.isArray(snapshot?.coverage_assessments)?snapshot.coverage_assessments:[];
 const byId=new Map(records.filter(r=>nonEmpty(r?.record_id)).map(r=>[r.record_id,r]));
 const sources=new Map((sourceRegister?.sources||[]).map(s=>[s.source_id,s]));
 if(options.knownRecordIds!==undefined&&(!Array.isArray(options.knownRecordIds)||options.knownRecordIds.some(id=>!nonEmpty(id))))errors.push('options.knownRecordIds must be an array of non-empty stable record IDs');
 const knownIds=new Set([...byId.keys(),...(Array.isArray(options.knownRecordIds)?options.knownRecordIds:[])]);
 const now=options.now||new Date().toISOString(),referenced=new Set(),referencedRoles=new Map(),tupleOwners=new Map();
 const indexRecords=records.filter(r=>r?.fact_type==='price_index');
 for(const r of indexRecords){
  const at='price_index '+String(r.record_id||'(missing id)'),spec=r.subject?.specification||{};
  if(r.evidence?.tier!=='A')errors.push(at+' must be Tier A');
  if(r.subject?.category!=='price_index')errors.push(at+' subject.category must equal price_index');
  for(const k of ['series_id','series_frequency','index_definition','base_period','reference_period','seasonal_adjustment','observation_status','release_date','price_stage','product_family'])if(!nonEmpty(spec[k]))errors.push(at+'.subject.specification.'+k+' is required');
  if(spec.series_frequency!=='monthly')errors.push(at+' must declare series_frequency=monthly');
  if(!monthParts(spec.reference_period))errors.push(at+' reference_period must use YYYY-MM');
  if(!dateOnly(spec.release_date))errors.push(at+' release_date must be a strict YYYY-MM-DD date');
  if(!['final','revised'].includes(spec.observation_status))errors.push(at+' observation_status must be final or revised');
  if(spec.observation_status==='revised'&&!nonEmpty(r.supersedes_record_id))errors.push(at+' revised observations must identify the superseded record through supersedes_record_id');
  if(r.value?.kind!=='scalar'||!Number.isFinite(r.value?.amount)||r.value.amount<=0)errors.push(at+' requires a positive finite scalar index level');
  if(r.value?.unit!=='index_points'||r.basis?.unit!=='index_points'||r.value?.currency!==undefined)errors.push(at+' must use index_points and must not carry a currency');
  if(r.basis?.quantity!==1||r.basis?.tax_treatment!=='not_applicable'||r.comparability?.sale_basis!=='index_level')errors.push(at+' requires quantity=1, tax_treatment=not_applicable and sale_basis=index_level');
  if(!nonEmpty(r.basis?.pricing_basis)||!/index/i.test(r.basis.pricing_basis))errors.push(at+' basis.pricing_basis must explicitly identify a published index-point level, not a currency price');
  for(const key of ['reference_period','release_date','observation_status'])if(Object.prototype.hasOwnProperty.call(r.comparability?.dimensions||{},key))errors.push(at+' comparability.dimensions must not contain '+key+'; keep period and release metadata in subject.specification');
  if(r.comparability?.dimensions?.product_family!==spec.product_family||r.comparability?.dimensions?.price_stage!==spec.price_stage)errors.push(at+' comparability.dimensions must expose matching product_family and price_stage');
  if(dateOnly(r.evidence?.observed_at)&&monthParts(spec.reference_period)){
   if(r.evidence.observed_at!==monthEnd(spec.reference_period))errors.push(at+' observed_at must equal the final day of reference_period');
   if(dateOnly(spec.release_date)&&spec.release_date<r.evidence.observed_at)errors.push(at+' release_date cannot precede observed_at');
   const retrieved=r.evidence?.retrieved_at;
   if(dateOnly(spec.release_date)&&typeof retrieved==='string'&&/^\d{4}-\d{2}-\d{2}T/.test(retrieved)&&spec.release_date>retrieved.slice(0,10))errors.push(at+' release_date cannot be after retrieved_at');
  }
  const key=JSON.stringify([r.evidence?.source_id,spec.series_id,spec.reference_period]);
  if(tupleOwners.has(key))errors.push(at+' duplicates active (source_id, series_id, reference_period) with '+tupleOwners.get(key));else tupleOwners.set(key,r.record_id);
  if(r.supersedes_record_id&&!knownIds.has(r.supersedes_record_id))errors.push(at+' supersedes_record_id must resolve through options.knownRecordIds or another known stable ID');
  if(r.supersedes_record_id&&byId.has(r.supersedes_record_id))errors.push(at+' superseded prior observation must be omitted from this snapshot and supplied through options.knownRecordIds');
 }
 for(const r of records){
  if(r?.evidence?.tier==='B'&&r.auto_eligible===true){
   const m=r.evidence?.method;
   if(m?.transformation!=='anchored_index_ratio')errors.push('Tier B auto-eligible record '+String(r.record_id)+' has missing or unsupported method.transformation');
   if(m?.method_version!=='anchored-index-ratio/v1')errors.push('Tier B auto-eligible record '+String(r.record_id)+' has unsupported method_version');
   if(!Array.isArray(m?.inputs))errors.push('Tier B auto-eligible record '+String(r.record_id)+' requires exact three-role method.inputs');
  }
 }
 const derived=records.filter(r=>r?.evidence?.tier==='B'&&r?.evidence?.method?.transformation==='anchored_index_ratio');
 for(const output of derived){
  const at='derived record '+String(output.record_id||'(missing id)'),inputs=output.evidence?.method?.inputs;
  if(!Array.isArray(inputs)||inputs.length!==3){errors.push(at+' must contain exactly three input references');continue;}
  const roles=['anchor_price','anchor_period_index','current_period_index'],inputMap=new Map();
  for(let i=0;i<inputs.length;i++){
   const item=inputs[i];
   if(!isObject(item)||Object.keys(item).length!==2||!roles.includes(item.role)||!nonEmpty(item.record_id)){errors.push(at+'.method.inputs['+i+'] must contain only a valid role and record_id');continue;}
   if(inputMap.has(item.role))errors.push(at+' contains duplicate input role '+item.role);
   inputMap.set(item.role,item.record_id);
   const previousRole=referencedRoles.get(item.record_id);
   if(previousRole&&(previousRole!==item.role||item.role==='anchor_price'))errors.push(at+' reuses an input record already referenced by another derived output: '+item.record_id);
   else if(!previousRole)referencedRoles.set(item.record_id,item.role);
   referenced.add(item.record_id);
  }
  if(roles.some(role=>!inputMap.has(role)))errors.push(at+' is missing one or more exact input roles');
  const ids=roles.map(role=>inputMap.get(role));
  if(ids.some(id=>!id)||new Set(ids).size!==3){errors.push(at+' input record IDs must be three distinct non-empty IDs');continue;}
  if(ids.some(id=>!byId.has(id))){errors.push(at+' has an unresolved input record ID inside the same snapshot');continue;}
  const [anchor,i0,it]=ids.map(id=>byId.get(id));
  if(output.fact_type!=='material_price')errors.push(at+' derived output must be fact_type=material_price');
  if(output.evidence?.method?.method_version!=='anchored-index-ratio/v1')errors.push(at+' method_version must equal anchored-index-ratio/v1');
  if(output.extensions?.snapshot_role!=='derived_output')errors.push(at+' must be explicitly marked extensions.snapshot_role=derived_output');
  if(anchor.evidence?.tier!=='A'||anchor.fact_type!=='material_price')errors.push(at+' anchor_price must be a Tier A material_price record');
  if(output.evidence?.source_id!==anchor.evidence?.source_id)errors.push(at+' primary evidence.source_id must match the anchor source');
  if(!same(output.licence_ref,anchor.licence_ref))errors.push(at+' licence_ref must exactly match the anchor source, terms version and approval scope');
  if(i0.evidence?.tier!=='A'||i0.fact_type!=='price_index'||it.evidence?.tier!=='A'||it.fact_type!=='price_index')errors.push(at+' both index inputs must be Tier A price_index records');
  for(const [role,record] of [['anchor_price',anchor],['anchor_period_index',i0],['current_period_index',it]]){
   if(record?.extensions?.snapshot_role!=='input_only')errors.push(at+' '+role+' is referenced as input but must be marked extensions.snapshot_role=input_only');
   if(record?.extensions?.snapshot_role==='derived_output')errors.push(at+' '+role+' is referenced as input but is marked derived_output');
   if(record?.evidence?.tier==='B')errors.push(at+' Tier B records cannot be chained as inputs');
   const source=sources.get(record?.evidence?.source_id);
   if(!sourcePermitsRequiredUse(source,now))errors.push(at+' '+role+' source must independently permit raw/derived storage, cache, display, redistribution and commercial use under a current review');
   if(!sourceIsApprovedFor(source,record?.fact_type,anchor.geography))errors.push(at+' '+role+' source approval scope must cover its raw fact type and exact geography');
   if(record?.fact_type==='price_index'&&!sourceIsApprovedFor(source,'material_price',anchor.geography))errors.push(at+' index source approval scope must also cover derived fact_type=material_price in the exact geography');
  }
  if(anchor.evidence?.tier!=='A'||i0.evidence?.tier!=='A'||it.evidence?.tier!=='A')continue;
  const as=anchor.subject?.specification||{},s0=i0.subject?.specification||{},st=it.subject?.specification||{};
  if(as.price_observation_period!=='single_date')errors.push(at+' anchor price must declare subject.specification.price_observation_period=single_date; monthly or annual averages require a separate reviewed contract');
  for(const k of ['product_family','price_stage'])if(!nonEmpty(as[k])||as[k]!==s0[k]||as[k]!==st[k])errors.push(at+' '+k+' must match exactly across anchor and both index inputs');
  const sameGeo=(a,b)=>a?.country_code===b?.country_code&&a?.jurisdiction===b?.jurisdiction&&a?.geographic_resolution===b?.geographic_resolution;
  if(!sameGeo(anchor.geography,i0.geography)||!sameGeo(anchor.geography,it.geography))errors.push(at+' all three inputs must have identical country, jurisdiction and geographic resolution');
  for(const k of ['series_id','base_period','seasonal_adjustment','index_definition','product_family','price_stage'])if(!nonEmpty(s0[k])||s0[k]!==st[k])errors.push(at+' index inputs must match exactly on '+k);
  if(i0.evidence?.source_id!==it.evidence?.source_id)errors.push(at+' index inputs must come from the same publisher/source entry');
  if(i0.comparability?.comparable_group_key!==it.comparability?.comparable_group_key||i0.comparability?.sale_basis!==it.comparability?.sale_basis||!same(i0.comparability?.dimensions,it.comparability?.dimensions))errors.push(at+' index inputs must have identical comparability group, sale_basis and dimensions');
  if(!monthParts(s0.reference_period)||!monthParts(st.reference_period))errors.push(at+' requires valid monthly reference periods on both index inputs');
  if(monthParts(s0.reference_period)&&monthParts(st.reference_period)){
   if(s0.reference_period!==anchor.evidence?.observed_at?.slice(0,7))errors.push(at+' anchor-period index reference_period must exactly match the anchor observed_at month');
   if(st.reference_period<=s0.reference_period)errors.push(at+' current index period must be later than anchor-period index');
   const end=monthEnd(st.reference_period),generated=snapshot?.generated_at;
   if(!dateOnly(end)||typeof generated!=='string'||!dateOnly(generated.slice(0,10))||end>generated.slice(0,10))errors.push(at+' current index month must have ended by snapshot.generated_at (UTC date comparison)');
   if(!same(output.evidence?.effective_period,{from:monthStart(st.reference_period),to:monthEnd(st.reference_period)}))errors.push(at+' Tier B effective_period must exactly equal the current index month');
  }
  const outputAssessments=coverageAssessments.filter(c=>Array.isArray(c?.record_ids)&&c.record_ids.includes(output.record_id)&&c.fact_type==='material_price'&&c.evidence_tier==='B'&&sameGeo(c.geography,output.geography));
  if(outputAssessments.length!==1)errors.push(at+' requires exactly one matching Tier B material_price coverage assessment');
  const allInputFresh=[anchor,i0,it].every(r=>isFresh(r,sources.get(r.evidence?.source_id),now));
  const allInputLicensed=[anchor,i0,it].every(r=>{const s=sources.get(r.evidence?.source_id);return sourcePermitsRequiredUse(s,now)&&sourceIsApprovedFor(s,r.fact_type,anchor.geography)&&(r.fact_type!=='price_index'||sourceIsApprovedFor(s,'material_price',anchor.geography));});
  if(output.auto_eligible===true&&!allInputFresh)errors.push(at+' must not be auto_eligible because at least one of its three inputs is stale or future-dated');
  if(output.auto_eligible===true&&!allInputLicensed)errors.push(at+' must not be auto_eligible because at least one of its three inputs lacks current independent permission, attribution or market approval');
  for(const c of coverageAssessments)if(c?.fact_type==='price_index'&&Array.isArray(c.record_ids)&&c.record_ids.length!==1)errors.push('price_index coverage assessment '+c.coverage_id+' must remain period-specific and cite exactly one index observation');
  const derivedAssessments=coverageAssessments.filter(c=>Array.isArray(c?.record_ids)&&c.record_ids.includes(output.record_id));
  if(derivedAssessments.length===0)errors.push(at+' requires a dedicated coverage_assessment before it can be included in a snapshot');
  for(const c of derivedAssessments){
   if(c.freshness_result!==(allInputFresh?'pass':'fail'))errors.push('coverage assessment '+c.coverage_id+' must include freshness of all three derived inputs');
   if(c.licence_result!==(allInputLicensed?'pass':'fail'))errors.push('coverage assessment '+c.coverage_id+' must include licence/approval checks for all three derived inputs');
   if(c.state==='strong'&&(!allInputFresh||!allInputLicensed))errors.push('coverage assessment '+c.coverage_id+' cannot be strong when any derived input is stale or unlicensed');
  }
  const av=anchor.value,ov=output.value,iv0=i0.value?.amount,ivt=it.value?.amount;
  if(!['scalar','range'].includes(av?.kind)||ov?.kind!==av?.kind)errors.push(at+' output must preserve the anchor scalar/range shape');
  if(!Number.isFinite(iv0)||iv0<=0||!Number.isFinite(ivt)||ivt<=0)errors.push(at+' index levels must be positive finite values');
  else {
   const ratio=ivt/iv0;
   if(!Number.isFinite(ratio)||ratio<=0)errors.push(at+' index ratio It / I0 must remain finite and strictly positive');
   else if(['scalar','range'].includes(av?.kind)&&ov?.kind===av.kind){
    const anchorValues=valueEndpoints(av),expected=anchorValues?.map(v=>v*ratio),actual=valueEndpoints(ov);
    if(expected?.some((v,n)=>anchorValues[n]>0&&v===0))errors.push(at+' positive anchor price underflowed to zero during index adjustment');
    if(!expected||!actual||expected.length!==actual.length||expected.some((v,n)=>!numericMatch(actual[n],v)))errors.push(at+' stored output does not equal canonical unrounded P0 × (It / I0) within four-ULP tolerance');
   }
  }
  if(ov?.unit!==av?.unit||ov?.currency!==av?.currency)errors.push(at+' output currency and unit must exactly match the anchor');
  for(const key of ['basis','geography','subject','comparability'])if(!same(output[key],anchor[key]))errors.push(at+' output '+key+' must exactly preserve the anchor');
 }
 for(const r of records){
  const role=r?.extensions?.snapshot_role;
  if(role!==undefined&&!['input_only','derived_output'].includes(role))errors.push('record '+String(r.record_id)+' has unsupported extensions.snapshot_role');
  if(role==='derived_output'&&!(r.evidence?.tier==='B'&&r.evidence?.method?.transformation==='anchored_index_ratio'))errors.push('record '+String(r.record_id)+' may be marked derived_output only when it is an anchored-index Tier B output');
  if(role==='derived_output'&&referenced.has(r.record_id))errors.push('record '+String(r.record_id)+' cannot be both derived_output and a referenced input');
 }
 return {valid:errors.length===0,errors,referencedInputIds:referenced};
}
function hasValidAnchoredInputs(record,byId){
 const inputs=record?.evidence?.method?.inputs,roles=['anchor_price','anchor_period_index','current_period_index'];
 if(!Array.isArray(inputs)||inputs.length!==3||inputs.some(x=>!isObject(x)||Object.keys(x).length!==2||!roles.includes(x.role)||!nonEmpty(x.record_id)))return false;
 const map=new Map(inputs.map(x=>[x.role,x.record_id])),ids=roles.map(role=>map.get(role));
 if(ids.some(id=>!id)||new Set(ids).size!==3)return false;
 const [anchor,i0,it]=ids.map(id=>byId.get(id));
 return !!anchor&&anchor.fact_type==='material_price'&&anchor.evidence?.tier==='A'&&anchor.extensions?.snapshot_role==='input_only'&&!!i0&&i0.fact_type==='price_index'&&i0.evidence?.tier==='A'&&i0.extensions?.snapshot_role==='input_only'&&!!it&&it.fact_type==='price_index'&&it.evidence?.tier==='A'&&it.extensions?.snapshot_role==='input_only';
}
function selectEligibleMaterialPrices(snapshot,sourceRegister,options={}){
 const {validateSnapshot}=require('./live_cost_validation');
 const validation=validateSnapshot(snapshot,sourceRegister,options);
 if(!validation.valid)return [];
 return selectEligibleMaterialPricesValidated(snapshot);
}
function selectEligibleMaterialPricesValidated(snapshot){
 const records=Array.isArray(snapshot?.records)?snapshot.records:[],byId=new Map(records.filter(r=>nonEmpty(r?.record_id)).map(r=>[r.record_id,r])),inputIds=new Set();
 for(const r of records)if(Array.isArray(r?.evidence?.method?.inputs))for(const input of r.evidence.method.inputs)if(nonEmpty(input?.record_id))inputIds.add(input.record_id);
 return records.filter(r=>{
  const role=r?.extensions?.snapshot_role;
  if(r?.fact_type!=='material_price'||r?.auto_eligible!==true||r?.lifecycle!=='approved'||inputIds.has(r.record_id)||role==='input_only')return false;
  if(role!==undefined&&!['input_only','derived_output'].includes(role))return false;
  if(r?.evidence?.tier==='B')return r.evidence.method?.transformation==='anchored_index_ratio'&&r.evidence.method?.method_version==='anchored-index-ratio/v1'&&role==='derived_output'&&hasValidAnchoredInputs(r,byId);
  return r?.evidence?.tier==='A'&&role===undefined;
 });
}
module.exports={validateAnchoredIndexContract,selectEligibleMaterialPrices};
