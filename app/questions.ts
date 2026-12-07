export type Procedure = 'lash' | 'brow';
export type Question = {id:string; label:string; type?:'text'; follow?:string; followYesNo?:boolean};
const make = (prefix:string, labels:string[]):Question[] => labels.map((label,i)=>({id:prefix+(i+1),label}));
export const brow = make('b',[
'Você é gestante ou lactante?','Possui dermatite seborreica?','Está com a pele machucada, lesionada ou inflamada?','Faz uso de algum ácido ou produto com ativos no rosto (retinol, ácido salicílico, glicólico, etc)?','Teve alguma alergia ou sensibilidade recente na pele?','Possui alergia a produtos químicos?','Possui psoríase?','Fez micropigmentação recente?','Possui rosácea?','Teve queimadura do sol no rosto recente?','Possui alopecia na sobrancelha ou em outras partes do corpo?','Está fazendo químio ou radioterapia?','Realizou algum procedimento estético recente?']);
Object.assign(brow[1],{follow:'Faz o controle adequado?',followYesNo:true});
Object.assign(brow[2],{follow:'Explique o que houve com sua pele.'});
Object.assign(brow[3],{follow:'Qual(is)?'});
Object.assign(brow[5],{follow:'Qual(is)?'});
export const lash = make('l',[
'Está de rímel?','Fez algum procedimento recentemente nos olhos?','Possui alergia a esmaltes, cosméticos ou alimentos?','Usa óculos ou lente?','Faz o uso de algum estimulador de crescimento?','Faz o uso de antibióticos ou antialérgicos?','Dorme de qual lado?','É sua primeira vez fazendo extensão de cílios?','Existe algum problema que julgue ser necessário informar ao profissional antes do procedimento?','Faz o uso frequente de maquiagem?','Faz o uso frequente de cremes faciais?','Usa algum produto na região dos olhos?','Pele oleosa?','Faz o uso de colírio?','Faz exercícios físicos regularmente?','Fica exposta ao sol diariamente?','Fica exposta à água salgada ou piscina diariamente?','Trabalha em cozinha fechada?','Trabalha com química?','É fumante?']);
lash[6].type='text'; lash[2].follow='Especifique.'; lash[8].follow='Especifique.';
export const health = make('h',[
'É gestante?','Lacrimação excessiva?','Olhos secos?','Possui problema de tireoide?','Alopecia?','Tem queda anormal de cabelos?','Possui anemia ou falta de nutrientes?','Faz o uso de algum estimulador de crescimento?','Possui glaucoma, blefarite ou algum problema ocular?','Possui algum problema hormonal?','Tem tricotilomania? (impulso de arrancar cabelo ou cílios)','Insônia?','Ansiedade?','Estresse?','Tem rinite ou sinusite?']);
// Remove the redundant growth-stimulant question; preserve all other legacy IDs.
health.splice(7,1);
export const terms = {brow:'Declaro estar ciente de que o procedimento de Brow Lamination utiliza produtos específicos para alinhar e modelar os fios das sobrancelhas.\n\nConfirmo que informei corretamente minhas condições na ficha de anamnese e estou ciente de que podem ocorrer sensibilidades ou reações individuais.\n\nAo prosseguir com o atendimento, declaro que estou de acordo com a realização do procedimento.',lash:'Autorizo a realização do procedimento de alongamento de cílios. As declarações acima são verdadeiras, não cabendo ao profissional a responsabilidade por informações omitidas nessa avaliação.'};
