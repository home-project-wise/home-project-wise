'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {validateSourceEntry,validateSourceRegister,validateSnapshot,validateLegacyReferencePrices,loadJson,sourceRegisterContentHash}=require('./live_cost_validation');
const clone=x=>JSON.parse(JSON.stringify(x));
function bindRegister(r,snap=snapshot){r.content_sha256=sourceRegisterContentHash(r);const bound=clone(snap);bound.source_register_sha256=r.content_sha256;return bound;}
const root=path.resolve(__dirname,'..');
const template=loadJson('data/live_cost_source_register.template.json');
const source=loadJson('scripts/fixtures/live-cost-source-entry.fixture.json');
const snapshot=loadJson('scripts/fixtures/live-cost-snapshot.fixture.json');
const register={...registerFixtureBase(),sources:[source]};
register.content_sha256=sourceRegisterContentHash(register);
snapshot.source_register_sha256=register.content_sha256;
function registerFixtureBase(){return {schema_version:'0.1.0',template_status:'POPULATED_REGISTER',generated_at:null,instructions:'Fixture only',sources:[]};}
const schemaPaths=[
  'schemas/live-cost-source-entry.schema.json',
  'schemas/live-cost-source-register.schema.json',
  'schemas/live-cost-fact-record.schema.json',
  'schemas/live-cost-fact-snapshot.schema.json'
];
const schemas=Object.fromEntries(schemaPaths.map(p=>[p,JSON.parse(fs.readFileSync(path.join(root,p),'utf8'))]));
for(const p of schemaPaths) assert.equal(schemas[p].$schema,'https://json-schema.org/draft/2020-12/schema',p+' uses JSON Schema 2020-12');
assert.equal(schemas['schemas/live-cost-source-register.schema.json'].properties.sources.items.$ref,'live-cost-source-entry.schema.json');
assert.ok(schemas['schemas/live-cost-source-register.schema.json'].required.includes('content_sha256'));
assert.ok(schemas['schemas/live-cost-fact-snapshot.schema.json'].required.includes('source_register_sha256'));
assert.equal(schemas['schemas/live-cost-fact-snapshot.schema.json'].properties.records.items.$ref,'live-cost-fact-record.schema.json');
assert.ok(schemas['schemas/live-cost-fact-record.schema.json'].properties.fact_type.enum.includes('price_index'));
assert.equal(schemas['schemas/live-cost-fact-record.schema.json'].properties.evidence.properties.method.properties.inputs.maxItems,3);
const now='2026-12-03T12:00:00Z';
function ok(result,label){assert.equal(result.valid,true,label+': '+(result.errors||[]).join('; '));}
function bad(result,label){assert.equal(result.valid,false,label+' unexpectedly passed');}
ok(validateSourceRegister(template,{requireEmptyTemplate:true}),'real empty source-register template');
assert.equal(sourceRegisterContentHash(template),template.content_sha256,'template fingerprint is reproducible');
const committedRegister=loadJson('data/live_cost_source_register.json');
ok(validateSourceRegister(committedRegister),'committed source register schema and canonical fingerprint');
const statcanEntry=committedRegister.sources.find(s=>s.source_id==='CA-STATCAN-IPPI-BUILDING-MATERIALS');
assert.ok(statcanEntry.permissions.attribution_text.includes('Adapted from Statistics Canada,'),'Statistics Canada attribution includes adapted-data notice');
assert.ok(statcanEntry.permissions.attribution_text.includes('This does not constitute an endorsement by Statistics Canada of this product.'),'Statistics Canada adapted-data notice disclaims endorsement');
assert.equal(statcanEntry.review.status,'pending','adapted-data notice does not change approval status');
let badRegisterHash=clone(template);delete badRegisterHash.content_sha256;bad(validateSourceRegister(badRegisterHash,{requireEmptyTemplate:true}),'register missing fingerprint is rejected');
badRegisterHash=clone(template);badRegisterHash.content_sha256=null;bad(validateSourceRegister(badRegisterHash,{requireEmptyTemplate:true}),'register null fingerprint is rejected');
badRegisterHash=clone(template);badRegisterHash.content_sha256=template.content_sha256.toUpperCase();bad(validateSourceRegister(badRegisterHash,{requireEmptyTemplate:true}),'register uppercase fingerprint is rejected');
badRegisterHash=clone(template);badRegisterHash.content_sha256=template.content_sha256.slice(0,63);bad(validateSourceRegister(badRegisterHash,{requireEmptyTemplate:true}),'register short fingerprint is rejected');
let tamperedRegister=clone(template);tamperedRegister.instructions+=' tampered';bad(validateSourceRegister(tamperedRegister,{requireEmptyTemplate:true}),'register content mutation invalidates fingerprint');
ok(validateSourceEntry(source),'synthetic concrete source entry');
const malformedSourceResult=validateSourceEntry({});
assert.equal(malformedSourceResult.valid,false,'malformed top-level source must return valid=false');
assert.ok(Array.isArray(malformedSourceResult.errors),'malformed top-level source must return structured errors');
bad(validateSnapshot(snapshot,register,{now:'not-a-date'}),'invalid injected validator clock fails closed');
ok(validateSnapshot(snapshot,register,{now}),'valid Tier A snapshot');

const malformedCoverageObject=clone(snapshot);malformedCoverageObject.coverage_assessments={unexpected:true};
const malformedCoverageObjectResult=validateSnapshot(malformedCoverageObject,register,{now});
bad(malformedCoverageObjectResult,'object coverage_assessments returns validation errors instead of throwing');
assert.ok(malformedCoverageObjectResult.errors.some(e=>e.includes('snapshot.coverage_assessments must be an array')),'object coverage_assessments reports the stable array-shape error');
const malformedCoverageString=clone(snapshot);malformedCoverageString.coverage_assessments='not-an-array';
const malformedCoverageStringResult=validateSnapshot(malformedCoverageString,register,{now});
bad(malformedCoverageStringResult,'string coverage_assessments returns validation errors instead of throwing');
assert.ok(malformedCoverageStringResult.errors.some(e=>e.includes('snapshot.coverage_assessments must be an array')),'string coverage_assessments reports the stable array-shape error');

let missingSnapshotHash=clone(snapshot);delete missingSnapshotHash.source_register_sha256;bad(validateSnapshot(missingSnapshotHash,register,{now}),'snapshot missing fingerprint is rejected');
let malformedSnapshotHash=clone(snapshot);malformedSnapshotHash.source_register_sha256='A'.repeat(64);bad(validateSnapshot(malformedSnapshotHash,register,{now}),'snapshot malformed uppercase fingerprint is rejected');
let mismatchedSnapshot=clone(snapshot);mismatchedSnapshot.source_register_sha256='0'.repeat(64);bad(validateSnapshot(mismatchedSnapshot,register,{now}),'snapshot cannot cite a different source-register fingerprint');
let tamperedRegisterForSnapshot=clone(register);tamperedRegisterForSnapshot.sources[0].publisher+=' changed';bad(validateSnapshot(snapshot,tamperedRegisterForSnapshot,{now}),'snapshot rejects a register mutated after fingerprinting');
assert.equal(validateSnapshot(snapshot,register,{now}).freshnessByRecord[snapshot.records[0].record_id].reason,'fresh');
const legacy=validateLegacyReferencePrices(path.join(root,'data/reference_prices.json'));
ok(legacy,'legacy 197-record compatibility baseline');
assert.equal(legacy.recordCount,197);
assert.equal(legacy.eligible,96);
assert.equal(legacy.ineligible,101);
assert.equal(legacy.blobSha,'fc0bcf0d5f4fb5309a23b371c06ba19ed5547fcb');

let x=clone(snapshot);x.records[0].evidence.tier='C';bad(validateSnapshot(x,register,{now}),'Tier C rejection');
x=clone(snapshot);x.records[0].evidence.tier='D';bad(validateSnapshot(x,register,{now}),'Tier D rejection');
x=clone(snapshot);x.records[0].evidence.method={description:'unexpected'};bad(validateSnapshot(x,register,{now}),'Tier A cannot carry Tier B method');
x=clone(snapshot);x.records[0].value.low=99;bad(validateSnapshot(x,register,{now}),'low greater than high');
x=clone(snapshot);x.records[0].value.high=Infinity;bad(validateSnapshot(x,register,{now}),'infinite numeric value');
x=clone(snapshot);x.records[0].created_at='2026-12-03';bad(validateSnapshot(x,register,{now}),'date-only audit timestamp');
x=clone(snapshot);x.records[0].evidence.observed_at='03/12/2026';bad(validateSnapshot(x,register,{now}),'locale source date');
x=clone(snapshot);x.records[0].value.unit='m2';bad(validateSnapshot(x,register,{now}),'unit/basis mismatch');
for(const code of ['USD','CAD','GBP','EUR']){x=clone(snapshot);x.records[0].value.currency=code;ok(validateSnapshot(x,register,{now}),'supported launch ISO 4217 currency '+code);}
for(const code of ['US','USS','ABC','12A','TND','usd']){x=clone(snapshot);x.records[0].value.currency=code;bad(validateSnapshot(x,register,{now}),'unsupported or non-canonical currency '+code);}
x=clone(snapshot);delete x.records[0].evidence.source_location;bad(validateSnapshot(x,register,{now}),'missing provenance location');
x=clone(snapshot);x.records[0].auto_eligible=false;bad(validateSnapshot(x,register,{now}),'unapproved/ineligible record in published snapshot');
x=clone(snapshot);x.records[0].lifecycle='proposed';bad(validateSnapshot(x,register,{now}),'non-approved lifecycle in snapshot');
x=clone(snapshot);x.records[0].supersedes_record_id=x.records[0].record_id;bad(validateSnapshot(x,register,{now}),'self supersession');
x=clone(snapshot);x.records[0].extensions={migration_note:'allowed extension'};ok(validateSnapshot(x,register,{now}),'explicit extensions namespace');
x=clone(snapshot);x.records[0].unreviewed_typo='unsafe';bad(validateSnapshot(x,register,{now}),'unknown safety-level field');
x=clone(snapshot);x.records[0].evidence.tier='B';x.coverage_assessments[0].evidence_tier='B';x.records[0].evidence.observed_at=null;x.records[0].evidence.effective_period={from:'2026-10-01',to:'2026-12-01'};x.records[0].evidence.method={description:'Official calculation',transformation:'sum inputs / population',input_dataset:'Synthetic dataset',input_version:'v1',method_version:'m1'};bad(validateSnapshot(x,register,{now}),'unsupported generic Tier B transformation is rejected until separately contracted');
x=clone(snapshot);x.records[0].evidence.tier='B';x.coverage_assessments[0].evidence_tier='B';x.records[0].evidence.observed_at=null;x.records[0].evidence.effective_period={from:'2026-10-01',to:'2026-12-01'};x.records[0].evidence.method=null;bad(validateSnapshot(x,register,{now}),'Tier B missing reproducible method');
let r=clone(register);r.sources[0].permissions.display_values='unknown';bad(validateSnapshot(snapshot,r,{now}),'unknown display permission blocks eligibility');
r=clone(register);r.sources[0].review.review_expires_at='2026-12-02';bad(validateSnapshot(bindRegister(r),r,{now}),'expired source review blocks auto eligibility');
r=clone(register);r.sources[0].review.review_expires_at='2026-12-03';ok(validateSnapshot(bindRegister(r),r,{now}),'review remains valid through inclusive expiry date');
r=clone(register);r.sources[0].review.review_expires_at='2026-12-04';r.sources[0].review.reviewed_at='2026-12-05';bad(validateSourceEntry(r.sources[0]),'review expiry cannot precede approval date');
r=clone(register);r.sources[0].review.review_expires_at='not-a-date';bad(validateSourceEntry(r.sources[0]),'malformed review expiry is rejected');
r=clone(register);r.sources[0].acquisition='automated';r.sources[0].permissions.fetch_permission='denied';bad(validateSourceEntry(r.sources[0]),'automated acquisition requires fetch permission');
r=clone(register);r.sources[0].acquisition='automated';r.sources[0].permissions.fetch_permission='allowed';ok(validateSourceEntry(r.sources[0]),'automated acquisition with fetch permission is structurally valid');
r=clone(register);r.sources[0].acquisition='remote_magic';bad(validateSourceEntry(r.sources[0]),'unknown acquisition mode is rejected');
r=clone(register);r.sources[0].review.status='pending';bad(validateSnapshot(snapshot,r,{now}),'pending human review blocks eligibility');
r=clone(register);r.sources[0].update_policy.stale_after_days=1;bad(validateSnapshot(snapshot,r,{now}),'stale source blocks current eligibility');
r=clone(register);r.sources[0].intended_use.redistribute='no';bad(validateSnapshot(snapshot,r,{now}),'missing intended-use action blocks eligibility');
r=clone(register);r.sources[0].review.approval_scope='generic approval';bad(validateSnapshot(snapshot,r,{now}),'approval scope cannot be generic');
r=clone(register);r.sources[0].review.approval_scope='not_store_derived_facts; display_values; redistribute; commercial_use; fact_type=material_price; country_code=US';bad(validateSnapshot(snapshot,r,{now}),'negated permission substring cannot satisfy approval scope');
r=clone(register);r.sources[0].review.approval_scope='store_derived_facts; display_values; redistribute; commercial_use; fact_type=material_price_extra; country_code=US';bad(validateSnapshot(snapshot,r,{now}),'embedded fact-type substring cannot satisfy approval scope');
r=clone(register);r.sources.push(clone(r.sources[0]));bad(validateSourceRegister(r),'duplicate source identity');
r=clone(register);r.sources[0].permissions.attribution_required='yes';r.sources[0].permissions.attribution_text=null;bad(validateSourceEntry(r.sources[0]),'missing required attribution');
r=clone(register);r.sources[0].intended_use.display_values='yes';r.sources[0].permissions.display_values='denied';bad(validateSourceEntry(r.sources[0]),'requested use denied');
x=clone(snapshot);x.records[0].value={kind:'scalar',amount:0,unit:'unit',currency:'USD'};ok(validateSnapshot(x,register,{now}),'genuine numeric zero remains representable; unavailable is not encoded as null');
x=clone(snapshot);x.records[0].value=null;bad(validateSnapshot(x,register,{now}),'missing value cannot be replaced with numeric zero');

x=clone(snapshot);x.records[0].fact_type='other';bad(validateSnapshot(x,register,{now}),'unclassified fact type cannot be auto-eligible');
x=clone(snapshot);x.records[0].supersedes_record_id='missing-prior-record';bad(validateSnapshot(x,register,{now}),'unresolved supersession reference');
x=clone(snapshot);x.coverage_assessments[0].geography.geographic_resolution='invented';bad(validateSnapshot(x,register,{now}),'invalid coverage geography resolution');
x=clone(snapshot);x.coverage_assessments[0].geography.jurisdiction='US-CA';bad(validateSnapshot(x,register,{now}),'country-level record cannot support a narrower jurisdiction claim');
x=clone(snapshot);x.coverage_assessments[0].geography.geographic_resolution='state_province';bad(validateSnapshot(x,register,{now}),'country-level record cannot support a more specific geographic resolution claim');
x=clone(snapshot);x.coverage_assessments.push({...clone(x.coverage_assessments[0]),coverage_id:'fixture-coverage-002',state:'limited'});bad(validateSnapshot(x,register,{now}),'duplicate geography/fact type/evidence tier assessment is rejected even with a different state');
x=clone(snapshot);x.coverage_assessments[0].record_ids=['unknown-record'];bad(validateSnapshot(x,register,{now}),'coverage references unknown record');
x=clone(snapshot);x.coverage_assessments[0].record_ids=[];bad(validateSnapshot(x,register,{now}),'strong coverage cannot claim no cited records');
x=clone(snapshot);x.coverage_assessments[0].as_of='2019-01-01';bad(validateSnapshot(x,register,{now}),'coverage as_of cannot predate cited evidence');
x=clone(snapshot);x.coverage_assessments[0].as_of='2027-01-01';bad(validateSnapshot(x,register,{now}),'coverage as_of cannot be future-dated');
x=clone(snapshot);x.coverage_assessments[0].freshness_result='fail';bad(validateSnapshot(x,register,{now}),'coverage freshness claim must match computed record freshness');
x=clone(snapshot);x.coverage_assessments[0].comparability_result='fail';bad(validateSnapshot(x,register,{now}),'coverage comparability claim must match cited record comparability');
x=clone(snapshot);x.coverage_assessments[0].licence_result='fail';bad(validateSnapshot(x,register,{now}),'coverage licence claim must match source permission gates');
x=clone(snapshot);x.records[0].evidence.observed_at='2026-12-03';bad(validateSnapshot(x,register,{now}),'Tier A observation cannot postdate retrieval');
x=clone(snapshot);x.records[0].evidence.retrieved_at='2020-01-01T00:00:00Z';bad(validateSnapshot(x,register,{now}),'retrieval cannot predate Tier A observation');
x=clone(snapshot);x.records[0].evidence.tier='B';x.coverage_assessments[0].evidence_tier='B';x.records[0].evidence.observed_at=null;x.records[0].evidence.effective_period={from:'2026-10-01',to:'2026-12-03'};x.records[0].evidence.method={description:'Official calculation',transformation:'sum inputs / population',input_dataset:'Synthetic dataset',input_version:'v1',method_version:'m1'};bad(validateSnapshot(x,register,{now}),'Tier B effective period cannot postdate retrieval');
x=clone(snapshot);x.records[0].evidence.retrieved_at='2026-12-03T11:00:00Z';bad(validateSnapshot(x,register,{now}),'retrieval cannot postdate snapshot generation');
x=clone(snapshot);x.generated_at='2026-12-04T00:00:00Z';bad(validateSnapshot(x,register,{now}),'snapshot generation cannot postdate validator now');
x=clone(snapshot);x.records[0].created_at='2026-12-03T11:00:00Z';bad(validateSnapshot(x,register,{now}),'record creation cannot postdate snapshot generation');
console.log('Live Cost P1-A/P1-B validation tests passed: source template/entry, Tier A/B, Tier C/D denial, permissions, review scope, freshness, provenance, precision, dates, units, coverage, and legacy byte identity.');
require('./test_market_range_stats.js');
require('./test_live_cost_anchored_index.js');

require('./test_live_cost_source_dual_review.js');
require('./test_live_cost_price_index_builder.js');
