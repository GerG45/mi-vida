import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';

const cache=new Map();
async function moduleUrl(file){
  if(cache.has(file))return cache.get(file);
  let code=ts.transpileModule(await fs.readFile(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText;
  for(const match of [...code.matchAll(/from\s+(['"])(\.[^'"]+)\1/g)])code=code.replace(match[0],`from ${JSON.stringify(await moduleUrl(path.resolve(path.dirname(file),match[2]+'.ts')))}`);
  const url='data:text/javascript;base64,'+Buffer.from(code).toString('base64');cache.set(file,url);return url;
}
const library=name=>moduleUrl(fileURLToPath(new URL(`../src/lib/${name}.ts`,import.meta.url)));
const training=await import(await library('training'));
const cycle=await import(await library('trainingCycle'));
const oldPlan=await import(await library('trainingPlan'));
const now=Date.parse('2027-04-12T12:00:00Z');
const routineSession=(routine,id,date='2027-04-12',sessions={})=>training.createTrainingSession({id,date,week:1,day:routine.day,routine,sessions,now});
const record=(session,index,setId,loadKg=10,reps=8)=>{
  if(setId!=='s0'&&session.exercises[index].sets.some(set=>set.kind==='warmup'&&set.completedAt===null))session=record(session,index,'s0',loadKg,reps);
  return training.completeTrainingSet(training.updateTrainingSet(session,index,setId,{loadKg,reps}),index,setId,session.startedAt+1000);
};

test('four-day cycle supplies four distinct main routines and a separate Monday practice, all roundtrip safely',()=>{
  const routines=cycle.getFourDayTrainingRoutines(now),main=routines.filter(item=>item.id!==cycle.FOUR_DAY_OPTIONAL_ID);
  assert.equal(cycle.FOUR_DAY_PLAN_ID,'pullups-strength-v2');
  assert.deepEqual(cycle.fourDayTrainingPlan.primaryWeekdays,[2,4,5,6]);
  assert.equal(cycle.fourDayTrainingPlan.durationMin,75);
  assert.equal(routines.length,5);assert.equal(main.length,4);
  assert.deepEqual(main.map(item=>item.day),[1,2,3,4]);
  assert.equal(new Set(routines.map(item=>item.id)).size,5);
  const oldIds=new Set(oldPlan.getMonthlyTrainingRoutines(now).map(item=>item.id));
  assert(routines.every(item=>!oldIds.has(item.id)),'New routines do not replace old catalog IDs');
  for(const [index,routine] of routines.entries()){
    assert.deepEqual(training.normalizeTrainingRoutine(JSON.parse(JSON.stringify(routine)),routine.id),routine);
    const session=routineSession(routine,`roundtrip-${index}`);
    assert.equal(session.day,routine.day);assert.equal(session.routineId,routine.id);
    assert.deepEqual(training.normalizeTrainingSession(JSON.parse(JSON.stringify(session)),session.id),session);
    assert(session.exercises.every(exercise=>exercise.sets.every(set=>set.completedAt===null&&set.reps===null&&set.durationSeconds===null)));
    assert(routine.exercises.some(exercise=>/core/i.test(exercise.primaryMuscle)||['d1-e7','d2-e7','d3-e7'].includes(exercise.id)),'Each routine includes core');
    assert(routine.exercises.every(exercise=>exercise.restSeconds===120));
  }
  assert.throws(()=>training.createTrainingSession({id:'missing-four',date:'2027-04-12',week:1,day:4,now}),/rutina/);
});

test('cycle keeps S0 separate, gives warmups one minute and working sets two, without completing another set',()=>{
  for(const routine of cycle.getFourDayTrainingRoutines(now)){
    const index=routine.exercises.findIndex(exercise=>exercise.hasWarmupSet);assert(index>=0);
    const original=routineSession(routine,`rest-${routine.id}`),snapshot=structuredClone(original);
    const warmup=record(original,index,'s0');
    assert.equal(training.getRestRemaining(warmup,original.startedAt+1000),60);
    assert.equal(training.getTrainingSummary(warmup).completedSets,0);
    assert(warmup.exercises[index].sets.filter(set=>set.kind==='working').every(set=>set.completedAt===null));
    const working=record(warmup,index,'s1');
    assert.equal(training.getRestRemaining(working,original.startedAt+1000),120);
    assert.equal(training.getTrainingSummary(working).completedSets,1);
    assert.deepEqual(original,snapshot);
  }
});

test('new routine copies and new sessions preserve the previous catalog, routines, loads and factual history',()=>{
  const definitions=structuredClone(training.TRAINING_EXERCISES),oldRoutines=oldPlan.getMonthlyTrainingRoutines(now),oldSnapshot=structuredClone(oldRoutines);
  const first=cycle.getFourDayTrainingRoutines(now),second=cycle.getFourDayTrainingRoutines(now+1000),secondSnapshot=structuredClone(second);
  first[0].exercises[0].name='Only this copy';first[0].exercises[0].variants[0].name='Only this variant';
  assert.deepEqual(second,secondSnapshot);assert.equal(second[0].createdAt,now+1000);
  let old=training.createTrainingSession({id:'original-leg-press',date:'2027-04-05',week:1,day:1,now:now-7*86400000,restSeconds:null});
  old=training.changeTrainingVariant(old,0,'leg-press');old=record(record(old,0,'s0',20),0,'s1',65,9);
  old.exercises[0].notes='Same equipment';old.notes='Original session note';
  const sessions={old},sessionSnapshot=structuredClone(sessions);
  const next=routineSession(second[1],'next-leg-press','2027-04-12',sessions);
  assert.equal(next.exercises[0].variantId,'leg-press');
  assert.equal(next.exercises[0].sets.find(set=>set.id==='s1').loadKg,65);
  assert(next.exercises[0].sets.every(set=>set.completedAt===null&&set.reps===null));
  assert.deepEqual(sessions,sessionSnapshot);assert.deepEqual(oldRoutines,oldSnapshot);assert.deepEqual(training.TRAINING_EXERCISES,definitions);
});

test('new exercise and assistance variants do not borrow loads from another movement or machine',()=>{
  let old=training.createTrainingSession({id:'previous-pull',date:'2027-04-05',week:1,day:3,now:now-7*86400000});
  old=record(old,1,'s1',32,9);
  const machine=oldPlan.getMonthlyTrainingRoutines(now)[1];let oldAssistance=routineSession(machine,'machine-pull','2027-04-06');oldAssistance=record(oldAssistance,0,'s1',24,8);
  const original=structuredClone({old,oldAssistance});
  const next=routineSession(cycle.getFourDayTrainingRoutines(now)[2],'new-upper','2027-04-12',{old,oldAssistance});
  const newRow=next.exercises.find(item=>item.exerciseId==='cycle2-chest-supported-row');
  assert(newRow);assert(newRow.sets.every(set=>set.loadKg===null));
  const band=next.exercises.find(item=>item.exerciseId==='plan-assisted-pullup');
  assert.equal(band.variantId,'assisted-band');assert(band.sets.every(set=>set.loadKg===null));
  assert.deepEqual({old,oldAssistance},original);
});

test('four-day routine IDs control rotation while Monday practice and older programs do not advance it',()=>{
  const routines=cycle.getFourDayTrainingRoutines(now),ids=cycle.getTrainingProgramRoutineIds(cycle.FOUR_DAY_PLAN_ID);
  assert.deepEqual(ids,routines.slice(0,4).map(item=>item.id));
  for(const [index,routine] of routines.slice(0,4).entries()){
    const previous=record(routineSession(routine,`main-${index}`,'2027-04-05'),0,'s1');
    const optional=record(routineSession(routines[4],`optional-${index}`,'2027-04-06'),0,'s1');
    const foreign=record(routineSession(oldPlan.getMonthlyTrainingRoutines(now)[1],`foreign-${index}`,'2027-04-07'),0,'s1');
    const sessions={previous,optional,foreign},snapshot=structuredClone(sessions);
    assert.equal(training.getTrainingDaySuggestion(sessions,'2027-04-12',{routineIds:ids}).day,(index+1)%4+1);
    assert.deepEqual(sessions,snapshot);
  }
  const fourth=routineSession(routines[3],'today-four');
  assert.equal(training.getTrainingDaySuggestion({fourth},'2027-04-12',{routineIds:ids}).day,4,'Same-day session is resumed as recorded');
  assert.equal(cycle.getTrainingProgram(oldPlan.monthlyTrainingPlan.id).id,oldPlan.monthlyTrainingPlan.id);
  assert.equal(cycle.getTrainingProgram('unknown'),undefined);
  assert.deepEqual(cycle.getTrainingProgramRoutines('unknown'),[]);
});
test('calendar weekdays keep upper and lower sessions stable even after a missed workout',()=>{
  assert.equal(cycle.getFourDayRoutineDay('2027-04-13'),1);
  assert.equal(cycle.getFourDayRoutineDay('2027-04-15'),2);
  assert.equal(cycle.getFourDayRoutineDay('2027-04-16'),3);
  assert.equal(cycle.getFourDayRoutineDay('2027-04-17'),4);
  for(const date of ['2027-04-12','2027-04-14','2027-04-18','2027-02-30','bad'])assert.equal(cycle.getFourDayRoutineDay(date),undefined);
});
