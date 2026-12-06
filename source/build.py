import json,sys
t=open('template.html',encoding='utf-8').read()
code='\n'.join(open('src/'+f,encoding='utf-8').read() for f in ['data.js','engine.js','ai.js','render.js','campaign.js','barks.js','barkrun.js','ui.js','audio.js','meta.js','saves.js','saves2.js','tuto.js','epilogue.js','extras.js','endturn.js','result.js','admin.js','mouse.js','music.js','demo.js','itut.js','input.js','prologue.js','worldmap.js','guide.js','dialogues.js','finales.js','gwen.js','p1133.js','intro.js'])
for k,f in [('PORTRAITS','portraits'),('MAPS','maps'),('SPR','spr'),('SCENES','scenes'),('FORCES','forces'),('BGS','bg')]:
    t=t.replace('/*%s*/'%k, json.dumps(json.load(open('assets/%s.json'%f,encoding='utf-8')),ensure_ascii=False,separators=(',',':')))
if '--clean' in sys.argv: code += '\n' + open('src/nocheat.js',encoding='utf-8').read()
t=t.replace('/*CODE*/',code.replace('"use strict";',''))
open('index_clean.html' if '--clean' in sys.argv else 'index.html','w',encoding='utf-8').write('"use strict";'[0:0]+t)
print(len(t))
