import fs from 'node:fs';
import {discover,plan,modules} from '../integration/release.mjs';
const lock=JSON.parse(fs.readFileSync('module-lock.json'));const candidates={};
for(const n of modules){try{candidates[n]=await discover(n)}catch(e){console.error(n,e.message);process.exitCode=1}}
let planned=[];try{planned=plan(lock,candidates)}catch(e){console.error(e.message);process.exitCode=1}
fs.writeFileSync('detection.json',JSON.stringify({mode:'report-only',candidates,planned},null,2));console.log(JSON.stringify({candidates,planned},null,2));
