import type {Settings} from '../lib/planner';
import {monthlyTrainingPlan} from '../lib/trainingPlan';
import {fourDayTrainingPlan} from '../lib/trainingCycle';
import {getTrainingPlanReview} from '../lib/trainingPlanReview';
import './trainingPlanPanel.css';

export function TrainingPlanPanel({settings,today,onActivate,onReview,patch}:{settings:Settings;today:string;onActivate:()=>void;onReview:()=>void;patch:<K extends keyof Settings>(key:K,value:Settings[K])=>void}) {
  const plan=fourDayTrainingPlan;
  const active=settings.trainingPlanId===plan.id&&!!settings.trainingPlanStartedOn;
  const review=getTrainingPlanReview(settings,today);
  const clarificationFields=[
    ['trainingLegPressClarifiedThrough','Lo que anoté como goblet era Prensa 45°'],
    ['trainingBenchPressClarifiedThrough','Lo que anoté como press en máquina era banca con barra'],
    ['trainingBenchOneSideThrough','En mi banca anterior anoté discos de un lado: mostrar ambos lados (×2), sin barra'],
    ['trainingBandAssistanceClarifiedThrough','En mis dominadas anteriores usé bandas, sin equivalencia en kg de máquina'],
  ] as const;
  return <section className="panel training-plan-panel" aria-label="Plan del mes">
    <p className="eyebrow">TU PRÓXIMA ETAPA</p><h2>{plan.title}</h2><p>{plan.description}</p>
    <div className="training-plan-days"><strong>Martes · jueves · viernes · sábado</strong><span>75 min para cada sesión principal</span><span>Lunes opcional · técnica y core · hasta 35 min</span></div>
    <p>Martes y viernes: superior. Jueves y sábado: piernas y core. Los días hábiles se buscan por la mañana; el sábado, antes de Navegantes. Se conservan cocina, traslados y cuidados. Si un bloque no entra, la agenda lo avisa.</p>
    <div className="training-plan-routines">{plan.routines.map(routine=><div key={routine.id}><strong>{routine.name}</strong><span>{routine.focus}</span></div>)}</div>
    <p>{plan.effort}</p><p>{plan.optionalCue} Marcá «Hoy no voy a trabajar» en ese lunes para que la agenda busque el espacio.</p>
    {!active?<><button className="button primary" onClick={onActivate}>Activar ciclo de cuatro días</button>{settings.trainingPlanId===monthlyTrainingPlan.id&&<p>Tu primer ciclo sigue activo hasta que elijas el nuevo. Su historial y sus rutinas se conservan.</p>}</>:<p className="training-plan-active">Ciclo activo desde {settings.trainingPlanStartedOn}. Las sesiones anteriores conservan su plan y sus registros.</p>}
    <details><summary>Aclaraciones de mis registros anteriores</summary><p>Se aplican sólo a tu cuenta y hasta la fecha que confirmás. Los valores originales quedan en el respaldo. La vista, las referencias de carga y los reportes usan la aclaración; no se reescribe el historial.</p>{clarificationFields.map(([key,label])=><div key={key}><label className="toggleline"><input type="checkbox" checked={!!settings[key]} onChange={event=>patch(key,event.target.checked?today:'')}/><span>{label}</span></label>{settings[key]&&<small>Hasta {settings[key]}. Para ampliar el corte, desmarcá y confirmá nuevamente.</small>}</div>)}<p>Prensa: discos totales, sin trineo. Banca: discos entre ambos lados, sin agregar el peso desconocido de la barra. Los valores ambiguos se señalan y no se convierten ni se precargan automáticamente.</p></details>
    <div className="training-plan-review"><h3>Una revisión cada mes</h3><p>La alerta invita a revisar el reporte y preparar la siguiente etapa. No reemplaza rutinas ni cambia cargas por su cuenta.</p>
      <label className="toggleline"><input type="checkbox" checked={settings.trainingPlanReviewEnabled!==false} onChange={event=>patch('trainingPlanReviewEnabled',event.target.checked)}/><span>Avisarme que toca renovar el plan</span></label>
      <label className="field"><span>Hora del aviso mensual</span><input type="time" value={settings.trainingPlanReviewTime||'09:00'} onChange={event=>{if(event.target.value)patch('trainingPlanReviewTime',event.target.value);}}/></label>
      {review&&<p role="status">{review.overdue?`Revisión pendiente desde ${review.dueOn}.`:`Primera revisión pendiente: ${review.dueOn}.`} Próximo aviso: {review.nextOn}, a las {settings.trainingPlanReviewTime||'09:00'}.</p>}
      {review&&<button className="button secondary" disabled={!review.overdue||settings.trainingPlanReviewedOn===today} onClick={onReview}>Ya revisé el plan hoy</button>}
      {!review&&<p>El primer aviso se prepara al activar el plan. En Android usa el tono de recordatorio; en la web aparece el aviso dentro de Mi Vida.</p>}
    </div>
    <details><summary>Progresión y fuentes del ciclo</summary>{plan.weeks.map(week=><p key={week.week}><strong>Semana {week.week} · {week.focus}.</strong> {week.guidance}</p>)}<p>{plan.assistanceCue}</p>{plan.sources.map(source=><p key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.label} ↗</a></p>)}</details>
  </section>;
}
