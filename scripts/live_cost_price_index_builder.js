'use strict';

function isObject(value){return value!==null&&typeof value==='object'&&!Array.isArray(value);}
function nonEmpty(value){return typeof value==='string'&&value.trim().length>0;}
function dateOnly(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const date=new Date(value+'T00:00:00.000Z');
 return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;
}
function utcDateTime(value){return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value)&&Number.isFinite(Date.parse(value));}
function monthParts(value){
 if(typeof value!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(value))return null;
 const [year,month]=value.split('-').map(Number);
 return year>=1000?{year,month}:null;
}
function monthEnd(value){const p=monthParts(value);return p?new Date(Date.UTC(p.year,p.month,0)).toISOString().slice(0,10):null;}
function scopeHas(source,token){return String(source?.review?.approval_scope||'').split(';').map(value=>value.trim()).includes(token);}
const {validateSourceEntry}=require('./live_cost_validation');
const NOTE_KEYS=['record_id','series_id','item_code','title','reference_period','release_date','observation_status','index_value','base_period','seasonal_adjustment','index_definition','product_family','price_stage','comparable_group_key','source_location','retrieved_at'];
const OPTIONAL_NOTE_KEYS=['supersedes_record_id'];

function buildPriceIndexRecord(input={}){
 const payload=isObject(input)?input:{};
 const note=payload.note,sourceEntry=payload.sourceEntry,generatedAt=payload.generatedAt;
 const errors=[];
 const fail=message=>errors.push(message);
 if(!isObject(note))fail('note must be an object');
 if(!isObject(sourceEntry))fail('sourceEntry must be an object');
 if(!utcDateTime(generatedAt))fail('generatedAt must be a UTC ISO date-time ending in Z');
 if(errors.length)return {errors};
 if(NOTE_KEYS.some(key=>!Object.prototype.hasOwnProperty.call(note,key))||Object.keys(note).some(key=>!NOTE_KEYS.includes(key)&&!OPTIONAL_NOTE_KEYS.includes(key)))fail('note must contain exactly the required observation fields and optional supersedes_record_id');
 if(!nonEmpty(note.record_id))fail('record_id must be a non-empty stable record ID');
 if(!nonEmpty(note.series_id))fail('series_id must be a non-empty exact publisher series identifier');
 if(!nonEmpty(note.item_code))fail('item_code must be a non-empty publisher item code');
 if(!nonEmpty(note.title))fail('title must be a non-empty series title');
 if(!monthParts(note.reference_period))fail('reference_period must use YYYY-MM');
 if(!dateOnly(note.release_date))fail('release_date must be a strict YYYY-MM-DD date');
 if(!['final','revised'].includes(note.observation_status))fail('observation_status must be final or revised');
 if(note.observation_status==='revised'&&(!nonEmpty(note.supersedes_record_id)||note.supersedes_record_id===note.record_id))fail('revised observations must identify a different superseded record ID');
 if(note.observation_status==='final'&&Object.prototype.hasOwnProperty.call(note,'supersedes_record_id'))fail('final observations must not carry supersedes_record_id');
 if(!Number.isFinite(note.index_value)||note.index_value<=0)fail('index_value must be a positive finite number');
 if(!nonEmpty(note.base_period))fail('base_period must be non-empty');
 if(!['not-seasonally-adjusted','seasonally-adjusted'].includes(note.seasonal_adjustment))fail('seasonal_adjustment must be an explicit supported value');
 if(!nonEmpty(note.index_definition))fail('index_definition must be non-empty');
 if(!nonEmpty(note.product_family))fail('product_family must be non-empty');
 if(!nonEmpty(note.price_stage))fail('price_stage must be non-empty');
 if(!nonEmpty(note.comparable_group_key))fail('comparable_group_key must be non-empty');
 if(typeof note.source_location!=='string'||!/^https:\/\//.test(note.source_location))fail('source_location must be an HTTPS source location');
 if(!utcDateTime(note.retrieved_at))fail('retrieved_at must be a UTC ISO date-time ending in Z');
 if(utcDateTime(note.retrieved_at)&&utcDateTime(generatedAt)&&Date.parse(note.retrieved_at)>Date.parse(generatedAt))fail('retrieved_at cannot be after generatedAt');
 if(monthParts(note.reference_period)&&dateOnly(note.release_date)&&note.release_date<monthEnd(note.reference_period))fail('release_date cannot precede the reference-period end');
 if(dateOnly(note.release_date)&&utcDateTime(note.retrieved_at)&&note.release_date>note.retrieved_at.slice(0,10))fail('release_date cannot be after retrieved_at');
 const source=sourceEntry;
 const sourceValidation=validateSourceEntry(source);
 if(!sourceValidation.valid)for(const error of sourceValidation.errors||[])fail('sourceEntry schema: '+error);
 if(source.review?.status!=='approved')fail('sourceEntry must have approved review status');
 if(!dateOnly(source.review?.reviewed_at)||source.review.reviewed_at>generatedAt.slice(0,10)||!dateOnly(source.review?.review_expires_at)||source.review.review_expires_at<generatedAt.slice(0,10))fail('sourceEntry approval must be current and have valid review dates');
 if(!Array.isArray(source.review?.unresolved_questions)||source.review.unresolved_questions.length!==0)fail('sourceEntry must have no unresolved review questions');
 for(const key of ['fetch_permission','store_raw_content','store_derived_facts','cache_content_or_facts','display_values','redistribution','commercial_use'])if(source.permissions?.[key]!=='allowed')fail('sourceEntry.permissions.'+key+' must be allowed');
 if(!nonEmpty(source.permissions?.terms_version_or_date))fail('sourceEntry.permissions.terms_version_or_date must be non-empty');
 if(source.permissions?.attribution_required!=='yes'||!nonEmpty(source.permissions?.attribution_text))fail('sourceEntry must require and provide explicit attribution');
 for(const key of ['fetch','store_raw','store_derived_facts','cache','display_values','redistribute'])if(source.intended_use?.[key]!=='yes')fail('sourceEntry.intended_use.'+key+' must be yes');
 if(!scopeHas(source,'fact_type=price_index')||!scopeHas(source,'country_code='+String(source.geography?.country_code||''))||!scopeHas(source,'series_id='+note.series_id)||!scopeHas(source,'item_code='+note.item_code))fail('sourceEntry approval_scope must explicitly include price_index, its country, exact series_id and item_code');
 if(!nonEmpty(source.source_id)||!nonEmpty(source.source_url)||!/^https:\/\//.test(source.source_url))fail('sourceEntry must provide a stable source_id and HTTPS source_url');
 if(!isObject(source.geography)||!nonEmpty(source.geography.country_code)||!nonEmpty(source.geography.geographic_resolution)||!nonEmpty(source.geography.stated_coverage))fail('sourceEntry must provide complete geography');
 if(errors.length)return {errors};
 const record={
  record_id:note.record_id,
  fact_type:'price_index',
  subject:{category:'price_index',description:note.title,specification:{
   series_id:note.series_id,item_code:note.item_code,series_frequency:'monthly',index_definition:note.index_definition,
   base_period:note.base_period,reference_period:note.reference_period,
   seasonal_adjustment:note.seasonal_adjustment,observation_status:note.observation_status,
   release_date:note.release_date,price_stage:note.price_stage,product_family:note.product_family
  }},
  value:{kind:'scalar',amount:note.index_value,unit:'index_points'},
  basis:{quantity:1,unit:'index_points',pricing_basis:'Published non-monetary price-index level; not a currency price.',tax_treatment:'not_applicable',included_components:[],excluded_components:[]},
  geography:{country_code:source.geography.country_code,jurisdiction:source.geography.region_or_jurisdiction??null,geographic_resolution:source.geography.geographic_resolution,stated_coverage:source.geography.stated_coverage},
  evidence:{tier:'A',source_id:source.source_id,source_location:note.source_location,observed_at:monthEnd(note.reference_period),retrieved_at:note.retrieved_at,effective_period:null,method:null},
  comparability:{comparable_group_key:note.comparable_group_key,dimensions:{product_family:note.product_family,price_stage:note.price_stage},sale_basis:'index_level'},
  licence_ref:{source_id:source.source_id,terms_version_or_date:source.permissions.terms_version_or_date,approval_scope:source.review.approval_scope},
  quality:{confidence_rationale:'Publisher-reported monthly index observation copied from the reviewed source note without interpolation or adjustment.',limitations:['Producer price index movement is not a local retail or merchant price.','Use only with a separately sourced, dated and comparable market-price anchor.'],review_notes:'Built from a source observation note; source approval and series scope are checked before record creation.'},
  lifecycle:'approved',auto_eligible:true,created_at:generatedAt,updated_at:generatedAt
 };
 if(note.observation_status==='revised')record.supersedes_record_id=note.supersedes_record_id;
 return {record,errors:[]};
}
module.exports={buildPriceIndexRecord};
