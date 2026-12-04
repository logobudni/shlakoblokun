const fs=require('fs'),vm=require('vm'),assert=require('assert');
const path=require('path');const root=path.resolve(__dirname,'..');const html=fs.readFileSync(path.join(root,'index.html'),'utf8');const code=fs.readFileSync(path.join(root,'game.js'),'utf8');
const elements={};function element(){return{hidden:false,textContent:'',src:'',disabled:false,children:[],style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},setAttribute(){},focus(){},showModal(){this.open=true},close(){this.open=false},insertBefore(a,b){this.children.push(a)},append(a){this.children.push(a);this.firstChild=this.children[0]}}}
const document={getElementById(id){return elements[id]??=element()},querySelector(){return element()},querySelectorAll(){return [element(),element()]},createElement(){return element()},addEventListener(){}};
const context=vm.createContext({document,Math,Map,console});vm.runInContext(code,context);
vm.runInContext(`
function check(value,msg){if(!value)throw Error(msg)}
check(MODES[3].title==='Стечения и 2 Р в слове','section title');
check(CARDS.filter(c=>c.group===1).length===17,'middle count');
for(let mode=0;mode<5;mode++){
 start(mode);check(position===0,'start');check($('prev').disabled,'disabled back');const n=deck.length;const ids=deck.map(c=>c.id);check(new Set(ids).size===n,'duplicates');
 next();previous();check(position===0,'back');
 for(let i=0;i<n;i++)next();check(!$('finish').hidden&&$('play').hidden,'finish');
 $('last').onclick();check(position===n-1&&!$('play').hidden,'return to last');
 $('shuffle').onclick();check(position===0,'shuffle restart');check([...deck.map(c=>c.id)].sort().join()===ids.sort().join(),'shuffle preserves set');
 $('again').onclick();check(position===0,'replay');
}
for(let i=0;i<100;i++){start(4);check(deck.length===82&&new Set(deck.map(c=>c.id)).size===82,'mixed permutations')}
for(let mode=0;mode<5;mode++){start(mode);for(let n=0;n<deck.length;n++){
 const words=HINTS[deck[position].id];check($('hintText1').hidden&&$('hintText2').hidden&&$('answerText').hidden,'all hidden on card');
 revealHint(2);check($('hintText2').textContent===words[1]&&!$('hintText2').hidden,'hint 2 always second');check($('hintText1').hidden,'hint 2 does not reveal hint 1');
 revealAnswer();check($('answerText').textContent===ANSWERS[deck[position].id]&&!$('answerText').hidden,'answer matches card');check($('hintText1').hidden,'answer independent');
 revealHint(1);check($('hintText1').textContent===words[0]&&!$('hintText1').hidden,'hint 1 always first');revealHint(2);check($('hintText1').textContent===words[0],'repeated click keeps first');
 if(n<deck.length-1)next()
 }$('shuffle').onclick();check($('hintText1').hidden&&$('hintText2').hidden&&$('answerText').hidden,'shuffle resets all');
 revealAnswer();$('again').onclick();check($('answerText').hidden,'replay resets answer')}
console.log('PASS: every card in every mode; hint 2 before hint 1, repeated clicks, independent answer, resets.');
console.log('PASS: all 5 modes, back/next, finish, shuffle, replay; 100 mixed rounds without duplicates.');
`,context);
const inventory=JSON.parse(fs.readFileSync(path.join(root,'data/cards.json')));const rocket=inventory.sections.flatMap(s=>s.cards.filter(c=>c.source==='image23.png').map(c=>s.name));assert.deepStrictEqual(rocket,['Стечения и 2 Р в слове']);for(const asset of [...code.matchAll(/assets\/[a-f0-9]+\.(?:png|webp|svg|jpg)/g)].map(m=>m[0]))assert(fs.existsSync(path.join(root,asset)),asset);console.log('PASS: rocket moved; no external resources.');

vm.runInContext(`
setExercise('phrase');
for(let mode=0;mode<5;mode++){
 start(mode);check(!$('phrasePanel').hidden&&$('wordHints').hidden,'phrase UI');
 for(let i=0;i<deck.length;i++){
  const id=deck[position].id;check(PHRASES[id].length===5,'five parts');
  check($('phraseResult').hidden,'phrase initially hidden');
  revealAnswer();check(!$('phraseResult').hidden&&$('phraseResult').textContent===PHRASES[id].join(' ')+'.','phrase matches');
  check($('answerText').hidden,'old answer remains hidden');
  if(i<deck.length-1)next();
 }
 $('shuffle').onclick();check($('phraseResult').hidden,'shuffle resets phrase');
 revealAnswer();$('again').onclick();check($('phraseResult').hidden,'replay resets phrase');
}
check(Object.keys(PHRASES).length===82,'all 82 phrases');
setExercise('guess');start(0);check($('phrasePanel').hidden&&!$('wordHints').hidden,'guess UI restored');revealAnswer();check(!$('answerText').hidden&&$('phraseResult').hidden,'guess answer restored');
console.log('PASS: all phrases, five modes, reveal/reset, switching exercises, and original game.');
`,context);
vm.runInContext(`
setExercise('number');
for(let mode=0;mode<5;mode++){
 start(mode);check(!$('numberPanel').hidden&&$('wordHints').hidden&&$('phrasePanel').hidden&&$('describePrompt').hidden,'number UI');
 for(let i=0;i<deck.length;i++){
  const forms=NUMBER_FORMS[deck[position].id];check(forms.length===3&&forms.every(Boolean),'complete forms');
  check($('oneWord').textContent===forms[0]&&$('manyWord').hidden&&$('noneWord').hidden,'number starts with singular');
  revealNumber('none');check($('noneWord').textContent===forms[2]&&!$('noneWord').hidden&&$('manyWord').hidden,'independent none');
  revealAnswer();check($('manyWord').textContent===forms[1]&&!$('manyWord').hidden&&!$('noneWord').hidden,'number check reveals both');
  if(i<deck.length-1)next();
 }
 $('shuffle').onclick();check($('manyWord').hidden&&$('noneWord').hidden,'shuffle resets forms');
}
check(Object.keys(NUMBER_FORMS).length===82,'82 forms');
setExercise('story');
for(let mode=0;mode<5;mode++){
 start(mode);check(!$('story').hidden&&$('play').hidden,'story screen');
 const pool=modeCards(mode),allowed=new Set(pool.map(c=>c.id)),seen=new Set();
 for(let round=0;round<storyRounds.length;round++){
  const triple=storyRounds[round];check(triple.length===3&&new Set(triple.map(c=>c.id)).size===3,'three distinct characters');
  triple.forEach(c=>{check(allowed.has(c.id),'selected category only');seen.add(c.id)});
  for(let i=0;i<3;i++)check($('storyImage'+i).src===triple[i].src&&$('storyName'+i).textContent===ANSWERS[triple[i].id],'story image/name');
  if(round<storyRounds.length-1)nextStory();
 }
 check(seen.size===allowed.size,'every creature included');
 nextStory();check(storyPosition===0,'new round after final');
 nextStory();const before=storyRounds[0].map(c=>c.id).join();$('storyPrev').onclick();check(storyPosition===0&&storyRounds[0].map(c=>c.id).join()===before,'back preserves story');
 $('storyShuffle').onclick();check(storyPosition===0,'story shuffle resets');
}
setExercise('guess');start(0);check(!$('describePrompt').hidden&&$('numberPanel').hidden&&$('story').hidden,'description only in guess');
setExercise('phrase');start(0);check($('describePrompt').hidden&&$('numberPanel').hidden,'phrase intact');
console.log('PASS: number forms on all cards; independent reveal; resets; category-specific story rounds, coverage and navigation; description prompt.');
`,context);
vm.runInContext(`
for(const ex of EXERCISES){$(ex[0]).onclick();check(exercise===ex[1]&&!$('menu').hidden&&$('landing').hidden,'task opens categories');check($('menuStorySize').hidden===(ex[1]!=='story'),'story picker only for stories');$('tasksBack').onclick();check(!$('landing').hidden&&$('menu').hidden,'back to tasks')}
setExercise('story');setStorySize(2);
for(let mode=0;mode<5;mode++){
 start(mode);const allowed=new Set(modeCards(mode).map(c=>c.id)),seen=new Set();
 for(const pair of storyRounds){check(pair.length===2&&new Set(pair.map(c=>c.id)).size===2,'two distinct characters');pair.forEach(c=>{check(allowed.has(c.id),'pair category');seen.add(c.id)})}
 check(seen.size===allowed.size,'pairs include all characters');check($('storyFigure2').hidden&&!$('storyFigure1').hidden,'third figure hidden');
 nextStory();$('playSize3').onclick();check(storySize===3&&storyPosition===0&&storyRounds.every(t=>t.length===3)&&!$('storyFigure2').hidden,'switch to three during play');
 $('playSize2').onclick();check(storySize===2&&storyPosition===0&&$('storyFigure2').hidden,'switch to two during play');
}
console.log('PASS: illustrated task entry, category navigation, two-image rounds, all categories and coverage, switching 2/3 during play.');
`,context);

vm.runInContext(`setExercise('number');for(let mode=0;mode<5;mode++){start(mode);for(let n=0;n<deck.length;n++){const src=deck[position].src;check($('oneImage').src===src&&$('noneImage').src===src,'one and disappearing image match card');for(let i=0;i<6;i++)check($('manyImage'+i).src===src,'six identical images match card');revealNumber('none');if(n<deck.length-1)next()}}console.log('PASS: quantity images match every card in all categories, and disappearance replay runs.');`,context);
vm.runInContext(`
setExercise('phrase');start(0);check(!$('characterNamePanel').hidden&&$('characterName').hidden,'phrase name initially hidden');$('characterNameButton').onclick();check(!$('characterName').hidden&&$('characterName').textContent===ANSWERS[deck[position].id],'phrase name reveal');check($('phraseResult').hidden,'name does not reveal phrase');next();check($('characterName').hidden,'next resets name');$('characterNameButton').onclick();$('shuffle').onclick();check($('characterName').hidden,'shuffle resets name');
setExercise('story');setStorySize(3);start(4);for(let i=0;i<3;i++)check($('storyName'+i).hidden,'story names initially hidden');$('storyNameButton1').onclick();check(!$('storyName1').hidden&&$('storyName0').hidden&&$('storyName2').hidden,'independent story names');nextStory();for(let i=0;i<3;i++)check($('storyName'+i).hidden,'new story resets names');setStorySize(2);$('storyNameButton0').onclick();check(!$('storyName0').hidden&&$('storyName1').hidden&&$('storyFigure2').hidden,'two-picture story name');
setExercise('guess');start(3);const carrot=CARDS.find(c=>ANSWERS[c.id]==='Морковкаток');check(HINTS[carrot.id][0]==='Морковка','carrot hint');check($('characterNamePanel').hidden,'guess unchanged');
console.log('PASS: independent name reminders, resets, two/three-picture stories, phrase answer stays hidden, carrot hint.');
`,context);

vm.runInContext(`const giraffe=CARDS.filter(c=>c.id==='33fa09cdf74aef74');check(giraffe.length===1&&giraffe[0].group===3,'giraffe only in clusters');check(CARDS.filter(c=>c.group===3).length===32,'cluster count');check(unique(CARDS).length===82,'unique total unchanged');`,context);

vm.runInContext(`const horn=CARDS.find(c=>ANSWERS[c.id]==='Рогонь');check(NUMBER_FORMS[horn.id][1]==='рогни'&&NUMBER_FORMS[horn.id][2]==='рогней','horn plural forms');check(PHRASES[horn.id][4]==='рогней','horn phrase plural');`,context);

vm.runInContext(`setExercise('number');for(let mode=0;mode<5;mode++){start(mode);for(let n=0;n<deck.length;n++){for(let i=1;i<6;i++)check($('noneImage'+i).src===deck[position].src,'all six disappearing images match card');if(n<deck.length-1)next()}}console.log('PASS: six characters disappear together on every card.');`,context);

assert(html.includes('3-е лицо, наст. вр.')&&html.includes('Прилагательное<br><small>множественное число'),'phrase formula labels');

vm.runInContext(`for(const entry of EXERCISES){setExercise(entry[1]);check(!$('helpDialog').open,'instructions initially closed');showHelp();check($('helpDialog').open&&$('helpContent').innerHTML.includes(GAME_INSTRUCTIONS[entry[1]].steps[0]),'correct dialog instructions');$('closeHelp').onclick();check(!$('helpDialog').open,'dialog closes')}check(GAME_INSTRUCTIONS.number.steps.some(s=>s.includes('множественном числе')),'plural instruction');check(GAME_INSTRUCTIONS.story.steps.some(s=>s.includes('2 или 3')),'story size instruction');console.log('PASS: instructions for all four activities; open/close help; correct button explanations.');`,context);

assert(!html.includes('id="menuInstructions"'),'no expanded inline instructions');assert(html.includes('class="menu-help"'),'menu help button');

assert(html.includes('alt="Логобудни"')&&fs.existsSync(path.join(root,'assets/logobudni-logo.png')),'brand logo asset');
