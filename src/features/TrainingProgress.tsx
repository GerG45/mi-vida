import {useState} from 'react';
import {TRAINING_EXERCISES,TRAINING_WEEKS,getPreviousExercise,getReusableTrainingLoad,isTrainingAssistanceExercise,isTrainingBandAssistanceExercise,type TrainingExerciseLog,type TrainingSession,type TrainingSessions,type TrainingSet} from '../lib/training';
import {getDateAccess} from '../lib/datePolicy';

const dateLabel=(date:string)=>new Date(`${date}T12:00:00`).toLocaleDateString('es-AR',{day:'numeric',month:'short'});
const number=(value:number)=>value.toLocaleString('es-AR',{maximumFractionDigits:20,useGrouping:false});
const statusLabel={active:'En curso',paused:'En pausa',completed:'Finalizada',abandoned:'Interrumpida',imported:'Importada'};
const isBench=(exercise:Pick<TrainingExerciseLog,'exerciseId'|'variantId'>)=>exercise.exerciseId==='d2-e1'&&exercise.variantId==='barbell-bench-press';
const workingSets=(exercise:TrainingExerciseLog)=>exercise.sets.filter(set=>set.kind==='working'&&set.completedAt!==null);
const anomalousLoad=(set:TrainingSet)=>set.loadKg!==null&&getReusableTrainingLoad(set.loadKg)===null;

function ProgressIcon({size=20}:{size?:number}){
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 4v16h16M8 15l4-5 4 2 4-7"/></svg>;
}

/** Literal set detail; segmented work never becomes a fictitious constant load. */
export function trainingProgressSetLabel(set:TrainingSet,exercise:TrainingExerciseLog):string {
  if(isTrainingBandAssistanceExercise(exercise))return `${set.reps===null?'Repeticiones sin registrar':`${number(set.reps)} repeticiones`} · bandas`;
  if(set.segments){
    const parts=set.segments.map(segment=>`${number(segment.reps)}×${segment.loadKg===null?'sin carga registrada':`${number(segment.loadKg)} kg`}`).join(' + ');
    return `${parts} · ${set.segments.reduce((sum,segment)=>sum+segment.reps,0)} repeticiones, una sola serie`;
  }
  const count=set.reps!==null?` · ${number(set.reps)} repeticiones`:set.durationSeconds!==null?` · ${number(set.durationSeconds)} s`:'';
  if(anomalousLoad(set))return `Valor compuesto histórico: ${number(set.loadKg!)} en campo kg${count}; sin carga simple confirmada`;
  const load=set.loadKg===null?'Sin carga registrada':`${number(set.loadKg)} kg${isTrainingAssistanceExercise(exercise)?' de asistencia':''}`;
  return `${load}${count}`;
}

export function PreviousLoad({previous}:{previous:ReturnType<typeof getPreviousExercise>}){
  if(!previous)return null;
  const record=previous as unknown as {exercise?:TrainingExerciseLog;date?:string;session?:TrainingSession;sets?:TrainingExerciseLog['sets'];notes?:string};
  const item=record.exercise??record as unknown as TrainingExerciseLog;
  const sets=item.sets?.filter(set=>set.kind==='working'&&set.completedAt!==null)??[];
  if(!sets.length)return null;
  const bands=isTrainingBandAssistanceExercise(item);
  return <div className="gym-previous"><ProgressIcon size={18}/><div>
    <strong>La última vez{record.date?` · ${dateLabel(record.date)}`:''}</strong>
    <span>{sets.map(set=>trainingProgressSetLabel(set,item)).join('  ·  ')}</span>
    {isBench(item)&&<small>Unidad de banca: discos de ambos lados, sin incluir la barra.</small>}
    {bands&&<small>Compará sólo la misma combinación de bandas, con igual colocación. No hay equivalencia en kg.</small>}
    {sets.some(set=>set.segments)&&<small>Cada desglose corresponde a una sola serie. No se precarga un peso promedio.</small>}
    {!bands&&sets.some(anomalousLoad)&&<small>El valor compuesto permanece en el historial y necesita revisión; no se precarga como un peso.</small>}
    {item.notes&&<small>{item.notes}</small>}
  </div></div>;
}

type ExerciseRecord={session:TrainingSession;exercise:TrainingExerciseLog;sets:TrainingSet[]};
type ChartPoint={date:string;value:number};

/** One comparable value per date, excluding imported, mixed-load and anomalous scalar sets. */
function progressPoints(records:ExerciseRecord[],bands:boolean,assistance:boolean):ChartPoint[]{
  const byDate=new Map<string,number[]>();
  for(const record of records){
    if(record.session.status==='imported')continue;
    const values=bands?record.sets.filter(set=>(set.reps??0)>0).map(set=>set.reps!):record.sets.filter(set=>!set.segments&&getReusableTrainingLoad(set.loadKg)!==null).map(set=>set.loadKg!);
    if(!values.length)continue;
    byDate.set(record.session.date,[...byDate.get(record.session.date)??[],...values]);
  }
  return [...byDate].sort(([left],[right])=>left.localeCompare(right)).slice(-10).map(([date,values])=>({date,value:assistance?Math.min(...values):Math.max(...values)}));
}

export function TrainingHistory({sessions,historyExercise,setHistoryExercise,onOpen}:{sessions:TrainingSessions;historyExercise:string;setHistoryExercise:(id:string)=>void;onOpen:(id:string)=>void}){
  const all=Object.values(sessions).sort((a,b)=>b.date.localeCompare(a.date)||b.startedAt-a.startedAt);
  const exerciseNames=new Map<string,string>();
  for(const item of [...all.flatMap(session=>session.exercises.map(exercise=>({id:exercise.exerciseId,name:exercise.name}))),...TRAINING_EXERCISES])if(!exerciseNames.has(item.id))exerciseNames.set(item.id,item.name);
  const exercises=[...exerciseNames].map(([id,name])=>({id,name}));
  const records:ExerciseRecord[]=all.slice().reverse().flatMap(session=>session.exercises.filter(exercise=>exercise.exerciseId===historyExercise).map(exercise=>({session,exercise,sets:workingSets(exercise)})))
    .filter(record=>record.sets.length||(record.session.status==='imported'&&record.exercise.sets.some(set=>set.loadKg!==null)));
  const variants=[...new Set(records.map(record=>record.exercise.variantId))];
  const [variant,setVariant]=useState('');
  const chosenVariant=variants.includes(variant)?variant:variants.at(-1);
  const selectedRecords=records.filter(record=>record.exercise.variantId===chosenVariant);
  const bands=isTrainingBandAssistanceExercise({exerciseId:historyExercise,variantId:chosenVariant??''});
  const assistance=isTrainingAssistanceExercise({exerciseId:historyExercise})&&!bands;
  const points=progressPoints(selectedRecords,bands,assistance);
  const max=Math.max(...points.map(point=>point.value),1);
  const hasSegments=selectedRecords.some(record=>record.sets.some(set=>set.segments));
  const hasAnomalies=!bands&&selectedRecords.some(record=>record.sets.some(anomalousLoad));
  const hasUnknownLoad=all.some(session=>session.status==='imported'&&session.exercises.some(exercise=>exercise.exerciseId===historyExercise&&exercise.sets.some(set=>set.loadKg!==null)));
  const totalSets=all.reduce((sum,session)=>sum+session.exercises.reduce((sub,exercise)=>sub+workingSets(exercise).length,0),0);
  const rpes=all.filter(session=>session.status!=='imported').flatMap(session=>session.exercises.map(exercise=>exercise.rpe)).filter((value):value is number=>value!==null);
  const discomforts=all.filter(session=>session.status!=='imported').flatMap(session=>session.exercises.map(exercise=>exercise.discomfort)).filter((value):value is number=>value!==null);
  const avg=(values:number[])=>values.length?(values.reduce((sum,value)=>sum+value,0)/values.length).toFixed(1):'—';
  const variantName=(id:string)=>TRAINING_EXERCISES.find(exercise=>exercise.id===historyExercise)?.variants.find(item=>item.id===id)?.name??selectedRecords.find(record=>record.exercise.variantId===id)?.exercise.name??records.find(record=>record.exercise.variantId===id)?.exercise.name??id;
  const chartDescription=bands?'Mejor serie de dominadas con bandas, en repeticiones':assistance?'Menor asistencia de máquina registrada, en kg':'Cargas constantes máximas de series efectivas, en kg';
  const chartUnit=bands?' repeticiones':assistance?' kg de asistencia':' kg';
  return <div className="gym-history">
    <div className="gym-metrics"><div><span>Entrenamientos con series</span><strong>{all.filter(session=>session.status!=='imported'&&session.exercises.some(exercise=>workingSets(exercise).length)).length}</strong></div><div><span>Series efectivas registradas</span><strong>{totalSets}</strong></div><div><span>Esfuerzo promedio</span><strong>{avg(rpes)}<small> / 10</small></strong></div><div><span>Molestia promedio</span><strong>{avg(discomforts)}<small> / 10</small></strong></div></div>
    <section className="gym-chart-panel">
      <div className="gym-panel-heading"><div><p className="eyebrow">PASO A PASO</p><h2>Lo que vas construyendo.</h2></div><ProgressIcon size={25}/></div>
      <label className="gym-chart-select"><span>Ejercicio</span><select value={historyExercise} onChange={event=>setHistoryExercise(event.target.value)}>{exercises.map(exercise=><option key={exercise.id} value={exercise.id}>{exercise.name}</option>)}</select></label>
      {variants.length>1&&<label className="gym-chart-select"><span>Variante</span><select value={chosenVariant} onChange={event=>setVariant(event.target.value)}>{variants.map(id=><option key={id} value={id}>{variantName(id)}</option>)}</select></label>}
      {isBench({exerciseId:historyExercise,variantId:chosenVariant??''})&&<p className="gym-muted">Unidad de banca: discos de ambos lados, sin incluir la barra.</p>}
      {bands&&<p className="gym-muted">El gráfico muestra la mejor serie en repeticiones de cada fecha. Compará sólo la misma combinación de bandas, marca y colocación; las notas conservan esa referencia. No hay equivalencia en kg ni comparación con la máquina.</p>}
      {points.length?<>
        <div className="gym-load-chart" role="img" aria-label={`${chartDescription}: ${points.map(point=>`${dateLabel(point.date)}, ${number(point.value)}${chartUnit}`).join('; ')}`}>
          <svg viewBox="0 0 600 180" preserveAspectRatio="none"><path className="gym-chart-grid" d="M20 25H580M20 85H580M20 145H580"/><polyline points={points.map((point,index)=>`${points.length===1?300:20+index*560/(points.length-1)},${145-point.value/max*115}`).join(' ')}/>{points.map((point,index)=><circle key={point.date} cx={points.length===1?300:20+index*560/(points.length-1)} cy={145-point.value/max*115} r="5"/>)}</svg>
        </div>
        {assistance&&<p className="gym-muted">Son kg de ayuda en la misma máquina. Más kg facilitan la dominada; compará la asistencia junto con repeticiones y control.</p>}
        <div className="gym-chart-caption"><span>{dateLabel(points[0].date)}</span><strong>{number(points.at(-1)!.value)}{chartUnit} · última fecha</strong><span>{dateLabel(points.at(-1)!.date)}</span></div>
      </>:<div className="gym-empty"><ProgressIcon size={38}/><h3>Cada registro empieza algo.</h3><p>{hasSegments||hasAnomalies?'Tus registros se conservan abajo. El gráfico compara sólo series con una carga constante confirmada.':hasUnknownLoad?'Tus cargas importadas están en el historial. El gráfico empieza con nuevas series de repeticiones confirmadas.':bands?'Cuando registres repeticiones con bandas, vas a ver tu recorrido por fecha.':'Cuando completes series con carga, vas a ver acá tu evolución. La aproximación se mantiene separada.'}</p></div>}
      {hasSegments&&<p className="gym-muted">Las series con cambios de carga se muestran por tramos y cuentan como una sola serie. Quedan fuera de la comparación de cargas constantes; no se inventa un peso promedio.</p>}
      {hasAnomalies&&<p className="gym-muted">Los valores compuestos históricos se conservan tal como fueron escritos, sin convertirlos ni redondearlos. No se usan como una carga simple en el gráfico.</p>}
      <div className="gym-load-records">{selectedRecords.slice(-10).reverse().map(record=>{
        const sets=record.session.status==='imported'?record.exercise.sets.filter(set=>set.kind==='working'&&set.loadKg!==null):record.sets;
        return <div key={`${record.session.id}-${record.exercise.exerciseId}`}><span>{dateLabel(record.session.date)}</span><strong>{sets.map(set=>`${set.id.toUpperCase()}: ${trainingProgressSetLabel(set,record.exercise)}`).join(' · ')}{record.exercise.notes&&<small style={{display:'block',whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{record.exercise.notes}</small>}</strong><small>{record.session.status==='imported'?'Importado · repeticiones no confirmadas':record.exercise.rpe!==null?`RPE ${record.exercise.rpe}`:''}</small></div>;
      })}</div>
    </section>
    <section className="gym-history-list"><div className="gym-panel-heading"><div><p className="eyebrow">TU HISTORIAL</p><h2>Un entrenamiento a la vez.</h2></div><span>{all.length} sesiones</span></div>{all.length?all.map(session=><button key={session.id} onClick={()=>onOpen(session.id)}><span className="gym-history-date"><strong>{session.status==='imported'?'↥':new Date(`${session.date}T12:00:00`).getDate()}</strong><small>{session.status==='imported'?'gym':new Date(`${session.date}T12:00:00`).toLocaleDateString('es-AR',{month:'short'})}</small></span><span><strong>{session.title}</strong><small>Semana {session.week} · {session.exercises.filter(exercise=>exercise.status==='done').length}/{session.exercises.length} ejercicios · {!getDateAccess(session.date).canExecute&&['active','paused'].includes(session.status)?'Sin cierre · solo consulta':statusLabel[session.status]}</small></span><span>↗</span></button>):<p className="gym-muted">Todavía no hay sesiones registradas. Tu rutina ya está lista para empezar.</p>}</section>
    <section className="gym-weekly-stats"><p className="eyebrow">LAS SEMANAS GUARDADAS</p><h2>Tu recorrido por bloques.</h2><div>{TRAINING_WEEKS.map(week=>{
      const records=all.filter(session=>session.week===week.week&&session.status!=='imported'),done=records.flatMap(session=>session.exercises).filter(exercise=>exercise.status==='done').length,total=records.reduce((sum,session)=>sum+session.exercises.length,0);
      return <article key={week.week}><span>Semana {week.week}</span><strong>{done}/{total}</strong><small>ejercicios hechos en sesiones registradas</small><div><i style={{width:`${total?done/total*100:0}%`}}/></div></article>;
    })}</div><p className="gym-muted">Estos bloques agrupan los números de semana guardados en todos los ciclos. El reporte semanal incluye las series reales, las cargas y tus sensaciones. Un día marcado en la agenda por sí solo no se cuenta como entrenamiento realizado.</p></section>
  </div>;
}
