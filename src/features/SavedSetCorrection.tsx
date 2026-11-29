import {useState,type FormEvent} from 'react';
import {isTimedTrainingExercise,isTrainingAssistanceExercise,isTrainingBandAssistanceExercise,validTrainingSetSegments,type TrainingSession,type TrainingSetSegment} from '../lib/training';
export type SavedSetPatch={loadKg:number|null;reps?:number;durationSeconds?:number;segments?:TrainingSetSegment[]};
export function SavedSetCorrection({session,exerciseIndex,setId,onClose,onSave}:{session:TrainingSession;exerciseIndex:number;setId:string;onClose:()=>void;onSave:(patch:SavedSetPatch)=>void}){
  const exercise=session.exercises[exerciseIndex],set=exercise.sets.find(item=>item.id===setId)!;
  const timed=isTimedTrainingExercise(exercise),band=isTrainingBandAssistanceExercise(exercise),bench=exercise.variantId==='barbell-bench-press';
  const [load,setLoad]=useState(set.loadKg===null?'':String(set.loadKg));
  const [count,setCount]=useState(String((timed?set.durationSeconds:set.reps)??''));
  const [parts,setParts]=useState(()=>set.segments?.map(part=>({load:part.loadKg===null?'':String(part.loadKg),reps:String(part.reps)})));
  const [error,setError]=useState('');
  function save(event:FormEvent){
    event.preventDefault();
    if(parts){const segments=parts.map(part=>({loadKg:part.load.trim()===''?null:Number(part.load),reps:Number(part.reps)}));if(!validTrainingSetSegments(segments)){setError('Revisá los kilos y las repeticiones de cada tramo.');return;}onSave({loadKg:null,reps:segments.reduce((sum,part)=>sum+part.reps,0),segments});return;}
    const kg=band?null:load.trim()===''?null:Number(load),amount=Number(count);
    if((kg!==null&&(!Number.isFinite(kg)||kg<0||kg>1500))||!Number.isInteger(amount)||amount<=0||amount>(timed?7200:1000)){setError('Revisá la carga y usá una cantidad entera mayor a cero.');return;}
    onSave({loadKg:kg,...(timed?{durationSeconds:amount}:{reps:amount})});
  }
  return <div className="modal-backdrop" onClick={onClose}><section className="modal gym-end-modal" role="dialog" aria-modal="true" aria-labelledby="gym-correction-title" onClick={event=>event.stopPropagation()}><button className="icon-button modal-close" aria-label="Cerrar corrección" onClick={onClose}>×</button><p className="eyebrow">UN AJUSTE EN TU REGISTRO</p><h2 id="gym-correction-title">Corregir {setId.toUpperCase()}</h2><p>{exercise.name}. La fecha, el estado y la duración de la sesión se conservan.</p><form onSubmit={save}>
    {parts?<><p>Una serie con varios tramos. {bench?'Los kg son discos de ambos lados, sin barra.':''}</p>{parts.map((part,index)=><div className="gym-segment-fields" key={index}><span>Tramo {index+1}</span><label><span>{bench?'Discos kg':'Carga kg'}</span><input aria-label={`Corregir carga tramo ${index+1}`} autoFocus={index===0} type="number" min="0" max="2000" step="0.5" value={part.load} onChange={event=>setParts(all=>all?.map((item,i)=>i===index?{...item,load:event.target.value}:item))}/></label><label><span>Repeticiones</span><input aria-label={`Corregir repeticiones tramo ${index+1}`} type="number" min="1" max="1000" value={part.reps} onChange={event=>setParts(all=>all?.map((item,i)=>i===index?{...item,reps:event.target.value}:item))}/></label></div>)}</>:<div className="gym-feedback">{!band&&<label><span>{bench?'Discos de ambos lados · kg':isTrainingAssistanceExercise(exercise)?'Asistencia · kg':'Carga · kg'}</span><input autoFocus type="number" inputMode="decimal" min="0" max="1500" step="0.5" value={load} onChange={event=>setLoad(event.target.value)}/></label>}<label><span>{timed?'Segundos reales':'Repeticiones reales'}</span><input required type="number" inputMode="numeric" min="1" max={timed?7200:1000} step="1" value={count} onChange={event=>setCount(event.target.value)}/></label></div>}
    {error&&<p role="alert">{error}</p>}<button className="button primary" type="submit">Guardar corrección</button><button className="button secondary" type="button" onClick={onClose}>Cancelar</button></form></section></div>;
}
