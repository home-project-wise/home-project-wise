'use strict';
const assert=require('node:assert/strict');
const clone=x=>JSON.parse(JSON.stringify(x));
const {validateAnchoredIndexContract}=require('./live_cost_anchored_index');
const {deriveAnchoredIndexRecord}=require('./live_cost_anchored_index_builder');
const {validateSnapshot,sourceRegisterContentHash,selectEligibleMaterialPrices}=require('./live_cost_validation');
const fixtureSource=require('./fixtures/live-cost-source-entry.fixture.json');
const fixtureSnapshot=require('./fixtures/live-cost-snapshot.fixture.json');
function makeValid(){
 const anchorSource=clone(fixtureSource),indexSource=clone(fixtureSource);
 anchorSource.review.approval_scope='store_derived_facts; display_values; redistribute; commercial_use; fact_type=material_price; country_code=US; synthetic anchor fixture only';
 indexSource.source_id='FIXTURE-INDEX-ONLY-NOT-A-REAL-SOURCE';indexSource.publisher='Synthetic index fixture publisher';indexSource.title_or_dataset='Synthetic index source fixture';indexSource.source_url='https://example.invalid/index-dataset';indexSource.terms_url='https://example.invalid/index-terms';
 indexSource.review.approval_scope='store_derived_facts; display_values; redistribute; commercial_use; fact_type=price_index; fact_type=material_price; country_code=US; synthetic index fixture only';
 for(const source of [anchorSource,indexSource]){source.permissions.store_raw_content='allowed';source.permissions.cache_content_or_facts='allowed';source.intended_use.store_raw='yes';source.intended_use.cache='yes';}
 const register={sources:[anchorSource,indexSource]},snapshot=clone(fixtureSnapshot);
 snapshot.generated_at='2026-12-03T10:00:00Z';
 const anchor=snapshot.records[0];
 anchor.record_id='anchor-price';anchor.evidence.observed_at='2026-10-15';anchor.evidence.retrieved_at='2026-10-16T10:00:00Z';anchor.extensions={snapshot_role:'input_only'};
 anchor.subject.specification.product_family='synthetic-concrete';anchor.subject.specification.price_stage='producer';anchor.subject.specification.price_observation_period='single_date';
 anchor.licence_ref.approval_scope=anchorSource.review.approval_scope;
 anchor.comparability.dimensions={product_family:'synthetic-concrete',price_stage:'producer',grade:'fixture-grade'};
 function index(id,period,amount,release,observed){
  return {record_id:id,fact_type:'price_index',subject:{category:'price_index',description:'Synthetic monthly index',specification:{series_id:'FIXTURE-SERIES-1',series_frequency:'monthly',index_definition:'Synthetic price index',base_period:'2020=100',reference_period:period,seasonal_adjustment:'not-seasonally-adjusted',observation_status:'final',release_date:release,price_stage:'producer',product_family:'synthetic-concrete'}},value:{kind:'scalar',amount,unit:'index_points'},basis:{quantity:1,unit:'index_points',pricing_basis:'Published index-point level',tax_treatment:'not_applicable',included_components:[],excluded_components:[]},geography:clone(anchor.geography),evidence:{tier:'A',source_id:indexSource.source_id,source_location:'https://example.invalid/index/'+period,observed_at:observed,retrieved_at:'2026-12-03T09:00:00Z',effective_period:null,method:null},comparability:{comparable_group_key:'fixture-index-series',dimensions:{product_family:'synthetic-concrete',price_stage:'producer'},sale_basis:'index_level'},licence_ref:{source_id:indexSource.source_id,terms_version_or_date:'fixture-v1',approval_scope:indexSource.review.approval_scope},quality:clone(anchor.quality),lifecycle:'approved',auto_eligible:true,created_at:'2026-12-02T09:00:00Z',updated_at:'2026-12-02T09:00:00Z',extensions:{snapshot_role:'input_only'}};
 }
 const i0=index('index-anchor','2026-10',100,'2026-11-15','2026-10-31');
 const it=index('index-current','2026-11',110,'2026-12-02','2026-11-30');
 const output=clone(anchor);output.record_id='derived-price';output.extensions={snapshot_role:'derived_output'};
 output.evidence={tier:'B',source_id:anchorSource.source_id,source_location:'https://example.invalid/derived',observed_at:null,retrieved_at:'2026-12-03T09:30:00Z',effective_period:{from:'2026-11-01',to:'2026-11-30'},method:{description:'Apply the ratio of current to anchor monthly index levels to the anchor price',transformation:'anchored_index_ratio',input_dataset:'Synthetic index dataset',input_version:'fixture-v1',method_version:'anchored-index-ratio/v1',inputs:[{role:'anchor_price',record_id:'anchor-price'},{role:'anchor_period_index',record_id:'index-anchor'},{role:'current_period_index',record_id:'index-current'}]}};
 output.value={kind:'range',low:10.125*1.1,high:12.375*1.1,unit:'unit',currency:'USD'};
 output.created_at='2026-12-03T09:30:00Z';output.updated_at='2026-12-03T09:30:00Z';
 snapshot.records=[anchor,i0,it,output];
 snapshot.coverage_assessments=[];
 snapshot.coverage_assessments.push({coverage_id:'derived-coverage',state:'strong',geography:{country_code:anchor.geography.country_code,jurisdiction:anchor.geography.jurisdiction,geographic_resolution:anchor.geography.geographic_resolution},fact_type:'material_price',evidence_tier:'B',as_of:'2026-12-03',record_ids:['derived-price'],freshness_result:'pass',comparability_result:'pass',licence_result:'pass',missing_dimensions_or_components:[],reason:'Synthetic derived record coverage'});
 register.schema_version='0.1.0';register.template_status='POPULATED_REGISTER';register.generated_at=null;register.instructions='Synthetic test register only';register.content_sha256=sourceRegisterContentHash(register);snapshot.source_register_sha256=register.content_sha256;
 return {snapshot,register,anchor,i0,it,output,anchorSource,indexSource};
}
const now='2026-12-03T12:00:00Z';
let f=makeValid();
assert.deepEqual(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors,[],'valid exact three-input anchored-index contract');
assert.deepEqual(selectEligibleMaterialPrices(f.snapshot,f.register,{now}).map(r=>r.record_id),['derived-price'],'selector excludes referenced input records and returns derived output only');
const fullResult=validateSnapshot(f.snapshot,f.register,{now});assert.equal(fullResult.valid,true,'full snapshot validator accepts the valid three-input contract: '+fullResult.errors.join('; '));
for(const role of ['anchor_price','anchor_period_index','current_period_index']){f=makeValid();f.output.evidence.method.inputs=f.output.evidence.method.inputs.filter(x=>x.role!==role);assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'missing '+role+' rejected');}
f=makeValid();f.output.evidence.method.inputs[2].role='anchor_period_index';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'duplicate role rejected');
f=makeValid();f.output.evidence.method.inputs[2].record_id='index-anchor';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'duplicate record ID rejected');
f=makeValid();f.output.evidence.method.inputs[2].record_id='absent';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'unresolved ID rejected');
f=makeValid();delete f.output.evidence.method.inputs;assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'missing inputs rejected');
f=makeValid();f.output.evidence.method.transformation='unknown';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'unknown transformation rejected');
f=makeValid();f.output.evidence.method.method_version='v2';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'unsupported method version rejected');
f=makeValid();delete f.anchor.extensions;assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.some(e=>e.includes('must be marked extensions.snapshot_role=input_only')),'referenced input without the required flag is rejected');
assert.equal(selectEligibleMaterialPrices(f.snapshot,f.register,{now}).some(r=>r.record_id==='anchor-price'),false,'selector excludes the referenced anchor even when its input_only extension is missing');
f=makeValid();f.anchor.extensions.snapshot_role='derived_output';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'input cannot be marked derived_output');
assert.deepEqual(selectEligibleMaterialPrices(f.snapshot,f.register,{now}).map(r=>r.record_id),[],'selector fails closed when an input carries the conflicting derived_output flag');
f=makeValid();f.output.extensions.snapshot_role='input_only';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'derived output cannot be marked input_only');
f=makeValid();f.output.evidence.method.inputs[2].record_id='missing';assert.deepEqual(selectEligibleMaterialPrices(f.snapshot,f.register,{now}).map(r=>r.record_id),[],'selector fails closed when any referenced input is unresolved');
f=makeValid();delete f.output.extensions.snapshot_role;assert.deepEqual(selectEligibleMaterialPrices(f.snapshot,f.register,{now}).map(r=>r.record_id),[],'selector fails closed on a Tier B output missing its derived_output role');
f=makeValid();f.output.evidence.method.transformation='unknown';delete f.anchor.extensions;assert.deepEqual(selectEligibleMaterialPrices(f.snapshot,f.register,{now}).map(r=>r.record_id),[],'selector excludes any referenced input even when the Tier B transformation is unrecognised and the extension is absent');
f=makeValid();f.anchor.extensions.snapshot_role='unknown';assert.deepEqual(selectEligibleMaterialPrices(f.snapshot,f.register,{now}).map(r=>r.record_id),[],'selector fails closed on unknown input roles');
f=makeValid();delete f.anchor.subject.specification.price_observation_period;assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'missing single-date anchor classification rejected');
f=makeValid();f.anchor.subject.specification.price_observation_period='annual_average';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'annual-average anchor rejected');
f=makeValid();f.anchor.subject.specification.price_observation_period='multi_month_average';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'multi-month anchor rejected');
f=makeValid();f.i0.subject.specification.reference_period='2026-09';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'anchor index period must match anchor month');
f=makeValid();f.it.subject.specification.reference_period='2026-10';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'current period must be later');
f=makeValid();f.it.evidence.observed_at='2026-11-29';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'index observed_at must be month-end');
f=makeValid();f.it.subject.specification.observation_status='provisional';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'provisional observation rejected');
f=makeValid();f.it.value.amount=0;assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'zero index level rejected');
f=makeValid();f.i0.value.amount=Number.MAX_VALUE;f.it.value.amount=Number.MIN_VALUE;assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.some(e=>e.includes('ratio It / I0')),'index-ratio underflow rejected');
f=makeValid();f.i0.value.amount=Number.MIN_VALUE;f.it.value.amount=Number.MAX_VALUE;assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.some(e=>e.includes('ratio It / I0')),'index-ratio overflow rejected');
f=makeValid();f.it.basis.pricing_basis='price per unit';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'index basis must identify index points rather than currency price');
f=makeValid();f.it.comparability.dimensions.reference_period='2026-11';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'period metadata cannot be hidden in comparability dimensions');
f=makeValid();f.it.subject.specification.series_frequency='annual';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'non-monthly series rejected');
f=makeValid();f.snapshot.generated_at='2026-11-15T10:00:00Z';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.some(e=>e.includes('must have ended')),'unfinished current month rejected using UTC date');
f=makeValid();f.i0.comparability.dimensions.price_stage='retail';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'index comparability dimensions must match');
f=makeValid();f.it.evidence.source_id='OTHER-SOURCE';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'index inputs must share source');
f=makeValid();f.output.value.low=11.14;assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'rounded output rejected');
f=makeValid();f.output.value.low=10.125*1.1+1e-8;assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'numeric drift rejected');
f=makeValid();f.output.value={kind:'scalar',amount:11.1375,unit:'unit',currency:'USD'};assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'range cannot become scalar');
f=makeValid();f.output.basis.quantity=2;assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'output basis parity enforced');
f=makeValid();f.indexSource.review.approval_scope=f.indexSource.review.approval_scope.replace('fact_type=material_price; ','');assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'index source must approve derived material_price use');
f=makeValid();f.it.subject.specification.observation_status='revised';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'revised observation requires supersedes_record_id');
f=makeValid();f.it.subject.specification.observation_status='revised';f.it.supersedes_record_id='prior-index';assert.equal(validateAnchoredIndexContract(f.snapshot,f.register,{now,knownRecordIds:['prior-index']}).errors.length,0,'revised observation resolves omitted prior through knownRecordIds');
f=makeValid();f.it.supersedes_record_id='prior-index';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'superseded prior ID must resolve');
f=makeValid();f.it.supersedes_record_id='prior-index';assert.equal(validateAnchoredIndexContract(f.snapshot,f.register,{now,knownRecordIds:['prior-index']}).errors.length,0,'prior revision may be omitted and resolved through knownRecordIds');
f=makeValid();f.it.supersedes_record_id='index-anchor';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.some(e=>e.includes('must be omitted')),'both superseded versions cannot remain active');
f=makeValid();f.snapshot.records.push(clone(f.it));f.snapshot.records[4].record_id='duplicate-current-index';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.some(e=>e.includes('duplicates active')),'duplicate active index tuple rejected');
f=makeValid();f.snapshot.coverage_assessments=[];assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.some(e=>e.includes('requires exactly one matching')),'derived output requires its own matching coverage assessment');
f=makeValid();f.snapshot.coverage_assessments=[];assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.some(e=>e.includes('requires a dedicated coverage_assessment')),'derived output requires its own coverage assessment');
f=makeValid();f.snapshot.coverage_assessments[0].freshness_result='fail';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'derived coverage uses all input freshness');
f=makeValid();f.snapshot.coverage_assessments[0].licence_result='fail';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'derived coverage uses all input licences');
f=makeValid();f.it.evidence.observed_at='2026-01-31';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'derived-only coverage cannot mask stale index input');
f=makeValid();f.i0.subject.specification.release_date='2026-10-01';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'release date cannot precede reference month end');
f=makeValid();f.i0.subject.specification.release_date='2026-12-04';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'release date cannot follow retrieval date');
f=makeValid();f.i0.subject.specification.reference_period='2026-13';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'invalid YYYY-MM rejected');
f=makeValid();f.i0.extensions.snapshot_role='derived_output';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'index input role mismatch rejected');
f=makeValid();f.snapshot.coverage_assessments.push({...f.snapshot.coverage_assessments[0],coverage_id:'index-group',fact_type:'price_index',evidence_tier:'A',record_ids:['index-anchor','index-current']});assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.some(e=>e.includes('period-specific')),'index coverage assessments remain period-specific');
f=makeValid();f.output.evidence.method.inputs[1].record_id='derived-price';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'self reference rejected');
function nextUp(x){const b=new ArrayBuffer(8),v=new DataView(b);v.setFloat64(0,x);v.setBigUint64(0,v.getBigUint64(0)+1n);return v.getFloat64(0);}
f=makeValid();f.output.value.low=nextUp(10.125*1.1);assert.equal(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,0,'one-ULP representation difference accepted');
f=makeValid();f.output.value.low=10.125*1.1+(10.125*1.1)*1e-9;assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'1e-9 relative difference rejected');
f=makeValid();f.anchor.value={kind:'scalar',amount:0,unit:'unit',currency:'USD'};f.output.value={kind:'scalar',amount:0,unit:'unit',currency:'USD'};assert.equal(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,0,'genuine zero scalar anchor remains representable');
f=makeValid();f.output.value.high=f.output.value.low-1;assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'reversed output range rejected');
f=makeValid();f.it.geography.country_code='CA';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'geographic mismatch rejected');
f=makeValid();f.it.subject.specification.price_stage='retail';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'price-stage mismatch rejected');
f=makeValid();f.it.subject.specification.series_id='OTHER';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'series mismatch rejected');
f=makeValid();f.indexSource.permissions.store_raw_content='unknown';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'unknown raw-storage permission rejected');
f=makeValid();f.anchor.evidence.observed_at='2026-01-15';assert.ok(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,'stale anchor blocks derived output');

function assertIsolatedContractError(change,expected,label){
 const isolated=makeValid();change(isolated);
 const errors=validateAnchoredIndexContract(isolated.snapshot,isolated.register,{now}).errors;
 assert.ok(errors.some(e=>e.includes(expected)),label+': '+errors.join('; '));
}
// F1: derived output provenance and licence identity must remain anchored to the original price source.
f=makeValid();f.output.evidence.source_id=f.indexSource.source_id;
assert.ok(validateSnapshot(f.snapshot,f.register,{now}).errors.some(e=>e.includes('primary evidence.source_id must match the anchor source')),'derived evidence source cannot be changed to the index publisher');
f=makeValid();f.output.licence_ref.terms_version_or_date='different-terms';
assert.ok(validateSnapshot(f.snapshot,f.register,{now}).errors.some(e=>e.includes('licence_ref must exactly match the anchor source')),'derived licence terms cannot diverge from anchor licence');
// T1: isolated single-defect cases assert the specific guard that must reject them.
assertIsolatedContractError(x=>x.output.evidence.method.transformation='unrecognised','missing or unsupported method.transformation','unknown Tier B transformation');
assertIsolatedContractError(x=>x.i0.basis.quantity=2,'requires quantity=1','index quantity');
assertIsolatedContractError(x=>x.i0.basis.tax_treatment='included','requires quantity=1','index tax treatment');
assertIsolatedContractError(x=>x.i0.comparability.sale_basis='currency_price','requires quantity=1','index sale basis');
assertIsolatedContractError(x=>x.i0.value.unit='points','must use index_points','index unit');
assertIsolatedContractError(x=>x.anchor.subject.specification.price_observation_period='annual_average','price_observation_period=single_date','annual-average anchor');
assertIsolatedContractError(x=>x.i0.subject.specification.reference_period='2026-09','anchor-period index reference_period must exactly match','anchor month match');
assertIsolatedContractError(x=>x.output.evidence.effective_period.from='2026-11-02','effective_period must exactly equal','effective period equality');
assertIsolatedContractError(x=>{x.anchor.value.low=Number.MIN_VALUE;x.it.value.amount=50;x.output.value.low=0;x.output.value.high=12.375*0.5;},'positive anchor price underflowed to zero','positive price underflow');
assertIsolatedContractError(x=>{x.anchor.value={kind:'scalar',amount:0,unit:'unit',currency:'USD'};x.output.value={kind:'scalar',amount:5,unit:'unit',currency:'USD'};},'stored output does not equal canonical unrounded','zero-anchor exactness');
assertIsolatedContractError(x=>x.output.value.currency='GBP','output currency and unit must exactly match the anchor','output currency parity');
assertIsolatedContractError(x=>x.output.evidence.method.inputs[2].role='unsupported_role','must contain only a valid role and record_id','closed input role');
assertIsolatedContractError(x=>x.anchor.fact_type='other','anchor_price must be a Tier A material_price record','anchor fact type');
assertIsolatedContractError(x=>x.i0.evidence.tier='B','both index inputs must be Tier A price_index records','index evidence tier');
assertIsolatedContractError(x=>x.output.fact_type='other','derived output must be fact_type=material_price','derived output fact type');
assertIsolatedContractError(x=>{const second=clone(x.output);second.record_id='derived-price-second';x.snapshot.records.push(second);x.snapshot.coverage_assessments.push({...clone(x.snapshot.coverage_assessments[0]),coverage_id:'derived-coverage-second',record_ids:['derived-price-second']});},'reuses an input record already referenced by another derived output','shared input exclusion');
assertIsolatedContractError(x=>x.it.evidence.source_id='OTHER-SOURCE','index inputs must come from the same publisher/source entry','same-source index');
assertIsolatedContractError(x=>x.anchor.extensions.snapshot_role='weird','has unsupported extensions.snapshot_role','unsupported snapshot role');
assertIsolatedContractError(x=>{x.anchor.extensions.snapshot_role='derived_output';},'may be marked derived_output only when it is an anchored-index Tier B output','orphan derived-output role');
assertIsolatedContractError(x=>x.it.comparability.comparable_group_key='different-key','index inputs must have identical comparability group, sale_basis and dimensions','index comparable group mismatch');
assertIsolatedContractError(x=>{x.output.value.low=10.125*1.1*(1+8*Number.EPSILON);},'stored output does not equal canonical unrounded','eight-ULP tolerance upper bound');
assertIsolatedContractError(x=>{x.output.value.low=10.125*1.1*(1+1e-10);},'stored output does not equal canonical unrounded','1e-10 relative tolerance upper bound');
f=makeValid();{const expected=10.125*1.1,b=new ArrayBuffer(8),d=new DataView(b);d.setFloat64(0,expected);d.setBigUint64(0,d.getBigUint64(0)+1n);f.output.value.low=d.getFloat64(0);}
assert.equal(validateAnchoredIndexContract(f.snapshot,f.register,{now}).errors.length,0,'one-ULP difference remains accepted at the upper-bound regression test');

f=makeValid();f.output.lifecycle='proposed';assert.deepEqual(selectEligibleMaterialPrices(f.snapshot,f.register,{now}),[],'selector requires approved lifecycle');
f=makeValid();f.output.auto_eligible=false;assert.deepEqual(selectEligibleMaterialPrices(f.snapshot,f.register,{now}),[],'selector requires auto_eligible=true');
f=makeValid();f.output.evidence.method.transformation='unrecognised';assert.deepEqual(selectEligibleMaterialPrices(f.snapshot,f.register,{now}),[],'selector rejects unknown Tier B transformation');
f=makeValid();f.output.evidence.method.method_version='unsupported-version';assert.deepEqual(selectEligibleMaterialPrices(f.snapshot,f.register,{now}),[],'selector rejects unsupported Tier B method version');
f=makeValid();const orphan=clone(f.anchor);orphan.record_id='orphan-derived-output-role';orphan.extensions={snapshot_role:'derived_output'};f.snapshot.records.push(orphan);
assert.equal(selectEligibleMaterialPrices(f.snapshot,f.register,{now}).some(r=>r.record_id==='orphan-derived-output-role'),false,'selector rejects a Tier A orphan marked derived_output');
for(const malformed of [{unexpected:true},'x',5]){
 const broken=makeValid();broken.snapshot.coverage_assessments=malformed;
 const result=validateSnapshot(broken.snapshot,broken.register,{now});
 assert.equal(result.valid,false,'malformed derived coverage is rejected without throwing');
 assert.ok(result.errors.some(e=>e.includes('snapshot.coverage_assessments must be an array')),'malformed derived coverage reports the stable array-shape error');
}



function buildFixture(){
 const f=makeValid();
 const built=deriveAnchoredIndexRecord({anchor:f.anchor,anchorPeriodIndex:f.i0,currentPeriodIndex:f.it,recordId:'derived-price',generatedAt:f.snapshot.generated_at,retrievedAt:'2026-12-03T09:30:00Z'});
 assert.ok(built.record,'builder returns a complete derived record');
 assert.equal(built.errors,undefined,'successful builder result has no errors');
 const snapshot=clone(f.snapshot);snapshot.records=[...built.inputs,built.record];
 return {snapshot,register:f.register,built,base:f};
}
{
 const b=buildFixture();
 assert.equal(b.built.record.value.low,10.125*1.1,'builder computes range lower endpoint without rounding');
 assert.equal(b.built.record.value.high,12.375*1.1,'builder computes range upper endpoint without rounding');
 assert.deepEqual(b.built.inputs.map(x=>x.extensions.snapshot_role),['input_only','input_only','input_only'],'builder marks all three returned inputs input_only');
 assert.equal(b.built.record.extensions.snapshot_role,'derived_output','builder marks output derived_output');
 assert.deepEqual(validateAnchoredIndexContract(b.snapshot,b.register,{now}).errors,[],'builder output round-trips through anchored contract');
 assert.equal(validateSnapshot(b.snapshot,b.register,{now}).valid,true,'builder output and inputs pass complete snapshot validation');
}
{
 const invalid=makeValid();invalid.it.value.amount=0;
 const result=deriveAnchoredIndexRecord({anchor:invalid.anchor,anchorPeriodIndex:invalid.i0,currentPeriodIndex:invalid.it,recordId:'invalid-derived',generatedAt:invalid.snapshot.generated_at,retrievedAt:'2026-12-03T09:30:00Z'});
 assert.ok(Array.isArray(result.errors)&&result.errors.length>0,'builder rejects zero index levels');
 assert.equal(Object.prototype.hasOwnProperty.call(result,'record'),false,'builder never returns partial output on failure');
}
{
 const invalidCases=[
  ['wrong fact type',x=>x.anchor.fact_type='other'],
  ['wrong evidence tier',x=>x.i0.evidence.tier='B'],
  ['Tier B chained input',x=>x.it.evidence.tier='B'],
  ['annual average anchor',x=>x.anchor.subject.specification.price_observation_period='annual_average'],
  ['geography mismatch',x=>x.it.geography.country_code='CA'],
  ['product family mismatch',x=>x.it.subject.specification.product_family='different-family'],
  ['price stage mismatch',x=>x.it.subject.specification.price_stage='retail'],
  ['index series mismatch',x=>x.it.subject.specification.series_id='different-series'],
  ['publisher mismatch',x=>x.it.evidence.source_id='DIFFERENT-SOURCE'],
  ['comparability mismatch',x=>x.it.comparability.comparable_group_key='different-group'],
  ['anchor month mismatch',x=>x.i0.subject.specification.reference_period='2026-09'],
  ['non-monthly series',x=>x.i0.subject.specification.series_frequency='quarterly'],
  ['invalid period',x=>x.it.subject.specification.reference_period='2026-13'],
  ['zero index',x=>x.i0.value.amount=0],
  ['unsupported input role',x=>x.anchor.extensions={snapshot_role:'derived_output'}]
 ];
 for(const [label,change] of invalidCases){
  const x=makeValid();change(x);
  const result=deriveAnchoredIndexRecord({anchor:x.anchor,anchorPeriodIndex:x.i0,currentPeriodIndex:x.it,recordId:'invalid-'+label.replace(/\W+/g,'-'),generatedAt:x.snapshot.generated_at,retrievedAt:'2026-12-03T09:30:00Z'});
  assert.ok(Array.isArray(result.errors)&&result.errors.length>0,'builder rejects '+label);
  assert.equal(result.record,undefined,'builder returns no partial record for '+label);
 }
}
{
 let seed=0x6d2b79f5;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let n=0;n<2000;n++){
  const x=makeValid();
  const low=0.01+random()*100000,high=low*(1+random()*0.75);
  const i0=10+random()*10000,ratio=0.2+random()*4,it=i0*ratio;
  x.anchor.value={kind:'range',low,high,unit:'unit',currency:'USD'};
  x.i0.value.amount=i0;x.it.value.amount=it;
  const result=deriveAnchoredIndexRecord({anchor:x.anchor,anchorPeriodIndex:x.i0,currentPeriodIndex:x.it,recordId:'property-'+n,generatedAt:x.snapshot.generated_at,retrievedAt:'2026-12-03T09:30:00Z'});
  assert.ok(result.record,'seeded property case '+n+' derives finite output: '+(result.errors||[]).join('; '));
  assert.equal(result.record.value.low,low*(it/i0),'seeded property lower endpoint '+n+' is unrounded canonical arithmetic');
  assert.equal(result.record.value.high,high*(it/i0),'seeded property upper endpoint '+n+' is unrounded canonical arithmetic');
 }
}
{
 const tampered=buildFixture();tampered.snapshot.records[3].value.low*=10;
 assert.deepEqual(selectEligibleMaterialPrices(tampered.snapshot,tampered.register,{now}),[],'F2 selector rejects tampered ×10 output after full validation');
 const stale=buildFixture();stale.snapshot.records[0].evidence.observed_at='2020-01-01';
 assert.deepEqual(selectEligibleMaterialPrices(stale.snapshot,stale.register,{now}),[],'F2 selector rejects stale anchor input');
 const indexTamper=buildFixture();indexTamper.snapshot.records[1].value.amount*=2;
 assert.deepEqual(selectEligibleMaterialPrices(indexTamper.snapshot,indexTamper.register,{now}),[],'F2 selector rejects tampered index level');
}
{
 const f=makeValid(),secondAnchor=clone(f.anchor);secondAnchor.record_id='anchor-price-second';
 const first=deriveAnchoredIndexRecord({anchor:f.anchor,anchorPeriodIndex:f.i0,currentPeriodIndex:f.it,recordId:'derived-price',generatedAt:f.snapshot.generated_at,retrievedAt:'2026-12-03T09:30:00Z'});
 const second=deriveAnchoredIndexRecord({anchor:secondAnchor,anchorPeriodIndex:f.i0,currentPeriodIndex:f.it,recordId:'derived-price-second',generatedAt:f.snapshot.generated_at,retrievedAt:'2026-12-03T09:30:00Z'});
 assert.ok(first.record&&second.record,'two anchors can be derived from one index pair');
 const snapshot=clone(f.snapshot);snapshot.records=[first.inputs[0],second.inputs[0],first.inputs[1],first.inputs[2],first.record,second.record];
 snapshot.coverage_assessments[0].record_ids=['derived-price','derived-price-second'];
 assert.deepEqual(validateAnchoredIndexContract(snapshot,f.register,{now}).errors,[],'F3 contract allows two anchors to share one index pair');
 assert.equal(validateSnapshot(snapshot,f.register,{now}).valid,true,'F3 shared-index snapshot passes full validation');
 assert.deepEqual(selectEligibleMaterialPrices(snapshot,f.register,{now}).map(x=>x.record_id).sort(),['derived-price','derived-price-second'],'F3 selector returns both validated outputs while excluding shared inputs');
}



function assertBuilderGuard(label,mutate,expected,override={}){
 const x=makeValid(),args={anchor:x.anchor,anchorPeriodIndex:x.i0,currentPeriodIndex:x.it,recordId:'guard-test-output',generatedAt:x.snapshot.generated_at,retrievedAt:'2026-12-03T09:30:00Z',...override};
 mutate(x,args);const result=deriveAnchoredIndexRecord(args);
 assert.ok(Array.isArray(result.errors)&&result.errors.includes(expected),label+' returns its specific guard message; got '+JSON.stringify(result.errors));
 assert.equal(Object.prototype.hasOwnProperty.call(result,'record'),false,label+' returns no partial output');
}
const isolatedBuilderGuards=[
 ['anchor shape',(x,a)=>a.anchor=null,'anchor must be a fact record object'],
 ['anchor index shape',(x,a)=>a.anchorPeriodIndex=null,'anchorPeriodIndex must be a fact record object'],
 ['current index shape',(x,a)=>a.currentPeriodIndex=null,'currentPeriodIndex must be a fact record object'],
 ['record ID',(x,a)=>a.recordId=' ','recordId must be a non-empty stable record ID'],
 ['generated timestamp',(x,a)=>a.generatedAt='bad','generatedAt must be a UTC ISO date-time ending in Z'],
 ['retrieved timestamp',(x,a)=>a.retrievedAt='bad','retrievedAt must be a UTC ISO date-time ending in Z'],
 ['retrieval ordering',(x,a)=>a.retrievedAt='2026-12-03T10:30:00Z','retrievedAt cannot be after generatedAt'],
 ['distinct input IDs',(x)=>x.it.record_id=x.i0.record_id,'the three input records must have distinct non-empty record_id values'],
 ['output ID collision',(x,a)=>a.recordId=x.anchor.record_id,'recordId must not collide with an input record ID'],
 ['anchor fact type',(x)=>x.anchor.fact_type='price_index','anchor_price must be a Tier A material_price record'],
 ['anchor evidence tier',(x)=>x.anchor.evidence.tier='B','anchor_price must be a Tier A material_price record'],
 ['index fact type',(x)=>x.i0.fact_type='material_price','both index inputs must be Tier A price_index records'],
 ['index evidence tier',(x)=>x.it.evidence.tier='B','both index inputs must be Tier A price_index records'],
 ['anchor lifecycle',(x)=>x.anchor.lifecycle='proposed','anchor_price must already be an approved auto_eligible Tier A input'],
 ['anchor auto eligibility',(x)=>x.anchor.auto_eligible=false,'anchor_price must already be an approved auto_eligible Tier A input'],
 ['anchor role',(x)=>x.anchor.extensions.snapshot_role='derived_output','anchor_price has a conflicting extensions.snapshot_role'],
 ['index lifecycle',(x)=>x.i0.lifecycle='proposed','anchor_period_index must already be an approved auto_eligible Tier A input'],
 ['current index auto eligibility',(x)=>x.it.auto_eligible=false,'current_period_index must already be an approved auto_eligible Tier A input'],
 ['index retrieval timestamp',(x)=>x.i0.evidence.retrieved_at='bad','anchor_period_index must have valid UTC retrieval and audit timestamps'],
 ['current audit timestamp',(x)=>x.it.updated_at='bad','current_period_index must have valid UTC retrieval and audit timestamps'],
 ['anchor observation type',(x)=>x.anchor.subject.specification.price_observation_period='monthly_average','anchor price must declare price_observation_period=single_date'],
 ['anchor observed date',(x)=>x.anchor.evidence.observed_at=null,'anchor price requires a strict observed_at date'],
 ['index period format',(x)=>x.it.subject.specification.reference_period='2026-13','both index reference_period values must use YYYY-MM'],
 ['monthly frequency',(x)=>x.i0.subject.specification.series_frequency='quarterly','both index series must declare series_frequency=monthly'],
 ['product family parity',(x)=>x.it.subject.specification.product_family='other','product_family must match exactly across anchor and both index inputs'],
 ['price stage parity',(x)=>x.it.subject.specification.price_stage='retail','price_stage must match exactly across anchor and both index inputs'],
 ['country parity',(x)=>x.it.geography.country_code='CA','all three inputs must have identical country, jurisdiction and geographic resolution'],
 ['jurisdiction parity',(x)=>x.i0.geography.jurisdiction='other','all three inputs must have identical country, jurisdiction and geographic resolution'],
 ['geographic resolution parity',(x)=>x.it.geography.geographic_resolution='province','all three inputs must have identical country, jurisdiction and geographic resolution'],
 ['index series ID parity',(x)=>x.it.subject.specification.series_id='other','index inputs must match exactly on series_id'],
 ['index base period parity',(x)=>x.it.subject.specification.base_period='2015=100','index inputs must match exactly on base_period'],
 ['index seasonal adjustment parity',(x)=>x.it.subject.specification.seasonal_adjustment='seasonally-adjusted','index inputs must match exactly on seasonal_adjustment'],
 ['index definition parity',(x)=>x.it.subject.specification.index_definition='Other definition','index inputs must match exactly on index_definition'],
 ['index product family parity',(x)=>x.it.subject.specification.product_family='other','index inputs must match exactly on product_family'],
 ['index price stage parity',(x)=>x.it.subject.specification.price_stage='retail','index inputs must match exactly on price_stage'],
 ['index publisher parity',(x)=>x.it.evidence.source_id='OTHER-SOURCE','index inputs must come from the same publisher/source entry'],
 ['index comparable group parity',(x)=>x.it.comparability.comparable_group_key='other','index inputs must have identical comparability group, sale_basis and dimensions'],
 ['index sale basis parity',(x)=>x.it.comparability.sale_basis='currency_price','index inputs must have identical comparability group, sale_basis and dimensions'],
 ['index dimensions parity',(x)=>x.it.comparability.dimensions.price_stage='retail','index inputs must have identical comparability group, sale_basis and dimensions'],
 ['anchor month parity',(x)=>x.i0.subject.specification.reference_period='2026-09','anchor-period index reference_period must exactly match the anchor observed_at month'],
 ['current period order',(x)=>x.it.subject.specification.reference_period='2026-10','current index period must be later than anchor-period index'],
 ['index month end',(x)=>x.it.evidence.observed_at='2026-11-29','current_period_index observed_at must equal the final day of reference_period'],
 ['index release date format',(x)=>x.it.subject.specification.release_date='bad','current_period_index release_date must be a valid date not before observed_at'],
 ['release before observation',(x)=>x.it.subject.specification.release_date='2026-11-01','current_period_index release_date must be a valid date not before observed_at'],
 ['release after retrieval',(x)=>x.it.subject.specification.release_date='2026-12-04','current_period_index release_date cannot be after retrievedAt'],
 ['observation after retrieval',(x)=>{x.it.evidence.observed_at='2026-12-03';x.it.evidence.retrieved_at='2026-12-02T09:00:00Z';x.it.subject.specification.reference_period='2026-12';x.it.subject.specification.release_date='2026-12-03';},'current_period_index observed_at cannot be after its retrieval date',{generatedAt:'2026-12-05T10:00:00Z',retrievedAt:'2026-12-04T09:30:00Z'}],
 ['future generated period',(x,a)=>{x.it.subject.specification.reference_period='2026-12';x.it.evidence.observed_at='2026-12-01';x.it.subject.specification.release_date='2026-12-02';a.generatedAt='2026-12-04T10:00:00Z';a.retrievedAt='2026-12-03T09:30:00Z';},'current index month must have ended by generatedAt'],
 ['future retrieved period',(x,a)=>{x.it.subject.specification.reference_period='2026-12';x.it.evidence.observed_at='2026-12-01';x.it.subject.specification.release_date='2026-12-02';a.generatedAt='2026-12-04T10:00:00Z';a.retrievedAt='2026-12-03T09:30:00Z';},'current index month must have ended by retrievedAt'],
 ['index category',(x)=>x.it.subject.category='material_price','current_period_index subject.category must equal price_index'],
 ['index value kind',(x)=>x.it.value.kind='range','current_period_index requires a positive finite non-monetary index_points scalar'],
 ['index value amount',(x)=>x.it.value.amount=0,'current_period_index requires a positive finite non-monetary index_points scalar'],
 ['index value unit',(x)=>x.it.value.unit='points','current_period_index requires a positive finite non-monetary index_points scalar'],
 ['index currency forbidden',(x)=>x.it.value.currency='USD','current_period_index requires a positive finite non-monetary index_points scalar'],
 ['index basis quantity',(x)=>x.i0.basis.quantity=2,'anchor_period_index requires quantity=1, index_points and sale_basis=index_level'],
 ['index basis unit',(x)=>x.it.basis.unit='points','current_period_index requires quantity=1, index_points and sale_basis=index_level'],
 ['index tax treatment',(x)=>x.it.basis.tax_treatment='included','current_period_index requires quantity=1, index_points and sale_basis=index_level'],
 ['index comparability sale basis',(x)=>x.it.comparability.sale_basis='currency_price','current_period_index requires quantity=1, index_points and sale_basis=index_level'],
 ['index pricing basis',(x)=>x.it.basis.pricing_basis='published price','current_period_index basis.pricing_basis must identify an index-point level'],
 ['index dimension product family',(x)=>x.it.comparability.dimensions.product_family='other','current_period_index comparability dimensions must match product_family and price_stage'],
 ['index dimension price stage',(x)=>x.it.comparability.dimensions.price_stage='retail','current_period_index comparability dimensions must match product_family and price_stage'],
 ['anchor value kind',(x)=>x.anchor.value={kind:'unknown'},'anchor value must preserve a scalar or range shape'],
 ['anchor endpoints',(x)=>x.anchor.value.low=-1,'anchor value endpoints must be finite and non-negative'],
 ['anchor range order',(x)=>{x.anchor.value.low=20;x.anchor.value.high=10;},'anchor range low cannot exceed high'],
 ['index levels positive',(x)=>x.i0.value.amount=0,'index levels must be positive finite values'],
 ['index ratio finite',(x)=>{x.i0.value.amount=Number.MIN_VALUE;x.it.value.amount=Number.MAX_VALUE;},'index ratio It / I0 must remain finite and strictly positive'],
 ['positive price underflow',(x)=>{x.anchor.value={kind:'scalar',amount:Number.MIN_VALUE,unit:'unit',currency:'USD'};x.i0.value.amount=10;x.it.value.amount=1;},'positive anchor price underflowed to zero during index adjustment'],
 ['adjusted price overflow',(x)=>{x.anchor.value={kind:'scalar',amount:Number.MAX_VALUE,unit:'unit',currency:'USD'};x.i0.value.amount=1;x.it.value.amount=2;},'adjusted price endpoints must remain finite']
];
for(const [label,mutate,expected,override] of isolatedBuilderGuards)assertBuilderGuard(label,mutate,expected,override);
for(const [role,key] of [['anchor_period_index','i0'],['current_period_index','it']]){
 assertBuilderGuard(role+' provisional status',(x)=>{x[key].subject.specification.observation_status='provisional';},role+' observation_status must be final or revised');
 assertBuilderGuard(role+' missing status',(x)=>{delete x[key].subject.specification.observation_status;},role+' observation_status must be final or revised');
}
{
 const x=makeValid();x.anchor.supersedes_record_id='older-anchor';
 const result=deriveAnchoredIndexRecord({anchor:x.anchor,anchorPeriodIndex:x.i0,currentPeriodIndex:x.it,recordId:'no-inherited-supersession',generatedAt:x.snapshot.generated_at,retrievedAt:'2026-12-03T09:30:00Z'});
 assert.ok(result.record,'allow-list builder accepts valid anchor with unrelated supersession metadata');
 assert.equal(Object.prototype.hasOwnProperty.call(result.record,'supersedes_record_id'),false,'derived output does not inherit supersedes_record_id');
}
{
 const x=makeValid(),malformed=[null,42,{},[],true,'2026-10-15'];
 for(const value of malformed){
  x.anchor.evidence.observed_at=value;
  assert.doesNotThrow(()=>deriveAnchoredIndexRecord({anchor:x.anchor,anchorPeriodIndex:x.i0,currentPeriodIndex:x.it,recordId:'malformed-anchor-date',generatedAt:x.snapshot.generated_at,retrievedAt:'2026-12-03T09:30:00Z'}),'malformed anchor observed_at never throws: '+String(value));
 }
}
{
 let seed=0x51f15eed;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const values=[null,undefined,0,1,-1,true,false,'','x',{},[],Number.NaN,Number.POSITIVE_INFINITY,Number.NEGATIVE_INFINITY,Symbol.for('fuzz')];
 const paths=[['anchor'],['anchor','evidence'],['anchor','evidence','observed_at'],['anchor','subject'],['anchor','subject','specification'],['anchor','value'],['anchor','geography'],['i0'],['i0','evidence'],['i0','subject'],['i0','subject','specification'],['i0','value'],['i0','basis'],['i0','comparability'],['it'],['it','evidence'],['it','subject'],['it','subject','specification'],['it','value'],['it','basis'],['it','comparability']];
 const assign=(root,path,value)=>{let target=root;for(let i=0;i<path.length-1;i++){const key=path[i];if(!target[key]||typeof target[key]!=='object')target[key]={};target=target[key];}target[path[path.length-1]]=value;};
 for(let n=0;n<3000;n++){
  const x=makeValid(),path=paths[Math.floor(random()*paths.length)],value=values[Math.floor(random()*values.length)];
  assign(x,path,value);
  assert.doesNotThrow(()=>deriveAnchoredIndexRecord({anchor:x.anchor,anchorPeriodIndex:x.i0,currentPeriodIndex:x.it,recordId:'fuzz-'+n,generatedAt:x.snapshot.generated_at,retrievedAt:'2026-12-03T09:30:00Z'}),'seeded malformed-input fuzz case '+n+' never throws');
 }
}

console.log('W2(b)/W2(c) anchored-index synthetic contract and builder tests passed: three inputs, input-only selection, monthly periods, source approvals, duplicate/supersession, UTC boundaries, coverage propagation and numeric parity.');
