import fs from 'node:fs';import assert from 'node:assert/strict';
const [report,n]=process.argv.slice(2),expected=Number(n),s=JSON.parse(fs.readFileSync(report)).stats;
assert.equal(s.expected,expected);assert.equal(s.unexpected,0);assert.equal(s.skipped,0);assert.equal(s.flaky,0);console.log('Verified '+expected+' browser checks; 0 failed, skipped or flaky');
