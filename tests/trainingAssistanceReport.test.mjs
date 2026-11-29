import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import ts from 'typescript';

const compile=source=>ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText;
const data=code=>`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`;
const trainingUrl=data(compile(await fs.readFile(new URL('../src/lib/training.ts',import.meta.url),'utf8')));
const gym=await import(trainingUrl);
const clarificationsUrl=data(compile(await fs.readFile(new URL('../src/lib/trainingClarifications.ts',import.meta.url),'utf8')));
const reportSource=compile(await fs.readFile(new URL('../src/lib/trainingReport.ts',import.meta.url),'utf8'))
  .replace(/from ['"]\.\/training['"]/,`from '${trainingUrl}'`)
  .replace(/from ['"]\.\/trainingClarifications['"]/,`from '${clarificationsUrl}'`);
const {trainingReport}=await import(data(reportSource));
const stamp=date=>Date.parse(`${date}T09:00:00-03:00`);
const inline=value=>typeof value==='string'?value:'';
const quote=value=>`> ${value}`;
function session({id,date,sets,variant='assisted-machine',assisted=true,warmup=true}){
  const definition={...structuredClone(gym.TRAINING_EXERCISES[0]),id:assisted?'plan-assisted-pullup':'custom-resistance',name:assisted?'Dominada asistida':'Remo con carga',hasWarmupSet:warmup,variants:[{id:variant,name:assisted?'Dominada asistida':'Remo con carga'}]};
  const routine={id:'report-routine',name:'Rutina registrada',createdAt:stamp(date),day:1,exercises:[definition]};
  let value=gym.createTrainingSession({id,date,day:1,week:1,now:stamp(date),routine});
  const complete=(setId,loadKg,reps,offset)=>{
    value=gym.updateTrainingSet(value,0,setId,{loadKg,reps});
    value=gym.completeTrainingSet(value,0,setId,stamp(date)+offset);
  };
  if(warmup)complete('s0',90,8,1000);
  sets.forEach((set,index)=>complete(`s${index+1}`,set[0],set[1],2000+index*1000));
  return gym.finishTrainingSession(value,stamp(date)+100000);
}
const report=(records,date='2026-11-05',clarifications={})=>trainingReport(records,[date],stamp(date)+120000,inline,quote,clarifications).lines.join('\n');

test('assistance report labels factual kg and compares lower assistance with the actual repetitions',()=>{
  const previous=session({id:'prior',date:'2026-11-03',sets:[[60,8],[40,10]]});
  const current=session({id:'current',date:'2026-11-05',sets:[[50,8],[30,6],[30,8]]});
  const records={prior:previous,current},original=structuredClone(records);
  const text=report(records);
  assert.match(text,/S0 · Aproximación: \*\*90 kg de asistencia\*\* · 8 repeticiones/);
  assert.match(text,/S1 · Serie efectiva: \*\*50 kg de asistencia\*\* · 8 repeticiones/);
  assert.match(text,/Menor asistencia efectiva registrada en esta sesión: \*\*30 kg de asistencia\*\* \(6, 8 repeticiones registradas en esas series\)/);
  assert.match(text,/Registro anterior de la misma variante \(2026-11-03\): \*\*40 kg de asistencia\*\* \(10 repeticiones registradas/);
  assert.match(text,/Diferencia de asistencia: \*\*-10 kg\*\*/);
  assert.match(text,/Menos asistencia no implica una ganancia automática de fuerza/);
  assert.match(text,/Series efectivas completadas: \*\*3\*\*\. Aproximaciones completadas: \*\*1\*\*/);
  assert.doesNotMatch(text,/Mayor carga efectiva|Diferencia: \*\*\+|mejoró|más fuerte/);
  assert.deepEqual(records,original,'El reporte no convierte ni reescribe kilos de asistencia');
});

test('assistance comparisons require the same variant and never treat missing assistance as zero',()=>{
  const different=session({id:'different',date:'2026-11-04',sets:[[20,8]],variant:'other-machine'});
  const current=session({id:'current',date:'2026-11-05',sets:[[null,8]],warmup:false});
  const text=report({different,current});
  assert.match(text,/Serie efectiva: \*\*Sin asistencia registrada\*\* · 8 repeticiones/);
  assert.doesNotMatch(text,/Menor asistencia efectiva|Registro anterior de la misma variante|\*\*0 kg/);
  const withLoad=session({id:'loaded',date:'2026-11-05',sets:[[30,8]],warmup:false});
  assert.doesNotMatch(report({different,loaded:withLoad}),/Menor asistencia efectiva|Registro anterior de la misma variante/,'Una máquina diferente no da una comparación');
});

test('ordinary resistance report keeps the existing maximum-load comparison wording and raw values',()=>{
  const previous=session({id:'prior',date:'2026-11-03',sets:[[10,10]],assisted:false,variant:'machine'});
  const current=session({id:'current',date:'2026-11-05',sets:[[12,8],[15,6]],assisted:false,variant:'machine'});
  const records={prior:previous,current},original=structuredClone(records),text=report(records);
  assert.match(text,/S1 · Serie efectiva: \*\*12 kg\*\* · 8 repeticiones/);
  assert.ok(text.includes('- Mayor carga efectiva registrada en esta sesión: **15 kg**. Registro anterior de la misma variante (2026-11-03): **10 kg**. Diferencia: **+5 kg**; revisar junto a las repeticiones y sensaciones.'));
  assert.doesNotMatch(text,/kg de asistencia|Menor asistencia efectiva/);
  assert.deepEqual(records,original);
});

test('clarified band history reports repetitions and original notes without pretending its old number was kg of assistance',()=>{
  const current=session({id:'bands',date:'2026-06-15',sets:[[3,6],[3,7]]});
  current.exercises[0].notes='Combinación de bandas identificada por colores.';
  const records={bands:current},original=structuredClone(records);
  const text=report(records,'2026-06-15',{trainingBandAssistanceClarifiedThrough:'2026-06-15'});
  assert.match(text,/\*\*Dominadas con bandas\*\*/);
  assert.match(text,/Valor original 3 en campo kg; ayuda con bandas, sin equivalencia en kg/);
  assert.match(text,/S1 · Serie efectiva: \*\*Ayuda con bandas · sin equivalencia en kg\*\* · 6 repeticiones/);
  assert.match(text,/S2 · Serie efectiva: \*\*Ayuda con bandas · sin equivalencia en kg\*\* · 7 repeticiones/);
  assert.match(text,/Combinación de bandas identificada por colores/);
  assert.match(text,/Series efectivas completadas: \*\*2\*\*\. Aproximaciones completadas: \*\*1\*\*/);
  assert.doesNotMatch(text,/\*\*3 kg de asistencia\*\*|\*\*90 kg de asistencia\*\*|Menor asistencia efectiva|Diferencia de asistencia/);
  assert.deepEqual(records,original);
  const withoutOptIn=report(records,'2026-06-15');
  assert.match(withoutOptIn,/\*\*3 kg de asistencia\*\*/,'A note alone never changes a stored unit.');
});

test('machine and band assistance stay separate in comparisons across the clarification cutoff',()=>{
  const old=session({id:'old',date:'2026-06-10',sets:[[3,8]]});
  const machine=session({id:'machine',date:'2026-06-20',sets:[[40,8]]});
  const clarification={trainingBandAssistanceClarifiedThrough:'2026-06-15'};
  const machineText=report({old,machine},'2026-06-20',clarification);
  assert.match(machineText,/\*\*40 kg de asistencia\*\*/);
  assert.doesNotMatch(machineText,/Registro anterior de la misma variante|Diferencia de asistencia|Menor asistencia efectiva/);
  const band=session({id:'band',date:'2026-06-22',sets:[[null,8]],variant:'assisted-band',warmup:false});
  const bandText=report({old,machine,band},'2026-06-22',clarification);
  assert.match(bandText,/Ayuda con bandas · sin equivalencia en kg/);
  assert.doesNotMatch(bandText,/Registro anterior de la misma variante|Diferencia de asistencia|Menor asistencia efectiva|Sin asistencia registrada/);
});

function benchSession(id,date,load){
  let value=gym.createTrainingSession({id,date,day:2,week:1,now:stamp(date)});
  value=gym.updateTrainingSet(value,0,'s0',{loadKg:5,reps:8});
  value=gym.completeTrainingSet(value,0,'s0',stamp(date)+1000);
  value=gym.updateTrainingSet(value,0,'s1',{loadKg:load,reps:10});
  value=gym.completeTrainingSet(value,0,'s1',stamp(date)+2000);
  return gym.finishTrainingSession(value,stamp(date)+100000);
}

test('bench plate units are projected once, compared consistently and leave stored weights intact',()=>{
  const previous=benchSession('previous','2026-06-10',10),current=benchSession('current','2026-06-15',12.5);
  const records={previous,current},original=structuredClone(records);
  const clarification={trainingBenchPressClarifiedThrough:'2026-06-15',trainingBenchOneSideThrough:'2026-06-15'};
  const text=report(records,'2026-06-15',clarification);
  assert.match(text,/\*\*Press de banca con barra\*\*/);
  assert.match(text,/original × 2.*sin incluir la barra/);
  assert.match(text,/S1 · Serie efectiva: \*\*25 kg\*\* · 10 repeticiones/);
  assert.match(text,/Registro anterior de la misma variante \(2026-06-10\): \*\*20 kg\*\*\. Diferencia: \*\*\+5 kg\*\*/);
  assert.doesNotMatch(text,/\*\*50 kg\*\*/,'The report applies the unit projection exactly once.');
  assert.deepEqual(records,original);
});

test('ambiguous source decimals remain visible at four decimals and do not become rounded comparative loads',()=>{
  const previous=benchSession('previous','2026-06-10',10),current=benchSession('current','2026-06-15',17.5015);
  const records={previous,current},original=structuredClone(records);
  const text=report(records,'2026-06-15',{trainingBenchPressClarifiedThrough:'2026-06-15',trainingBenchOneSideThrough:'2026-06-15'});
  assert.match(text,/S1 · Serie efectiva: \*\*Valor original: 17,5015 \(sin carga simple confirmada\)\*\* · 10 repeticiones/);
  assert.match(text,/Valor compuesto legacy: aclaraste un cambio de carga en la misma serie\. Sin desglose confirmado para cada registro/);
  assert.match(text,/más de tres decimales quedan sin convertir.*revisión antes de compararlos/);
  assert.doesNotMatch(text,/\*\*17,5 kg\*\*|\*\*35,003 kg\*\*|Mayor carga efectiva|Diferencia:|Registro anterior de la misma variante/);
  assert.deepEqual(records,original);
});

test('new-cycle bench records on the cutoff date are not doubled again',()=>{
  const current=benchSession('current','2026-06-15',25);
  current.routineId='cycle2-upper-a';
  current.exercises[0].variantId='barbell-bench-press';
  current.exercises[0].name='Press de banca con barra';
  current.exercises[0].sourceExerciseId='cycle2-upper-a-d2-e1';
  const text=report({current},'2026-06-15',{trainingBenchPressClarifiedThrough:'2026-06-15',trainingBenchOneSideThrough:'2026-06-15'});
  assert.match(text,/S1 · Serie efectiva: \*\*25 kg\*\* · 10 repeticiones/);
  assert.doesNotMatch(text,/Aclarado por vos|original × 2|\*\*50 kg\*\*/);
});

test('a confirmed split-load set is one series with its actual segment repetitions, not ten repetitions at its highest load',()=>{
  const previous=benchSession('previous','2026-06-10',20),current=benchSession('current','2026-06-15',25);
  for(const value of [previous,current]){
    value.routineId='cycle2-upper-a';value.exercises[0].variantId='barbell-bench-press';
    value.exercises[0].name='Press de banca con barra';value.exercises[0].sourceExerciseId='cycle2-upper-a-d2-e1';
  }
  current.exercises[0].sets[1]={...current.exercises[0].sets[1],loadKg:null,reps:10,segments:[{loadKg:24,reps:6},{loadKg:20,reps:4}]};
  const records={previous,current},original=structuredClone(records),text=report(records,'2026-06-15');
  assert.match(text,/Series efectivas completadas: \*\*1\*\*\. Aproximaciones completadas: \*\*1\*\*/);
  assert.match(text,/S1 · Serie efectiva · carga por tramos: \*\*6×24 \+ 4×20 kg de discos \(ambos lados, sin barra\)\*\* · \*\*10 repeticiones en una sola serie\*\*/);
  assert.match(text,/no entran en la comparación de cargas constantes/);
  assert.doesNotMatch(text,/Mayor carga efectiva|Registro anterior de la misma variante|Diferencia:|\*\*24 kg\*\* · 10 repeticiones/);
  assert.deepEqual(records,original);
});

test('a confirmed historical split bench set gets plate conversion exactly once for each segment',()=>{
  const current=benchSession('current','2026-06-15',12);
  current.exercises[0].sets[1]={...current.exercises[0].sets[1],loadKg:null,reps:10,segments:[{loadKg:12,reps:6},{loadKg:10,reps:4}]};
  const records={current},original=structuredClone(records);
  const text=report(records,'2026-06-15',{trainingBenchPressClarifiedThrough:'2026-06-15',trainingBenchOneSideThrough:'2026-06-15'});
  assert.match(text,/6×24 \+ 4×20 kg de discos/);
  assert.doesNotMatch(text,/6×48|4×40|Mayor carga efectiva|Diferencia:/);
  assert.deepEqual(records,original);
});
