'use strict';
function isObject(v){return v!==null&&typeof v==='object'&&!Array.isArray(v);}
function nonEmpty(v){return typeof v==='string'&&v.trim().length>0;}
function dateOnly(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+'T00:00:00.000Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v;}
function utcDateTime(v){return typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(v)&&Number.isFinite(Date.parse(v));}
function monthParts(v){if(typeof v!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(v))return null;const [year,month]=v.split('-').map(Number);return year<1000?null:{year,month};}
function monthEnd(v){const p=monthParts(v);return p?new Date(Date.UTC(p.year,p.month,0)).toISOString().slice(0,10):null;}
function monthStart(v){return monthParts(v)?v+'-01':null;}
function clone(v){if(Array.isArray(v))return v.map(clone);if(isObject(v))return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,clone(x)]));return v;}
function same(a,b){return JSON.stringify(a)===JSON.stringify(b);}
function valueEndpoints(v){if(v?.kind==='scalar')return [v.amount];if(v?.kind==='range')return [v.low,v.high];return null;}
function deriveAnchoredIndexRecord({anchor,anchorPeriodIndex,currentPeriodIndex,recordId,generatedAt,retrievedAt}={}){
 const errors=[];
 const fail=(message)=>{errors.push(message);};
 if(!isObject(anchor))fail('anchor must be a fact record object');
 if(!isObject(anchorPeriodIndex))fail('anchorPeriodIndex must be a fact record object');
 if(!isObject(currentPeriodIndex))fail('currentPeriodIndex must be a fact record object');
 if(!nonEmpty(recordId))fail('recordId must be a non-empty stable record ID');
 if(!utcDateTime(generatedAt))fail('generatedAt must be a UTC ISO date-time ending in Z');
 if(!utcDateTime(retrievedAt))fail('retrievedAt must be a UTC ISO date-time ending in Z');
 if(utcDateTime(generatedAt)&&utcDateTime(retrievedAt)&&Date.parse(retrievedAt)>Date.parse(generatedAt))fail('retrievedAt cannot be after generatedAt');
 if(errors.length)return {errors};
 const inputs=[anchor,anchorPeriodIndex,currentPeriodIndex],ids=inputs.map(r=>r.record_id);
 if(ids.some(id=>!nonEmpty(id))||new Set(ids).size!==3)fail('the three input records must have distinct non-empty record_id values');
 if(ids.includes(recordId))fail('recordId must not collide with an input record ID');
 if(anchor.fact_type!=='material_price'||anchor.evidence?.tier!=='A')fail('anchor_price must be a Tier A material_price record');
 if(anchorPeriodIndex.fact_type!=='price_index'||currentPeriodIndex.fact_type!=='price_index'||anchorPeriodIndex.evidence?.tier!=='A'||currentPeriodIndex.evidence?.tier!=='A')fail('both index inputs must be Tier A price_index records');
 for(const [role,r] of [['anchor_price',anchor],['anchor_period_index',anchorPeriodIndex],['current_period_index',currentPeriodIndex]]){
  if(r.lifecycle!=='approved'||r.auto_eligible!==true)fail(role+' must already be an approved auto_eligible Tier A input');
  const existing=r.extensions?.snapshot_role;
  if(existing!==undefined&&existing!=='input_only')fail(role+' has a conflicting extensions.snapshot_role');
  if(!utcDateTime(r.evidence?.retrieved_at)||!utcDateTime(r.created_at)||!utcDateTime(r.updated_at))fail(role+' must have valid UTC retrieval and audit timestamps');
 }
 const as=anchor.subject?.specification||{},s0=anchorPeriodIndex.subject?.specification||{},st=currentPeriodIndex.subject?.specification||{};
 if(as.price_observation_period!=='single_date')fail('anchor price must declare price_observation_period=single_date');
 if(!dateOnly(anchor.evidence?.observed_at))fail('anchor price requires a strict observed_at date');
 if(!monthParts(s0.reference_period)||!monthParts(st.reference_period))fail('both index reference_period values must use YYYY-MM');
 if(s0.series_frequency!=='monthly'||st.series_frequency!=='monthly')fail('both index series must declare series_frequency=monthly');
 for(const k of ['product_family','price_stage'])if(!nonEmpty(as[k])||as[k]!==s0[k]||as[k]!==st[k])fail(k+' must match exactly across anchor and both index inputs');
 for(const key of ['country_code','jurisdiction','geographic_resolution'])if(anchor.geography?.[key]!==anchorPeriodIndex.geography?.[key]||anchor.geography?.[key]!==currentPeriodIndex.geography?.[key])fail('all three inputs must have identical country, jurisdiction and geographic resolution');
 for(const key of ['series_id','base_period','seasonal_adjustment','index_definition','product_family','price_stage'])if(!nonEmpty(s0[key])||s0[key]!==st[key])fail('index inputs must match exactly on '+key);
 if(anchorPeriodIndex.evidence?.source_id!==currentPeriodIndex.evidence?.source_id)fail('index inputs must come from the same publisher/source entry');
 const c0=anchorPeriodIndex.comparability||{},ct=currentPeriodIndex.comparability||{};
 if(c0.comparable_group_key!==ct.comparable_group_key||c0.sale_basis!==ct.sale_basis||!same(c0.dimensions,ct.dimensions))fail('index inputs must have identical comparability group, sale_basis and dimensions');
 if(dateOnly(anchor.evidence?.observed_at)&&s0.reference_period!==anchor.evidence.observed_at.slice(0,7))fail('anchor-period index reference_period must exactly match the anchor observed_at month');
 if(monthParts(s0.reference_period)&&monthParts(st.reference_period)&&st.reference_period<=s0.reference_period)fail('current index period must be later than anchor-period index');
 for(const [role,r,spec] of [['anchor_period_index',anchorPeriodIndex,s0],['current_period_index',currentPeriodIndex,st]]){
  if(!['final','revised'].includes(spec.observation_status))fail(role+' observation_status must be final or revised');
  const end=monthEnd(spec.reference_period);
  if(!dateOnly(r.evidence?.observed_at)||r.evidence.observed_at!==end)fail(role+' observed_at must equal the final day of reference_period');
  if(!dateOnly(spec.release_date)||dateOnly(r.evidence?.observed_at)&&spec.release_date<r.evidence.observed_at)fail(role+' release_date must be a valid date not before observed_at');
  if(dateOnly(spec.release_date)&&utcDateTime(retrievedAt)&&spec.release_date>retrievedAt.slice(0,10))fail(role+' release_date cannot be after retrievedAt');
  if(dateOnly(r.evidence?.observed_at)&&utcDateTime(r.evidence?.retrieved_at)&&r.evidence.observed_at>r.evidence.retrieved_at.slice(0,10))fail(role+' observed_at cannot be after its retrieval date');
 }
 if(monthParts(st.reference_period)){
  const end=monthEnd(st.reference_period);
  if(end>generatedAt.slice(0,10))fail('current index month must have ended by generatedAt');
  if(end>retrievedAt.slice(0,10))fail('current index month must have ended by retrievedAt');
 }
 for(const [role,r] of [['anchor_period_index',anchorPeriodIndex],['current_period_index',currentPeriodIndex]]){
  if(r.subject?.category!=='price_index')fail(role+' subject.category must equal price_index');
  if(r.value?.kind!=='scalar'||!Number.isFinite(r.value?.amount)||r.value.amount<=0||r.value?.unit!=='index_points'||r.value?.currency!==undefined)fail(role+' requires a positive finite non-monetary index_points scalar');
  if(r.basis?.quantity!==1||r.basis?.unit!=='index_points'||r.basis?.tax_treatment!=='not_applicable'||r.comparability?.sale_basis!=='index_level')fail(role+' requires quantity=1, index_points and sale_basis=index_level');
  if(!nonEmpty(r.basis?.pricing_basis)||!/index/i.test(r.basis.pricing_basis))fail(role+' basis.pricing_basis must identify an index-point level');
  if(r.comparability?.dimensions?.product_family!==r.subject?.specification?.product_family||r.comparability?.dimensions?.price_stage!==r.subject?.specification?.price_stage)fail(role+' comparability dimensions must match product_family and price_stage');
 }
 const av=anchor.value;
 if(!['scalar','range'].includes(av?.kind))fail('anchor value must preserve a scalar or range shape');
 const anchorValues=valueEndpoints(av);
 if(!anchorValues||anchorValues.some(v=>typeof v!=='number'||!Number.isFinite(v)||v<0))fail('anchor value endpoints must be finite and non-negative');
 if(av?.kind==='range'&&av.low>av.high)fail('anchor range low cannot exceed high');
 const i0=anchorPeriodIndex.value?.amount,it=currentPeriodIndex.value?.amount;
 if(!Number.isFinite(i0)||i0<=0||!Number.isFinite(it)||it<=0)fail('index levels must be positive finite values');
 const ratio=it/i0;
 if(!Number.isFinite(ratio)||ratio<=0)fail('index ratio It / I0 must remain finite and strictly positive');
 const calculated=anchorValues?.map(v=>v*ratio);
 if(calculated?.some((v,n)=>anchorValues[n]>0&&v===0))fail('positive anchor price underflowed to zero during index adjustment');
 if(calculated?.some(v=>!Number.isFinite(v)))fail('adjusted price endpoints must remain finite');
 if(errors.length)return {errors};
 const output={};
 for(const key of ['fact_type','subject','basis','geography','comparability','licence_ref','quality'])if(anchor[key]!==undefined)output[key]=clone(anchor[key]);
 output.record_id=recordId;
 output.value=av.kind==='scalar'?{kind:'scalar',amount:calculated[0],unit:av.unit,...(av.currency===undefined?{}:{currency:av.currency})}:{kind:'range',low:calculated[0],high:calculated[1],unit:av.unit,...(av.currency===undefined?{}:{currency:av.currency})};
 output.evidence={tier:'B',source_id:anchor.evidence.source_id,source_location:anchor.evidence.source_location,observed_at:null,retrieved_at:retrievedAt,effective_period:{from:monthStart(st.reference_period),to:monthEnd(st.reference_period)},method:{description:'Apply the current-to-anchor monthly price-index ratio to the dated anchor material price without rounding.',transformation:'anchored_index_ratio',input_dataset:s0.series_id,input_version:s0.base_period,method_version:'anchored-index-ratio/v1',inputs:[{role:'anchor_price',record_id:anchor.record_id},{role:'anchor_period_index',record_id:anchorPeriodIndex.record_id},{role:'current_period_index',record_id:currentPeriodIndex.record_id}]}};
 output.lifecycle='approved';output.auto_eligible=true;output.created_at=generatedAt;output.updated_at=generatedAt;
 output.extensions={...(isObject(anchor.extensions)?clone(anchor.extensions):{}),snapshot_role:'derived_output'};
 const returnedInputs=inputs.map(r=>{const copy=clone(r);copy.extensions={...(isObject(copy.extensions)?copy.extensions:{}),snapshot_role:'input_only'};return copy;});
 return {record:output,inputs:returnedInputs};
}
module.exports={deriveAnchoredIndexRecord};
