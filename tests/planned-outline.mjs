import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {lessons} from '../web/course.js';
import {plannedParts,renderPlannedOutline} from '../web/planned-course.mjs';
const planned=plannedParts.flatMap(p=>p.chapters.flatMap(c=>c.lessons));
assert.equal(lessons.length,26);
assert.equal(planned.length,9);
assert.equal(new Set(planned.map(l=>l.id)).size,9);
assert.ok(planned.every(p=>!lessons.some(l=>l.id===p.id)));
const html=await readFile('dist/index.html','utf8');
assert.ok(html.includes(renderPlannedOutline()));
assert.ok(html.includes(renderPlannedOutline('noscript-planned-')));
for(const {id} of planned){
 assert.ok(html.includes('id="planned-'+id+'"'));
 assert.ok(!html.includes('?lesson='+id));
 assert.ok(!html.includes('downloads/'+id+'.py'));
 assert.ok(!html.includes('downloads/'+id+'.ipynb'));
}
assert.match(html,/0 of 26 complete/);
console.log('Planned part: 9 placeholders, no runnable/download routes or completion changes.');
