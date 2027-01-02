import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const timezone=readFileSync(new URL('../public/timezone.js',import.meta.url),'utf8');
const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const admin=readFileSync(new URL('../public/admin-centre.js',import.meta.url),'utf8');
const worker=readFileSync(new URL('../src/worker.js',import.meta.url),'utf8');

test('shared timezone utility renders UTC instants as India time and leaves date-only values unshifted',()=>{
 const window={};vm.runInNewContext(timezone,{window,Intl,Date});
 const t=window.SAHAYSETU_TIME;
 assert.equal(t.formatDateTime('2027-01-01T17:37:42.516Z'),'1 Jan 2027, 11:07 pm IST');
 assert.equal(t.formatDate('2027-01-02'),'2 Jan 2027');
 assert.equal(t.formatTime('18:40'),'6:40 pm');
 assert.equal(t.today(),new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()));
});

test('patient and public journey timestamps use the shared India formatter',()=>{
 assert.match(app,/ssTime\.formatDateTime\(item\.created_at\)/);
 assert.match(app,/ssTime\.formatDateTime\(item\.receipt\.paidAt\)/);
 assert.match(app,/ssTime\.formatDateTime\(stage\.time\)/);
 assert.match(app,/ssTime\.formatDateTime\(timestamp\)/);
});

test('admin date ranges use India business dates and errors are labelled IST',()=>{
 assert.match(admin,/window\.SAHAYSETU_TIME\.dateKey/);
 assert.match(admin,/Time \(IST\)/);
 assert.doesNotMatch(admin,/Time \(UTC\)/);
});

test('receipt numbers use the India calendar date while stored payment instants remain UTC',()=>{
 assert.match(worker,/new Date\(\)\.toISOString\(\),indiaReceiptDate=new Intl\.DateTimeFormat\("en-CA",\{timeZone:"Asia\/Kolkata"/);
});
