// Planned curriculum is intentionally separate from runnable lesson IDs,
// exports, navigation and progress until real exercises are verified.
export const plannedParts = [{
  id: 'distributed-ml',
  title: 'Distributed ML',
  issue: 'https://github.com/snowch/pytorch-lab/issues/10',
  chapters: [
    {title: 'Distributed training foundations', lessons: [
      {id:'launch-ranks',title:'Launch ranks with torchrun'},
      {id:'distributed-collectives',title:'Communicate with collectives'},
      {id:'distributed-data-parallel',title:'Train with DistributedDataParallel'},
      {id:'distributed-data-checkpoints',title:'Split data, evaluate and checkpoint'},
    ]},
    {title: 'Scale models and inference', lessons: [
      {id:'shard-model-state',title:'Shard parameters and optimizer state'},
      {id:'tensor-parallelism',title:'Partition tensor computation'},
      {id:'pipeline-inference',title:'Partition an inference pipeline'},
      {id:'distributed-profiling',title:'Profile and choose a distributed strategy'},
      {id:'distributed-capstone',title:'Distributed ML capstone'},
    ]},
  ],
}];

const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function renderPlannedOutline(prefix='planned-'){
 return plannedParts.map(part=>`<section class="planned-part" aria-labelledby="${prefix+part.id}"><h2 id="${prefix+part.id}">${escape(part.title)} (planned)</h2><p>These lessons are planned, not runnable yet. They do not count toward course completion.</p><div class="planned-chapters">${part.chapters.map(chapter=>`<section><h3>${escape(chapter.title)}</h3><ul>${chapter.lessons.map(lesson=>`<li id="${prefix+lesson.id}">${escape(lesson.title)}</li>`).join('')}</ul></section>`).join('')}</div><p><a href="${escape(part.issue)}">View the distributed ML implementation plan (issue #10)</a></p></section>`).join('');
}
