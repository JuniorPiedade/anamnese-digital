export type Field={name:string;label:string;options?:string[];type?:'date'|'time'|'number';max?:number};
export const trichology:Field[]=[
{name:'hair_color',label:'Cor dos fios',options:['Loiros','Castanhos','Pretos']},
{name:'thickness',label:'Espessura',options:['Grossos','Médios','Finos','Extremamente finos']},
{name:'natural_direction',label:'Direcionamento natural',options:['Retos','Curvados','Para baixo']},
{name:'hair_length',label:'Tamanho',options:['Pequenos','Médios','Grandes']},
{name:'hair_quantity',label:'Quantidade',options:['Muitos','Médio','Poucos']},
{name:'porosity',label:'Porosidade',options:['Baixa — grossos e oleosos','Alta — finos e sem brilho']},
{name:'preparation',label:'Preparação dos fios',options:['Afro','Caucasiano','Asiático','Danificado']},
{name:'hair_health',label:'Saúde dos fios',options:['Danificados','Saudáveis']}
];
export const technical:Field[]=[
{name:'technique',label:'Técnica',options:['Volume Brasileiro','Cute','Encanto','Encanto Brown','Power','Fox','Sirena','Lash Lifting']},
{name:'application_type',label:'Tipo de aplicação',options:['Aplicação','Manutenção']},
{name:'mapping',label:'Mapping',max:500},{name:'lash_brand',label:'Marca dos fios',max:150},{name:'thickness',label:'Espessura',max:100},{name:'curvature',label:'Curvatura',max:100},{name:'adhesive',label:'Adesivo',max:150},
{name:'return_date',label:'Data de retorno',type:'date'},{name:'return_time',label:'Horário de retorno',type:'time'},{name:'price',label:'Valor (R$)',type:'number'}
];
