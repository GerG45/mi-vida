import {TRAINING_EXERCISES,type TrainingDayNumber,type TrainingExerciseDefinition,type TrainingRoutine} from './training';
import {getMonthlyTrainingRoutines,monthlyTrainingPlan} from './trainingPlan';

export const FOUR_DAY_PLAN_ID='pullups-strength-v2';
export const FOUR_DAY_OPTIONAL_ID='cycle2-monday-practice';
export const fourDayTrainingPlan={
  id:FOUR_DAY_PLAN_ID,title:'Fuerza y dominadas · ciclo de cuatro días',
  description:'Dos sesiones de tren superior y dos de piernas y core. Conservá referencias comparables, practicá dominadas y dejá lugar para recuperarte.',
  primaryWeekdays:[2,4,5,6],durationMin:75,
  effort:'Elegí cargas que dejen unas 2–3 repeticiones posibles, con técnica controlada. Si el día se hace largo, omití el último accesorio; no recortes el descanso de los ejercicios principales.',
  optionalCue:'El lunes es una práctica opcional de hasta 35 min, sólo cuando no vas a trabajar y los cuidados lo permiten. No agrega otra sesión pesada ni avanza la rotación de cuatro rutinas.',
  assistanceCue:'Con bandas, registrá color, marca y combinación en la nota: dos elásticos no equivalen a 2 kg de ayuda. Conservá la misma combinación para comparar repeticiones; reducí la ayuda sólo con control.',
  weeks:[
    {week:1 as const,focus:'Calibrar el nuevo ciclo',guidance:'Probá las variantes nuevas con carga liviana. En las conocidas, tomá la referencia anterior como punto de partida y confirmá que quedan 2–3 repeticiones en reserva. Una S0 no reemplaza las entradas en calor que necesites.'},
    {week:2 as const,focus:'Sumar repeticiones',guidance:'Conservá la carga y sumá repeticiones dentro del rango si la técnica y la recuperación lo permiten. En dominadas compará sólo la misma combinación de bandas.'},
    {week:3 as const,focus:'Un cambio por vez',guidance:'Si completaste el extremo alto de todas las series con margen en dos sesiones comparables, probá el incremento mínimo disponible y volvé al rango bajo. En dominadas podés probar menos ayuda, sin cambiar también el volumen.'},
    {week:4 as const,focus:'Consolidar y revisar',guidance:'Mirá el reporte y las sensaciones. Si hay fatiga acumulada, quitá una serie por ejercicio o bajá la carga. No hace falta buscar máximos ni cumplir la práctica opcional.'},
  ],
  routines:[
    {id:'cycle2-upper-a',day:1 as const,name:'A · Superior · dominadas y banca',focus:'Martes · tirón vertical, banca y espalda',optional:false},
    {id:'cycle2-lower-a',day:2 as const,name:'B · Inferior · prensa y bisagra',focus:'Jueves · prensa 45°, rumano y core',optional:false},
    {id:'cycle2-upper-b',day:3 as const,name:'C · Superior · dominadas y estabilidad',focus:'Viernes · dominadas, inclinado y remo apoyado',optional:false},
    {id:'cycle2-lower-b',day:4 as const,name:'D · Inferior · unilateral y glúteos',focus:'Sábado · hip thrust, búlgara y core',optional:false},
    {id:FOUR_DAY_OPTIONAL_ID,day:1 as const,name:'Lunes opcional · técnica tranquila',focus:'Bandas con margen y abdomen · hasta 35 min',optional:true},
  ],
  sources:[
    {label:'ACSM · entrenamiento de fuerza 2026',url:'https://acsm.org/resistance-training-guidelines-update-2026/'},
    {label:'PureGym · progresión hacia dominadas',url:'https://www.puregym.com/blog/pull-ups-for-beginners/'},
  ],
};
const clone=(id:string,day:TrainingDayNumber,order:number,sets:number,patch:Partial<TrainingExerciseDefinition>={}):TrainingExerciseDefinition=>{
  const original=TRAINING_EXERCISES.find(item=>item.id===id)!;
  return {...original,day,order,targetSets:sets,restSeconds:120,restLabel:'2 min',...patch,variants:(patch.variants??original.variants).map(item=>({...item}))};
};
const bands=(day:TrainingDayNumber,sets=3):TrainingExerciseDefinition=>({id:'plan-assisted-pullup',day,order:1,name:'Dominadas con bandas',primaryMuscle:'Espalda y control escapular',secondaryMuscles:'Bíceps y core',hasWarmupSet:true,targetSets:sets,repsMin:5,repsMax:8,secondsTarget:null,restSeconds:120,restLabel:'2 min',variants:[{id:'assisted-band',name:'Dominadas con bandas'}],instructions:'Usá bandas en buen estado y una fijación segura. Mantené el cuerpo estable, sin impulsarte, y bajá con control. Anotá la combinación exacta de bandas en la nota. No se registran kg de ayuda ni se comparan con una máquina asistida. La aproximación puede llevar más ayuda y menos repeticiones.'});
function exercises(index:number,day:TrainingDayNumber):TrainingExerciseDefinition[]{
  if(index===0)return [bands(day),
    clone('d2-e1',day,2,3,{name:'Press de banca con barra',repsMin:6,repsMax:10,variants:[{id:'barbell-bench-press',name:'Press de banca con barra'}],instructions:'Registrá el total de discos de ambos lados, sin incluir la barra. Usá la misma barra al comparar y anotá su peso si lo conocés. Hacé las aproximaciones que necesites y usá soportes de seguridad o ayuda de un compañero. Bajá con control y mantené los pies apoyados.'}),
    clone('d3-e2',day,3,2,{name:'Remo sentado en polea',repsMin:8,repsMax:12,variants:[{id:'cable-row',name:'Remo sentado'}]}),
    clone('d2-e6',day,4,2),clone('d3-e5',day,5,2),clone('d2-e7',day,6,2,{repsMin:8,repsMax:10,variants:[{id:'dead-bug',name:'Dead bug'}]})];
  if(index===1)return [
    clone('d1-e1',day,1,3,{name:'Prensa 45°',variants:[{id:'leg-press',name:'Prensa 45°'}],instructions:'Anotá el peso total de los discos de ambos lados, sin sumar el trineo. Conservá la misma máquina, posición y recorrido cómodo. No bloquees con fuerza las rodillas ni dejes que la pelvis se despegue al bajar.'}),
    clone('d1-e2',day,2,3,{repsMin:8,repsMax:10,instructions:'Anotá los kg de UNA mancuerna y usá dos iguales. Bisagra de cadera con rodillas suaves, mancuernas cerca del cuerpo y columna estable. La referencia de la prensa no sirve para este ejercicio.'}),
    clone('d1-e5',day,3,2),clone('d1-e6',day,4,2),clone('d1-e7',day,5,2,{secondsTarget:30})];
  if(index===2)return [bands(day),clone('d2-e2',day,2,3,{repsMin:8,repsMax:12,instructions:'Anotá los kg de UNA mancuerna. Usá un banco inclinado cómodo y evitá convertir el movimiento en un empuje vertical. Conservá 2–3 repeticiones posibles.'}),
    {id:'cycle2-chest-supported-row',day,order:3,name:'Remo con pecho apoyado',primaryMuscle:'Espalda media',secondaryMuscles:'Dorsales y bíceps',hasWarmupSet:true,targetSets:2,repsMin:10,repsMax:12,secondsTarget:null,restSeconds:120,restLabel:'2 min',variants:[{id:'chest-supported-dumbbells',name:'Remo con pecho apoyado'}],instructions:'Banco inclinado, pecho apoyado y pies firmes. Llevá los codos atrás sin despegarte ni lanzar las mancuernas. Anotá los kg de UNA mancuerna. Es una referencia nueva: no copies los kg del remo en polea.'},
    clone('d3-e4',day,4,2,{variants:[{id:'face-pull',name:'Face pull'}]}),clone('d2-e5',day,5,2),clone('d3-e7',day,6,2,{variants:[{id:'pallof-press',name:'Pallof press'}]})];
  if(index===3)return [clone('d1-e3',day,1,3,{variants:[{id:'hip-thrust',name:'Hip thrust'}],instructions:'Mantené la forma de contar los discos que anotaste en tus referencias y dejala escrita en la nota. No compares kilos por lado con totales. Apoyá la espalda alta, controlá la pelvis y evitá hiperextender al subir.'}),
    {id:'cycle2-bulgarian',day,order:2,name:'Sentadilla búlgara con apoyo',primaryMuscle:'Cuádriceps y glúteos',secondaryMuscles:'Equilibrio y core',hasWarmupSet:true,targetSets:2,repsMin:8,repsMax:10,secondsTarget:null,restSeconds:120,restLabel:'2 min',variants:[{id:'bulgarian-supported',name:'Sentadilla búlgara con apoyo'}],instructions:'Empezá sin peso y con apoyo de una mano si lo necesitás. Pie trasero sobre un apoyo bajo y estable; bajá dentro de un recorrido cómodo. Una serie incluye las repeticiones de AMBAS piernas; anotá las de la pierna con menos repeticiones. Descansá entre lados si lo necesitás y 2 min al terminar ambos. Con dos mancuernas, anotá kg de UNA; sin peso externo podés anotar 0.'},
    clone('d1-e4',day,3,2),clone('d1-e5',day,4,2),clone('d1-e6',day,5,2),clone('d3-e7',day,6,2,{secondsTarget:25,repsMin:0,repsMax:0,variants:[{id:'side-plank',name:'Plancha lateral'}],instructions:'Una serie incluye ambos lados. Anotá los segundos del lado de menor duración. Respirá y conservá la cadera estable; podés apoyar las rodillas para ajustar.'})];
  return [bands(day,2),clone('d2-e7',day,2,2,{repsMin:8,repsMax:10,variants:[{id:'dead-bug',name:'Dead bug'}]}),clone('d3-e7',day,3,2,{secondsTarget:20,repsMin:0,repsMax:0,variants:[{id:'side-plank',name:'Plancha lateral'}]})];
}
export function getFourDayTrainingRoutines(now=Date.now()):TrainingRoutine[]{return fourDayTrainingPlan.routines.map((item,index)=>({id:item.id,name:item.name,day:item.day,createdAt:now,exercises:exercises(index,item.day)}));}
export function getTrainingProgram(id:string|undefined){return id===FOUR_DAY_PLAN_ID?fourDayTrainingPlan:id===monthlyTrainingPlan.id?monthlyTrainingPlan:undefined;}
export function getTrainingProgramRoutines(id:string|undefined,now=Date.now()):TrainingRoutine[]{return id===FOUR_DAY_PLAN_ID?getFourDayTrainingRoutines(now):id===monthlyTrainingPlan.id?getMonthlyTrainingRoutines(now):[];}
export function getTrainingProgramRoutineIds(id:string|undefined):string[]|undefined{return id===FOUR_DAY_PLAN_ID?fourDayTrainingPlan.routines.filter(item=>!item.optional).map(item=>item.id):undefined;}
/** Fixed upper/lower weekdays; missing a workout does not create a debt on another day. */
export function getFourDayRoutineDay(date:string):TrainingDayNumber|undefined{
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return;
  const parsed=new Date(`${date}T12:00:00`);
  if(!Number.isFinite(parsed.getTime())||`${parsed.getFullYear()}-${String(parsed.getMonth()+1).padStart(2,'0')}-${String(parsed.getDate()).padStart(2,'0')}`!==date)return;
  const index=fourDayTrainingPlan.primaryWeekdays.indexOf(parsed.getDay());
  return index<0?undefined:(index+1) as TrainingDayNumber;
}
