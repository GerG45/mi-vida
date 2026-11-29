import {useState} from 'react';
import {setTrainingSetSegments,validTrainingSetSegments,type TrainingSet,type TrainingSession,type TrainingSetSegment} from '../lib/training';

export function SetSegmentsEditor({session,exerciseIndex,set,bench,changeSession}:{session:TrainingSession;exerciseIndex:number;set:TrainingSet;bench:boolean;changeSession:(change:(current:TrainingSession)=>TrainingSession)=>void}){
  const [open,setOpen]=useState(false);
  const [draft,setDraft]=useState(()=>set.segments?.map(part=>({load:part.loadKg===null?'':String(part.loadKg),reps:String(part.reps)}))??[{load:set.loadKg===null?'':String(set.loadKg),reps:''},{load:'',reps:''}]);
  const segments:TrainingSetSegment[]=draft.map(part=>({loadKg:part.load.trim()===''?null:Number(part.load),reps:Number(part.reps)}));
  const valid=validTrainingSetSegments(segments);
  const disabled=session.status!=='active';
  return <div className="gym-set-segments">
    {!open?<button type="button" className="text-button" disabled={disabled} onClick={()=>{setDraft(set.segments?.map(part=>({load:part.loadKg===null?'':String(part.loadKg),reps:String(part.reps)}))??[{load:set.loadKg===null?'':String(set.loadKg),reps:''},{load:'',reps:''}]);setOpen(true);}}>{set.segments?.length?'Editar tramos':'Cambiar peso dentro de esta serie'}</button>:<fieldset>
      <legend>{set.id.toUpperCase()} · una serie, varios tramos</legend>
      <p>El descanso comienza al confirmar la serie completa. {bench?'Anotá el total de discos de ambos lados, sin barra.':'Mantené la misma convención de kg en todos los tramos.'}</p>
      {draft.map((part,index)=><div className="gym-segment-fields" key={index}><span>Tramo {index+1}</span><label><span>{bench?'Discos totales kg':'Carga kg'}</span><input aria-label={`Carga tramo ${index+1} ${set.id.toUpperCase()}`} type="number" min="0" max="2000" step="0.5" inputMode="decimal" value={part.load} disabled={disabled} onChange={event=>setDraft(all=>all.map((item,i)=>i===index?{...item,load:event.target.value}:item))}/></label><label><span>Repeticiones</span><input aria-label={`Repeticiones tramo ${index+1} ${set.id.toUpperCase()}`} type="number" min="1" max="1000" inputMode="numeric" value={part.reps} disabled={disabled} onChange={event=>setDraft(all=>all.map((item,i)=>i===index?{...item,reps:event.target.value}:item))}/></label>{draft.length>2&&<button type="button" className="text-button" aria-label={`Quitar tramo ${index+1} ${set.id.toUpperCase()}`} onClick={()=>setDraft(all=>all.filter((_,i)=>i!==index))}>Quitar</button>}</div>)}
      <p>{valid?`${segments.reduce((sum,item)=>sum+item.reps,0)} repeticiones en total · se cuenta una sola serie.`:'Completá las repeticiones de cada tramo.'}</p>
      <div className="gym-set-tools">{draft.length<4&&<button type="button" className="text-button" onClick={()=>setDraft(all=>[...all,{load:'',reps:''}])}>Agregar tramo</button>}<button type="button" className="button secondary" disabled={disabled||!valid} onClick={()=>{changeSession(current=>setTrainingSetSegments(current,exerciseIndex,set.id,segments));setOpen(false);}}>Guardar tramos</button><button type="button" className="text-button" onClick={()=>setOpen(false)}>Cancelar</button>{set.segments?.length&&<button type="button" className="text-button" disabled={disabled} onClick={()=>{changeSession(current=>setTrainingSetSegments(current,exerciseIndex,set.id));setOpen(false);}}>Volver a carga única</button>}</div>
    </fieldset>}
  </div>;
}
