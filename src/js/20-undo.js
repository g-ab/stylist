// =================== Undo: ⌘Z / Ctrl+Z takes back the last style edit (any panel control, a Style or colour theme switch), ⇧⌘Z / Ctrl+Y redoes it ===================
// apply() runs after every change and calls undoNote(); a step is recorded once things settle, so a slider drag is one step.
// History starts again when another app is loaded. Typing in a text field keeps the field's own undo.
const MAC=/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent),UNDO_KEY=MAC?'⌘Z':'Ctrl+Z';
const undoApp=()=>appLoaded()?(APP.source||'')+'|'+(APP.name||''):'';
function undoNote(){if(UNDO.quiet)return;clearTimeout(UNDO.t);UNDO.t=setTimeout(undoCommit,350)}
function undoCommit(){clearTimeout(UNDO.t);UNDO.t=0;const k=JSON.stringify(S),a=undoApp();
  if(a!==UNDO.app||UNDO.cur===null){UNDO.app=a;UNDO.cur=k;UNDO.past=[];UNDO.future=[];return}
  if(k===UNDO.cur)return;UNDO.past.push(UNDO.cur);if(UNDO.past.length>200)UNDO.past.shift();UNDO.cur=k;UNDO.future=[]}
function undoGo(back){undoCommit();const from=back?UNDO.past:UNDO.future,to=back?UNDO.future:UNDO.past;
  if(!from.length){toast(back?'Nothing to undo':'Nothing to redo');return false}
  to.push(UNDO.cur);UNDO.cur=from.pop();UNDO.quiet=true;try{S=JSON.parse(UNDO.cur);apply()}finally{UNDO.quiet=false}
  toast(back?'Undone':'Redone');return true}
// opening, starting or closing an app starts the history afresh (the next settled state is the new start)
function undoReset(){clearTimeout(UNDO.t);UNDO.t=0;UNDO.cur=null;UNDO.past=[];UNDO.future=[];undoNote()}
const undo=()=>undoGo(true),redo=()=>undoGo(false);
document.addEventListener('keydown',e=>{if(!(e.metaKey||e.ctrlKey)||e.altKey)return;const k=e.key.toLowerCase();
  if(k!=='z'&&!(k==='y'&&!MAC))return;
  const t=e.target,typing=t&&(t.isContentEditable||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||(t.tagName==='INPUT'&&!/^(range|checkbox|radio|color|button)$/.test(t.type)));
  if(typing||document.querySelector('dialog[open]')||!appLoaded())return;
  e.preventDefault();if(k==='y'||e.shiftKey)redo();else undo()});
