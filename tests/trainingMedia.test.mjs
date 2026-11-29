import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import ts from 'typescript';

async function loadModule(relativePath) {
  const source = await fs.readFile(new URL(relativePath, import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022},
  }).outputText;
  return import('data:text/javascript;base64,' + Buffer.from(compiled).toString('base64'));
}

const [gym, media] = await Promise.all([
  loadModule('../src/lib/training.ts'),
  loadModule('../src/lib/trainingMedia.ts'),
]);

test('every exercise and equipment variant has its own concrete tutorial and offline illustration', async () => {
  assert(gym.TRAINING_EXERCISES.every(exercise=>Object.hasOwn(media.TRAINING_MEDIA,exercise.id)), 'El catálogo ampliado mantiene todos los tutoriales originales');
  for (const exercise of gym.TRAINING_EXERCISES) {
    const group = media.getTrainingMedia(exercise.id);
    assert.deepEqual(group.tutorials.map(tutorial => tutorial.id).sort(), exercise.variants.map(variant => variant.id).sort(), exercise.name);
    assert.equal(media.getTrainingMedia(`w4-${exercise.id}`), group);
    for (const variant of exercise.variants) {
      const tutorial = media.getTrainingTutorial(exercise.id, variant.id);
      assert.equal(tutorial.label, variant.name);
      assert.match(tutorial.videoId, /^[a-zA-Z0-9_-]{11}$/);
      const videoUrl = new URL(tutorial.url);
      assert.equal(videoUrl.protocol, 'https:');
      assert.equal(videoUrl.hostname, 'www.youtube.com');
      assert.equal(videoUrl.pathname, '/watch');
      assert.equal(videoUrl.searchParams.get('v'), tutorial.videoId);
      const thumbnail = new URL(tutorial.thumbnail);
      assert.equal(thumbnail.protocol, 'https:');
      assert.equal(thumbnail.hostname, 'i.ytimg.com');
      assert.ok(thumbnail.pathname.includes(`/${tutorial.videoId}/`));
      assert.ok(tutorial.title.trim() && tutorial.channel.trim());
      assert.ok(['es', 'en'].includes(tutorial.language));
      assert.equal(media.getTrainingIllustration(exercise.id, variant.id), tutorial.illustration);
      assert.match(tutorial.illustration, /^\.\/training\/[a-z-]+\.svg$/);
      const svg = await fs.readFile(new URL('../public/' + tutorial.illustration.slice(2), import.meta.url), 'utf8');
      assert.match(svg, /^<svg\s/);
      assert.doesNotMatch(svg, /<script\b|<image\b|\bonload\s*=|\bhref\s*=/i);
    }
  }
});

test('assisted-machine tutorial has its own assistance illustration and exact primary-source video',async()=>{
  const tutorial=media.getTrainingTutorial('plan-assisted-pullup','assisted-machine');
  assert.equal(tutorial.videoId,'wFj808u2HWU');
  assert.equal(tutorial.channel,'PureGym');
  assert.equal(tutorial.language,'en');
  assert.equal(tutorial.url,'https://www.youtube.com/watch?v=wFj808u2HWU');
  assert.equal(media.getTrainingTutorial('plan-assisted-pullup','band-assisted'),undefined,'No intercambia equipos distintos');
  const svg=await fs.readFile(new URL('../public/'+tutorial.illustration.slice(2),import.meta.url),'utf8');
  assert.match(svg,/Dominada asistida/);
  assert.doesNotMatch(svg,/<script\b|<image\b|\bonload\s*=|\bhref\s*=/i);
});

test('every four-day-cycle variant has its own matching tutorial and offline illustration',async()=>{
  const compile=source=>ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText;
  const asUrl=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
  const trainingUrl=asUrl(compile(await fs.readFile(new URL('../src/lib/training.ts',import.meta.url),'utf8')));
  const planUrl=asUrl(compile(await fs.readFile(new URL('../src/lib/trainingPlan.ts',import.meta.url),'utf8')).replace(/from ['"]\.\/training['"]/,`from '${trainingUrl}'`));
  const cycle=await import(asUrl(compile(await fs.readFile(new URL('../src/lib/trainingCycle.ts',import.meta.url),'utf8'))
    .replace(/from ['"]\.\/training['"]/,`from '${trainingUrl}'`).replace(/from ['"]\.\/trainingPlan['"]/,`from '${planUrl}'`)));
  for(const routine of cycle.getFourDayTrainingRoutines(0))for(const exercise of routine.exercises)for(const variant of exercise.variants){
    const tutorial=media.getTrainingTutorial(exercise.id,variant.id);
    assert(tutorial,`${routine.name}: ${exercise.id}/${variant.id}`);
    assert.equal(tutorial.label,variant.name);
    assert.equal(media.getTrainingIllustration(exercise.id,variant.id),tutorial.illustration);
    assert.match(tutorial.videoId,/^[a-zA-Z0-9_-]{11}$/);
    const svg=await fs.readFile(new URL('../public/'+tutorial.illustration.slice(2),import.meta.url),'utf8');
    assert.match(svg,/^<svg\s/);assert.match(svg,/<title>.+<\/title>/);
    assert.doesNotMatch(svg,/<script\b|<image\b|\bonload\s*=|\bhref\s*=/i);
  }
});

test('new cycle media distinguishes bands, barbell, chest support and unilateral support',()=>{
  const expected=[
    ['plan-assisted-pullup','assisted-band','JpsiZGnlQ_4','./training/band-assisted-pullup.svg'],
    ['d2-e1','barbell-bench-press','CjHIKDQ4RQo','./training/barbell-bench-press.svg'],
    ['cycle2-chest-supported-row','chest-supported-dumbbells','Nx0TzjgsI-0','./training/chest-supported-row.svg'],
    ['cycle2-bulgarian','bulgarian-supported','TEXl2b3__S4','./training/bulgarian-supported.svg'],
  ];
  for(const [exercise,variant,video,illustration] of expected){
    const tutorial=media.getTrainingTutorial(exercise,variant);
    assert.equal(tutorial.videoId,video);assert.equal(tutorial.illustration,illustration);
    assert.equal(tutorial.channel,'PureGym');assert.equal(tutorial.language,'en');
    assert.equal(tutorial.url,`https://www.youtube.com/watch?v=${video}`);
    assert.equal(tutorial.thumbnail,`https://i.ytimg.com/vi/${video}/hqdefault.jpg`);
  }
  assert.notEqual(media.getTrainingIllustration('plan-assisted-pullup','assisted-band'),media.getTrainingIllustration('plan-assisted-pullup','assisted-machine'));
  assert.notEqual(media.getTrainingIllustration('d2-e1','barbell-bench-press'),media.getTrainingIllustration('d2-e1','machine-chest-press'));
  assert.notEqual(media.getTrainingIllustration('cycle2-chest-supported-row','chest-supported-dumbbells'),media.getTrainingIllustration('d3-e2','cable-row'));
});

test('unknown exercise or equipment never opens another variant as its tutorial', async () => {
  for (const id of ['__proto__', 'constructor', 'not-an-exercise']) {
    assert.equal(media.getTrainingMedia(id), undefined);
    assert.equal(media.getTrainingTutorial(id), undefined);
    assert.equal(media.getTrainingIllustration(id), './training/strength.svg');
  }
  assert.equal(media.getTrainingTutorial('d1-e1', 'not-a-variant'), undefined);
  await fs.access(new URL('../public/training/strength.svg', import.meta.url));
});
