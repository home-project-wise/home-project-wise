'use strict';
const assert=require('node:assert/strict');
const clone=value=>JSON.parse(JSON.stringify(value));
const {buildPriceIndexRecord}=require('./live_cost_price_index_builder');
const {deriveAnchoredIndexRecord}=require('./live_cost_anchored_index_builder');
const {validateSnapshot,sourceRegisterContentHash,selectEligibleMaterialPrices,loadJson}=require('./live_cost_validation');

const originalSource=loadJson('scripts/fixtures/live-cost-source-entry.fixture.json');
function approvedIndexSource(){
 const source=clone(originalSource);
 source.source_id='SYNTHETIC-INDEX-SOURCE-NOT-REAL';
 source.publisher='Synthetic index fixture publisher';
 source.title_or_dataset='Synthetic monthly price-index observations';
 source.source_url='https://example.invalid/index';
 source.terms_url='https://example.invalid/terms';
 source.permissions={...source.permissions,terms_version_or_date:'synthetic-index-terms-v1',store_raw_content:'allowed',store_derived_facts:'allowed',cache_content_or_facts:'allowed',display_values:'allowed',redistribution:'allowed',commercial_use:'allowed',attribution_required:'yes',attribution_text:'Synthetic test fixture only; not a real publisher.'};
 source.intended_use={...source.intended_use,fetch:'yes',store_raw:'yes',store_derived_facts:'yes',cache:'yes',display_values:'yes',redistribute:'yes'};
 source.review={...source.review,status:'approved',reviewed_at:'2026-12-01',review_expires_at:'2027-03-01',approval_scope:'store_derived_facts; display_values; redistribute; commercial_use; fact_type=price_index; fact_type=material_price; country_code=US; series_id=SYNTHETIC-SERIES-1; item_code=SYNTH-001; synthetic fixture only',unresolved_questions:[],next_review_trigger:'Fixture changes only'};
 return source;
}
function note(overrides={}){
 return {record_id:'index-2026-11',series_id:'SYNTHETIC-SERIES-1',item_code:'SYNTH-001',title:'Synthetic construction material index',reference_period:'2026-11',release_date:'2026-12-02',observation_status:'final',index_value:110,base_period:'2020=100',seasonal_adjustment:'not-seasonally-adjusted',index_definition:'Synthetic producer price index for one defined material family',product_family:'synthetic-concrete',price_stage:'producer',comparable_group_key:'synthetic-concrete-producer-index',source_location:'https://example.invalid/index/2026-11',retrieved_at:'2026-12-03T09:00:00Z',...overrides};
}
const source=approvedIndexSource(),generatedAt='2026-12-03T10:00:00Z';
const built=buildPriceIndexRecord({note:note(),sourceEntry:source,generatedAt});
assert.deepEqual(built.errors,[],'valid observation note builds without errors');
assert.equal(built.record.fact_type,'price_index');
assert.equal(built.record.evidence.tier,'A');
assert.equal(built.record.geography.jurisdiction,source.geography.region_or_jurisdiction??null,'source geography maps to fact-record jurisdiction without field drift');
assert.equal(Object.prototype.hasOwnProperty.call(built.record.geography,'region_or_jurisdiction'),false,'source-only geography key is not leaked into fact record');
assert.equal(built.record.evidence.observed_at,'2026-11-30');
assert.equal(built.record.value.amount,110);
assert.equal(built.record.lifecycle,'approved');
assert.equal(built.record.auto_eligible,true);
const revised=buildPriceIndexRecord({note:note({record_id:'index-2026-11-revised',observation_status:'revised',supersedes_record_id:'index-2026-11-original'}),sourceEntry:source,generatedAt});
assert.equal(revised.record.supersedes_record_id,'index-2026-11-original','revised observations preserve the supersession link');
function reject(changes,expected,label){
 const n=changes===null?null:note(changes||{});
 const result=buildPriceIndexRecord({note:n,sourceEntry:source,generatedAt});
 assert.ok(Array.isArray(result.errors),label+' returns structured errors');
 assert.equal(result.record,undefined,label+' does not return a record');
 assert.ok(result.errors.some(error=>error.includes(expected)),label+' reports its own rejection: '+result.errors.join('; '));
}
reject(null,'note must be an object','null note');
assert.doesNotThrow(()=>buildPriceIndexRecord(null),'null top-level input never throws');
assert.doesNotThrow(()=>buildPriceIndexRecord({note:null,sourceEntry:null,generatedAt:null}),'malformed inputs never throw');
assert.ok(buildPriceIndexRecord({note:note(),sourceEntry:source,generatedAt:'bad'}).errors.some(e=>e.includes('generatedAt')),'invalid build clock rejected');
assert.ok(buildPriceIndexRecord({note:note(),sourceEntry:null,generatedAt}).errors.some(e=>e.includes('sourceEntry must be an object')),'null source rejected without throwing');
reject({record_id:''},'record_id','missing record id');
reject({series_id:''},'series_id','missing series id');
reject({item_code:''},'item_code','missing item code');
reject({title:''},'title','missing title');
reject({reference_period:'2026-13'},'reference_period','invalid reference period');
reject({release_date:'2026-02-30'},'release_date','impossible release date');
reject({observation_status:'provisional'},'observation_status','provisional observation');
reject({observation_status:'revised'},'superseded record ID','revised observation without supersession');
reject({supersedes_record_id:'prior-observation'},'final observations must not carry','final observation with supersession');
reject({index_value:0},'index_value','zero index value');
reject({index_value:Infinity},'index_value','non-finite index value');
reject({base_period:''},'base_period','missing base period');
reject({seasonal_adjustment:'unknown'},'seasonal_adjustment','unknown seasonal adjustment');
reject({index_definition:''},'index_definition','missing index definition');
reject({product_family:''},'product_family','missing product family');
reject({price_stage:''},'price_stage','missing price stage');
reject({comparable_group_key:''},'comparable_group_key','missing comparability key');
reject({source_location:'http://example.invalid/index'},'source_location','non-HTTPS source location');
reject({retrieved_at:'not-a-date'},'retrieved_at','invalid retrieval timestamp');
reject({retrieved_at:'2026-12-04T00:00:00Z'},'retrieved_at cannot be after generatedAt','retrieval after build time');
reject({release_date:'2026-11-29'},'release_date cannot precede','release before period end');
reject({release_date:'2026-12-04'},'release_date cannot be after retrieved_at','release after retrieval');
for(const key of ['review.status','review.unresolved_questions','permissions.store_raw_content','permissions.store_derived_facts','permissions.cache_content_or_facts','permissions.display_values','permissions.redistribution','permissions.commercial_use','intended_use.fetch','intended_use.store_raw','intended_use.store_derived_facts','intended_use.cache','intended_use.display_values','intended_use.redistribute']){
 const altered=clone(source),parts=key.split('.');altered[parts[0]][parts[1]]=key==='review.status'?'pending':key==='review.unresolved_questions'?['open question']:key.startsWith('permissions.')?'unknown':'no';
 const result=buildPriceIndexRecord({note:note(),sourceEntry:altered,generatedAt});
 assert.equal(result.record,undefined,'source gate '+key+' blocks record creation');
}
let badSource=clone(source);badSource.review.review_expires_at='2026-12-02';
let invalidSourceSchema=clone(source);invalidSourceSchema.geography.geographic_resolution='unknown';
assert.ok(buildPriceIndexRecord({note:note(),sourceEntry:invalidSourceSchema,generatedAt}).errors.some(e=>e.includes('geographic_resolution')),'source entries must pass the complete source schema');
let futureReviewed=clone(source);futureReviewed.review.reviewed_at='2026-12-04';
assert.ok(buildPriceIndexRecord({note:note(),sourceEntry:futureReviewed,generatedAt}).errors.some(e=>e.includes('approval must be current')),'future-dated source review rejected');
assert.ok(buildPriceIndexRecord({note:note(),sourceEntry:badSource,generatedAt}).errors.some(e=>e.includes('approval must be current')),'expired source approval rejected');
assert.ok(buildPriceIndexRecord({note:note({series_id:'UNAPPROVED-SERIES'}),sourceEntry:source,generatedAt}).errors.some(e=>e.includes('exact series_id and item_code')),'unapproved series identifier rejected');
assert.ok(buildPriceIndexRecord({note:note({item_code:'UNAPPROVED-ITEM'}),sourceEntry:source,generatedAt}).errors.some(e=>e.includes('exact series_id and item_code')),'unapproved item code rejected');
badSource=clone(source);badSource.review.approval_scope=badSource.review.approval_scope.replace('fact_type=price_index; ','');
assert.ok(buildPriceIndexRecord({note:note(),sourceEntry:badSource,generatedAt}).errors.some(e=>e.includes('approval_scope')),'source approval without price_index scope rejected');
badSource=clone(source);badSource.permissions.terms_version_or_date='';
assert.ok(buildPriceIndexRecord({note:note(),sourceEntry:badSource,generatedAt}).errors.some(e=>e==='sourceEntry.permissions.terms_version_or_date must be non-empty'),'missing source terms metadata is rejected with its exact validation error');
badSource=clone(source);badSource.permissions.attribution_required='no';
assert.ok(buildPriceIndexRecord({note:note(),sourceEntry:badSource,generatedAt}).errors.some(e=>e.includes('explicit attribution')),'missing attribution rejected');
const extra=note();extra.unknown='unexpected';
assert.ok(buildPriceIndexRecord({note:extra,sourceEntry:source,generatedAt}).errors.some(e=>e.includes('exactly the required')),'unknown note fields rejected');

const anchorSource=clone(originalSource);
anchorSource.review.approval_scope='store_derived_facts; display_values; redistribute; commercial_use; fact_type=material_price; country_code=US; synthetic anchor fixture only';
anchorSource.permissions.store_raw_content='allowed';anchorSource.permissions.cache_content_or_facts='allowed';
anchorSource.intended_use.store_raw='yes';anchorSource.intended_use.cache='yes';
const indexSource=approvedIndexSource();
function indexNote(period,value,release){
 return note({record_id:'index-'+period,reference_period:period,index_value:value,release_date:release,source_location:'https://example.invalid/index/'+period,retrieved_at:'2026-12-03T09:00:00Z'});
}
const i0=buildPriceIndexRecord({note:indexNote('2026-10',100,'2026-11-15'),sourceEntry:indexSource,generatedAt});
const it=buildPriceIndexRecord({note:indexNote('2026-11',110,'2026-12-02'),sourceEntry:indexSource,generatedAt});
assert.deepEqual(i0.errors,[],'anchor-period index note builds');
assert.deepEqual(it.errors,[],'current-period index note builds');
const anchor=clone(loadJson('scripts/fixtures/live-cost-snapshot.fixture.json').records[0]);
anchor.record_id='anchor-price';anchor.evidence.observed_at='2026-10-15';anchor.evidence.retrieved_at='2026-10-16T10:00:00Z';
anchor.subject.specification.product_family='synthetic-concrete';anchor.subject.specification.price_stage='producer';anchor.subject.specification.price_observation_period='single_date';
anchor.licence_ref.approval_scope=anchorSource.review.approval_scope;
anchor.comparability.dimensions={product_family:'synthetic-concrete',price_stage:'producer',grade:'fixture-grade'};
const derived=deriveAnchoredIndexRecord({anchor,anchorPeriodIndex:i0.record,currentPeriodIndex:it.record,recordId:'derived-price',generatedAt,retrievedAt:'2026-12-03T09:30:00Z'});
assert.ok(derived.record&&Array.isArray(derived.inputs)&&derived.inputs.length===3,'records built from notes are accepted by anchored-index builder');
const snapshot={schema_version:'0.1.0',snapshot_id:'synthetic-note-to-selector-roundtrip',generated_at:generatedAt,source_register_version:'synthetic-v1',records:[...derived.inputs,derived.record],coverage_assessments:[{coverage_id:'derived-coverage',state:'strong',geography:{country_code:anchor.geography.country_code,jurisdiction:anchor.geography.jurisdiction,geographic_resolution:anchor.geography.geographic_resolution},fact_type:'material_price',evidence_tier:'B',as_of:'2026-12-03',record_ids:['derived-price'],freshness_result:'pass',comparability_result:'pass',licence_result:'pass',missing_dimensions_or_components:[],reason:'Synthetic note-to-selector round-trip coverage only'}]};
const register={schema_version:'0.1.0',template_status:'POPULATED_REGISTER',generated_at:null,instructions:'Synthetic fixture only',sources:[anchorSource,indexSource]};
register.content_sha256=sourceRegisterContentHash(register);snapshot.source_register_sha256=register.content_sha256;
const roundTrip=validateSnapshot(snapshot,register,{now:'2026-12-03T12:00:00Z'});
assert.equal(roundTrip.valid,true,'note → Tier A index record → anchored output → full snapshot round-trip validates: '+roundTrip.errors.join('; '));
assert.deepEqual(selectEligibleMaterialPrices(snapshot,register,{now:'2026-12-03T12:00:00Z'}).map(record=>record.record_id),['derived-price'],'round-trip selector returns only the validated derived material-price output');
console.log('Live Cost price-index builder tests passed: fail-closed note conversion, source/terms/permission gates, isolated negative rules and full note-to-selector round trip.');
